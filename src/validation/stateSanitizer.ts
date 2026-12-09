import {
  createDefaultDraft,
  createDefaultLocalState,
  createDefaultSessionState,
} from '../data/defaultItems';
import {
  SORT_ORDERS,
  type DurableLocalState,
  type FilterState,
  type FormDraft,
  type ResourceCategory,
  type ResourceItem,
  type SortOrder,
  type TransientSessionState,
} from '../types/vault';
import {
  isValidCategory,
  NOTES_MAX_LENGTH,
  sanitizeMultilineText,
  sanitizeSearchQuery,
  sanitizeSingleLineText,
  sanitizeTagsForRehydration,
  TITLE_MAX_LENGTH,
  TITLE_MIN_LENGTH,
  validateAndSanitizeUrl,
} from './itemValidator';

export const LOCAL_SCHEMA_VERSION = 1;
export const SESSION_SCHEMA_VERSION = 1;

export interface RehydrationOutcome<T> {
  state: T;
  corrupted: boolean;
  migrated: boolean;
}

function isPlainRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function isValidSortOrder(value: unknown): value is SortOrder {
  return (
    typeof value === 'string' &&
    (SORT_ORDERS as readonly string[]).includes(value)
  );
}

function sanitizeIsoDate(value: unknown, fallback: string): string {
  if (typeof value !== 'string') {
    return fallback;
  }
  const timestamp = Date.parse(value);
  if (Number.isNaN(timestamp)) {
    return fallback;
  }
  return new Date(timestamp).toISOString();
}

export function sanitizeResourceItem(raw: unknown): ResourceItem | null {
  if (!isPlainRecord(raw)) {
    return null;
  }

  const id = sanitizeSingleLineText(raw.id, 80).replace(/[^a-zA-Z0-9_-]/g, '');
  const title = sanitizeSingleLineText(raw.title, TITLE_MAX_LENGTH);
  const urlCheck = validateAndSanitizeUrl(raw.url);

  if (!id || title.length < TITLE_MIN_LENGTH || !urlCheck.valid) {
    return null;
  }

  const category: ResourceCategory = isValidCategory(raw.category)
    ? raw.category
    : 'Reference';

  const nowIso = new Date().toISOString();
  const createdAt = sanitizeIsoDate(raw.createdAt, nowIso);
  const updatedAt = sanitizeIsoDate(raw.updatedAt, createdAt);

  return {
    id,
    title,
    url: urlCheck.url,
    category,
    tags: sanitizeTagsForRehydration(raw.tags),
    notes: sanitizeMultilineText(raw.notes, NOTES_MAX_LENGTH),
    bookmarked: typeof raw.bookmarked === 'boolean' ? raw.bookmarked : false,
    createdAt,
    updatedAt,
  };
}

function sanitizeFilterState(
  raw: unknown,
  validTags: Set<string>
): { filters: FilterState; hadIssue: boolean } {
  const defaults = createDefaultLocalState().filters;
  if (!isPlainRecord(raw)) {
    return { filters: defaults, hadIssue: true };
  }

  let hadIssue = false;

  let category: 'All' | ResourceCategory = 'All';
  if (raw.category === 'All' || isValidCategory(raw.category)) {
    category = raw.category;
  } else if (raw.category !== undefined) {
    hadIssue = true;
  }

  let bookmarkedOnly = false;
  if (typeof raw.bookmarkedOnly === 'boolean') {
    bookmarkedOnly = raw.bookmarkedOnly;
  } else if (raw.bookmarkedOnly !== undefined) {
    hadIssue = true;
  }

  let tag = '';
  if (typeof raw.tag === 'string') {
    const cleanedTag = sanitizeSingleLineText(raw.tag, 24).toLowerCase();
    if (!cleanedTag || validTags.has(cleanedTag)) {
      tag = cleanedTag;
    } else {
      hadIssue = true;
    }
  } else if (raw.tag !== undefined) {
    hadIssue = true;
  }

  return {
    filters: { category, bookmarkedOnly, tag },
    hadIssue,
  };
}

