import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  LOCALE_COOKIE,
  LOCALE_HEAD_SCRIPT,
  parseLocaleCookie,
  suggestLocale,
} from '@/lib/i18n/config';
import { SI, SI_SECTIONS } from '@/lib/i18n/si';
import { extractAll, extractFromSource } from '@/lib/i18n/extract';
import { normalizeMsg, parseRich, placeholders, richTags, translate } from '@/lib/i18n/translate';
import { FREE_BADGE, FREE_BADGE_PAID, FREE_PROMISE, FREE_PROMISE_PAID } from '@/lib/free-copy';
import { featureFlagDefaults, featureFlagMeta } from '@/lib/feature-flags';

const SINHALA = /[\u0D80-\u0DFF]/;
const entries = Object.entries(SI);

describe('Sinhala dictionary', () => {
  it('has every translated UI string — nothing the site renders falls back to English', () => {
    const missing = [...new Set(extractAll().filter((f) => !SI[f.text]).map((f) => `${f.file}: ${f.text}`))];
    expect(missing, 'run `pnpm i18n:missing` and add these to lib/i18n/si/').toEqual([]);
  });

  it('keys are written the way the scanner normalises them', () => {
    for (const [en] of entries) expect(normalizeMsg(en), en).toBe(en);
  });

  it('never translates the same English twice (one meaning, one translation)', () => {
    const seen = new Map<string, string>();
    for (const [section, dict] of Object.entries(SI_SECTIONS)) {
      for (const en of Object.keys(dict)) {
        expect(seen.get(en), `"${en}" is in both ${seen.get(en)} and ${section}`).toBeUndefined();
        seen.set(en, section);
      }
    }
  });

  it('every value is Sinhala, and keeps the English spans and placeholders', () => {
    for (const [en, si] of entries) {
      expect(si, en).toMatch(SINHALA);
      expect(richTags(si), en).toEqual(richTags(en));
      expect(placeholders(si), en).toEqual(placeholders(en));
    }
  });

  it('never positions the platform as cheap — free of charge only (CLAUDE.md)', () => {
    for (const [en, si] of entries) {
      expect(en, en).not.toMatch(/affordable|budget|best value|cheap/i);
      expect(si, en).not.toMatch(/ලාභ|අඩු මිල/);
    }
  });

  it('translates lib/free-copy.ts, so the hero cannot drift from the rest of the site', () => {
    for (const s of [FREE_BADGE, FREE_BADGE_PAID, FREE_PROMISE, FREE_PROMISE_PAID]) {
      expect(SI[s], s).toBeTruthy();
    }
  });
});

describe('extractFromSource', () => {
  it('finds <Tr> text, literals and ternaries in tr() and msg(), never vars', () => {
    const src = `
      <Tr>Browse
        Listings</Tr>
      <Tr classes={{ a: 'x' }}>{ok ? 'Yes please' : "No thanks"}</Tr>
      tr(a ? 'One thing' : 'Other thing', { n: 'not text' })
      msg('Marked text')`;
    expect(extractFromSource(src).map((f) => f.text).sort()).toEqual(
      ['Browse Listings', 'Marked text', 'No thanks', 'One thing', 'Other thing', 'Yes please'].sort()
    );
  });
});

describe('translate', () => {
  it('returns Sinhala for a known string, English for an unknown one, and fills vars', () => {
    expect(translate('si', 'Home')).toBe(SI['Home']);
    expect(translate('en', 'Home')).toBe('Home');
    expect(translate('si', 'Not a real UI string')).toBe('Not a real UI string');
    expect(translate('en', '{n} rentals', { n: 3 })).toBe('3 rentals');
  });

  it('matches JSX text however it was wrapped across lines', () => {
    expect(translate('si', '  Browse\n      Listings ')).toBe(SI['Browse Listings']);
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
