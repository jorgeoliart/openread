import crypto from 'node:crypto';
import Parser from 'rss-parser';
import type { Article, ArticleCategory, ArticlesResponse, PublicationSummary } from '../src/types/article.ts';

interface FeedSource {
  publication: string;
  fundingBadge: string;
  urls: string[];
}

export const PUBLICATIONS: FeedSource[] = [
  {
    publication: 'The Guardian',
    fundingBadge: 'Reader-funded',
    urls: [
      'https://www.theguardian.com/world/rss',
      'https://www.theguardian.com/science/rss',
    ],
  },
  {
    publication: 'The Conversation',
    fundingBadge: 'Academic & Donor',
    urls: ['https://theconversation.com/global/articles.atom'],
  },
  {
    publication: 'ProPublica',
    fundingBadge: 'Nonprofit',
    urls: ['https://www.propublica.org/feeds/propublica/main'],
  },
  {
    publication: 'NPR',
    fundingBadge: 'Public Media',
    urls: ['https://feeds.npr.org/1001/rss.xml'],
  },
  {
    publication: 'PBS NewsHour',
    fundingBadge: 'Public Media',
    urls: ['https://www.pbs.org/newshour/feeds/rss/headlines'],
  },
  {
    publication: 'BBC News',
    fundingBadge: 'Public Broadcaster',
    urls: ['https://feeds.bbci.co.uk/news/rss.xml'],
  },
  {
    publication: 'DW',
    fundingBadge: 'Public Broadcaster',
    urls: ['https://rss.dw.com/rdf/rss-en-all'],
  },
  {
    publication: 'Al Jazeera English',
    fundingBadge: 'Public Media',
    urls: ['https://www.aljazeera.com/xml/rss/all.xml'],
  },
  {
    publication: 'Aeon',
    fundingBadge: 'Reader & Philanthropy',
    urls: ['https://aeon.co/feed.rss'],
  },
  {
    publication: 'Psyche',
    fundingBadge: 'Reader & Philanthropy',
    urls: ['https://psyche.co/feed.rss'],
  },
  {
    publication: 'Quanta Magazine',
    fundingBadge: 'Foundation-funded',
    urls: ['https://api.quantamagazine.org/feed/'],
  },
  {
    publication: 'JSTOR Daily',
    fundingBadge: 'Nonprofit Archive',
    urls: ['https://daily.jstor.org/feed/'],
  },
  {
    publication: 'The Public Domain Review',
    fundingBadge: 'Reader-supported',
    urls: ['https://publicdomainreview.org/rss.xml'],
  },
  {
    publication: 'Knowable Magazine',
    fundingBadge: 'Nonprofit Journal',
    urls: ['https://knowablemagazine.org/rss'],
  },
  {
    publication: 'Undark Magazine',
    fundingBadge: 'Foundation-funded',
    urls: ['https://undark.org/feed/'],
  },
  {
    publication: 'The Marshall Project',
    fundingBadge: 'Nonprofit',
    urls: ['https://www.themarshallproject.org/rss/recent.rss'],
  },
  {
    publication: 'Bellingcat',
    fundingBadge: 'Independent & Grant',
    urls: ['https://www.bellingcat.com/feed/'],
  },
  {
    publication: 'Rest of World',
    fundingBadge: 'Nonprofit',
    urls: ['https://restofworld.org/feed/'],
  },
  {
    publication: 'openDemocracy',
    fundingBadge: 'Reader & Grant',
    urls: ['https://www.opendemocracy.net/en/feed/'],
  },
];

const FEED_TIMEOUT_MS = 6000;
const OG_FALLBACK_TIMEOUT_MS = 3000;
const CACHE_TTL_MS = 20 * 60 * 1000; // 20 minutes
const MAX_ARTICLES_PER_FEED = 18;
const BROWSER_USER_AGENT =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';

