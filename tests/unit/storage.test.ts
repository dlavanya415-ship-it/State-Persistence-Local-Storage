import { beforeEach, describe, expect, it } from 'vitest';
import {
  createDefaultLocalState,
  createDefaultSessionState,
} from '../../src/data/defaultItems';
import {
  clearMemoryFallback,
  loadDurableState,
  loadSessionState,
  LOCAL_STORAGE_KEY,
  resetAllPersistedState,
  safeJsonParse,
  saveDurableState,
  saveSessionState,
  SESSION_STORAGE_KEY,
  type StorageBackend,
} from '../../src/storage/storageManager';

describe('storageManager', () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.sessionStorage.clear();
    clearMemoryFallback();
  });

  it('parses valid JSON and catches malformed JSON safely', () => {
    expect(safeJsonParse('{"ok":true}')).toEqual({
      ok: true,
      value: { ok: true },
    });

    const invalid = safeJsonParse('{broken json');
    expect(invalid.ok).toBe(false);
  });

  it('recovers cleanly from corrupted localStorage and sessionStorage JSON', () => {
    window.localStorage.setItem(LOCAL_STORAGE_KEY, '{not-valid-json');
    window.sessionStorage.setItem(SESSION_STORAGE_KEY, '<<<corrupted>>>');

    const localResult = loadDurableState();
    expect(localResult.usedFallback).toBe(true);
    expect(localResult.notice?.kind).toBe('corrupted');
    expect(localResult.state.items.length).toBeGreaterThan(0);

    // Storage should now be repaired with valid JSON
    const repairedRaw = window.localStorage.getItem(LOCAL_STORAGE_KEY);
    expect(repairedRaw).not.toBeNull();
    expect(safeJsonParse(repairedRaw!).ok).toBe(true);

    const sessionResult = loadSessionState();
    expect(sessionResult.usedFallback).toBe(true);
    expect(sessionResult.notice?.kind).toBe('corrupted');
    expect(sessionResult.state.searchQuery).toBe('');
  });

  it('handles QuotaExceededError gracefully and retains state in memory fallback', () => {
    const quotaError = new DOMException('Quota exceeded', 'QuotaExceededError');
    const throwingBackend: StorageBackend = {
      local: {
        getItem: () => null,
        setItem: () => {
          throw quotaError;
        },
        removeItem: () => {},
      },
      session: {
        getItem: () => null,
        setItem: () => {
          throw quotaError;
        },
        removeItem: () => {},
      },
    };

    const state = createDefaultLocalState();
    state.sortOrder = 'title-asc';
    const saveLocal = saveDurableState(state, throwingBackend);
    expect(saveLocal.ok).toBe(false);
    expect(saveLocal.notice?.kind).toBe('quota');
    expect(saveLocal.notice?.scope).toBe('localStorage');

    const sessionState = createDefaultSessionState();
    sessionState.searchQuery = 'vitest';
    const saveSession = saveSessionState(sessionState, throwingBackend);
    expect(saveSession.ok).toBe(false);
    expect(saveSession.notice?.kind).toBe('quota');
    expect(saveSession.notice?.scope).toBe('sessionStorage');
  });

  it('handles unavailable storage (SecurityError) on read and write without throwing', () => {
    const securityBackend: StorageBackend = {
      local: {
        getItem: () => {
          throw new DOMException('Access denied', 'SecurityError');
        },
        setItem: () => {
          throw new DOMException('Access denied', 'SecurityError');
        },
        removeItem: () => {
          throw new DOMException('Access denied', 'SecurityError');
        },
      },
      session: null,
    };

    const loadedLocal = loadDurableState(securityBackend);
    expect(loadedLocal.usedFallback).toBe(true);
    expect(loadedLocal.notice?.kind).toBe('unavailable');
    expect(loadedLocal.state.items.length).toBeGreaterThan(0);

    const loadedSession = loadSessionState(securityBackend);
    expect(loadedSession.usedFallback).toBe(true);
    expect(loadedSession.notice?.kind).toBe('unavailable');

    const resetResult = resetAllPersistedState(securityBackend);
    expect(resetResult.notices.length).toBeGreaterThan(0);
    expect(resetResult.local.sortOrder).toBe('newest');
  });

  it('clears both storage scopes on resetAllPersistedState', () => {
    const durable = createDefaultLocalState();
    durable.sortOrder = 'title-desc';
    saveDurableState(durable);

    const session = createDefaultSessionState();
    session.searchQuery = 'aria';
    saveSessionState(session);

    expect(window.localStorage.getItem(LOCAL_STORAGE_KEY)).not.toBeNull();
    expect(window.sessionStorage.getItem(SESSION_STORAGE_KEY)).not.toBeNull();

    const reset = resetAllPersistedState();
    expect(window.localStorage.getItem(LOCAL_STORAGE_KEY)).toBeNull();
    expect(window.sessionStorage.getItem(SESSION_STORAGE_KEY)).toBeNull();
    expect(reset.local.sortOrder).toBe('newest');
    expect(reset.session.searchQuery).toBe('');
  });
});
