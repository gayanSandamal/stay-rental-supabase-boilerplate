import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { gtmContainerId, isStaffSession, isUntrackedPath, pushEvent } from '@/lib/analytics/gtm';

describe('gtmContainerId', () => {
  it('accepts a real container id, trimming whitespace from the env var', () => {
    expect(gtmContainerId('GTM-ABC1234')).toBe('GTM-ABC1234');
    expect(gtmContainerId('  GTM-ABC1234\n')).toBe('GTM-ABC1234');
  });

  it('renders nothing when unset', () => {
    expect(gtmContainerId(undefined)).toBeNull();
    expect(gtmContainerId('')).toBeNull();
  });

  it('refuses anything that could break out of the inline script', () => {
    expect(gtmContainerId("GTM-ABC');alert(1);//")).toBeNull();
    expect(gtmContainerId('G-ABC1234')).toBeNull(); // a GA4 id is not a container id
    expect(gtmContainerId('gtm-abc1234')).toBeNull();
  });
});

describe('isUntrackedPath', () => {
  it('excludes the back office and nothing that merely starts with the word', () => {
    expect(isUntrackedPath('/back-office')).toBe(true);
    expect(isUntrackedPath('/back-office/settings')).toBe(true);
    expect(isUntrackedPath('/back-officer')).toBe(false);
    expect(isUntrackedPath('/listings')).toBe(false);
    expect(isUntrackedPath(null)).toBe(false);
  });
});

describe('isStaffSession', () => {
  it('tracks visitors, tenants and landlords', () => {
    expect(isStaffSession(null)).toBe(false);
    expect(isStaffSession({ role: 'tenant' })).toBe(false);
    expect(isStaffSession({ role: 'landlord' })).toBe(false);
  });

  it('never tracks ops, admins, or anyone being impersonated', () => {
    expect(isStaffSession({ role: 'ops' })).toBe(true);
    expect(isStaffSession({ role: 'admin' })).toBe(true);
    expect(isStaffSession({ role: 'tenant', impersonatedBy: { id: 1 } })).toBe(true);
  });
});

describe('pushEvent', () => {
  const g = globalThis as { window?: unknown };
  afterEach(() => {
    delete g.window;
  });

  it('is a no-op on the server', () => {
    expect(() => pushEvent({ event: 'sign_up' })).not.toThrow();
  });

  it('creates the dataLayer before GTM has loaded', () => {
    const w: { dataLayer?: unknown[] } = {};
    g.window = w;
    pushEvent({ event: 'contact_click', channel: 'whatsapp', listing_id: 7 });
    expect(w.dataLayer).toEqual([{ event: 'contact_click', channel: 'whatsapp', listing_id: 7 }]);
  });

  it('never throws into a click handler, even with a hostile dataLayer', () => {
    g.window = { dataLayer: { push() { throw new Error('blocked'); } } };
    expect(() => pushEvent({ event: 'sign_up' })).not.toThrow();
  });
});

describe('GoogleTagManager component', () => {
  const source = readFileSync(join(process.cwd(), 'components/google-tag-manager.tsx'), 'utf-8');

  it('sets consent defaults in the same script that loads gtm.js, before it', () => {
    const consent = source.indexOf("gtag('consent','default'");
    const loader = source.indexOf('gtm.js?id=');
    expect(consent).toBeGreaterThan(-1);
    expect(loader).toBeGreaterThan(consent);
    expect(source.match(/<Script /g)).toHaveLength(1);
  });

  it('denies every advertising signal by default', () => {
    for (const k of ['ad_storage', 'ad_user_data', 'ad_personalization']) {
      expect(source).toContain(`${k}:'denied'`);
    }
  });
});
