import { useState } from 'react';
import { RotateCcw } from 'lucide-react';
import {
  RESOURCE_CATEGORIES,
  type FilterState,
  type ResourceItem,
} from '../types/vault';

interface SidebarFiltersProps {
  items: readonly ResourceItem[];
  filters: FilterState;
  bookmarkCount: number;
  availableTags: Array<{ tag: string; count: number }>;
  hasActiveFilters: boolean;
  onCategoryChange: (category: FilterState['category']) => void;
  onBookmarkedOnlyChange: (bookmarkedOnly: boolean) => void;
  onTagChange: (tag: string) => void;
  onClearFilters: () => void;
  onResetAll: () => void;
}

export function SidebarFilters({
  items,
  filters,
  bookmarkCount,
  availableTags,
  hasActiveFilters,
  onCategoryChange,
  onBookmarkedOnlyChange,
  onTagChange,
  onClearFilters,
  onResetAll,
}: SidebarFiltersProps) {
  const [confirmingReset, setConfirmingReset] = useState(false);

  const categoryCounts = RESOURCE_CATEGORIES.map((category) => ({
    category,
    count: items.filter((item) => item.category === category).length,
  }));

  return (
    <aside
      aria-label="Library filters"
      className="w-full shrink-0 space-y-6 lg:w-64"
    >
      <div>
        <h2 className="mb-2.5 text-xs font-semibold text-slate-500">Scope</h2>
        <div className="space-y-1">
          <button
            type="button"
            onClick={() => onBookmarkedOnlyChange(false)}
            aria-pressed={!filters.bookmarkedOnly}
            className={`flex w-full items-center justify-between rounded-md px-3 py-2 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 ${
              !filters.bookmarkedOnly
                ? 'bg-slate-900 text-white'
                : 'text-slate-700 hover:bg-slate-100'
            }`}
          >
            <span className="whitespace-nowrap">All Resources</span>
            <span className="tabular-nums text-xs opacity-80">{items.length}</span>
          </button>

          <button
            type="button"
            onClick={() => onBookmarkedOnlyChange(true)}
            aria-pressed={filters.bookmarkedOnly}
            className={`flex w-full items-center justify-between rounded-md px-3 py-2 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 ${
              filters.bookmarkedOnly
                ? 'bg-slate-900 text-white'
                : 'text-slate-700 hover:bg-slate-100'
            }`}
          >
            <span className="whitespace-nowrap">Bookmarked Only</span>
            <span className="tabular-nums text-xs opacity-80">
              {bookmarkCount}
            </span>
          </button>
        </div>
      </div>

      <div className="border-t border-slate-200 pt-5">
        <h2 className="mb-2.5 text-xs font-semibold text-slate-500">
          Category
        </h2>
        <div className="space-y-1">
          <button
            type="button"
            onClick={() => onCategoryChange('All')}
            aria-pressed={filters.category === 'All'}
            className={`flex w-full items-center justify-between rounded-md px-3 py-2 text-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 ${
              filters.category === 'All'
                ? 'bg-blue-50 font-medium text-blue-700'
                : 'text-slate-700 hover:bg-slate-100'
            }`}
          >
            <span className="whitespace-nowrap">All Categories</span>
            <span className="tabular-nums text-xs text-slate-500">
              {items.length}
            </span>
          </button>

          {categoryCounts.map(({ category, count }) => (
            <button
              key={category}
              type="button"
              onClick={() => onCategoryChange(category)}
              aria-pressed={filters.category === category}
              className={`flex w-full items-center justify-between rounded-md px-3 py-2 text-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 ${
                filters.category === category
                  ? 'bg-blue-50 font-medium text-blue-700'
                  : 'text-slate-700 hover:bg-slate-100'
              }`}
            >
              <span className="whitespace-nowrap">{category}</span>
              <span className="tabular-nums text-xs text-slate-500">
                {count}
              </span>
            </button>
          ))}
        </div>
      </div>

      {availableTags.length > 0 && (
        <div className="border-t border-slate-200 pt-5">
          <h2 className="mb-2.5 text-xs font-semibold text-slate-500">Tags</h2>
          <div className="flex flex-wrap gap-1.5">
            {availableTags.map(({ tag, count }) => {
              const active = filters.tag === tag;
              return (
                <button
                  key={tag}
                  type="button"
                  onClick={() => onTagChange(tag)}
                  aria-pressed={active}
                  className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-md border px-2.5 py-1 text-xs transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 ${
                    active
                      ? 'border-blue-600 bg-blue-600 font-medium text-white'
                      : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50'
                  }`}
                >
                  <span>{tag}</span>
                  <span className="tabular-nums opacity-75">{count}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      <div className="space-y-2 border-t border-slate-200 pt-5">
        {hasActiveFilters && (
          <button
            type="button"
            onClick={onClearFilters}
            className="flex w-full items-center justify-center whitespace-nowrap rounded-md border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
          >
            Clear Active Filters
          </button>
        )}

        {!confirmingReset ? (
          <button
            type="button"
            onClick={() => setConfirmingReset(true)}
            className="flex w-full items-center justify-center gap-2 whitespace-nowrap rounded-md border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 transition-colors hover:border-red-200 hover:bg-red-50 hover:text-red-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Reset All State</span>
          </button>
        ) : (
          <div className="rounded-md border border-red-200 bg-red-50 p-3">
            <p className="text-xs font-medium text-red-900">
              Clear saved bookmarks, filters, drafts, and restore default items?
            </p>
            <div className="mt-2.5 flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  onResetAll();
                  setConfirmingReset(false);
                }}
                className="flex-1 whitespace-nowrap rounded-md bg-red-600 px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-red-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-600"
              >
                Confirm Reset
              </button>
              <button
                type="button"
                onClick={() => setConfirmingReset(false)}
                className="flex-1 whitespace-nowrap rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
              >
                Cancel
              </button>
            </div>
          </div>
        )}
      </div>
    </aside>
  );
}
