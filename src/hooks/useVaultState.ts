import { useCallback, useMemo, useState } from 'react';
import { createDefaultDraft, createDefaultLocalState } from '../data/defaultItems';
import {
  loadDurableState,
  loadSessionState,
  resetAllPersistedState,
  saveDurableState,
  saveSessionState,
  type StorageBackend,
} from '../storage/storageManager';
import type {
  DurableLocalState,
  FilterState,
  FormDraft,
  ResourceItem,
  SortOrder,
  StorageNotice,
  TransientSessionState,
} from '../types/vault';
import { extractUniqueTags, filterAndSortItems } from '../utils/filterAndSort';
import {
  sanitizeSearchQuery,
  validateResourceInput,
  type ValidationField,
} from '../validation/itemValidator';

function generateResourceId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `res-${crypto.randomUUID().slice(0, 8)}`;
  }
  return `res-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

function mergeNotice(
  existing: StorageNotice[],
  incoming: StorageNotice | null
): StorageNotice[] {
  if (!incoming) {
    return existing;
  }
  const filtered = existing.filter((item) => item.id !== incoming.id);
  return [...filtered, incoming];
}

export function useVaultState(backend?: StorageBackend) {
  const [initialLoad] = useState(() => {
    const durable = loadDurableState(backend);
    const session = loadSessionState(backend);
    const initialNotices: StorageNotice[] = [];
    if (durable.notice) {
      initialNotices.push(durable.notice);
    }
    if (session.notice) {
      initialNotices.push(session.notice);
    }
    return {
      durableState: durable.state,
      sessionState: session.state,
      initialNotices,
    };
  });

  const [localState, setLocalState] = useState<DurableLocalState>(
    initialLoad.durableState
  );
  const [sessionState, setSessionState] = useState<TransientSessionState>(
    initialLoad.sessionState
  );
  const [notices, setNotices] = useState<StorageNotice[]>(
    initialLoad.initialNotices
  );
  const [formErrors, setFormErrors] = useState<
    Partial<Record<ValidationField, string>>
  >({});

  const commitLocalState = useCallback(
    (updater: (prev: DurableLocalState) => DurableLocalState) => {
      setLocalState((prev) => {
        const next = updater(prev);
        const result = saveDurableState(next, backend);
        if (result.notice) {
          setNotices((curr) => mergeNotice(curr, result.notice));
        }
        return next;
      });
    },
    [backend]
  );

  const commitSessionState = useCallback(
    (updater: (prev: TransientSessionState) => TransientSessionState) => {
      setSessionState((prev) => {
        const next = updater(prev);
        const result = saveSessionState(next, backend);
        if (result.notice) {
          setNotices((curr) => mergeNotice(curr, result.notice));
        }
        return next;
      });
    },
    [backend]
  );

  const setCategoryFilter = useCallback(
    (category: FilterState['category']) => {
      commitLocalState((prev) => ({
        ...prev,
        filters: { ...prev.filters, category },
      }));
    },
    [commitLocalState]
  );

  const setBookmarkedOnly = useCallback(
    (bookmarkedOnly: boolean) => {
      commitLocalState((prev) => ({
        ...prev,
        filters: { ...prev.filters, bookmarkedOnly },
      }));
    },
    [commitLocalState]
  );

  const setTagFilter = useCallback(
    (tag: string) => {
      commitLocalState((prev) => ({
        ...prev,
        filters: {
          ...prev.filters,
          tag: prev.filters.tag === tag ? '' : tag,
        },
      }));
    },
    [commitLocalState]
  );

  const setSortOrder = useCallback(
    (sortOrder: SortOrder) => {
      commitLocalState((prev) => ({
        ...prev,
        sortOrder,
      }));
    },
    [commitLocalState]
  );

  const setSearchQuery = useCallback(
    (rawQuery: string) => {
      const cleaned = sanitizeSearchQuery(rawQuery);
      commitSessionState((prev) => ({
        ...prev,
        searchQuery: cleaned,
      }));
    },
    [commitSessionState]
  );

  const updateDraft = useCallback(
    (patch: Partial<FormDraft>) => {
      commitSessionState((prev) => ({
        ...prev,
        draft: { ...prev.draft, ...patch },
      }));

      // Clear field-specific validation error when the user edits that field
      setFormErrors((prevErrors) => {
        const keys = Object.keys(patch) as Array<keyof FormDraft>;
        const nextErrors = { ...prevErrors };
        let changed = false;
        for (const key of keys) {
          if (key in nextErrors) {
            delete nextErrors[key as ValidationField];
            changed = true;
          }
        }
        return changed ? nextErrors : prevErrors;
      });
    },
    [commitSessionState]
  );

  const openNewDraft = useCallback(() => {
    setFormErrors({});
    commitSessionState((prev) => ({
      ...prev,
      draft: {
        ...prev.draft,
        editingId: prev.draft.editingId ? null : prev.draft.editingId,
        isOpen: true,
      },
    }));
  }, [commitSessionState]);

  const startEditingItem = useCallback(
    (item: ResourceItem) => {
      setFormErrors({});
      commitSessionState((prev) => ({
        ...prev,
        draft: {
          title: item.title,
          url: item.url,
          category: item.category,
          tagsInput: item.tags.join(', '),
          notes: item.notes,
          editingId: item.id,
          isOpen: true,
        },
      }));
    },
    [commitSessionState]
  );

  const closeDraft = useCallback(() => {
    setFormErrors({});
    commitSessionState((prev) => ({
      ...prev,
      draft: {
        ...prev.draft,
        isOpen: false,
      },
    }));
  }, [commitSessionState]);

  const discardDraft = useCallback(() => {
    setFormErrors({});
    commitSessionState((prev) => ({
      ...prev,
      draft: createDefaultDraft(),
    }));
  }, [commitSessionState]);

  const submitDraft = useCallback((): boolean => {
    const validation = validateResourceInput(sessionState.draft);
    if (!validation.valid || !validation.sanitized) {
      setFormErrors(validation.errors);
      return false;
    }

    const sanitized = validation.sanitized;
    const nowIso = new Date().toISOString();
    const editingId = sessionState.draft.editingId;

    commitLocalState((prev) => {
      if (editingId) {
        const exists = prev.items.some((item) => item.id === editingId);
        if (exists) {
          return {
            ...prev,
            items: prev.items.map((item) =>
              item.id === editingId
                ? {
                    ...item,
                    ...sanitized,
                    updatedAt: nowIso,
                  }
                : item
            ),
          };
        }
      }

      const newItem: ResourceItem = {
        id: generateResourceId(),
        ...sanitized,
        bookmarked: false,
        createdAt: nowIso,
        updatedAt: nowIso,
      };

      return {
        ...prev,
        items: [newItem, ...prev.items],
      };
    });

    setFormErrors({});
    commitSessionState((prev) => ({
      ...prev,
      draft: createDefaultDraft(),
    }));

    return true;
  }, [commitLocalState, commitSessionState, sessionState.draft]);

  const toggleBookmark = useCallback(
    (id: string) => {
      commitLocalState((prev) => ({
        ...prev,
        items: prev.items.map((item) =>
          item.id === id
            ? {
                ...item,
                bookmarked: !item.bookmarked,
                updatedAt: new Date().toISOString(),
              }
            : item
        ),
      }));
    },
    [commitLocalState]
  );

  const deleteItem = useCallback(
    (id: string) => {
      commitLocalState((prev) => {
        const nextItems = prev.items.filter((item) => item.id !== id);
        const remainingTags = new Set(nextItems.flatMap((item) => item.tags));
        const nextTagFilter = remainingTags.has(prev.filters.tag)
          ? prev.filters.tag
          : '';
        return {
          ...prev,
          items: nextItems,
          filters: {
            ...prev.filters,
            tag: nextTagFilter,
          },
        };
      });

      if (sessionState.draft.editingId === id) {
        setFormErrors({});
        commitSessionState((prev) => ({
          ...prev,
          draft: createDefaultDraft(),
        }));
      }
    },
    [commitLocalState, commitSessionState, sessionState.draft.editingId]
  );

  const clearFiltersAndSearch = useCallback(() => {
    const defaultFilters = createDefaultLocalState().filters;
    commitLocalState((prev) => ({
      ...prev,
      filters: defaultFilters,
      sortOrder: 'newest',
    }));
    commitSessionState((prev) => ({
      ...prev,
      searchQuery: '',
    }));
  }, [commitLocalState, commitSessionState]);

  const resetAllState = useCallback(() => {
    const resetResult = resetAllPersistedState(backend);
    setLocalState(resetResult.local);
    setSessionState(resetResult.session);
    setNotices(resetResult.notices);
    setFormErrors({});
  }, [backend]);

  const dismissNotice = useCallback((id: string) => {
    setNotices((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const visibleItems = useMemo(
    () =>
      filterAndSortItems(
        localState.items,
        localState.filters,
        sessionState.searchQuery,
        localState.sortOrder
      ),
    [
      localState.items,
      localState.filters,
      sessionState.searchQuery,
      localState.sortOrder,
    ]
  );

  const availableTags = useMemo(
    () => extractUniqueTags(localState.items),
    [localState.items]
  );

  const bookmarkCount = useMemo(
    () => localState.items.filter((item) => item.bookmarked).length,
    [localState.items]
  );

  const hasActiveFilters =
    localState.filters.category !== 'All' ||
    localState.filters.bookmarkedOnly ||
    localState.filters.tag !== '' ||
    sessionState.searchQuery !== '';

  return {
    items: localState.items,
    visibleItems,
    filters: localState.filters,
    sortOrder: localState.sortOrder,
    searchQuery: sessionState.searchQuery,
    draft: sessionState.draft,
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
  };
}
