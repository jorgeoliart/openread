export type ArticleCategory =
  | 'World & Politics'
  | 'Investigations & Justice'
  | 'Science & Climate'
  | 'Tech & Society'
  | 'Health & Mind'
  | 'Economy & Work'
  | 'Culture & Ideas';

export type TextSize = 'sm' | 'md' | 'lg';

export interface Article {
  id: string;
  title: string;
  excerpt: string;
  longExcerpt: string;
  publishedAt: string;
  url: string;
  publication: string;
  fundingBadge: string;
  imageUrl: string | null;
  readingTime: string | null;
  category: ArticleCategory;
  tags: string[];
}

export interface PublicationSummary {
  name: string;
  fundingBadge: string;
  count: number;
}

export interface ArticlesResponse {
  articles: Article[];
  publications: PublicationSummary[];
  fetchedAt: string;
  cached: boolean;
  totalSources: number;
  activeSources: number;
}
