import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';
import App from '../../src/App';
import {
  clearMemoryFallback,
  LOCAL_STORAGE_KEY,
  SESSION_STORAGE_KEY,
} from '../../src/storage/storageManager';

describe('Folio Archive DOM integration', () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.sessionStorage.clear();
    clearMemoryFallback();
  });

  it('validates form inputs, shows clear error alerts, and saves sanitized entries', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole('button', { name: /add resource/i }));

    // Submit empty / invalid form
    const titleInput = screen.getByLabelText(/^title$/i);
    const urlInput = screen.getByLabelText(/^url$/i);

    await user.type(titleInput, 'Hi');
    await user.type(urlInput, 'javascript:alert(1)');
    await user.click(screen.getByRole('button', { name: /save resource/i }));

    expect(
      screen.getByText(/title must be at least 3 characters/i)
    ).toBeInTheDocument();
    expect(
      screen.getByText(/unsafe url protocol is not allowed/i)
    ).toBeInTheDocument();

    // Fix inputs with HTML markup that should be sanitized
    await user.clear(titleInput);
    await user.type(titleInput, '<b>TypeScript</b> Handbook');
    await user.clear(urlInput);
    await user.type(urlInput, 'https://www.typescriptlang.org/docs/');
    await user.type(screen.getByLabelText(/tags/i), 'TypeScript, Docs, typescript');
    await user.type(
      screen.getByLabelText(/notes/i),
      'Official <script>x</script>documentation.'
    );

    await user.click(screen.getByRole('button', { name: /save resource/i }));

    // Sanitized title appears in resource list
    expect(
      screen.getByRole('link', { name: /TypeScript Handbook/i })
    ).toBeInTheDocument();
    expect(
      screen.queryByText(/<script>/i)
    ).not.toBeInTheDocument();

    // Persisted in localStorage
    const storedLocal = window.localStorage.getItem(LOCAL_STORAGE_KEY);
    expect(storedLocal).toContain('TypeScript Handbook');
  });

  it('restores durable localStorage and tab-scoped sessionStorage state across reload', async () => {
    const user = userEvent.setup();
    const { unmount } = render(<App />);

    // 1. Durable state changes (localStorage)
    await user.selectOptions(
      screen.getByLabelText(/sort resources/i),
      'title-asc'
    );

    const bookmarkBtn = screen.getByRole('button', {
      name: /bookmark vitest testing framework guide/i,
    });
    await user.click(bookmarkBtn);

    await user.click(screen.getByRole('button', { name: /bookmarked only/i }));

    // 2. Transient tab-scoped state changes (sessionStorage)
    const searchInput = screen.getByLabelText(/search resources/i);
    await user.type(searchInput, 'vitest');

    // Open form and type an unfinished draft
    await user.click(screen.getByRole('button', { name: /add resource/i }));
    await user.type(screen.getByLabelText(/^title$/i), 'Unfinished Draft Title');
    await user.type(screen.getByLabelText(/^url$/i), 'https://example.org/draft');

    // Verify storage split
    const rawLocal = window.localStorage.getItem(LOCAL_STORAGE_KEY)!;
    const rawSession = window.sessionStorage.getItem(SESSION_STORAGE_KEY)!;
    expect(rawLocal).toContain('"sortOrder":"title-asc"');
    expect(rawLocal).toContain('"bookmarkedOnly":true');
    expect(rawLocal).not.toContain('Unfinished Draft Title');
    expect(rawSession).toContain('"searchQuery":"vitest"');
    expect(rawSession).toContain('Unfinished Draft Title');

    // 3. Simulate page reload in the same tab (unmount + remount)
    unmount();
    render(<App />);

    // Durable state restored
    expect(screen.getByLabelText(/sort resources/i)).toHaveValue('title-asc');
    expect(
      screen.getByRole('button', { name: /bookmarked only/i })
    ).toHaveAttribute('aria-pressed', 'true');

    // Session state restored (search query + open unfinished draft)
    expect(screen.getByLabelText(/search resources/i)).toHaveValue('vitest');
    expect(screen.getByLabelText(/^title$/i)).toHaveValue(
      'Unfinished Draft Title'
    );
    expect(screen.getByLabelText(/^url$/i)).toHaveValue(
      'https://example.org/draft'
    );

    // Filtered list still shows bookmarked Vitest item
    const list = screen.getByTestId('resource-list');
    expect(
      within(list).getByRole('link', {
        name: /Vitest Testing Framework Guide/i,
      })
    ).toBeInTheDocument();
  });

  it('keeps search and drafts isolated per tab when sessionStorage is fresh', async () => {
    const user = userEvent.setup();
    const { unmount } = render(<App />);

    await user.selectOptions(
      screen.getByLabelText(/sort resources/i),
      'oldest'
    );
    await user.type(screen.getByLabelText(/search resources/i), 'owasp');

    unmount();
    // Simulate a new browser tab (fresh sessionStorage, shared localStorage)
    window.sessionStorage.clear();
    render(<App />);

    expect(screen.getByLabelText(/sort resources/i)).toHaveValue('oldest');
    expect(screen.getByLabelText(/search resources/i)).toHaveValue('');
  });

  it('recovers from corrupted localStorage and sessionStorage and shows recovery alerts', () => {
    window.localStorage.setItem(LOCAL_STORAGE_KEY, '{corrupted json');
    window.sessionStorage.setItem(SESSION_STORAGE_KEY, 'not-json');

    render(<App />);

    const alerts = screen.getAllByRole('alert');
    expect(alerts.length).toBe(2);
    expect(
      screen.getByText(/corrupted localStorage data was detected/i)
    ).toBeInTheDocument();
    expect(
      screen.getByText(/corrupted sessionStorage draft was detected/i)
    ).toBeInTheDocument();

    // Seeded items still render cleanly
    expect(
      screen.getByRole('link', { name: /MDN Web Storage API Specification/i })
    ).toBeInTheDocument();
  });

  it('resets all localStorage and sessionStorage state upon confirmation', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.selectOptions(
      screen.getByLabelText(/sort resources/i),
      'title-desc'
    );
    await user.type(screen.getByLabelText(/search resources/i), 'storage');
    await user.click(screen.getByRole('button', { name: /add resource/i }));
    await user.type(screen.getByLabelText(/^title$/i), 'Temporary Draft');

    await user.click(screen.getByRole('button', { name: /reset all state/i }));
    await user.click(screen.getByRole('button', { name: /confirm reset/i }));

    expect(window.localStorage.getItem(LOCAL_STORAGE_KEY)).toBeNull();
    expect(window.sessionStorage.getItem(SESSION_STORAGE_KEY)).toBeNull();
    expect(screen.getByLabelText(/sort resources/i)).toHaveValue('newest');
    expect(screen.getByLabelText(/search resources/i)).toHaveValue('');
    expect(screen.queryByLabelText(/^title$/i)).not.toBeInTheDocument();
  });
});
