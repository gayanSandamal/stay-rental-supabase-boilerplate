/**
 * Search-snippet sizing.
 *
 * Google shows roughly 60 characters of a title and 155-160 of a description;
 * past that it truncates mid-word with "…", usually cutting the part that sells
 * the click. The 2026-12-08 audit found area titles at 63-71 characters and
 * descriptions at 180-256, with listing descriptions carrying raw landlord
 * markdown ("**FULLY FURNISHED", "# House for Rent") and emoji into the snippet.
 *
 * Titles here are measured WITH the root layout's " | Easy Rent" template,
 * because that is what the search result shows.
 */

export const TITLE_MAX = 60;
export const DESCRIPTION_MAX = 160;
const TEMPLATE_SUFFIX = ' | Easy Rent';

/** Length of a page title as rendered through the `'%s | Easy Rent'` template. */
export function renderedTitleLength(title: string): number {
  return title.length + TEMPLATE_SUFFIX.length;
}

/** The first candidate whose rendered title fits, else the shortest one. */
export function fitTitle(candidates: string[]): string {
  const fits = candidates.find((t) => renderedTitleLength(t) <= TITLE_MAX);
  if (fits) return fits;
  return candidates.reduce((a, b) => (b.length < a.length ? b : a));
}

/**
 * Landlord-written text made fit for a snippet: markdown markers, emoji and
 * runs of whitespace removed. The text itself is unchanged otherwise — this is
 * presentation, not moderation.
 */
export function plainSnippetText(text: string | null | undefined): string {
  if (!text) return '';
  return text
    .replace(/[*_`#>~]+/g, ' ')
    .replace(/\p{Extended_Pictographic}|️|‍/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Clamp to `max` characters at a word boundary, adding "…" only when cut. */
export function clampDescription(text: string, max = DESCRIPTION_MAX): string {
  const clean = text.replace(/\s+/g, ' ').trim();
  if (clean.length <= max) return clean;
  const cut = clean.slice(0, max - 1);
  const atWord = cut.slice(0, cut.lastIndexOf(' ') > max * 0.6 ? cut.lastIndexOf(' ') : cut.length);
  return `${atWord.replace(/[\s,.;:—–-]+$/u, '')}…`;
}
