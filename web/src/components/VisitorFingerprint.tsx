'use client';

import React, { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import Link from 'next/link';
import '../lib/analytics'; // window.umami type
import {
  ConsentChoice,
  OPEN_CHOICES_EVENT,
  getConsent,
  reportFingerprint,
  setConsent,
  subscribeConsent,
} from '../lib/fingerprintConsent';

const BUTTON_CLASS =
  'min-h-[44px] flex-1 rounded-lg border border-blue-600 bg-blue-600 px-4 text-xs font-bold text-white transition-colors hover:bg-blue-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-500 sm:flex-none sm:min-w-28';

export function VisitorFingerprint() {
  // 'loading' on the server and during hydration, so the banner never flashes for a returning visitor.
  const consent = useSyncExternalStore<ConsentChoice | null | 'loading'>(subscribeConsent, getConsent, () => 'loading');
  const [reopened, setReopened] = useState(false);
  const bannerRef = useRef<HTMLElement>(null);
  const openerRef = useRef<HTMLElement | null>(null);
  const isOpen = consent === null || (reopened && consent !== 'loading');

  useEffect(() => {
    if (consent !== 'accepted') return;
    reportFingerprint().catch(() => {
      // Analytics must never break the page.
    });
  }, [consent]);

  useEffect(() => {
    const open = () => {
      openerRef.current = document.activeElement as HTMLElement | null;
      setReopened(true);
      // Wait for the banner to render when it was closed.
      requestAnimationFrame(() => bannerRef.current?.focus());
    };
    window.addEventListener(OPEN_CHOICES_EVENT, open);
    return () => window.removeEventListener(OPEN_CHOICES_EVENT, open);
  }, []);

  // Reserve the banner's height so it never covers the map, job list or their controls.
  useEffect(() => {
    const banner = bannerRef.current;
    if (!isOpen || !banner) return;
    const root = document.documentElement;
    const update = () => {
      root.style.setProperty('--consent-h', `${banner.offsetHeight}px`);
      window.dispatchEvent(new Event('mapInvalidateSize'));
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(banner);
    return () => {
      observer.disconnect();
      root.style.removeProperty('--consent-h');
      requestAnimationFrame(() => window.dispatchEvent(new Event('mapInvalidateSize')));
    };
  }, [isOpen]);

  const close = () => {
    setReopened(false);
    openerRef.current?.focus();
    openerRef.current = null;
  };

  const choose = (choice: ConsentChoice) => {
    setConsent(choice);
    close();
  };

  if (!isOpen) return null;

  return (
    <section
      ref={bannerRef}
      tabIndex={-1}
      aria-label="Privacy choices"
      onKeyDown={(e) => {
        if (e.key === 'Escape' && reopened) close();
      }}
      className="fixed inset-x-0 bottom-0 z-40 flex max-h-[50dvh] flex-col gap-2 overflow-y-auto border-t border-zinc-200 bg-white px-4 py-3 text-xs text-zinc-700 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-blue-500 sm:flex-row sm:items-center sm:justify-between sm:gap-4 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300"
      style={{ paddingBottom: 'calc(env(safe-area-inset-bottom, 0px) + 0.75rem)' }}
    >
      <p>
        May we identify your browser with a device fingerprint, to count and recognise returning visitors?{' '}
        <Link href="/privacy" className="font-semibold text-blue-600 underline dark:text-blue-400">
          Privacy details
        </Link>
        {consent && <span className="block font-semibold">Current choice: {consent}.</span>}
      </p>
      <div className="flex shrink-0 gap-2">
        <button type="button" className={BUTTON_CLASS} onClick={() => choose('accepted')}>
          Accept
        </button>
        <button type="button" className={BUTTON_CLASS} onClick={() => choose('declined')}>
          Decline
        </button>
      </div>
    </section>
  );
}