function sanitizeDraft(raw: unknown): { draft: FormDraft; hadIssue: boolean } {
  const defaults = createDefaultDraft();
  if (!isPlainRecord(raw)) {
    return { draft: defaults, hadIssue: true };
  }

  let hadIssue = false;

  const title =
    typeof raw.title === 'string'
      ? sanitizeSingleLineText(raw.title, TITLE_MAX_LENGTH)
      : defaults.title;
  if (raw.title !== undefined && typeof raw.title !== 'string') {
    hadIssue = true;
  }

  const url =
    typeof raw.url === 'string'
      ? raw.url.replace(/[\u0000-\u001F\u007F]/g, '').trim().slice(0, 500)
      : defaults.url;
  if (raw.url !== undefined && typeof raw.url !== 'string') {
    hadIssue = true;
  }

  let category: ResourceCategory = defaults.category;
  if (isValidCategory(raw.category)) {
    category = raw.category;
  } else if (raw.category !== undefined) {
    hadIssue = true;
  }

  const tagsInput =
    typeof raw.tagsInput === 'string'
      ? sanitizeSingleLineText(raw.tagsInput, 160)
      : defaults.tagsInput;
  if (raw.tagsInput !== undefined && typeof raw.tagsInput !== 'string') {
    hadIssue = true;
  }

  const notes =
    typeof raw.notes === 'string'
      ? sanitizeMultilineText(raw.notes, NOTES_MAX_LENGTH)
      : defaults.notes;
  if (raw.notes !== undefined && typeof raw.notes !== 'string') {
    hadIssue = true;
  }

  const editingId =
    typeof raw.editingId === 'string'
      ? sanitizeSingleLineText(raw.editingId, 80).replace(/[^a-zA-Z0-9_-]/g, '') || null
      : null;

  const isOpen = typeof raw.isOpen === 'boolean' ? raw.isOpen : false;

  return {
    draft: {
      title,
      url,
      category,
      tagsInput,
      notes,
      editingId,
      isOpen,
    },
    hadIssue,
  };
}

/**
 * Validates and sanitizes an envelope read from localStorage.
 * Supports v0 -> v1 migration and falls back cleanly on unknown/corrupted data.
 */
export function rehydrateLocalState(
  parsed: unknown
): RehydrationOutcome<DurableLocalState> {
  const defaults = createDefaultLocalState();

  if (!isPlainRecord(parsed)) {
    return { state: defaults, corrupted: true, migrated: false };
  }

  let payload: unknown;
  let migrated = false;

  if ('version' in parsed) {
    if (parsed.version === LOCAL_SCHEMA_VERSION) {
      payload = parsed.data;
    } else if (parsed.version === 0 && isPlainRecord(parsed.data)) {
      payload = parsed.data;
      migrated = true;
    } else {
      return { state: defaults, corrupted: true, migrated: false };
    }
  } else if (Array.isArray(parsed.items)) {
    // Legacy unversioned v0 payload support
    payload = parsed;
    migrated = true;
  } else {
    return { state: defaults, corrupted: true, migrated: false };
  }

  if (!isPlainRecord(payload)) {
    return { state: defaults, corrupted: true, migrated: false };
  }

  let corrupted = false;
  let sanitizedItems: ResourceItem[] = defaults.items;

  if (Array.isArray(payload.items)) {
    const seenIds = new Set<string>();
    const validItems: ResourceItem[] = [];

    for (const entry of payload.items) {
      const clean = sanitizeResourceItem(entry);
      if (!clean) {
        corrupted = true;
        continue;
      }
      if (!seenIds.has(clean.id)) {
        seenIds.add(clean.id);
        validItems.push(clean);
      }
    }
    sanitizedItems = validItems;
  } else {
    corrupted = true;
  }

  const validTagSet = new Set<string>();
  for (const item of sanitizedItems) {
    for (const tag of item.tags) {
      validTagSet.add(tag);
    }
  }

  const { filters, hadIssue: filterIssue } = sanitizeFilterState(
    payload.filters,
    validTagSet
  );
  if (filterIssue) {
    corrupted = true;
  }

  let sortOrder: SortOrder = defaults.sortOrder;
  if (isValidSortOrder(payload.sortOrder)) {
    sortOrder = payload.sortOrder;
  } else {
    corrupted = true;
  }

  return {
    state: {
      items: sanitizedItems,
      filters,
      sortOrder,
    },
    corrupted,
    migrated,
  };
}

/**
 * Validates and sanitizes an envelope read from sessionStorage.
 */
export function rehydrateSessionState(
  parsed: unknown
): RehydrationOutcome<TransientSessionState> {
  const defaults = createDefaultSessionState();

  if (!isPlainRecord(parsed)) {
    return { state: defaults, corrupted: true, migrated: false };
  }

  if (parsed.version !== SESSION_SCHEMA_VERSION || !isPlainRecord(parsed.data)) {
    return { state: defaults, corrupted: true, migrated: false };
  }

  const payload = parsed.data;
  let corrupted = false;

  let searchQuery = '';
  if (typeof payload.searchQuery === 'string') {
    searchQuery = sanitizeSearchQuery(payload.searchQuery);
  } else if (payload.searchQuery !== undefined) {
    corrupted = true;
  }

  const { draft, hadIssue: draftIssue } = sanitizeDraft(payload.draft);
  if (draftIssue) {
    corrupted = true;
  }

  return {
    state: {
      searchQuery,
      draft,
    },
    corrupted,
    migrated: false,
  };
}
