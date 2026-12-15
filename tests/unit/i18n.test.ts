import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  LOCALE_COOKIE,
  LOCALE_HEAD_SCRIPT,
  parseLocaleCookie,
  suggestLocale,
} from '@/lib/i18n/config';
import { en } from '@/lib/i18n/messages/en';
import { si } from '@/lib/i18n/messages/si';
import { parseRich, richTags, translate, type MessageKey } from '@/lib/i18n/translate';
import { FREE_BADGE, FREE_BADGE_PAID, FREE_PROMISE, FREE_PROMISE_PAID } from '@/lib/free-copy';
import { featureFlagDefaults, featureFlagMeta } from '@/lib/feature-flags';

const keys = Object.keys(en) as MessageKey[];
const placeholders = (s: string) => (s.match(/\{\w+\}/g) ?? []).sort();

describe('Sinhala catalogue', () => {
  it('translates every key, with no blanks and no English left behind', () => {
    for (const k of keys) {
      expect(si[k], k).toBeTruthy();
      expect(si[k].trim(), k).not.toBe('');
    }
    expect(Object.keys(si).sort()).toEqual([...keys].sort());
  });

  it('keeps every styled span and placeholder', () => {
    for (const k of keys) {
      expect(richTags(si[k]), k).toEqual(richTags(en[k]));
      expect(placeholders(si[k]), k).toEqual(placeholders(en[k]));
    }
  });

  it('is actually Sinhala wherever the English has prose', () => {
    const SINHALA = /[඀-෿]/;
    for (const k of keys) {
      // Search placeholders deliberately stay in Latin script (see si.ts rule 3).
      if (k === 'header.searchPlaceholder') continue;
      expect(si[k], k).toMatch(SINHALA);
    }
  });

  it('never positions the platform as cheap — free of charge only (CLAUDE.md)', () => {
    for (const k of keys) {
      expect(en[k], k).not.toMatch(/affordable|budget|best value|cheap/i);
      expect(si[k], k).not.toMatch(/ලාභ|අඩු මිල/);
    }
  });

  it('mirrors lib/free-copy.ts, so the hero cannot drift from the rest of the site', () => {
    expect(en['free.badge']).toBe(FREE_BADGE);
    expect(en['free.badgePaid']).toBe(FREE_BADGE_PAID);
    expect(en['free.promise']).toBe(FREE_PROMISE);
    expect(en['free.promisePaid']).toBe(FREE_PROMISE_PAID);
  });
});

describe('translate', () => {
  it('returns the locale string and fills placeholders', () => {
    expect(translate('si', 'nav.home')).toBe(si['nav.home']);
    expect(translate('en', 'nav.home')).toBe('Home');
  });

  it('falls back to English for a missing translation instead of a key or a blank', () => {
    const original = si['nav.home'];
    (si as Record<string, string>)['nav.home'] = '';
    try {
      expect(translate('si', 'nav.home')).toBe('Home');
    } finally {
      (si as Record<string, string>)['nav.home'] = original;
    }
  });
});

describe('parseRich', () => {
  it('splits tagged spans wherever the language puts them', () => {
    expect(parseRich('a <b>c</b> d <x>y</x>')).toEqual([
      { tag: null, text: 'a ' },
      { tag: 'b', text: 'c' },
      { tag: null, text: ' d ' },
      { tag: 'x', text: 'y' },
    ]);
  });

  it('leaves an unmatched tag as text rather than swallowing the rest', () => {
    expect(parseRich('a <b>c d')).toEqual([{ tag: null, text: 'a <b>c d' }]);
  });
});

describe('language cookie', () => {
  it('reads only a known locale from the cookie string', () => {
    expect(parseLocaleCookie(`foo=1; ${LOCALE_COOKIE}=si; bar=2`)).toBe('si');
    expect(parseLocaleCookie(`${LOCALE_COOKIE}=en`)).toBe('en');
    expect(parseLocaleCookie(`${LOCALE_COOKIE}=fr`)).toBeNull();
    expect(parseLocaleCookie(`x${LOCALE_COOKIE}=si`)).toBeNull();
    expect(parseLocaleCookie('')).toBeNull();
    expect(parseLocaleCookie(undefined)).toBeNull();
  });

  it('the head script sets <html lang> from the cookie, and only for a known locale', () => {
    const run = (cookie: string) => {
      const documentElement = { lang: 'en' };
      new Function('document', LOCALE_HEAD_SCRIPT)({ cookie, documentElement });
      return documentElement.lang;
    };
    expect(run(`a=1; ${LOCALE_COOKIE}=si`)).toBe('si');
    expect(run(`${LOCALE_COOKIE}=si; a=1`)).toBe('si');
    expect(run(`${LOCALE_COOKIE}=sinhala`)).toBe('en');
    expect(run('')).toBe('en');
  });
});

describe('suggestLocale', () => {
  it('pre-selects Sinhala only when the browser lists it', () => {
    expect(suggestLocale(['si-LK', 'en-US'])).toBe('si');
    expect(suggestLocale(['en-US', 'si'])).toBe('en');
    expect(suggestLocale(['ta-LK'])).toBe('en');
    expect(suggestLocale([])).toBe('en');
  });
});

describe('enableSinhalaLanguage flag', () => {
  it('is public, because the picker and switcher read it in the browser', () => {
    expect(featureFlagDefaults.enableSinhalaLanguage).toBe(true);
    expect(featureFlagMeta.enableSinhalaLanguage.public).toBe(true);
  });
});

describe('staying prerendered', () => {
  it('no server code reads the language cookie — the shell is always English', () => {
    const files = ['app/layout.tsx', 'components/site-footer.tsx', 'app/(dashboard)/page.tsx'];
    for (const f of files) {
      const src = readFileSync(path.resolve(__dirname, '../..', f), 'utf8');
      expect(src, f).not.toMatch(/cookies\(\)[\s\S]{0,80}er_lang|LOCALE_COOKIE/);
    }
  });
});
