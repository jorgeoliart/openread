import { useEffect, useState } from 'react';
import { ArrowUpRight, Bookmark, X } from 'lucide-react';
import type { Article, TextSize } from '../types/article.ts';
import { EarthyFallbackCover } from './ArticleCard.tsx';

interface ArticleModalProps {
  article: Article | null;
  isSaved: boolean;
  onToggleSave: (id: string) => void;
  onClose: () => void;
  textSize: TextSize;
}

function formatFullDate(isoString: string): string {
  const timestamp = Date.parse(isoString);
  if (Number.isNaN(timestamp) || timestamp === 0) return 'Recently published';
  return new Date(timestamp).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
}

function getModalHeadlineClass(size: TextSize): string {
  switch (size) {
    case 'lg':
      return 'text-2xl sm:text-[2rem] leading-[1.22]';
    case 'md':
      return 'text-xl sm:text-[1.75rem] leading-[1.25]';
    default:
      return 'text-xl sm:text-[1.5rem] leading-[1.28]';
  }
}

function getModalBodyClass(size: TextSize): string {
  switch (size) {
    case 'lg':
      return 'text-[1.15rem] leading-[1.72]';
    case 'md':
      return 'text-[1.05rem] leading-[1.68]';
    default:
      return 'text-[0.975rem] leading-[1.65]';
  }
}

export function ArticleModal({
  article,
  isSaved,
  onToggleSave,
  onClose,
  textSize,
}: ArticleModalProps) {
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [article?.id]);

  useEffect(() => {
    if (!article) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [article, onClose]);

  if (!article) return null;

  const showImage = Boolean(article.imageUrl) && !imgFailed;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-article-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6"
    >
      {/* Backdrop */}
      <div
        onClick={onClose}
        aria-hidden="true"
        className="fixed inset-0 bg-[#110E0B]/80 backdrop-blur-xs transition-opacity"
      />

      {/* Modal Panel */}
      <div className="relative z-10 flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-[#DED5C6] bg-[#FCF9F2] shadow-2xl dark:border-[#362D26] dark:bg-[#221C18]">
        {/* Top Close & Save Bar */}
        <div className="flex items-center justify-between gap-3 border-b border-[#DED5C6] px-5 py-3 dark:border-[#362D26]">
          <span className="truncate text-xs font-semibold tracking-wider uppercase text-[#9E5E12] dark:text-[#DFA24E]">
            {article.category}
          </span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => onToggleSave(article.id)}
              aria-pressed={isSaved}
              aria-label={isSaved ? 'Remove from saved articles' : 'Save article'}
              className={`inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-lg px-3 text-xs font-semibold transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#9E5E12] dark:focus-visible:outline-[#DFA24E] ${
                isSaved
                  ? 'bg-[#9E5E12]/12 text-[#9E5E12] dark:bg-[#DFA24E]/15 dark:text-[#DFA24E]'
                  : 'text-[#4D433B] hover:bg-[#EFE8DC] hover:text-[#1E1814] dark:text-[#C7BEB0] dark:hover:bg-[#2D251F] dark:hover:text-[#F2ECE1]'
              }`}
            >
              <Bookmark className={`h-4 w-4 ${isSaved ? 'fill-current' : ''}`} aria-hidden="true" />
              <span>{isSaved ? 'Saved' : 'Save'}</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close article preview"
              className="inline-flex min-h-[40px] min-w-[40px] cursor-pointer items-center justify-center rounded-lg text-[#4D433B] transition-colors duration-150 hover:bg-[#EFE8DC] hover:text-[#1E1814] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#9E5E12] dark:text-[#C7BEB0] dark:hover:bg-[#2D251F] dark:hover:text-[#F2ECE1] dark:focus-visible:outline-[#DFA24E]"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="overflow-y-auto">
          <div className="aspect-[16/9] max-h-[290px] w-full overflow-hidden border-b border-[#DED5C6] bg-[#EFE8DC] dark:border-[#362D26] dark:bg-[#1B1613]">
            {showImage ? (
              <img
                src={article.imageUrl!}
                alt={article.title}
                referrerPolicy="no-referrer"
                onError={() => setImgFailed(true)}
                className="h-full w-full object-cover"
              />
            ) : (
              <EarthyFallbackCover publication={article.publication} category={article.category} />
            )}
          </div>

          <div className="p-5 sm:p-7">
            <div className="mb-3 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#6A5E53] sm:text-sm dark:text-[#A89E8F]">
              <span className="font-semibold text-[#1E1814] dark:text-[#F2ECE1]">
                {article.publication}
              </span>
              <span aria-hidden="true">·</span>
              <span>{article.fundingBadge}</span>
              <span aria-hidden="true">·</span>
              <time dateTime={article.publishedAt} className="tabular-nums">
                {formatFullDate(article.publishedAt)}
              </time>
              {article.readingTime && (
                <>
                  <span aria-hidden="true">•</span>
                  <span className="tabular-nums">{article.readingTime}</span>
                </>
              )}
            </div>

            <h2
              id="modal-article-title"
              className={`font-serif font-semibold tracking-tight text-[#1E1814] dark:text-[#F2ECE1] ${getModalHeadlineClass(textSize)}`}
            >
              {article.title}
            </h2>

            <p
              className={`mt-4 max-w-prose text-[#4D433B] dark:text-[#C7BEB0] ${getModalBodyClass(textSize)}`}
            >
              {article.longExcerpt}
            </p>

            {/* Primary External Read CTA */}
            <div className="mt-7 flex flex-col gap-2.5 border-t border-[#DED5C6] pt-5 sm:flex-row sm:items-center sm:gap-4 dark:border-[#362D26]">
              <a
                href={article.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl bg-[#9E5E12] px-5 py-2.5 text-sm font-semibold text-[#FCF9F2] transition-colors duration-150 hover:bg-[#864F0E] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#9E5E12] dark:bg-[#DFA24E] dark:text-[#171310] dark:hover:bg-[#E7B166] dark:focus-visible:outline-[#DFA24E]"
              >
                <span>Read full article on {article.publication}</span>
                <ArrowUpRight className="h-4 w-4 shrink-0" aria-hidden="true" />
              </a>

              <span className="text-xs text-[#6A5E53] dark:text-[#A89E8F]">
                Opens on {article.publication} in a new tab
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
