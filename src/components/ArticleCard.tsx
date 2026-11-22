import { useState } from 'react';
import { Bookmark } from 'lucide-react';
import type { Article, TextSize } from '../types/article.ts';

interface ArticleCardProps {
  article: Article;
  isSaved: boolean;
  onToggleSave: (id: string) => void;
  onSelect: (article: Article) => void;
  textSize: TextSize;
}

function formatCardDate(isoString: string): string {
  const timestamp = Date.parse(isoString);
  if (Number.isNaN(timestamp) || timestamp === 0) return 'Recent';
  const date = new Date(timestamp);
  const diffMs = Date.now() - timestamp;
  const diffHours = Math.floor(diffMs / (1000 * 60 * 60));

  if (diffHours >= 0 && diffHours < 1) return 'Just now';
  if (diffHours >= 1 && diffHours < 24) return `${diffHours}h ago`;

  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
  });
}

function getHeadlineClass(size: TextSize): string {
  switch (size) {
    case 'lg':
      return 'text-[1.4rem] leading-[1.3]';
    case 'md':
      return 'text-[1.22rem] leading-[1.34]';
    default:
      return 'text-[1.1rem] leading-[1.36]';
  }
}

function getExcerptClass(size: TextSize): string {
  switch (size) {
    case 'lg':
      return 'text-[1.1rem] leading-[1.62]';
    case 'md':
      return 'text-[1rem] leading-[1.6]';
    default:
      return 'text-[0.92rem] leading-[1.58]';
  }
}

export function EarthyFallbackCover({
  publication,
  category,
  className = '',
}: {
  publication: string;
  category: string;
  className?: string;
}) {
  return (
    <div
      className={`relative flex h-full w-full flex-col justify-between overflow-hidden bg-gradient-to-br from-[#EAE1D2] via-[#E2D6C3] to-[#D6C7B0] p-5 dark:from-[#2A221C] dark:via-[#231C17] dark:to-[#1B1511] ${className}`}
    >
      <svg
        aria-hidden="true"
        className="pointer-events-none absolute -right-8 -bottom-8 h-40 w-40 text-[#9E5E12]/12 dark:text-[#DFA24E]/10"
        viewBox="0 0 160 160"
        fill="none"
      >
        <circle cx="80" cy="80" r="64" stroke="currentColor" strokeWidth="1.5" />
        <circle cx="80" cy="80" r="44" stroke="currentColor" strokeWidth="1.5" />
        <path d="M16 80H144M80 16V144" stroke="currentColor" strokeWidth="1" />
      </svg>
      <span className="relative z-10 text-[11px] font-semibold tracking-wider uppercase text-[#6A5E53] dark:text-[#A89E8F]">
        {category}
      </span>
      <span className="relative z-10 font-serif text-2xl font-semibold tracking-tight text-[#1E1814]/80 dark:text-[#F2ECE1]/85">
        {publication}
      </span>
    </div>
  );
}

export function ArticleCard({
  article,
  isSaved,
  onToggleSave,
  onSelect,
  textSize,
}: ArticleCardProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const showImage = Boolean(article.imageUrl) && !imgFailed;

  return (
    <article className="group relative flex flex-col overflow-hidden rounded-xl border border-[#DED5C6] bg-[#FCF9F2] transition-colors duration-200 hover:border-[#9E5E12]/60 dark:border-[#362D26] dark:bg-[#221C18] dark:hover:border-[#DFA24E]/55">
      {/* Thumbnail or Earthy Fallback */}
      <div className="aspect-[16/10] w-full shrink-0 overflow-hidden border-b border-[#DED5C6]/70 bg-[#EFE8DC] dark:border-[#362D26] dark:bg-[#1B1613]">
        {showImage ? (
          <img
            src={article.imageUrl!}
            alt={article.title}
            loading="lazy"
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="h-full w-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.02]"
          />
        ) : (
          <EarthyFallbackCover publication={article.publication} category={article.category} />
        )}
      </div>

      {/* Card Content */}
      <div className="flex flex-1 flex-col p-5">
        {/* Category Kicker + Bookmark Button */}
        <div className="mb-2.5 flex items-start justify-between gap-2">
          <span className="pt-0.5 text-[11px] font-semibold tracking-wider uppercase text-[#9E5E12] dark:text-[#DFA24E]">
            {article.category}
          </span>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onToggleSave(article.id);
            }}
            aria-label={isSaved ? `Remove ${article.title} from saved` : `Save ${article.title}`}
            aria-pressed={isSaved}
            className={`relative z-10 -mt-1.5 -mr-2 inline-flex min-h-[40px] min-w-[40px] shrink-0 cursor-pointer items-center justify-center rounded-lg transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#9E5E12] dark:focus-visible:outline-[#DFA24E] ${
              isSaved
                ? 'text-[#9E5E12] dark:text-[#DFA24E]'
                : 'text-[#6A5E53] hover:text-[#1E1814] dark:text-[#A89E8F] dark:hover:text-[#F2ECE1]'
            }`}
          >
            <Bookmark className={`h-[18px] w-[18px] ${isSaved ? 'fill-current' : ''}`} aria-hidden="true" />
          </button>
        </div>

        {/* Stretched interactive headline button covering card surface */}
        <h2 className={`font-serif font-semibold tracking-tight text-[#1E1814] dark:text-[#F2ECE1] ${getHeadlineClass(textSize)}`}>
          <button
            type="button"
            onClick={() => onSelect(article)}
            className="cursor-pointer text-left transition-colors duration-150 after:absolute after:inset-0 after:content-[''] group-hover:text-[#9E5E12] focus-visible:outline-none dark:group-hover:text-[#DFA24E]"
          >
            {article.title}
          </button>
        </h2>

        {/* Clean Excerpt */}
        <p
          className={`mt-2.5 flex-1 line-clamp-3 text-[#4D433B] dark:text-[#C7BEB0] ${getExcerptClass(textSize)}`}
        >
          {article.excerpt}
        </p>

        {/* Unboxed Metadata Footer */}
        <div className="mt-4 flex items-center justify-between gap-3 border-t border-[#DED5C6]/80 pt-3.5 text-xs dark:border-[#362D26]">
          <div className="min-w-0 truncate">
            <span className="font-semibold text-[#1E1814] dark:text-[#F2ECE1]">
              {article.publication}
            </span>
            <span aria-hidden="true" className="mx-1.5 text-[#6A5E53] dark:text-[#8C8275]">
              ·
            </span>
            <span className="text-[#6A5E53] dark:text-[#A89E8F]">{article.fundingBadge}</span>
          </div>

          <div className="flex shrink-0 items-center gap-1.5 font-medium tabular-nums text-[#6A5E53] dark:text-[#A89E8F]">
            <time dateTime={article.publishedAt}>{formatCardDate(article.publishedAt)}</time>
            {article.readingTime && (
              <>
                <span aria-hidden="true">•</span>
                <span>{article.readingTime}</span>
              </>
            )}
          </div>
        </div>
      </div>
    </article>
  );
}
