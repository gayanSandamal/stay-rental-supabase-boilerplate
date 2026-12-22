import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import {
  activeFilterNames,
  filterSignature,
  gtmContainerId,
  isStaffSession,
  isUntrackedPath,
  pushEvent,
  sanitizeSearchTerm,
} from '@/lib/analytics/gtm';
import { FILTER_KEYS } from '@/lib/listings/filter-params';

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

describe('sanitizeSearchTerm', () => {
  it('normalises the term and drops empties', () => {
    expect(sanitizeSearchTerm('  Colombo   3 ')).toBe('colombo 3');
    expect(sanitizeSearchTerm('')).toBeNull();
    expect(sanitizeSearchTerm(null)).toBeNull();
  });

  it('never sends a phone number to Google, however it is written', () => {
    for (const raw of ['0771234567', '+94 77 123 4567', '077-123-4567', 'call 077.123.4567 kandy']) {
      expect(sanitizeSearchTerm(raw)).not.toMatch(/\d{3}/);
    }
    expect(sanitizeSearchTerm('call 0771234567 kandy')).toBe('call [number] kandy');
  });

  it('keeps short numbers that are part of a place or a size', () => {
    expect(sanitizeSearchTerm('Colombo 07')).toBe('colombo 07');
    expect(sanitizeSearchTerm('2 bedroom 1200 sqft')).toBe('2 bedroom 1200 sqft');
  });

  it('fits GA\'s 100-character parameter limit', () => {
    expect(sanitizeSearchTerm('a'.repeat(300))!.length).toBe(100);
  });
});

describe('filter events', () => {
  const p = (q: string) => new URLSearchParams(q);

  it('names the filters a renter set, sorted, without search, sort or paging', () => {
    expect(
      activeFilterNames(p('search=kandy&city=Kandy&powerBackup=true&page=2&sortBy=price_asc'), FILTER_KEYS)
    ).toEqual(['city', 'powerBackup']);
  });

  it('treats an unchecked box or an empty field as not set', () => {
    expect(activeFilterNames(p('powerBackup=false&city='), FILTER_KEYS)).toEqual([]);
  });

  it('sees a changed value as a new apply, and param order as the same one', () => {
    expect(filterSignature(p('maxPrice=50000&city=Kandy'), FILTER_KEYS)).toBe(
      filterSignature(p('city=Kandy&maxPrice=50000'), FILTER_KEYS)
    );
    expect(filterSignature(p('maxPrice=50000'), FILTER_KEYS)).not.toBe(
      filterSignature(p('maxPrice=60000'), FILTER_KEYS)
    );
  });
});

describe('listing_view', () => {
  const source = readFileSync(join(process.cwd(), 'components/listing-view-tracker.tsx'), 'utf-8');
  it('is pushed by the tracker the listing page already renders', () => {
    expect(source).toContain("event: 'listing_view'");
  });
});
