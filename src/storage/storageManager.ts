import {
  createDefaultLocalState,
  createDefaultSessionState,
} from '../data/defaultItems';
import type {
  DurableLocalState,
  StorageNotice,
  StorageScope,
  TransientSessionState,
  VersionedEnvelope,
} from '../types/vault';
import {
  LOCAL_SCHEMA_VERSION,
  rehydrateLocalState,
  rehydrateSessionState,
  SESSION_SCHEMA_VERSION,
} from '../validation/stateSanitizer';

export const LOCAL_STORAGE_KEY = 'folio_archive.durable.v1';
export const SESSION_STORAGE_KEY = 'folio_archive.session.v1';

export interface StorageBackend {
  local?: Pick<Storage, 'getItem' | 'setItem' | 'removeItem'> | null;
  session?: Pick<Storage, 'getItem' | 'setItem' | 'removeItem'> | null;
}

export interface StorageLoadResult<T> {
  state: T;
  notice: StorageNotice | null;
  usedFallback: boolean;
}

export interface StorageSaveResult {
  ok: boolean;
  notice: StorageNotice | null;
}

const memoryFallback = new Map<string, string>();

export function clearMemoryFallback(): void {
  memoryFallback.clear();
}

export function safeJsonParse(
  raw: string
): { ok: true; value: unknown } | { ok: false; error: Error } {
  try {
    return { ok: true, value: JSON.parse(raw) };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err : new Error('Invalid JSON'),
    };
  }
}

function isQuotaExceededError(err: unknown): boolean {
  if (!err || typeof err !== 'object') {
    return false;
  }
  const candidate = err as { name?: string; code?: number };
  return (
    candidate.name === 'QuotaExceededError' ||
    candidate.name === 'NS_ERROR_DOM_QUOTA_REACHED' ||
    candidate.code === 22 ||
    candidate.code === 1014
  );
}

function resolveStorage(
  scope: StorageScope,
  backend?: StorageBackend
): Pick<Storage, 'getItem' | 'setItem' | 'removeItem'> | null {
  if (scope === 'localStorage' && backend && 'local' in backend) {
    return backend.local ?? null;
  }
  if (scope === 'sessionStorage' && backend && 'session' in backend) {
    return backend.session ?? null;
  }
  if (typeof window === 'undefined') {
    return null;
  }
  try {
    return scope === 'localStorage' ? window.localStorage : window.sessionStorage;
  } catch {
    return null;
  }
}

function buildNotice(
  scope: StorageScope,
  kind: StorageNotice['kind'],
  message: string
): StorageNotice {
  return {
    id: `${scope}-${kind}`,
    scope,
    kind,
    message,
  };
}

function readRawFromScope(
  scope: StorageScope,
  key: string,
  backend?: StorageBackend
): { raw: string | null; errorNotice: StorageNotice | null; fromMemory: boolean } {
  const storage = resolveStorage(scope, backend);
  if (!storage) {
    const cached = memoryFallback.get(key) ?? null;
    return {
      raw: cached,
      errorNotice: buildNotice(
        scope,
        'unavailable',
        `${scope} is unavailable in this browser context. Using temporary in-memory storage.`
      ),
      fromMemory: true,
    };
  }

  try {
    const raw = storage.getItem(key);
    return { raw, errorNotice: null, fromMemory: false };
  } catch {
    const cached = memoryFallback.get(key) ?? null;
    return {
      raw: cached,
      errorNotice: buildNotice(
        scope,
        'unavailable',
        `Unable to read ${scope} due to browser privacy restrictions. Using temporary in-memory fallback.`
      ),
      fromMemory: true,
    };
  }
}

function writeEnvelopeToScope<T>(
  scope: StorageScope,
  key: string,
  version: number,
  data: T,
  backend?: StorageBackend
): StorageSaveResult {
  const envelope: VersionedEnvelope<T> = {
    version,
    updatedAt: new Date().toISOString(),
    data,
  };

  let serialized: string;
  try {
    serialized = JSON.stringify(envelope);
  } catch {
    return {
      ok: false,
      notice: buildNotice(
        scope,
        'corrupted',
        `Failed to serialize ${scope} state safely.`
      ),
    };
  }

  memoryFallback.set(key, serialized);

  const storage = resolveStorage(scope, backend);
  if (!storage) {
    return {
      ok: false,
      notice: buildNotice(
        scope,
        'unavailable',
        `${scope} is unavailable. Changes are retained in memory for this session.`
      ),
    };
  }

  try {
    storage.setItem(key, serialized);
    return { ok: true, notice: null };
  } catch (err) {
    if (isQuotaExceededError(err)) {
      return {
        ok: false,
        notice: buildNotice(
          scope,
          'quota',
          `${scope} quota exceeded. Changes are kept in memory until space is freed.`
        ),
      };
    }
    return {
      ok: false,
      notice: buildNotice(
        scope,
        'unavailable',
        `Could not persist to ${scope}. Changes are kept in memory for this session.`
      ),
    };
  }
}

