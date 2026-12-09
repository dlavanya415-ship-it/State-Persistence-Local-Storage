# Folio Archive — Research & Bookmark Vault

Folio Archive is a client-side research and bookmark management application built with HTML5, CSS3 (Tailwind CSS v4), TypeScript/JavaScript, React, Vite, and Vitest. It demonstrates resilient dual-storage state persistence, strict input validation and sanitization, versioned schemas, and automated unit and DOM integration testing.

---

## Architectural Design Choices

### 1. Dual-Storage State Split (`localStorage` vs. `sessionStorage`)

The application intentionally separates durable user data from ephemeral, tab-scoped workspace state:

- **Durable State (`localStorage` key: `folio_archive.durable.v1`)**
  - **What lives here:** Saved resource items, bookmark flags, active sidebar filters (`category`, `bookmarkedOnly`, `tag`), and `sortOrder`.
  - **Why `localStorage`:** Bookmarks, saved references, and preferred library organization should survive browser restarts and remain synchronized across tabs opened to the same origin.
- **Transient Tab-Scoped State (`sessionStorage` key: `folio_archive.session.v1`)**
  - **What lives here:** Live `searchQuery` and active `draft` form state (`title`, `url`, `category`, `tagsInput`, `notes`, `editingId`, `isOpen`).
  - **Why `sessionStorage`:** Searching for a specific topic or drafting a new entry in one tab should survive an accidental page reload in that tab without clobbering a different search or draft happening simultaneously in another browser tab.

### 2. Schema Versioning & Rehydration Sanitization

Persisted browser storage is treated as **untrusted external input**, because stored values can become stale across releases or be manually tampered with in DevTools.

- **Versioned Envelope Format:** Every write to `localStorage` or `sessionStorage` wraps the state payload in a typed envelope:
  ```json
  {
    "version": 1,
    "updatedAt": "2026-05-20T08:20:00.000Z",
    "data": { ... }
  }
  ```
- **Forward & Backward Schema Handling:**
  - `LOCAL_SCHEMA_VERSION = 1` and `SESSION_SCHEMA_VERSION = 1` are checked on load (`src/validation/stateSanitizer.ts`).
  - Legacy unversioned or `version: 0` payloads in `localStorage` are migrated automatically to `v1` and re-persisted with a migration notice.
  - Unknown future versions (`version > 1`) or non-object payloads are rejected safely and fall back to clean defaults.
- **Validation & Sanitization Pipeline (`src/validation/itemValidator.ts` & `src/validation/stateSanitizer.ts`):**
  - **On Form Submission:** `validateResourceInput` enforces title length (`3–120` chars), strips ASCII control characters and HTML tags/angle brackets, validates URLs against an explicit `http:` / `https:` allowlist (blocking `javascript:`, `data:`, `vbscript:`, and `file:` schemes), restricts categories to a closed enum (`Engineering`, `Design`, `Research`, `Tooling`, `Reference`), caps tags (`<= 5` unique tags, `<= 24` chars each), and displays clear field-level `role="alert"` errors.
  - **On Storage Rehydration:** Every field read from `localStorage` or `sessionStorage` passes through `rehydrateLocalState` / `rehydrateSessionState`. Malformed items or items with unsafe URLs are dropped, HTML/control characters are stripped, invalid `sortOrder` or `category` values fall back to safe defaults, and stale `tag` filters that no longer match any item are cleared.

### 3. Error Resilience & Fallback Behavior

All browser storage interactions are isolated inside `src/storage/storageManager.ts` behind defensive wrappers:

- **Safe JSON Parsing (`safeJsonParse`):** Wraps `JSON.parse` in `try/catch`. Corrupted JSON never crashes the React tree; instead, the corrupted entry is repaired with valid default JSON and a dismissible recovery banner alerts the user.
- **Quota & Availability Guards:** Every `getItem`, `setItem`, and `removeItem` call is wrapped in `try/catch`:
  - `QuotaExceededError` (or `NS_ERROR_DOM_QUOTA_REACHED` / legacy error codes `22` / `1014`) is caught cleanly and surfaced as a non-fatal warning notice.
  - `SecurityError` or disabled storage (e.g., strict private browsing or sandboxed iframes) triggers an automatic **in-memory fallback map** (`memoryFallback`) so users can continue working during the session without uncaught exceptions.
- **Two-Step State Reset:** Clicking **Reset All State** requires explicit inline confirmation before removing both `localStorage` and `sessionStorage` keys and restoring clean defaults.

---

## Project Structure

```text
src/
  components/
    ResourceCard.tsx       # Resource row/card with safe links and bookmark/edit/delete actions
    ResourceForm.tsx       # Tab-scoped draft form with field-level validation feedback
    SidebarFilters.tsx     # Durable category, scope, tag filters and state reset controls
  data/
    defaultItems.ts        # Initial seed resources and default state factories
  hooks/
    useVaultState.ts       # Dual-storage state coordination hook
  storage/
    storageManager.ts      # Safe JSON parsing, versioned read/write, quota/security fallbacks
  types/
    vault.ts               # TypeScript domain and schema definitions
  utils/
    filterAndSort.ts       # Pure search, filtering, sorting, and tag aggregation helpers
  validation/
    itemValidator.ts       # Input validation and XSS/control-char sanitization
    stateSanitizer.ts      # Schema versioning, migration, and rehydration sanitization
  App.tsx                  # Main application layout
tests/
  setup.ts                 # Vitest + @testing-library/jest-dom setup
  unit/
    validation.test.ts     # Validation, sanitization, and schema rehydration tests
    storage.test.ts        # Corrupted JSON, QuotaExceededError, SecurityError, and reset tests
  integration/
    app.test.tsx           # Full DOM tests: validation UI, reload restoration, tab isolation, reset
```

---

## Local Setup & Commands

### Prerequisites

- Node.js 20+ and npm

### Install Dependencies

```bash
npm install
```

### Run Development Server

```bash
npm run dev
```

### Run Automated Tests (Vitest)

Run the full unit and DOM integration test suite once:

```bash
npm test
```

Run Vitest in watch mode during development:

```bash
npm run test:watch
```

### Type-Check & Production Build

```bash
npm run lint
npm run build
```
