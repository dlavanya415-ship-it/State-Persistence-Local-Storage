import { describe, expect, it } from 'vitest';
import {
  isValidCategory,
  parseAndValidateTags,
  sanitizeMultilineText,
  sanitizeSingleLineText,
  validateAndSanitizeUrl,
  validateResourceInput,
} from '../../src/validation/itemValidator';
import {
  LOCAL_SCHEMA_VERSION,
  rehydrateLocalState,
  rehydrateSessionState,
  SESSION_SCHEMA_VERSION,
} from '../../src/validation/stateSanitizer';

describe('itemValidator', () => {
  it('sanitizes HTML tags and control characters from single-line and multiline text', () => {
    expect(
      sanitizeSingleLineText('  <script>alert(1)</script>Web\u0007 Storage   API  ')
    ).toBe('alert(1)Web Storage API');

    expect(
      sanitizeMultilineText('Line one\r\n<b>Line</b>\u0000 two\n\n\n\nLine three')
    ).toBe('Line one\nLine two\n\nLine three');
  });

  it('validates and normalizes http/https URLs while blocking unsafe protocols', () => {
    expect(validateAndSanitizeUrl('https://vitest.dev/guide/')).toEqual({
      valid: true,
      url: 'https://vitest.dev/guide/',
    });

    const jsResult = validateAndSanitizeUrl('javascript:alert(document.cookie)');
    expect(jsResult.valid).toBe(false);

    const dataResult = validateAndSanitizeUrl('data:text/html,<script>1</script>');
    expect(dataResult.valid).toBe(false);

    const badDomain = validateAndSanitizeUrl('https://intranet');
    expect(badDomain.valid).toBe(false);

    const malformed = validateAndSanitizeUrl('not-a-url');
    expect(malformed.valid).toBe(false);
  });

  it('validates tag formatting, deduplication, and limits', () => {
    const ok = parseAndValidateTags('Storage, vitest, storage, Web-API');
    expect(ok).toEqual({
      valid: true,
      tags: ['storage', 'vitest', 'web-api'],
    });

    const tooMany = parseAndValidateTags('a, b, c, d, e, f');
    expect(tooMany.valid).toBe(false);
    expect(tooMany.error).toMatch(/5 tags/i);

    const badChars = parseAndValidateTags('valid, <bad>');
    expect(badChars.valid).toBe(false);
  });

  it('rejects invalid resource submissions with field-level errors', () => {
    const result = validateResourceInput({
      title: '<b></b>Hi',
      url: 'javascript:void(0)',
      category: 'InvalidCategory',
      tagsInput: 'one, two, three, four, five, six',
      notes: 'a'.repeat(505),
    });

    expect(result.valid).toBe(false);
    expect(result.errors.title).toBeDefined();
    expect(result.errors.url).toBeDefined();
    expect(result.errors.category).toBeDefined();
    expect(result.errors.tagsInput).toBeDefined();
    expect(result.errors.notes).toBeDefined();
  });

  it('returns sanitized payload on valid resource input', () => {
    const result = validateResourceInput({
      title: '  <em>MDN</em>   Storage   Guide  ',
      url: '  https://developer.mozilla.org/en-US/docs/Web/API/Window/localStorage  ',
      category: 'Reference',
      tagsInput: 'Browser, Storage, browser',
      notes: '  Covers quota limits.\n\nIncludes examples.  ',
    });

    expect(result.valid).toBe(true);
    expect(result.sanitized).toEqual({
      title: 'MDN Storage Guide',
      url: 'https://developer.mozilla.org/en-US/docs/Web/API/Window/localStorage',
      category: 'Reference',
      tags: ['browser', 'storage'],
      notes: 'Covers quota limits.\n\nIncludes examples.',
    });
  });

  it('validates category allowlist', () => {
    expect(isValidCategory('Engineering')).toBe(true);
    expect(isValidCategory('Hacking')).toBe(false);
  });
});

describe('stateSanitizer', () => {
  it('drops tampered items and repairs invalid filter/sort values on rehydration', () => {
    const tampered = {
      version: LOCAL_SCHEMA_VERSION,
      updatedAt: '2026-05-01T00:00:00.000Z',
      data: {
        items: [
          {
            id: 'good-1',
            title: '<script>x</script>Valid Title',
            url: 'https://example.com/docs',
            category: 'Engineering',
            tags: ['API', 'api', 'docs'],
            notes: 'Clean note',
            bookmarked: true,
            createdAt: '2026-05-01T00:00:00.000Z',
            updatedAt: '2026-05-01T00:00:00.000Z',
          },
          {
            id: 'bad-url',
            title: 'Malicious Link',
            url: 'javascript:alert(1)',
            category: 'Engineering',
            tags: [],
            notes: '',
            bookmarked: false,
            createdAt: '2026-05-01T00:00:00.000Z',
            updatedAt: '2026-05-01T00:00:00.000Z',
          },
        ],
        filters: {
          category: 'NonExistent',
          bookmarkedOnly: 'yes',
          tag: 'missing-tag',
        },
        sortOrder: 'random-order',
      },
    };

    const outcome = rehydrateLocalState(tampered);
    expect(outcome.corrupted).toBe(true);
    expect(outcome.state.items).toHaveLength(1);
    expect(outcome.state.items[0]?.title).toBe('xValid Title');
    expect(outcome.state.items[0]?.tags).toEqual(['api', 'docs']);
    expect(outcome.state.filters).toEqual({
      category: 'All',
      bookmarkedOnly: false,
      tag: '',
    });
    expect(outcome.state.sortOrder).toBe('newest');
  });

  it('migrates legacy v0 payloads cleanly and rejects unsupported versions', () => {
    const legacyV0 = {
      items: [
        {
          id: 'legacy-1',
          title: 'Legacy Entry',
          url: 'https://example.org',
          category: 'Design',
          tags: ['ui'],
          notes: '',
          bookmarked: false,
          createdAt: '2026-04-01T00:00:00.000Z',
          updatedAt: '2026-04-01T00:00:00.000Z',
        },
      ],
      filters: { category: 'Design', bookmarkedOnly: false, tag: '' },
      sortOrder: 'title-asc',
    };

    const migrated = rehydrateLocalState(legacyV0);
    expect(migrated.migrated).toBe(true);
    expect(migrated.corrupted).toBe(false);
    expect(migrated.state.items).toHaveLength(1);
    expect(migrated.state.sortOrder).toBe('title-asc');

    const futureVersion = rehydrateLocalState({
      version: 99,
      data: { items: [] },
    });
    expect(futureVersion.corrupted).toBe(true);
    expect(futureVersion.state.items.length).toBeGreaterThan(0);
  });

  it('sanitizes sessionStorage search query and draft payloads', () => {
    const sessionOutcome = rehydrateSessionState({
      version: SESSION_SCHEMA_VERSION,
      updatedAt: '2026-05-01T00:00:00.000Z',
      data: {
        searchQuery: '  <b>vitest</b>  ',
        draft: {
          title: '<img src=x onerror=alert(1)>Draft Title',
          url: 'https://vitest.dev',
          category: 'Invalid',
          tagsInput: 'testing',
          notes: 'Draft notes',
          editingId: null,
          isOpen: true,
        },
      },
    });

    expect(sessionOutcome.corrupted).toBe(true);
    expect(sessionOutcome.state.searchQuery).toBe('vitest');
    expect(sessionOutcome.state.draft.title).toBe('Draft Title');
    expect(sessionOutcome.state.draft.category).toBe('Engineering');
    expect(sessionOutcome.state.draft.isOpen).toBe(true);
  });
});
