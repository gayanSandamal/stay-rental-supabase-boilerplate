import { DEFAULT_LOCALE, type Locale } from './config';
import { en, type Catalogue, type MessageKey } from './messages/en';
import { si } from './messages/si';

export type { MessageKey } from './messages/en';

const CATALOGUES: Record<Locale, Catalogue> = { en, si };

/**
 * The string for `key` in `locale`, with `{name}` placeholders filled.
 *
 * An empty or missing translation falls back to English rather than printing a
 * key or a blank: half a page in English reads as unfinished, a blank button
 * reads as broken.
 */
export function translate(
  locale: Locale,
  key: MessageKey,
  vars?: Record<string, string | number>
): string {
  const raw = CATALOGUES[locale]?.[key] || CATALOGUES[DEFAULT_LOCALE][key] || key;
  if (!vars) return raw;
  return raw.replace(/\{(\w+)\}/g, (match, name: string) =>
    name in vars ? String(vars[name]) : match
  );
}

export type RichSegment = { tag: string | null; text: string };

/**
 * Splits `a <b>c</b> d` into plain and tagged segments so a component can
 * style a span whose POSITION differs between languages. One level only —
 * nesting is not needed and would only make translations easier to break.
 * An unmatched tag is left as literal text rather than swallowing the rest.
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

/** Tags used by a message — what `tests/unit/i18n.test.ts` compares across languages. */
export function richTags(message: string): string[] {
  return parseRich(message)
    .filter((s) => s.tag)
    .map((s) => s.tag as string)
    .sort();
}

export const catalogues = CATALOGUES;
