import type {
  DurableLocalState,
  FormDraft,
  ResourceItem,
  TransientSessionState,
} from '../types/vault';

export const SEED_ITEMS: readonly ResourceItem[] = [
  {
    id: 'res-web-storage-api',
    title: 'MDN Web Storage API Specification',
    url: 'https://developer.mozilla.org/en-US/docs/Web/API/Web_Storage_API',
    category: 'Reference',
    tags: ['storage', 'browser', 'standards'],
    notes:
      'Canonical reference for localStorage vs. sessionStorage lifetimes, origin isolation, and StorageEvent behavior.',
    bookmarked: true,
    createdAt: '2026-04-12T09:30:00.000Z',
    updatedAt: '2026-04-12T09:30:00.000Z',
  },
  {
    id: 'res-wai-aria-patterns',
    title: 'WAI-ARIA Authoring Practices Guide',
    url: 'https://www.w3.org/WAI/ARIA/apg/',
    category: 'Design',
    tags: ['accessibility', 'aria', 'keyboard'],
    notes:
      'Accessible widget patterns for segmented filters, modal confirmations, and live-region error announcements.',
    bookmarked: true,
    createdAt: '2026-04-18T14:15:00.000Z',
    updatedAt: '2026-04-18T14:15:00.000Z',
  },
  {
    id: 'res-vitest-guide',
    title: 'Vitest Testing Framework Guide',
    url: 'https://vitest.dev/guide/',
    category: 'Tooling',
    tags: ['testing', 'vitest', 'vite'],
    notes:
      'Fast Vite-native unit and DOM integration testing with jsdom, spies, and module mocking.',
    bookmarked: false,
    createdAt: '2026-05-02T11:00:00.000Z',
    updatedAt: '2026-05-02T11:00:00.000Z',
  },
  {
    id: 'res-owasp-xss-prevention',
    title: 'OWASP Cross-Site Scripting Prevention Cheat Sheet',
    url: 'https://cheatsheetseries.owasp.org/cheatsheets/Cross_Site_Scripting_Prevention_Cheat_Sheet.html',
    category: 'Engineering',
    tags: ['security', 'sanitization', 'xss'],
    notes:
      'Protocol allowlisting and strict output/input sanitization rules for untrusted URLs and stored text.',
    bookmarked: false,
    createdAt: '2026-05-11T16:40:00.000Z',
    updatedAt: '2026-05-11T16:40:00.000Z',
  },
  {
    id: 'res-local-first-software',
    title: 'Local-First Software: You Own Your Data',
    url: 'https://www.inkandswitch.com/local-first/',
    category: 'Research',
    tags: ['local-first', 'architecture', 'state'],
    notes:
      'Foundational essay on resilient client-side state, schema evolution, and offline-capable web applications.',
    bookmarked: false,
    createdAt: '2026-05-20T08:20:00.000Z',
    updatedAt: '2026-05-20T08:20:00.000Z',
  },
];

export function createDefaultDraft(): FormDraft {
  return {
    title: '',
    url: '',
    category: 'Engineering',
    tagsInput: '',
    notes: '',
    editingId: null,
    isOpen: false,
  };
}

export function createDefaultLocalState(): DurableLocalState {
  return {
    items: SEED_ITEMS.map((item) => ({
      ...item,
      tags: [...item.tags],
    })),
    filters: {
      category: 'All',
      bookmarkedOnly: false,
      tag: '',
    },
    sortOrder: 'newest',
  };
}

export function createDefaultSessionState(): TransientSessionState {
  return {
    searchQuery: '',
    draft: createDefaultDraft(),
  };
}
