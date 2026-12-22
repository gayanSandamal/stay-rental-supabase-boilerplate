import type { Locale } from './config';
import { SI } from './si';

/**
 * Gettext-style translation: the ENGLISH TEXT is the key.
 *
 * Why not named keys ('hero.title')? Because this was retrofitted onto ~100
 * existing components. With the English left inline, a component still reads
 * as the page it renders, the diff to translate one is just wrapping its
 * strings, and anything without a Sinhala entry quietly stays English instead
 * of printing a key. All Sinhala lives in `lib/i18n/si/*`, one file per area,
 * which is the single place a native reviewer needs to read.
 *
 * `tests/unit/i18n.test.ts` scans the codebase for every `<Tr>` / `tr('…')`
 * and fails when one has no Sinhala entry, so "falls back to English" is a
 * safety net, never the normal state.
 */

/** JSX collapses newlines and indentation in text; keys are compared the same way. */
export function normalizeMsg(text: string): string {
  // "..." and "…" are one message: source files use both spellings.
  return text.replace(/\s+/g, ' ').replace(/\.\.\./g, '…').trim();
}

export type Vars = Record<string, string | number | null | undefined>;

function fill(text: string, vars?: Vars): string {
  if (!vars) return text;
  return text.replace(/\{(\w+)\}/g, (match, name: string) =>
    name in vars ? String(vars[name] ?? '') : match
  );
}

/** `en` in `locale`, with `{name}` placeholders filled. */
export function translate(locale: Locale, en: string, vars?: Vars): string {
  const key = normalizeMsg(en);
  const out = locale === 'si' ? SI[key] || key : key;
  return fill(out, vars);
}

export type RichSegment = { tag: string | null; text: string };

/**
 * Splits `a <b>c</b> d` into plain and tagged segments so a component can
 * style a span whose POSITION differs between languages. One level only. An
 * unmatched tag is left as literal text rather than swallowing the rest.
 */
export function parseRich(message: string): RichSegment[] {
  const out: RichSegment[] = [];
  const re = /<(\w+)>([\s\S]*?)<\/\1>/g;
  let last = 0;
  for (let m = re.exec(message); m; m = re.exec(message)) {
    if (m.index > last) out.push({ tag: null, text: message.slice(last, m.index) });
    out.push({ tag: m[1], text: m[2] });
    last = m.index + m[0].length;
  }
  if (last < message.length) out.push({ tag: null, text: message.slice(last) });
  return out;
}

/** Tags used by a message — the test compares them across languages. */
export function richTags(message: string): string[] {
  return parseRich(message)
    .filter((s) => s.tag)
    .map((s) => s.tag as string)
    .sort();
}

/** `{name}` placeholders used by a message — the test compares them too. */
export function placeholders(message: string): string[] {
  return (message.match(/\{\w+\}/g) ?? []).sort();
}

export { msg } from './msg';