interface CustomItem {
  title?: string;
  link?: string;
  id?: string;
  guid?: string;
  pubDate?: string;
  isoDate?: string;
  updated?: string;
  published?: string;
  'dc:date'?: string;
  content?: string;
  contentSnippet?: string;
  summary?: string;
  description?: string;
  'content:encoded'?: string;
  categories?: Array<string | { _?: string; $?: { term?: string } }>;
  enclosure?: { url?: string; type?: string; $?: { url?: string; type?: string } };
  mediaContent?: unknown;
  mediaThumbnail?: unknown;
  mediaGroup?: unknown;
  itunesImage?: unknown;
}

const parser = new Parser<Record<string, unknown>, CustomItem>({
  customFields: {
    item: [
      ['media:content', 'mediaContent', { keepArray: true }],
      ['media:thumbnail', 'mediaThumbnail', { keepArray: true }],
      ['media:group', 'mediaGroup'],
      ['itunes:image', 'itunesImage'],
      ['content:encoded', 'content:encoded'],
      ['dc:date', 'dc:date'],
    ],
  },
});

let cacheEntry: {
  data: ArticlesResponse;
  expiresAt: number;
} | null = null;

let inflightFetch: Promise<ArticlesResponse> | null = null;

const NAMED_ENTITIES: Record<string, string> = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
  nbsp: ' ',
  ndash: '–',
  mdash: '—',
  lsquo: '‘',
  rsquo: '’',
  ldquo: '“',
  rdquo: '”',
  hellip: '…',
  copy: '©',
  reg: '®',
  trade: '™',
  middot: '·',
  bull: '•',
  euro: '€',
  pound: '£',
};

function decodeHtmlEntities(input: string): string {
  return input
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex: string) => {
      const code = Number.parseInt(hex, 16);
      return Number.isNaN(code) ? '' : String.fromCodePoint(code);
    })
    .replace(/&#(\d+);/g, (_, dec: string) => {
      const code = Number.parseInt(dec, 10);
      return Number.isNaN(code) ? '' : String.fromCodePoint(code);
    })
    .replace(/&([a-zA-Z]+);/g, (full, name: string) => {
      return NAMED_ENTITIES[name.toLowerCase()] ?? full;
    });
}

function stripHtml(raw: string): string {
  if (!raw) return '';
  const withoutBlocks = raw
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<figure[\s\S]*?<\/figure>/gi, ' ')
    .replace(/<figcaption[\s\S]*?<\/figcaption>/gi, ' ')
    .replace(/<\/(p|div|br|li|h[1-6]|blockquote)>/gi, ' ')
    .replace(/<br\s*\/?>/gi, ' ');

  const stripped = withoutBlocks.replace(/<[^>]+>/g, ' ');
  const decoded = decodeHtmlEntities(stripped);
  return decoded
    .replace(/\s+/g, ' ')
    .replace(/\s+([.,!?;:])/g, '$1')
    .trim();
}

function truncateToSentences(text: string, maxChars: number, maxSentences: number): string {
  if (!text) return '';
  const cleaned = text.trim();
  if (cleaned.length <= maxChars) return cleaned;

  const sentenceMatches = cleaned.match(/[^.!?]+[.!?]+(?:\s|$)/g);
  if (sentenceMatches && sentenceMatches.length > 0) {
    let result = '';
    let count = 0;
    for (const sentence of sentenceMatches) {
      if (count >= maxSentences) break;
      if (result.length + sentence.length > maxChars && result.length > 80) break;
      result += sentence;
      count += 1;
    }
    const trimmed = result.trim();
    if (trimmed.length >= 60) {
      return trimmed.length <= maxChars ? trimmed : `${trimmed.slice(0, maxChars - 1).trimEnd()}…`;
    }
  }

  const sliced = cleaned.slice(0, maxChars);
  const lastSpace = sliced.lastIndexOf(' ');
  const cut = lastSpace > maxChars * 0.6 ? sliced.slice(0, lastSpace) : sliced;
  return `${cut.replace(/[.,;:!?-]+$/, '').trimEnd()}…`;
}

