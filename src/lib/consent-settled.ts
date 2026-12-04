'use client';

import { useEffect, useState } from 'react';

/**
 * True once the visitor saved a cookie choice and the consent banner / preferences
 * dialog is closed (vanilla-cookieconsent flags both with classes on <html>).
 */
function isConsentSettled(): boolean {
  const html = document.documentElement.classList;
  return /(?:^|;\s*)cc_cookie=/.test(document.cookie) && !html.contains('show--consent') && !html.contains('show--preferences');
}

/** Lets promotional UI wait until the cookie banner no longer covers the page. */
export function useConsentSettled(): boolean {
  const [settled, setSettled] = useState(false);
  useEffect(() => {
    const sync = () => setSettled(isConsentSettled());
    sync();
    // the CMP toggles its classes when the banner or dialog opens/closes...
    const observer = new MutationObserver(sync);
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    // ...and fires this once the choice is stored
    window.addEventListener('cc:onConsent', sync);
    return () => {
      observer.disconnect();
      window.removeEventListener('cc:onConsent', sync);
    };
  }, []);
  return settled;
}
