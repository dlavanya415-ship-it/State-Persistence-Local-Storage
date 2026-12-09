import type { FilterState, ResourceItem, SortOrder } from '../types/vault';

export function filterAndSortItems(
  items: readonly ResourceItem[],
  filters: FilterState,
  searchQuery: string,
  sortOrder: SortOrder
): ResourceItem[] {
  const normalizedQuery = searchQuery.trim().toLowerCase();

  const filtered = items.filter((item) => {
    if (filters.bookmarkedOnly && !item.bookmarked) {
      return false;
    }

    if (filters.category !== 'All' && item.category !== filters.category) {
      return false;
    }

    if (filters.tag && !item.tags.includes(filters.tag)) {
      return false;
    }

    if (normalizedQuery) {
      const haystack = [
        item.title,
        item.url,
        item.category,
        item.notes,
        item.tags.join(' '),
      ]
        .join(' ')
        .toLowerCase();

      if (!haystack.includes(normalizedQuery)) {
        return false;
      }
    }

    return true;
  });

  const sorted = [...filtered];

  sorted.sort((a, b) => {
    switch (sortOrder) {
      case 'oldest':
        return Date.parse(a.createdAt) - Date.parse(b.createdAt);
      case 'title-asc':
        return a.title.localeCompare(b.title, undefined, { sensitivity: 'base' });
      case 'title-desc':
        return b.title.localeCompare(a.title, undefined, { sensitivity: 'base' });
      case 'bookmarked-first': {
        if (a.bookmarked !== b.bookmarked) {
          return a.bookmarked ? -1 : 1;
        }
        return Date.parse(b.createdAt) - Date.parse(a.createdAt);
      }
      case 'newest':
      default:
        return Date.parse(b.createdAt) - Date.parse(a.createdAt);
    }
  });

  return sorted;
}

export function extractUniqueTags(items: readonly ResourceItem[]): Array<{
  tag: string;
  count: number;
}> {
  const counts = new Map<string, number>();
  for (const item of items) {
    for (const tag of item.tags) {
      counts.set(tag, (counts.get(tag) ?? 0) + 1);
    }
  }

  return Array.from(counts.entries())
    .map(([tag, count]) => ({ tag, count }))
    .sort((a, b) => b.count - a.count || a.tag.localeCompare(b.tag));
}
