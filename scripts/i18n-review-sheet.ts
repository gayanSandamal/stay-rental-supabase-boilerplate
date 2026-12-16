/**
 * Regenerates the English → Sinhala tables in docs/i18n-sinhala-review.md from
 * lib/i18n/si/*, so the sheet a native reviewer reads is always the dictionary
 * the site actually uses.
 *
 *   pnpm i18n:review-sheet
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { SI_SECTIONS } from '../lib/i18n/si';

const DOC = 'docs/i18n-sinhala-review.md';
const START = '<!-- review-sheet:start -->';
const END = '<!-- review-sheet:end -->';

const TITLES: Record<string, string> = {
  common: 'Shared: header, menus, footer, buttons',
  home: 'Homepage',
  listings: 'Browse, search, filters, listing cards',
  listing: 'Listing detail',
  pages: 'Content pages: how to use, list your property, safety, request, preview',
  auth: 'Sign in, sign up, password reset',
  dashboard: 'Landlord dashboard, listing form, shared dashboard components',
};

const cell = (s: string) => s.replace(/\|/g, '\\|').replace(/\n/g, ' ');

let body = '';
for (const [name, dict] of Object.entries(SI_SECTIONS)) {
  const rows = Object.entries(dict);
  if (!rows.length) continue;
  body += `\n### ${TITLES[name] ?? name} (\`lib/i18n/si/${name}.ts\`, ${rows.length})\n\n`;
  body += '| # | English | සිංහල |\n|---|---|---|\n';
  rows.forEach(([en, si], i) => {
    body += `| ${i + 1} | ${cell(en)} | ${cell(si)} |\n`;
  });
}

const doc = readFileSync(DOC, 'utf8');
const a = doc.indexOf(START);
const b = doc.indexOf(END);
if (a < 0 || b < 0) throw new Error(`${DOC} is missing the review-sheet markers`);
writeFileSync(DOC, doc.slice(0, a + START.length) + '\n' + body + '\n' + doc.slice(b));
console.log(`Wrote ${Object.values(SI_SECTIONS).reduce((n, d) => n + Object.keys(d).length, 0)} strings to ${DOC}`);