function isBadImageUrl(url: string): boolean {
  const lower = url.toLowerCase();
  if (!lower.startsWith('http://') && !lower.startsWith('https://')) return true;
  if (
    lower.includes('1x1') ||
    lower.includes('pixel') ||
    lower.includes('tracking') ||
    lower.includes('feedburner') ||
    lower.includes('doubleclick') ||
    lower.includes('scorecardresearch') ||
    lower.includes('gravatar.com') ||
    lower.includes('/smilies/') ||
    lower.endsWith('.svg') ||
    lower.includes('spacer.gif')
  ) {
    return true;
  }
  return false;
}

function normalizeImageUrl(raw: unknown, baseUrl?: string): string | null {
  if (typeof raw !== 'string') return null;
  let url = decodeHtmlEntities(raw.trim());
  if (!url) return null;
  if (url.startsWith('//')) {
    url = `https:${url}`;
  } else if (baseUrl && url.startsWith('/')) {
    try {
      url = new URL(url, baseUrl).toString();
    } catch {
      return null;
    }
  }
  if (url.includes('ichef.bbci.co.uk')) {
    url = url.replace(/\/(240|320)\//g, '/976/');
  }
  if (isBadImageUrl(url)) return null;
  return url;
}

function extractBestMediaEntry(entry: unknown): string | null {
  if (!entry) return null;
  if (Array.isArray(entry)) {
    let bestUrl: string | null = null;
    let bestWidth = -1;
    for (const item of entry) {
      const candidate = item as { $?: { url?: string; width?: string; medium?: string; type?: string }; url?: string };
      const rawUrl = candidate?.$?.url ?? candidate?.url;
      const url = normalizeImageUrl(rawUrl);
      if (!url) continue;

      const mediaType = candidate?.$?.type ?? '';
      const medium = candidate?.$?.medium ?? '';
      if (mediaType && !mediaType.startsWith('image/') && medium !== 'image') continue;

      const width = Number.parseInt(candidate?.$?.width ?? '0', 10) || 0;
      if (width > bestWidth || !bestUrl) {
        bestWidth = width;
        bestUrl = url;
      }
    }
    return bestUrl;
  }
  if (typeof entry === 'object') {
    const obj = entry as { $?: { url?: string; href?: string; type?: string }; url?: string; href?: string };
    const mediaType = obj?.$?.type ?? '';
    if (mediaType && !mediaType.startsWith('image/')) return null;
    return normalizeImageUrl(obj?.$?.url ?? obj?.$?.href ?? obj?.url ?? obj?.href);
  }
  return normalizeImageUrl(entry);
}

function asHtmlString(value: unknown): string {
  if (typeof value === 'string') return value;
  if (value && typeof value === 'object' && '_' in value) {
    const inner = (value as { _?: unknown })._;
    return typeof inner === 'string' ? inner : '';
  }
  return '';
}

function extractImageUrl(item: CustomItem): string | null {
  // 1. media:content
  const fromMediaContent = extractBestMediaEntry(item.mediaContent);
  if (fromMediaContent) return fromMediaContent;

  // 2. media:thumbnail
  const fromMediaThumb = extractBestMediaEntry(item.mediaThumbnail);
  if (fromMediaThumb) return fromMediaThumb;

  // 3. media:group nested media:content / media:thumbnail
  if (item.mediaGroup && typeof item.mediaGroup === 'object') {
    const group = item.mediaGroup as Record<string, unknown>;
    const fromGroupContent = extractBestMediaEntry(group['media:content']);
    if (fromGroupContent) return fromGroupContent;
    const fromGroupThumb = extractBestMediaEntry(group['media:thumbnail']);
    if (fromGroupThumb) return fromGroupThumb;
  }

  // 4. enclosure
  if (item.enclosure) {
    const encUrl = normalizeImageUrl(item.enclosure.url ?? item.enclosure.$?.url);
    const encType = item.enclosure.type ?? item.enclosure.$?.type ?? '';
    if (encUrl && (!encType || encType.startsWith('image/'))) {
      return encUrl;
    }
  }

  // 5. itunes:image
  const fromItunes = extractBestMediaEntry(item.itunesImage);
  if (fromItunes) return fromItunes;

  // 6. First valid <img> tag in HTML content fields (content, content:encoded, summary, description)
  const htmlFields = [
    asHtmlString(item.content),
    asHtmlString(item['content:encoded']),
    asHtmlString(item.summary),
    asHtmlString(item.description),
  ];

  for (const html of htmlFields) {
    if (!html) continue;
    const imgTagRegex = /<img\b[^>]*>/gi;
    let tagMatch: RegExpExecArray | null = imgTagRegex.exec(html);
    while (tagMatch) {
      const tag = tagMatch[0];
      const attrMatch =
        /\b(?:src|data-src|data-lazy-src|data-original)\s*=\s*(?:"([^"]+)"|'([^']+)'|([^\s>]+))/i.exec(
          tag
        );
      const rawSrc = attrMatch ? attrMatch[1] ?? attrMatch[2] ?? attrMatch[3] : null;
      const candidate = normalizeImageUrl(rawSrc);
      if (candidate) return candidate;
      tagMatch = imgTagRegex.exec(html);
    }
  }

  return null;
}