export function loadDurableState(
  backend?: StorageBackend
): StorageLoadResult<DurableLocalState> {
  const defaults = createDefaultLocalState();
  const { raw, errorNotice, fromMemory } = readRawFromScope(
    'localStorage',
    LOCAL_STORAGE_KEY,
    backend
  );

  if (raw === null) {
    return {
      state: defaults,
      notice: errorNotice,
      usedFallback: fromMemory,
    };
  }

  const parsed = safeJsonParse(raw);
  if (!parsed.ok) {
    // Quarantine/repair corrupted localStorage payload immediately
    writeEnvelopeToScope(
      'localStorage',
      LOCAL_STORAGE_KEY,
      LOCAL_SCHEMA_VERSION,
      defaults,
      backend
    );
    return {
      state: defaults,
      notice: buildNotice(
        'localStorage',
        'corrupted',
        'Corrupted localStorage data was detected and safely reset to defaults.'
      ),
      usedFallback: true,
    };
  }

  const outcome = rehydrateLocalState(parsed.value);

  if (outcome.corrupted || outcome.migrated) {
    writeEnvelopeToScope(
      'localStorage',
      LOCAL_STORAGE_KEY,
      LOCAL_SCHEMA_VERSION,
      outcome.state,
      backend
    );
  }

  if (outcome.corrupted) {
    return {
      state: outcome.state,
      notice: buildNotice(
        'localStorage',
        'corrupted',
        'Some invalid or tampered entries in localStorage were sanitized or repaired.'
      ),
      usedFallback: true,
    };
  }

  if (outcome.migrated) {
    return {
      state: outcome.state,
      notice: buildNotice(
        'localStorage',
        'migrated',
        'Saved library preferences were upgraded to the latest schema version.'
      ),
      usedFallback: false,
    };
  }

  return {
    state: outcome.state,
    notice: errorNotice,
    usedFallback: fromMemory,
  };
}

export function saveDurableState(
  state: DurableLocalState,
  backend?: StorageBackend
): StorageSaveResult {
  return writeEnvelopeToScope(
    'localStorage',
    LOCAL_STORAGE_KEY,
    LOCAL_SCHEMA_VERSION,
    state,
    backend
  );
}

export function loadSessionState(
  backend?: StorageBackend
): StorageLoadResult<TransientSessionState> {
  const defaults = createDefaultSessionState();
  const { raw, errorNotice, fromMemory } = readRawFromScope(
    'sessionStorage',
    SESSION_STORAGE_KEY,
    backend
  );

  if (raw === null) {
    return {
      state: defaults,
      notice: errorNotice,
      usedFallback: fromMemory,
    };
  }

  const parsed = safeJsonParse(raw);
  if (!parsed.ok) {
    writeEnvelopeToScope(
      'sessionStorage',
      SESSION_STORAGE_KEY,
      SESSION_SCHEMA_VERSION,
      defaults,
      backend
    );
    return {
      state: defaults,
      notice: buildNotice(
        'sessionStorage',
        'corrupted',
        'Corrupted sessionStorage draft was detected and safely cleared.'
      ),
      usedFallback: true,
    };
  }

  const outcome = rehydrateSessionState(parsed.value);
  if (outcome.corrupted) {
    writeEnvelopeToScope(
      'sessionStorage',
      SESSION_STORAGE_KEY,
      SESSION_SCHEMA_VERSION,
      outcome.state,
      backend
    );
    return {
      state: outcome.state,
      notice: buildNotice(
        'sessionStorage',
        'corrupted',
        'Invalid tab draft fields in sessionStorage were sanitized.'
      ),
      usedFallback: true,
    };
  }

  return {
    state: outcome.state,
    notice: errorNotice,
    usedFallback: fromMemory,
  };
}

export function saveSessionState(
  state: TransientSessionState,
  backend?: StorageBackend
): StorageSaveResult {
  return writeEnvelopeToScope(
    'sessionStorage',
    SESSION_STORAGE_KEY,
    SESSION_SCHEMA_VERSION,
    state,
    backend
  );
}

export function resetAllPersistedState(backend?: StorageBackend): {
  local: DurableLocalState;
  session: TransientSessionState;
  notices: StorageNotice[];
} {
  memoryFallback.delete(LOCAL_STORAGE_KEY);
  memoryFallback.delete(SESSION_STORAGE_KEY);

  const notices: StorageNotice[] = [];

  const localStore = resolveStorage('localStorage', backend);
  if (localStore) {
    try {
      localStore.removeItem(LOCAL_STORAGE_KEY);
    } catch {
      notices.push(
        buildNotice(
          'localStorage',
          'unavailable',
          'Could not clear localStorage directly; defaults restored in memory.'
        )
      );
    }
  }

  const sessionStore = resolveStorage('sessionStorage', backend);
  if (sessionStore) {
    try {
      sessionStore.removeItem(SESSION_STORAGE_KEY);
    } catch {
      notices.push(
        buildNotice(
          'sessionStorage',
          'unavailable',
          'Could not clear sessionStorage directly; defaults restored in memory.'
        )
      );
    }
  }

  return {
    local: createDefaultLocalState(),
    session: createDefaultSessionState(),
    notices,
  };
}
