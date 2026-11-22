import { Bookmark, ChevronDown, Search, X } from 'lucide-react';
import type { ArticleCategory, PublicationSummary } from '../types/article.ts';

export type CategoryFilter = 'All' | ArticleCategory;

const CATEGORIES: CategoryFilter[] = [
  'All',
  'World & Politics',
  'Investigations & Justice',
  'Science & Climate',
  'Tech & Society',
  'Health & Mind',
  'Economy & Work',
  'Culture & Ideas',
];

interface FilterBarProps {
  searchQuery: string;
  onSearchChange: (q: string) => void;
  selectedCategory: CategoryFilter;
  onCategoryChange: (cat: CategoryFilter) => void;
  selectedPublication: string;
  onPublicationChange: (pub: string) => void;
  publications: PublicationSummary[];
  showSavedOnly: boolean;
  onToggleSavedOnly: () => void;
  savedCount: number;
  filteredCount: number;
}

export function FilterBar({
  searchQuery,
  onSearchChange,
  selectedCategory,
  onCategoryChange,
  selectedPublication,
  onPublicationChange,
  publications,
  showSavedOnly,
  onToggleSavedOnly,
  savedCount,
  filteredCount,
}: FilterBarProps) {
  return (
    <section aria-label="Search and filter articles" className="space-y-4">
      {/* Search Bar */}
      <div className="relative">
        <Search
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 left-4 h-[18px] w-[18px] -translate-y-1/2 text-[#6A5E53] dark:text-[#A89E8F]"
        />
        <input
          type="search"
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder="Search headlines, topics, or publications..."
          aria-label="Search articles"
          className="min-h-[46px] w-full rounded-xl border border-[#DED5C6] bg-[#FCF9F2] py-2.5 pr-11 pl-11 text-base text-[#1E1814] placeholder:text-[#6A5E53] transition-colors duration-150 focus:border-[#9E5E12] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#9E5E12]/30 dark:border-[#362D26] dark:bg-[#221C18] dark:text-[#F2ECE1] dark:placeholder:text-[#A89E8F] dark:focus:border-[#DFA24E] dark:focus-visible:ring-[#DFA24E]/30"
        />
        {searchQuery && (
          <button
            type="button"
            onClick={() => onSearchChange('')}
            aria-label="Clear search"
            className="absolute top-1/2 right-2 inline-flex min-h-[36px] min-w-[36px] -translate-y-1/2 cursor-pointer items-center justify-center rounded-lg text-[#6A5E53] hover:text-[#1E1814] focus-visible:outline-2 focus-visible:outline-[#9E5E12] dark:text-[#A89E8F] dark:hover:text-[#F2ECE1] dark:focus-visible:outline-[#DFA24E]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        )}
      </div>

      {/* Category Filter Pills (wraps cleanly on multiple lines, zero horizontal scrollbar) */}
      <div className="flex flex-wrap gap-2" role="group" aria-label="Filter by category">
        {CATEGORIES.map((category) => {
          const isActive = selectedCategory === category;
          return (
            <button
              key={category}
              type="button"
              onClick={() => onCategoryChange(category)}
              aria-pressed={isActive}
              className={`min-h-[40px] cursor-pointer rounded-lg px-3.5 py-2 text-left text-xs font-semibold leading-snug transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#9E5E12] sm:text-sm dark:focus-visible:outline-[#DFA24E] ${
                isActive
                  ? 'bg-[#9E5E12] text-[#FCF9F2] dark:bg-[#DFA24E] dark:text-[#171310]'
                  : 'border border-[#DED5C6] bg-[#FCF9F2] text-[#4D433B] hover:border-[#9E5E12]/60 hover:text-[#1E1814] dark:border-[#362D26] dark:bg-[#221C18] dark:text-[#C7BEB0] dark:hover:border-[#DFA24E]/60 dark:hover:text-[#F2ECE1]'
              }`}
            >
              {category}
            </button>
          );
        })}
      </div>

      {/* Secondary Controls: Source Dropdown + Saved Filter + Count */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#DED5C6] pb-4 dark:border-[#362D26]">
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative">
            <select
              value={selectedPublication}
              onChange={(e) => onPublicationChange(e.target.value)}
              aria-label="Filter by publication"
              className="min-h-[42px] cursor-pointer appearance-none rounded-lg border border-[#DED5C6] bg-[#FCF9F2] py-2 pr-9 pl-3.5 text-sm font-medium text-[#1E1814] transition-colors duration-150 hover:border-[#9E5E12]/60 focus:border-[#9E5E12] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#9E5E12]/30 dark:border-[#362D26] dark:bg-[#221C18] dark:text-[#F2ECE1] dark:hover:border-[#DFA24E]/60 dark:focus:border-[#DFA24E] dark:focus-visible:ring-[#DFA24E]/30"
            >
              <option value="ALL">All Sources (19 publications)</option>
              {publications.map((pub) => (
                <option key={pub.name} value={pub.name}>
                  {pub.name} ({pub.count})
                </option>
              ))}
            </select>
            <ChevronDown
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 right-3 h-4 w-4 -translate-y-1/2 text-[#6A5E53] dark:text-[#A89E8F]"
            />
          </div>

          <button
            type="button"
            onClick={onToggleSavedOnly}
            aria-pressed={showSavedOnly}
            className={`inline-flex min-h-[42px] cursor-pointer items-center gap-2 whitespace-nowrap rounded-lg px-3.5 py-2 text-sm font-semibold transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#9E5E12] dark:focus-visible:outline-[#DFA24E] ${
              showSavedOnly
                ? 'bg-[#9E5E12] text-[#FCF9F2] dark:bg-[#DFA24E] dark:text-[#171310]'
                : 'border border-[#DED5C6] bg-[#FCF9F2] text-[#4D433B] hover:border-[#9E5E12]/60 hover:text-[#1E1814] dark:border-[#362D26] dark:bg-[#221C18] dark:text-[#C7BEB0] dark:hover:border-[#DFA24E]/60 dark:hover:text-[#F2ECE1]'
            }`}
          >
            <Bookmark
              className={`h-4 w-4 shrink-0 ${showSavedOnly ? 'fill-current' : ''}`}
              aria-hidden="true"
            />
            <span>Saved</span>
            <span className="tabular-nums opacity-85">({savedCount})</span>
          </button>
        </div>

        <p className="text-xs font-medium tabular-nums text-[#6A5E53] sm:text-sm dark:text-[#A89E8F]">
          {filteredCount} {filteredCount === 1 ? 'article' : 'articles'}
        </p>
      </div>
    </section>
  );
}