function extractMetaImageFromHtml(html: string, baseUrl: string): string | null {
  const headEnd = html.search(/<\/head>/i);
  const headHtml = headEnd !== -1 ? html.slice(0, headEnd + 7) : html.slice(0, 60000);

  const metaRegex = /<meta\b[^>]*>/gi;
  const targets = new Map<string, string>();
  let match: RegExpExecArray | null = metaRegex.exec(headHtml);

  while (match) {
    const tag = match[0];
    const keyMatch = /\b(?:property|name)\s*=\s*(?:"([^"]+)"|'([^']+)'|([^\s>]+))/i.exec(tag);
    const contentMatch = /\bcontent\s*=\s*(?:"([^"]+)"|'([^']+)'|([^\s>]+))/i.exec(tag);
    const key = (keyMatch?.[1] ?? keyMatch?.[2] ?? keyMatch?.[3] ?? '').toLowerCase();
    const content = contentMatch?.[1] ?? contentMatch?.[2] ?? contentMatch?.[3] ?? '';

    if (
      key &&
      content &&
      (key === 'og:image' ||
        key === 'og:image:secure_url' ||
        key === 'twitter:image' ||
        key === 'twitter:image:src')
    ) {
      if (!targets.has(key)) {
        targets.set(key, content);
      }
    }
    match = metaRegex.exec(headHtml);
  }

  const orderedKeys = ['og:image:secure_url', 'og:image', 'twitter:image', 'twitter:image:src'];
  for (const key of orderedKeys) {
    const raw = targets.get(key);
    if (!raw) continue;
    const normalized = normalizeImageUrl(raw, baseUrl);
    if (normalized) return normalized;
  }

  return null;
}

function countWords(text: string): number {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).length;
}

function formatReadingTime(wordCount: number): string {
  const minutes = Math.max(1, Math.round(wordCount / 225));
  return `${minutes} min read`;
}

function extractParagraphText(htmlFragment: string): string {
  const paragraphs: string[] = [];
  const pRegex = /<p\b[^>]*>([\s\S]*?)<\/p>/gi;
  let match: RegExpExecArray | null = pRegex.exec(htmlFragment);
  while (match) {
    const clean = stripHtml(match[1]);
    if (clean) paragraphs.push(clean);
    match = pRegex.exec(htmlFragment);
  }
  return paragraphs.join(' ');
}

function extractReadingTimeFromHtml(html: string): string | null {
  const cleanedHtml = html
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<nav[\s\S]*?<\/nav>/gi, ' ')
    .replace(/<footer[\s\S]*?<\/footer>/gi, ' ')
    .replace(/<noscript[\s\S]*?<\/noscript>/gi, ' ');

  let bestWordCount = 0;

  // Prefer <article> blocks if present
  const articleRegex = /<article\b[^>]*>([\s\S]*?)<\/article>/gi;
  let articleMatch: RegExpExecArray | null = articleRegex.exec(cleanedHtml);
  while (articleMatch) {
    const inner = articleMatch[1];
    const pText = extractParagraphText(inner);
    const candidateText = countWords(pText) >= 50 ? pText : stripHtml(inner);
    const words = countWords(candidateText);
    if (words > bestWordCount) {
      bestWordCount = words;
    }
    articleMatch = articleRegex.exec(cleanedHtml);
  }

  // Fallback to all <p> tags across the cleaned document
  if (bestWordCount < 100) {
    const allPText = extractParagraphText(cleanedHtml);
    const pWords = countWords(allPText);
    if (pWords > bestWordCount) {
      bestWordCount = pWords;
    }
  }

  if (bestWordCount < 100) {
    return null;
  }

  return formatReadingTime(bestWordCount);
}

