import { AlertTriangle, Plus, Search, X } from 'lucide-react';
import { ResourceCard } from './components/ResourceCard';
import { ResourceForm } from './components/ResourceForm';
import { SidebarFilters } from './components/SidebarFilters';
import { useVaultState } from './hooks/useVaultState';
import type { StorageBackend } from './storage/storageManager';
import type { SortOrder } from './types/vault';

interface AppProps {
  storageBackend?: StorageBackend;
}

export default function App({ storageBackend }: AppProps) {
  const {
    items,
    visibleItems,
    filters,
    sortOrder,
    searchQuery,
    draft,
    formErrors,
    notices,
    availableTags,
    bookmarkCount,
    hasActiveFilters,
    setCategoryFilter,
    setBookmarkedOnly,
    setTagFilter,
    setSortOrder,
    setSearchQuery,
    updateDraft,
    openNewDraft,
    startEditingItem,
    closeDraft,
    discardDraft,
    submitDraft,
    toggleBookmark,
    deleteItem,
    clearFiltersAndSearch,
    resetAllState,
    dismissNotice,
  } = useVaultState(storageBackend);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-[1360px] items-center justify-between gap-8 px-6 py-4">
          <a
            href="#library"
            onClick={(e) => {
              e.preventDefault();
              setBookmarkedOnly(false);
              setCategoryFilter('All');
            }}
            className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
          >
            Folio Archive
          </a>

          <nav
            aria-label="Primary"
            className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600"
          >
            <button
              type="button"
              onClick={() => {
                setBookmarkedOnly(false);
                setCategoryFilter('All');
              }}
              className={`whitespace-nowrap shrink-0 underline-offset-4 transition-colors hover:text-slate-900 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 ${
                !filters.bookmarkedOnly && filters.category === 'All'
                  ? 'text-slate-900 underline'
                  : ''
              }`}
            >
              All Resources
            </button>
            <button
              type="button"
              onClick={() => setBookmarkedOnly(true)}
              className={`whitespace-nowrap shrink-0 underline-offset-4 transition-colors hover:text-slate-900 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 ${
                filters.bookmarkedOnly ? 'text-slate-900 underline' : ''
              }`}
            >
              Bookmarks
            </button>
            <button
              type="button"
              onClick={() => {
                setBookmarkedOnly(false);
                setCategoryFilter('Engineering');
              }}
              className={`whitespace-nowrap shrink-0 underline-offset-4 transition-colors hover:text-slate-900 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 ${
                !filters.bookmarkedOnly && filters.category === 'Engineering'
                  ? 'text-slate-900 underline'
                  : ''
              }`}
            >
              Engineering
            </button>
            <button
              type="button"
              onClick={() => {
                setBookmarkedOnly(false);
                setCategoryFilter('Research');
              }}
              className={`whitespace-nowrap shrink-0 underline-offset-4 transition-colors hover:text-slate-900 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 ${
                !filters.bookmarkedOnly && filters.category === 'Research'
                  ? 'text-slate-900 underline'
                  : ''
              }`}
            >
              Research
            </button>
          </nav>

          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={openNewDraft}
              className="inline-flex items-center gap-2 whitespace-nowrap shrink-0 rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-blue-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>Add Resource</span>
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-[1360px] px-6 py-8">
        <div className="mb-8 border-b border-slate-200 pb-6">
          <h1
            id="library"
            className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl"
            style={{ textWrap: 'balance' }}
          >
            Research &amp; Bookmark Vault
          </h1>
          <p className="mt-2 max-w-[68ch] text-sm leading-relaxed text-slate-600">
            Curate verified technical references with strict input validation.
            Saved entries, bookmarks, filters, and sort order persist locally,
            while search queries and unfinished form drafts remain scoped to
            this tab.
          </p>
        </div>

        {notices.length > 0 && (
          <div className="mb-6 space-y-2" aria-live="polite">
            {notices.map((notice) => (
              <div
                key={notice.id}
                role="alert"
                className="flex items-start justify-between gap-4 rounded-lg border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-950"
              >
                <div className="flex items-start gap-2.5">
                  <AlertTriangle
                    className="mt-0.5 h-4 w-4 shrink-0 text-amber-700"
                    aria-hidden="true"
                  />
                  <div>
                    <span className="font-semibold">{notice.scope}: </span>
                    <span>{notice.message}</span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => dismissNotice(notice.id)}
                  aria-label={`Dismiss ${notice.scope} notice`}
                  className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded text-amber-800 transition-colors hover:bg-amber-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-700"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            ))}
          </div>
        )}

        <div className="flex flex-col gap-8 lg:flex-row lg:items-start">
          <SidebarFilters
            items={items}
            filters={filters}
            bookmarkCount={bookmarkCount}
            availableTags={availableTags}
            hasActiveFilters={hasActiveFilters}
            onCategoryChange={setCategoryFilter}
            onBookmarkedOnlyChange={setBookmarkedOnly}
            onTagChange={setTagFilter}
            onClearFilters={clearFiltersAndSearch}
            onResetAll={resetAllState}
          />

          <main className="min-w-0 flex-1">
            <div className="mb-6 flex flex-col gap-3 rounded-lg border border-slate-200 bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="relative flex-1">
                <Search
                  className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  aria-label="Search resources"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search titles, URLs, tags, or notes..."
                  className="w-full rounded-md border border-slate-300 bg-white py-2 pr-9 pl-9 text-sm text-slate-900 placeholder:text-slate-400 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-blue-600"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    aria-label="Clear search query"
                    className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 focus-visible:outline-2 focus-visible:outline-blue-600"
                  >
                    <X className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                )}
              </div>

              <div className="flex items-center justify-between gap-4 sm:justify-end">
                <div className="flex items-center gap-2">
                  <label
                    htmlFor="sort-order"
                    className="whitespace-nowrap text-xs font-medium text-slate-600"
                  >
                    Sort by
                  </label>
                  <select
                    id="sort-order"
                    aria-label="Sort resources"
                    value={sortOrder}
                    onChange={(e) => setSortOrder(e.target.value as SortOrder)}
                    className="rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-blue-600"
                  >
                    <option value="newest">Newest First</option>
                    <option value="oldest">Oldest First</option>
                    <option value="title-asc">Title A–Z</option>
                    <option value="title-desc">Title Z–A</option>
                    <option value="bookmarked-first">Bookmarks First</option>
                  </select>
                </div>

                <p className="whitespace-nowrap text-xs text-slate-500 tabular-nums">
                  Showing {visibleItems.length} of {items.length}
                </p>
              </div>
            </div>

            <ResourceForm
              draft={draft}
              errors={formErrors}
              onUpdateDraft={updateDraft}
              onSubmit={submitDraft}
              onClose={closeDraft}
              onDiscard={discardDraft}
            />

            {visibleItems.length > 0 ? (
              <div className="space-y-3" data-testid="resource-list">
                {visibleItems.map((item) => (
                  <ResourceCard
                    key={item.id}
                    item={item}
                    onToggleBookmark={toggleBookmark}
                    onEdit={startEditingItem}
                    onDelete={deleteItem}
                  />
                ))}
              </div>
            ) : (
              <div className="rounded-lg border border-slate-200 bg-white px-6 py-12 text-center">
                <h2 className="text-base font-semibold text-slate-900">
                  No matching resources
                </h2>
                <p className="mx-auto mt-1.5 max-w-md text-sm text-slate-600">
                  {items.length === 0
                    ? 'Your vault is currently empty. Add a verified URL to start building your reference collection.'
                    : 'No saved items match your active filters or tab search query.'}
                </p>
                <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
                  {hasActiveFilters && (
                    <button
                      type="button"
                      onClick={clearFiltersAndSearch}
                      className="whitespace-nowrap rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
                    >
                      Clear Filters &amp; Search
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={openNewDraft}
                    className="whitespace-nowrap rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-blue-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
                  >
                    Add First Resource
                  </button>
                </div>
              </div>
            )}
          </main>
        </div>

        <footer className="mt-12 border-t border-slate-200 pt-6 text-xs text-slate-500">
          Folio Archive · Durable items, bookmarks, and filter preferences are
          stored in localStorage; search queries and active drafts are isolated
          to sessionStorage.
        </footer>
      </div>
    </div>
  );
}
