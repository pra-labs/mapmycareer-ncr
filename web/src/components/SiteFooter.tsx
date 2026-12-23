'use client';

import React from 'react';
import Link from 'next/link';
import { OPEN_CHOICES_EVENT } from '../lib/fingerprintConsent';

const LINK_CLASS =
  'inline-flex min-h-6 items-center rounded px-1 underline underline-offset-2 hover:text-blue-600 focus-visible:outline-2 focus-visible:outline-blue-500 dark:hover:text-blue-400';

export function SiteFooter({ children }: { children?: React.ReactNode }) {
  return (
    <footer className="relative flex shrink-0 items-center justify-center gap-4 py-1 text-[11px] text-zinc-600 dark:text-zinc-400">
      {children}
      <Link href="/privacy" className={LINK_CLASS}>
        Privacy
      </Link>
      <button type="button" className={LINK_CLASS} onClick={() => window.dispatchEvent(new Event(OPEN_CHOICES_EVENT))}>
        Privacy choices
      </button>
    </footer>
  );
}
