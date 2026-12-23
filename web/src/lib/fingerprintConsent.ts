/**
 * Visitor-fingerprint consent state. The choice lives in localStorage; when storage is unavailable
 * it is kept in memory for the life of the page, so the banner asks again on the next load.
 */

export type ConsentChoice = 'accepted' | 'declined';

export const CONSENT_KEY = 'mmc_fp_consent';
export const SENT_KEY = 'mmc_fp_sent';
export const OPEN_CHOICES_EVENT = 'mmc:privacy-choices';

let memoryChoice: ConsentChoice | null = null;
let sentInMemory = false;
const listeners = new Set<() => void>();

export function getConsent(): ConsentChoice | null {
  // A choice that could not be persisted wins over whatever stale value storage still holds.
  if (memoryChoice) return memoryChoice;
  try {
    const stored = window.localStorage.getItem(CONSENT_KEY);
    return stored === 'accepted' || stored === 'declined' ? stored : null;
  } catch {
    return null;
  }
}

export function setConsent(choice: ConsentChoice): void {
  try {
    window.localStorage.setItem(CONSENT_KEY, choice);
    memoryChoice = null;
  } catch {
    memoryChoice = choice;
  }
  listeners.forEach((listener) => listener());
}

export function subscribeConsent(listener: () => void): () => void {
  listeners.add(listener);
  // Picks up a choice made or withdrawn in another tab.
  window.addEventListener('storage', listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener('storage', listener);
  };
}

function alreadySent(): boolean {
  try {
    return sentInMemory || window.sessionStorage.getItem(SENT_KEY) === '1';
  } catch {
    return sentInMemory;
  }
}

function markSent(): void {
  sentInMemory = true;
  try {
    window.sessionStorage.setItem(SENT_KEY, '1');
  } catch {
    // In-memory flag still prevents a repeat on this page.
  }
}

/**
 * Computes the fingerprint and sends it to Umami, at most once per browser session.
 * Does nothing unless consent is 'accepted', and re-checks after every await.
 */
export async function reportFingerprint(retries = 20, delayMs = 500): Promise<void> {
  if (getConsent() !== 'accepted' || alreadySent()) return;

  const { default: FingerprintJS } = await import('@fingerprintjs/fingerprintjs');
  if (getConsent() !== 'accepted') return;

  // monitoring: false stops the library's own request to openfpcdn.io.
  const agent = await FingerprintJS.load({ monitoring: false });
  const { visitorId, version } = await agent.get();

  // The Umami script loads independently and may not be ready yet.
  for (let attempt = 0; attempt <= retries; attempt++) {
    if (getConsent() !== 'accepted' || alreadySent()) return;
    if (window.umami?.track) {
      // Deliberately not trackEvent(): its phone-number redaction would mangle digit runs in the hex id.
      window.umami.track('visitor_fingerprint', { visitorId, version });
      markSent();
      return;
    }
    await new Promise((resolve) => setTimeout(resolve, delayMs));
  }
}
