import { useCallback, useEffect, useMemo, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { ArticleCard } from './components/ArticleCard.tsx';
import { ArticleModal } from './components/ArticleModal.tsx';
import { FilterBar, type CategoryFilter } from './components/FilterBar.tsx';
import { Header } from './components/Header.tsx';
import type { Article, ArticlesResponse, PublicationSummary, TextSize } from './types/article.ts';

const THEME_STORAGE_KEY = 'openread_theme';
const TEXT_SIZE_STORAGE_KEY = 'openread_text_size';
const SAVED_STORAGE_KEY = 'openread_saved_articles';
const PAGE_SIZE = 36;

function readInitialTheme(): 'dark' | 'light' {
  try {
    const stored = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (stored === 'light' || stored === 'dark') return stored;
  } catch {
    // Ignore storage read errors
  }
  return 'dark';
}

function readInitialTextSize(): TextSize {
  try {
    const stored = window.localStorage.getItem(TEXT_SIZE_STORAGE_KEY);
    if (stored === 'sm' || stored === 'md' || stored === 'lg') return stored;
  } catch {
    // Ignore storage read errors
  }
  return 'sm';
}

function readInitialSaved(): Record<string, Article> {
  try {
    const raw = window.localStorage.getItem(SAVED_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      return parsed as Record<string, Article>;
    }
  } catch {
    // Ignore corrupted storage
  }
  return {};
}

function LoadingSkeletonGrid() {
  return (
    <div
      aria-label="Loading articles"
      className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3"
    >
      {Array.from({ length: 6 }).map((_, index) => (
        <div
          key={index}
          className="flex flex-col overflow-hidden rounded-xl border border-[#DED5C6] bg-[#FCF9F2] dark:border-[#362D26] dark:bg-[#221C18]"
        >
          <div className="aspect-[16/10] w-full animate-pulse bg-[#EAE1D2] dark:bg-[#2E2620]" />
          <div className="space-y-3 p-5">
            <div className="h-3 w-28 animate-pulse rounded bg-[#EAE1D2] dark:bg-[#2E2620]" />
            <div className="h-5 w-full animate-pulse rounded bg-[#EAE1D2] dark:bg-[#2E2620]" />
            <div className="h-5 w-4/5 animate-pulse rounded bg-[#EAE1D2] dark:bg-[#2E2620]" />
            <div className="space-y-2 pt-2">
              <div className="h-3.5 w-full animate-pulse rounded bg-[#EAE1D2] dark:bg-[#2E2620]" />
              <div className="h-3.5 w-11/12 animate-pulse rounded bg-[#EAE1D2] dark:bg-[#2E2620]" />
            </div>
            <div className="mt-4 flex justify-between border-t border-[#DED5C6]/70 pt-3.5 dark:border-[#362D26]">
              <div className="h-3 w-32 animate-pulse rounded bg-[#EAE1D2] dark:bg-[#2E2620]" />
              <div className="h-3 w-14 animate-pulse rounded bg-[#EAE1D2] dark:bg-[#2E2620]" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

export default function App() {
  const [theme, setTheme] = useState<'dark' | 'light'>(readInitialTheme);
  const [textSize, setTextSize] = useState<TextSize>(readInitialTextSize);
  const [savedArticles, setSavedArticles] = useState<Record<string, Article>>(readInitialSaved);

  const [articles, setArticles] = useState<Article[]>([]);
  const [publications, setPublications] = useState<PublicationSummary[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<CategoryFilter>('All');
  const [selectedPublication, setSelectedPublication] = useState<string>('ALL');
  const [showSavedOnly, setShowSavedOnly] = useState(false);
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [activeArticle, setActiveArticle] = useState<Article | null>(null);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // Ignore storage errors
    }
  }, [theme]);

  useEffect(() => {
    try {
      window.localStorage.setItem(TEXT_SIZE_STORAGE_KEY, textSize);
    } catch {
      // Ignore storage errors
    }
  }, [textSize]);

  useEffect(() => {
    try {
      window.localStorage.setItem(SAVED_STORAGE_KEY, JSON.stringify(savedArticles));
    } catch {
      // Ignore storage errors
    }
  }, [savedArticles]);

  const fetchArticles = useCallback(async (forceRefresh = false) => {
    setLoading(true);
    setError(null);
    try {
      const endpoint = forceRefresh ? '/api/articles?refresh=true' : '/api/articles';
      const response = await fetch(endpoint);
      if (!response.ok) {
        throw new Error(`Request failed (${response.status})`);
      }
      const data = (await response.json()) as ArticlesResponse;
      setArticles(data.articles);
      setPublications(data.publications);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to load articles right now. Please try again.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchArticles();
  }, [fetchArticles]);

  useEffect(() => {
    setVisibleCount(PAGE_SIZE);
  }, [searchQuery, selectedCategory, selectedPublication, showSavedOnly]);

  const handleToggleTheme = () => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  };

  const handleToggleSave = (articleId: string) => {
    setSavedArticles((prev) => {
      const next = { ...prev };
      if (next[articleId]) {
        delete next[articleId];
      } else {
        const found =
          articles.find((item) => item.id === articleId) ??
          (activeArticle?.id === articleId ? activeArticle : undefined);
        if (found) {
          next[articleId] = found;
        }
      }
      return next;
    });
  };

  const savedIds = useMemo(() => new Set(Object.keys(savedArticles)), [savedArticles]);

  const filteredArticles = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    // When Saved filter is active, include saved articles even if they aged out of live feed
    const sourcePool: Article[] = showSavedOnly
      ? (() => {
          const byId = new Map<string, Article>();
          for (const item of articles) {
            if (savedIds.has(item.id)) byId.set(item.id, item);
          }
          for (const [id, item] of Object.entries(savedArticles)) {
            if (!byId.has(id)) byId.set(id, item);
          }
          return Array.from(byId.values()).sort(
            (a, b) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt)
          );
        })()
      : articles;

    return sourcePool.filter((article) => {
      if (selectedCategory !== 'All' && article.category !== selectedCategory) {
        return false;
      }
      if (selectedPublication !== 'ALL' && article.publication !== selectedPublication) {
        return false;
      }
      if (query) {
        const haystack = `${article.title} ${article.excerpt} ${article.publication} ${article.category}`.toLowerCase();
        if (!haystack.includes(query)) {
          return false;
        }
      }
      return true;
    });
  }, [articles, savedArticles, savedIds, searchQuery, selectedCategory, selectedPublication, showSavedOnly]);

  const visibleArticles = useMemo(
    () => filteredArticles.slice(0, visibleCount),
    [filteredArticles, visibleCount]
  );

  const hasMore = visibleArticles.length < filteredArticles.length;

  const resetFilters = () => {
    setSearchQuery('');
    setSelectedCategory('All');
    setSelectedPublication('ALL');
    setShowSavedOnly(false);
  };

  return (
    <div className="min-h-screen bg-[#F6F1E7] text-[#1E1814] transition-colors duration-200 dark:bg-[#171310] dark:text-[#F2ECE1]">
      <Header
        theme={theme}
        onToggleTheme={handleToggleTheme}
        textSize={textSize}
        onChangeTextSize={setTextSize}
      />

      <main className="mx-auto max-w-[1360px] px-4 pt-6 pb-16 sm:px-6 lg:px-8">
        {/* Editorial Intro */}
        <div className="mb-6 max-w-3xl">
          <h1 className="font-serif text-2xl font-semibold tracking-tight text-[#1E1814] sm:text-3xl dark:text-[#F2ECE1]">
            Curated journalism, science, and essays — open to everyone.
          </h1>
          <p className="mt-1.5 text-sm leading-relaxed text-[#4D433B] sm:text-base dark:text-[#C7BEB0]">
            Fresh dispatches from 19 independent, nonprofit, and public-interest publications without paywalls.
          </p>
        </div>

        {/* Search & Multi-Line Wrapping Filters */}
        <FilterBar
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          selectedCategory={selectedCategory}
          onCategoryChange={setSelectedCategory}
          selectedPublication={selectedPublication}
          onPublicationChange={setSelectedPublication}
          publications={publications}
          showSavedOnly={showSavedOnly}
          onToggleSavedOnly={() => setShowSavedOnly((prev) => !prev)}
          savedCount={savedIds.size}
          filteredCount={filteredArticles.length}
        />

        {/* Feed States */}
        <div className="mt-6">
          {loading ? (
            <LoadingSkeletonGrid />
          ) : error ? (
            <div className="rounded-xl border border-[#DED5C6] bg-[#FCF9F2] p-8 text-center dark:border-[#362D26] dark:bg-[#221C18]">
              <h2 className="font-serif text-xl font-semibold text-[#1E1814] dark:text-[#F2ECE1]">
                Could not reach publication feeds
              </h2>
              <p className="mx-auto mt-2 max-w-md text-sm text-[#4D433B] dark:text-[#C7BEB0]">
                {error}
              </p>
              <button
                type="button"
                onClick={() => void fetchArticles(true)}
                className="mt-5 inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-lg bg-[#9E5E12] px-5 py-2.5 text-sm font-semibold text-[#FCF9F2] transition-colors hover:bg-[#864F0E] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#9E5E12] dark:bg-[#DFA24E] dark:text-[#171310] dark:hover:bg-[#E7B166] dark:focus-visible:outline-[#DFA24E]"
              >
                <RefreshCw className="h-4 w-4" aria-hidden="true" />
                <span>Try again</span>
              </button>
            </div>
          ) : filteredArticles.length === 0 ? (
            <div className="rounded-xl border border-[#DED5C6] bg-[#FCF9F2] p-10 text-center dark:border-[#362D26] dark:bg-[#221C18]">
              <h2 className="font-serif text-xl font-semibold text-[#1E1814] dark:text-[#F2ECE1]">
                {showSavedOnly && savedIds.size === 0
                  ? 'No saved articles yet'
                  : 'No matching articles found'}
              </h2>
              <p className="mx-auto mt-2 max-w-md text-sm text-[#4D433B] dark:text-[#C7BEB0]">
                {showSavedOnly && savedIds.size === 0
                  ? 'Bookmark any story using the bookmark icon on a card to keep it in your reading list.'
                  : 'Try adjusting your search terms, category filter, or source selection.'}
              </p>
              <button
                type="button"
                onClick={resetFilters}
                className="mt-5 inline-flex min-h-[42px] cursor-pointer items-center rounded-lg border border-[#DED5C6] bg-[#EFE8DC] px-4 py-2 text-sm font-semibold text-[#1E1814] transition-colors hover:border-[#9E5E12]/60 dark:border-[#362D26] dark:bg-[#2A221C] dark:text-[#F2ECE1] dark:hover:border-[#DFA24E]/60"
              >
                Reset filters
              </button>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
                {visibleArticles.map((article) => (
                  <ArticleCard
                    key={article.id}
                    article={article}
                    isSaved={savedIds.has(article.id)}
                    onToggleSave={handleToggleSave}
                    onSelect={setActiveArticle}
                    textSize={textSize}
                  />
                ))}
              </div>

              {hasMore && (
                <div className="mt-10 flex justify-center">
                  <button
                    type="button"
                    onClick={() => setVisibleCount((prev) => prev + PAGE_SIZE)}
                    className="min-h-[44px] cursor-pointer rounded-xl border border-[#DED5C6] bg-[#FCF9F2] px-6 py-2.5 text-sm font-semibold text-[#1E1814] transition-colors hover:border-[#9E5E12] hover:text-[#9E5E12] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#9E5E12] dark:border-[#362D26] dark:bg-[#221C18] dark:text-[#F2ECE1] dark:hover:border-[#DFA24E] dark:hover:text-[#DFA24E] dark:focus-visible:outline-[#DFA24E]"
                  >
                    Load more articles ({filteredArticles.length - visibleArticles.length} remaining)
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </main>

      <footer className="border-t border-[#DED5C6] py-8 dark:border-[#362D26]">
        <div className="mx-auto flex max-w-[1360px] flex-col items-start justify-between gap-3 px-4 text-xs text-[#6A5E53] sm:flex-row sm:items-center sm:px-6 lg:px-8 dark:text-[#A89E8F]">
          <p>
            OpenRead aggregates public RSS &amp; Atom feeds from 19 open-access publications. All articles open directly at their original source.
          </p>
          <button
            type="button"
            onClick={() => void fetchArticles(true)}
            className="inline-flex min-h-[36px] shrink-0 cursor-pointer items-center gap-1.5 font-semibold text-[#9E5E12] hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#9E5E12] dark:text-[#DFA24E] dark:focus-visible:outline-[#DFA24E]"
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Refresh feeds</span>
          </button>
        </div>
      </footer>

      <ArticleModal
        article={activeArticle}
        isSaved={activeArticle ? savedIds.has(activeArticle.id) : false}
        onToggleSave={handleToggleSave}
        onClose={() => setActiveArticle(null)}
        textSize={textSize}
      />
    </div>
  );
}
