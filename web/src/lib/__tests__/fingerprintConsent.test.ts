import { describe, it, expect, vi, beforeEach } from 'vitest';

const ID = '1234567890abcdef1234567890123456';
const load = vi.fn(async () => ({ get: async () => ({ visitorId: ID, version: '5.0.0' }) }));
vi.mock('@fingerprintjs/fingerprintjs', () => ({ default: { load } }));

describe('fingerprint consent', () => {
  const track = vi.fn();
  let consent: typeof import('../fingerprintConsent');

  beforeEach(async () => {
    vi.resetModules();
    load.mockClear();
    track.mockClear();
    window.localStorage.clear();
    window.sessionStorage.clear();
    window.umami = { track };
    consent = await import('../fingerprintConsent');
  });

  it('does nothing before a choice or after decline', async () => {
    await consent.reportFingerprint();
    consent.setConsent('declined');
    await consent.reportFingerprint();
    expect(load).not.toHaveBeenCalled();
    expect(track).not.toHaveBeenCalled();
  });

  it('sends the unmodified id once per session with monitoring off', async () => {
    consent.setConsent('accepted');
    await consent.reportFingerprint();
    await consent.reportFingerprint();
    expect(load).toHaveBeenCalledWith({ monitoring: false });
    expect(track).toHaveBeenCalledTimes(1);
    expect(track).toHaveBeenCalledWith('visitor_fingerprint', { visitorId: ID, version: '5.0.0' });
  });

  it('sends nothing if consent is withdrawn while waiting for Umami', async () => {
    window.umami = undefined;
    consent.setConsent('accepted');
    const pending = consent.reportFingerprint(5, 5);
    await new Promise((r) => setTimeout(r, 8));
    consent.setConsent('declined');
    window.umami = { track };
    await pending;
    expect(track).not.toHaveBeenCalled();
  });

  it('keeps the choice in memory when storage throws', () => {
    const spy = vi.spyOn(window.localStorage, 'setItem').mockImplementation(() => {
      throw new Error('blocked');
    });
    consent.setConsent('declined');
    expect(consent.getConsent()).toBe('declined');
    spy.mockRestore();
  });
});