function extractRssReadingTime(item: CustomItem): string | null {
  const encodedWords = countWords(stripHtml(asHtmlString(item['content:encoded'])));
  const contentWords = countWords(stripHtml(asHtmlString(item.content)));
  const maxWords = Math.max(encodedWords, contentWords);

  if (maxWords > 150) {
    return formatReadingTime(maxWords);
  }
  return null;
}

async function fetchArticlePageMetadata(
  articleUrl: string,
  needsImage: boolean,
  needsReadingTime: boolean
): Promise<{ imageUrl: string | null; readingTime: string | null }> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), OG_FALLBACK_TIMEOUT_MS);

  try {
    const response = await fetch(articleUrl, {
      signal: controller.signal,
      redirect: 'follow',
      headers: {
        'User-Agent': BROWSER_USER_AGENT,
        Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
        'Accept-Language': 'en-US,en;q=0.9',
      },
    });

    if (!response.ok) return { imageUrl: null, readingTime: null };
    const contentType = response.headers.get('content-type') ?? '';
    if (contentType && !contentType.includes('text/html') && !contentType.includes('xhtml')) {
      return { imageUrl: null, readingTime: null };
    }

    const html = await response.text();
    return {
      imageUrl: needsImage ? extractMetaImageFromHtml(html, articleUrl) : null,
      readingTime: needsReadingTime ? extractReadingTimeFromHtml(html) : null,
    };
  } catch {
    return { imageUrl: null, readingTime: null };
  } finally {
    clearTimeout(timeout);
  }
}

function extractTags(item: CustomItem): string[] {
  if (!Array.isArray(item.categories)) return [];
  const tags: string[] = [];
  for (const cat of item.categories) {
    if (typeof cat === 'string') {
      const clean = stripHtml(cat);
      if (clean) tags.push(clean);
    } else if (cat && typeof cat === 'object') {
      const val = cat._ ?? cat.$?.term ?? '';
      const clean = stripHtml(val);
      if (clean) tags.push(clean);
    }
  }
  return Array.from(new Set(tags)).slice(0, 8);
}

