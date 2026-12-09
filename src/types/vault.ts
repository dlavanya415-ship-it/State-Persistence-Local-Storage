export const RESOURCE_CATEGORIES = [
  'Engineering',
  'Design',
  'Research',
  'Tooling',
  'Reference',
] as const;

export type ResourceCategory = (typeof RESOURCE_CATEGORIES)[number];

export const SORT_ORDERS = [
  'newest',
  'oldest',
  'title-asc',
  'title-desc',
  'bookmarked-first',
] as const;

export type SortOrder = (typeof SORT_ORDERS)[number];

export interface ResourceItem {
  id: string;
  title: string;
  url: string;
  category: ResourceCategory;
  tags: string[];
  notes: string;
  bookmarked: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface FilterState {
  category: 'All' | ResourceCategory;
  bookmarkedOnly: boolean;
  tag: string;
}

export interface DurableLocalState {
  items: ResourceItem[];
  filters: FilterState;
  sortOrder: SortOrder;
}

export interface FormDraft {
  title: string;
  url: string;
  category: ResourceCategory;
  tagsInput: string;
  notes: string;
  editingId: string | null;
  isOpen: boolean;
}

export interface TransientSessionState {
  searchQuery: string;
  draft: FormDraft;
}

export interface VersionedEnvelope<T> {
  version: number;
  updatedAt: string;
  data: T;
}

export type StorageScope = 'localStorage' | 'sessionStorage';

export type StorageNoticeKind =
  | 'corrupted'
  | 'quota'
  | 'unavailable'
  | 'migrated';

export interface StorageNotice {
  id: string;
  scope: StorageScope;
  kind: StorageNoticeKind;
  message: string;
}
