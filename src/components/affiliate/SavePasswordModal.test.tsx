import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, render, screen, waitFor } from '@testing-library/react';
import SavePasswordModal, { shouldShowSavePrompt } from './SavePasswordModal';

const dialog = () => screen.queryByRole('dialog');
const settleConsent = () => {
  document.cookie = `cc_cookie=${encodeURIComponent('{"categories":["necessary"]}')}; path=/`;
};

describe('SavePasswordModal', () => {
  const gtag = vi.fn();
  const views = () => gtag.mock.calls.filter(([, name]) => name === 'save_modal_view').length;

  beforeEach(() => {
    gtag.mockClear();
    vi.stubGlobal('gtag', gtag);
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
    document.cookie = 'cc_cookie=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT';
    document.documentElement.className = '';
    localStorage.clear();
    sessionStorage.clear();
  });

  it('waits until the cookie banner is answered', async () => {
    document.documentElement.classList.add('show--consent');
    render(<SavePasswordModal locale="en" open onClose={() => {}} />);
    await new Promise((r) => setTimeout(r, 50));
    expect(dialog()).toBeNull();
    expect(shouldShowSavePrompt()).toBe(true); // a hidden prompt does not use up the limit

    settleConsent();
    act(() => document.documentElement.classList.remove('show--consent'));
    await waitFor(() => expect(dialog()).not.toBeNull());
  });

  it('counts one view even when the parent re-renders with a new onClose', async () => {
    settleConsent();
    const { rerender } = render(<SavePasswordModal locale="en" open onClose={() => {}} />);
    await waitFor(() => expect(dialog()).not.toBeNull());
    rerender(<SavePasswordModal locale="en" open onClose={() => {}} />);
    rerender(<SavePasswordModal locale="en" open onClose={() => {}} />);
    expect(views()).toBe(1);
  });

  it('appears once per session and twice per browser', async () => {
    settleConsent();
    for (const allowedNextSession of [true, false]) {
      expect(shouldShowSavePrompt()).toBe(true);
      const { unmount } = render(<SavePasswordModal locale="en" open onClose={() => {}} />);
      await waitFor(() => expect(dialog()).not.toBeNull());
      unmount();
      expect(shouldShowSavePrompt()).toBe(false);

      sessionStorage.clear(); // a new session
      expect(shouldShowSavePrompt()).toBe(allowedNextSession);
    }
  });
});