const CATEGORY_RULES: Array<{
  category: ArticleCategory;
  keywords: string[];
}> = [
  {
    category: 'Investigations & Justice',
    keywords: [
      'investigation',
      'investigations',
      'investigative',
      'justice',
      'police',
      'policing',
      'shooting',
      'shootings',
      'court',
      'courts',
      'supreme court',
      'prison',
      'prisons',
      'jail',
      'incarceration',
      'lawsuit',
      'lawsuits',
      'trial',
      'verdict',
      'conviction',
      'prosecutor',
      'prosecutors',
      'crime',
      'criminal',
      'corruption',
      'fraud',
      'whistleblower',
      'watchdog',
      'oversight',
      'detention',
      'sentencing',
      'parole',
      'attorney',
      'fbi',
      'forensic',
      'osint',
      'accountability',
      'abuse',
      'murder',
      'arrest',
      'arrested',
    ],
  },
  {
    category: 'Science & Climate',
    keywords: [
      'science',
      'scientific',
      'scientist',
      'scientists',
      'climate',
      'climate change',
      'global warming',
      'energy',
      'renewable',
      'solar',
      'wind power',
      'battery',
      'carbon',
      'emissions',
      'fossil',
      'nature',
      'wildlife',
      'species',
      'biodiversity',
      'ecology',
      'ecosystem',
      'ocean',
      'earth',
      'physics',
      'quantum',
      'biology',
      'biological',
      'genetics',
      'genome',
      'dna',
      'evolution',
      'space',
      'astronomy',
      'astrophysics',
      'planet',
      'galaxy',
      'universe',
      'nasa',
      'telescope',
      'math',
      'mathematics',
      'mathematical',
      'chemistry',
      'chemical',
      'geology',
      'glacier',
      'forest',
      'environment',
      'environmental',
      'laboratory',
      'researchers',
    ],
  },
  {
    category: 'Tech & Society',
    keywords: [
      'tech',
      'technology',
      'technological',
      'ai',
      'artificial intelligence',
      'machine learning',
      'llm',
      'chatbot',
      'algorithm',
      'algorithms',
      'online',
      'internet',
      'cyber',
      'cybersecurity',
      'hacker',
      'hackers',
      'ransomware',
      'digital',
      'software',
      'app',
      'apps',
      'smartphone',
      'social media',
      'platform',
      'platforms',
      'tiktok',
      'instagram',
      'youtube',
      'privacy',
      'surveillance',
      'data',
      'computing',
      'computer',
      'chip',
      'chips',
      'semiconductor',
      'robotics',
      'robot',
      'robots',
      'automation',
      'silicon valley',
      'disinformation',
      'misinformation',
      'crypto',
      'cryptocurrency',
      'gig worker',
    ],
  },
  {
    category: 'Health & Mind',
    keywords: [
      'health',
      'public health',
      'mental',
      'mental health',
      'brain',
      'neuroscience',
      'psychology',
      'psychological',
      'psychiatry',
      'medicine',
      'medical',
      'disease',
      'diseases',
      'cancer',
      'vaccine',
      'vaccines',
      'virus',
      'pandemic',
      'clinical',
      'therapy',
      'therapist',
      'depression',
      'anxiety',
      'stress',
      'trauma',
      'sleep',
      'nutrition',
      'diet',
      'hospital',
      'hospitals',
      'doctor',
      'doctors',
      'patient',
      'patients',
      'aging',
      'longevity',
      'memory',
      'cognition',
      'cognitive',
      'consciousness',
      'emotion',
      'emotions',
      'empathy',
      'grief',
      'wellbeing',
      'addiction',
      'mindfulness',
    ],
  },
  {
    category: 'Economy & Work',
    keywords: [
      'economy',
      'economic',
      'economics',
      'jobs',
      'job',
      'hiring',
      'layoff',
      'layoffs',
      'unemployment',
      'inflation',
      'recession',
      'market',
      'markets',
      'stock',
      'stocks',
      'labor',
      'labour',
      'worker',
      'workers',
      'workplace',
      'union',
      'unions',
      'strike',
      'wage',
      'wages',
      'salary',
      'housing',
      'rent',
      'mortgage',
      'trade',
      'tariff',
      'tariffs',
      'tax',
      'taxes',
      'debt',
      'budget',
      'deficit',
      'central bank',
      'federal reserve',
      'interest rate',
      'interest rates',
      'supply chain',
      'cost of living',
      'poverty',
      'inequality',
      'billionaire',
      'corporate',
      'business',
      'industry',
    ],
  },
  {
    category: 'Culture & Ideas',
    keywords: [
      'culture',
      'cultural',
      'ideas',
      'tv',
      'television',
      'film',
      'films',
      'cinema',
      'movie',
      'movies',
      'art',
      'arts',
      'artist',
      'artists',
      'painting',
      'sculpture',
      'museum',
      'museums',
      'philosophy',
      'philosophical',
      'philosopher',
      'history',
      'historical',
      'archive',
      'archives',
      'essay',
      'essays',
      'literature',
      'literary',
      'book',
      'books',
      'novel',
      'novelist',
      'fiction',
      'poetry',
      'poet',
      'music',
      'album',
      'theater',
      'theatre',
      'architecture',
      'religion',
      'theology',
      'myth',
      'mythology',
      'medieval',
      'renaissance',
      'antiquity',
      'ethics',
      'ethical',
      'moral',
      'aesthetic',
      'aesthetics',
      'memoir',
      'biography',
      'language',
      'linguistics',
      'creativity',
    ],
  },
  {
    category: 'World & Politics',
    keywords: [
      'world',
      'politics',
      'political',
      'war',
      'wars',
      'conflict',
      'protest',
      'protests',
      'diplomacy',
      'diplomatic',
      'election',
      'elections',
      'vote',
      'voters',
      'government',
      'parliament',
      'congress',
      'senate',
      'president',
      'prime minister',
      'minister',
      'military',
      'troops',
      'ceasefire',
      'sanctions',
      'geopolitics',
      'immigration',
      'border',
      'refugee',
      'refugees',
      'human rights',
      'democracy',
      'authoritarian',
      'legislation',
      'policy',
      'treaty',
      'nato',
      'united nations',
    ],
  },
];

