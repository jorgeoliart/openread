import { Moon, Sun } from 'lucide-react';
import type { TextSize } from '../types/article.ts';

interface HeaderProps {
  theme: 'dark' | 'light';
  onToggleTheme: () => void;
  textSize: TextSize;
  onChangeTextSize: (size: TextSize) => void;
}

const TEXT_SIZE_OPTIONS: Array<{ value: TextSize; label: string; title: string }> = [
  { value: 'sm', label: 'A', title: 'Standard text size' },
  { value: 'md', label: 'A+', title: 'Large text size' },
  { value: 'lg', label: 'A++', title: 'Extra large text size' },
];

export function Header({ theme, onToggleTheme, textSize, onChangeTextSize }: HeaderProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-[#DED5C6] bg-[#F6F1E7]/95 backdrop-blur-md transition-colors duration-200 dark:border-[#362D26] dark:bg-[#171310]/95">
      <div className="mx-auto flex h-14 max-w-[1360px] items-center justify-between gap-3 px-4 sm:h-16 sm:px-6 lg:px-8">
        {/* Brand Wordmark */}
        <a
          href="/"
          className="flex shrink-0 items-center gap-2.5 whitespace-nowrap rounded-md py-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#9E5E12] dark:focus-visible:outline-[#DFA24E]"
        >
          <svg
            width="24"
            height="24"
            viewBox="0 0 24 24"
            fill="none"
            aria-hidden="true"
            className="h-6 w-6 shrink-0 text-[#9E5E12] dark:text-[#DFA24E]"
          >
            <path
              d="M4 5.5C4 4.67157 4.67157 4 5.5 4H10.5C11.3284 4 12 4.67157 12 5.5V19.5C12 18.6716 11.3284 18 10.5 18H5.5C4.67157 18 4 18.6716 4 19.5V5.5Z"
              stroke="currentColor"
              strokeWidth="1.75"
              strokeLinejoin="round"
            />
            <path
              d="M20 5.5C20 4.67157 19.3284 4 18.5 4H13.5C12.6716 4 12 4.67157 12 5.5V19.5C12 18.6716 12.6716 18 13.5 18H18.5C19.3284 18 20 18.6716 20 19.5V5.5Z"
              stroke="currentColor"
              strokeWidth="1.75"
              strokeLinejoin="round"
            />
          </svg>
          <span className="font-serif text-xl font-semibold tracking-tight text-[#1E1814] sm:text-2xl dark:text-[#F2ECE1]">
            OpenRead
          </span>
        </a>

        {/* Accessibility & Theme Controls */}
        <div className="flex shrink-0 items-center gap-2 sm:gap-3">
          <div
            role="group"
            aria-label="Article text size"
            className="inline-flex items-center rounded-lg border border-[#DED5C6] bg-[#EFE8DC] p-0.5 dark:border-[#362D26] dark:bg-[#221C18]"
          >
            {TEXT_SIZE_OPTIONS.map((option) => {
              const active = textSize === option.value;
              return (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => onChangeTextSize(option.value)}
                  aria-pressed={active}
                  title={option.title}
                  className={`min-h-[36px] min-w-[36px] cursor-pointer whitespace-nowrap rounded-md px-2 text-xs font-semibold transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#9E5E12] sm:px-2.5 sm:text-sm dark:focus-visible:outline-[#DFA24E] ${
                    active
                      ? 'bg-[#9E5E12] text-[#FCF9F2] shadow-xs dark:bg-[#DFA24E] dark:text-[#171310]'
                      : 'text-[#4D433B] hover:text-[#1E1814] dark:text-[#C7BEB0] dark:hover:text-[#F2ECE1]'
                  }`}
                >
                  {option.label}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            className="inline-flex min-h-[40px] min-w-[40px] cursor-pointer items-center justify-center rounded-lg border border-[#DED5C6] bg-[#EFE8DC] text-[#1E1814] transition-colors duration-150 hover:border-[#9E5E12]/60 hover:text-[#9E5E12] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#9E5E12] dark:border-[#362D26] dark:bg-[#221C18] dark:text-[#F2ECE1] dark:hover:border-[#DFA24E]/60 dark:hover:text-[#DFA24E] dark:focus-visible:outline-[#DFA24E]"
          >
            {theme === 'dark' ? (
              <Sun className="h-[18px] w-[18px]" aria-hidden="true" />
            ) : (
              <Moon className="h-[18px] w-[18px]" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>
    </header>
  );
}
