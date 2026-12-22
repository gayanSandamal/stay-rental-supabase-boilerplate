import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { CONSENT_DEFAULT_SCRIPT, parseConsentCookie } from '@/lib/analytics/consent';

/** Runs the inline default with a given cookie string and returns what it told gtag. */
function runDefault(cookie: string) {
  const calls: unknown[][] = [];
  const gtag = (...args: unknown[]) => calls.push(args);
  new Function('document', 'gtag', CONSENT_DEFAULT_SCRIPT)({ cookie }, gtag);
  expect(calls).toHaveLength(1);
  const [cmd, kind, state] = calls[0] as [string, string, Record<string, string>];
  expect(cmd).toBe('consent');
  expect(kind).toBe('default');
  return state;
}

describe('consent default (runs before gtm.js)', () => {
  it('denies analytics until the visitor has accepted — silence is not consent', () => {
    expect(runDefault('').analytics_storage).toBe('denied');
    expect(runDefault('er_lang=si').analytics_storage).toBe('denied');
    expect(runDefault('er_consent=denied').analytics_storage).toBe('denied');
  });

  it('grants analytics only on an explicit yes', () => {
    expect(runDefault('er_lang=en; er_consent=granted').analytics_storage).toBe('granted');
  });

  it('does not read a look-alike cookie as consent', () => {
    expect(runDefault('x_er_consent=granted').analytics_storage).toBe('denied');
    expect(runDefault('er_consent=grantedish').analytics_storage).toBe('denied');
  });

  it('denies every advertising signal, whatever the answer', () => {
    for (const cookie of ['', 'er_consent=granted']) {
      const state = runDefault(cookie);
      for (const k of ['ad_storage', 'ad_user_data', 'ad_personalization']) {
        expect(state[k]).toBe('denied');
      }
    }
  });
});

describe('parseConsentCookie', () => {
  it('reads only the two known answers', () => {
    expect(parseConsentCookie('a=1; er_consent=granted')).toBe('granted');
    expect(parseConsentCookie('er_consent=denied')).toBe('denied');
    expect(parseConsentCookie('er_consent=yes')).toBeNull();
    expect(parseConsentCookie(null)).toBeNull();
  });
});

describe('consent banner', () => {
  const source = readFileSync(join(process.cwd(), 'components/consent-banner.tsx'), 'utf-8');

  it('gives "Essential only" and "Accept" the same styling — no nudged yes', () => {
    const classes = [...source.matchAll(/className=\{`\$\{button\} ([^`]+)`\}/g)].map((m) => m[1]);
    expect(classes).toHaveLength(2);
    expect(classes[0]).toBe(classes[1]);
  });
});