function buildWordRegex(keywords: string[]): RegExp {
  const escaped = keywords.map((kw) => kw.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  return new RegExp(`\\b(?:${escaped.join('|')})\\b`, 'gi');
}

const COMPILED_CATEGORY_RULES = CATEGORY_RULES.map((rule) => ({
  category: rule.category,
  regex: buildWordRegex(rule.keywords),
}));

function countMatches(text: string, regex: RegExp): number {
  if (!text) return 0;
  regex.lastIndex = 0;
  const matches = text.match(regex);
  return matches ? matches.length : 0;
}

export function classifyArticle(
  title: string,
  excerpt: string,
  tags: string[],
  feedUrl?: string
): ArticleCategory {
  const tagText = tags.join(' ');
  const scienceHint = feedUrl && feedUrl.includes('/science/rss') ? 4 : 0;

  let bestCategory: ArticleCategory = 'World & Politics';
  let bestScore = 0;

  for (const rule of COMPILED_CATEGORY_RULES) {
    let score =
      countMatches(tagText, rule.regex) * 4 +
      countMatches(title, rule.regex) * 3 +
      countMatches(excerpt, rule.regex) * 1.5;

    if (rule.category === 'Science & Climate') {
      score += scienceHint;
    }

    if (score > bestScore) {
      bestScore = score;
      bestCategory = rule.category;
    }
  }

  return bestCategory;
}

function parseDateSafe(item: CustomItem): string {
  const candidates = [item.isoDate, item.pubDate, item.published, item.updated, item['dc:date']];
  for (const c of candidates) {
    if (!c) continue;
    const timestamp = Date.parse(c);
    if (!Number.isNaN(timestamp)) {
      return new Date(timestamp).toISOString();
    }
  }
  return new Date(0).toISOString();
}

function buildArticleId(url: string, title: string, publication: string): string {
  return crypto
    .createHash('sha1')
    .update(`${publication}::${url || title}`)
    .digest('hex')
    .slice(0, 16);
}

async function fetchFeedUrl(
  source: FeedSource,
  url: string
): Promise<{ publication: string; articles: Article[] }> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), FEED_TIMEOUT_MS);

  try {
    const response = await fetch(url, {
      signal: controller.signal,
      headers: {
        'User-Agent': 'OpenRead/1.0 (+https://openread.org; curated-reader)',
        Accept: 'application/rss+xml, application/atom+xml, application/xml, text/xml;q=0.9, */*;q=0.8',
      },
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status} from ${url}`);
    }

    const xml = await response.text();
    const feed = await parser.parseString(xml);
    const items = (feed.items ?? []).slice(0, MAX_ARTICLES_PER_FEED);

    const articles: Article[] = [];
    for (const item of items) {
      const title = stripHtml(item.title ?? '');
      const articleUrl = (item.link ?? item.guid ?? '').trim();
      if (!title || !articleUrl || !articleUrl.startsWith('http')) continue;

      const rawBody =
        item.contentSnippet ||
        item.summary ||
        item.description ||
        item['content:encoded'] ||
        item.content ||
        '';

      const cleanBody = stripHtml(rawBody);
      const excerpt = truncateToSentences(cleanBody, 230, 3);
      const longExcerpt = truncateToSentences(cleanBody, 820, 6);
      const tags = extractTags(item);
      const category = classifyArticle(title, cleanBody, tags, url);
      const publishedAt = parseDateSafe(item);
      const imageUrl = extractImageUrl(item);
      const readingTime = extractRssReadingTime(item);

      articles.push({
        id: buildArticleId(articleUrl, title, source.publication),
        title,
        excerpt: excerpt || `Read the full piece on ${source.publication}.`,
        longExcerpt: longExcerpt || excerpt || `Read the full piece directly on ${source.publication}.`,
        publishedAt,
        url: articleUrl,
        publication: source.publication,
        fundingBadge: source.fundingBadge,
        imageUrl,
        readingTime,
        category,
        tags,
      });
    }

    return { publication: source.publication, articles };
  } finally {
    clearTimeout(timeout);
  }
}

export async function getAggregatedArticles(forceRefresh = false): Promise<ArticlesResponse> {
  const now = Date.now();
  if (!forceRefresh && cacheEntry && cacheEntry.expiresAt > now) {
    return {
      ...cacheEntry.data,
      cached: true,
    };
  }

  if (!forceRefresh && inflightFetch) {
    return inflightFetch;
  }

  inflightFetch = (async () => {
    const tasks: Array<Promise<{ publication: string; articles: Article[] }>> = [];
    for (const source of PUBLICATIONS) {
      for (const url of source.urls) {
        tasks.push(fetchFeedUrl(source, url));
      }
    }

    const results = await Promise.allSettled(tasks);
    const dedupMap = new Map<string, Article>();
    const activePublications = new Set<string>();
    const publicationCounts = new Map<string, number>();

    for (const source of PUBLICATIONS) {
      publicationCounts.set(source.publication, 0);
    }

    for (const result of results) {
      if (result.status === 'fulfilled') {
        if (result.value.articles.length > 0) {
          activePublications.add(result.value.publication);
        }
        for (const article of result.value.articles) {
          const normalizedKey = article.url.split('?')[0].replace(/\/$/, '').toLowerCase();
          if (!dedupMap.has(normalizedKey)) {
            dedupMap.set(normalizedKey, article);
            publicationCounts.set(
              article.publication,
              (publicationCounts.get(article.publication) ?? 0) + 1
            );
          }
        }
      } else {
        console.warn('[OpenRead RSS]', result.reason instanceof Error ? result.reason.message : result.reason);
      }
    }

    const articles = Array.from(dedupMap.values()).sort((a, b) => {
      return Date.parse(b.publishedAt) - Date.parse(a.publishedAt);
    });

    // Fetch og:image and full-article reading time fallbacks in parallel during cached refresh
    const articlesToEnrich = articles.filter(
      (article) => !article.imageUrl || !article.readingTime
    );
    if (articlesToEnrich.length > 0) {
      const CONCURRENCY = 25;
      let cursor = 0;
      const workers = Array.from(
        { length: Math.min(CONCURRENCY, articlesToEnrich.length) },
        async () => {
          while (cursor < articlesToEnrich.length) {
            const index = cursor++;
            const article = articlesToEnrich[index];
            const needsImage = !article.imageUrl;
            const needsReadingTime = !article.readingTime;
            const meta = await fetchArticlePageMetadata(article.url, needsImage, needsReadingTime);
            if (needsImage && meta.imageUrl) {
              article.imageUrl = meta.imageUrl;
            }
            if (needsReadingTime && meta.readingTime) {
              article.readingTime = meta.readingTime;
            }
          }
        }
      );
      await Promise.allSettled(workers);
    }

    const publications: PublicationSummary[] = PUBLICATIONS.map((source) => ({
      name: source.publication,
      fundingBadge: source.fundingBadge,
      count: publicationCounts.get(source.publication) ?? 0,
    }));

    const payload: ArticlesResponse = {
      articles,
      publications,
      fetchedAt: new Date().toISOString(),
      cached: false,
      totalSources: PUBLICATIONS.length,
      activeSources: activePublications.size,
    };

    if (articles.length > 0) {
      cacheEntry = {
        data: payload,
        expiresAt: Date.now() + CACHE_TTL_MS,
      };
    }

    return payload;
  })();

  try {
    return await inflightFetch;
  } finally {
    inflightFetch = null;
  }
}
