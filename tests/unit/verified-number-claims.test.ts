import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { expect, it } from 'vitest';

/**
 * No public string may say that ALL contact numbers are verified. On
 * 2026-12-22 the site said so on the homepage, every area page and every Google
 * description, while 3 of 238 live listings had a verified number. Verification
 * is per number, and the badge on the listing is where it is claimed. The same
 * goes for the platform or "all listings": they are reviewed, not verified.
 */
const ROOT = join(__dirname, '..', '..');
const BANNED =
  /verified contact numbers|every (contact )?number (is )?verified|every contact number verified|contact numbers are verified|'contact numbers verified'|contacts verified|verified rental platform|browse (all )?verified listings|only (platform-)?verified (phone )?numbers|we verify contact numbers|verifies your contact number|whatsapp, verified/i;

function walk(dir: string, out: string[] = []): string[] {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) walk(path, out);
    else if (/\.tsx?$/.test(name)) out.push(path);
  }
  return out;
}

const stripComments = (src: string) =>
  src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`])\/\/.*$/gm, '$1');

it('no public string claims every contact number or listing is verified', () => {
  const offenders = ['app', 'components', 'lib/i18n', 'lib/seo']
    .flatMap((d) => walk(join(ROOT, d)))
    .flatMap((f) => {
      const hit = stripComments(readFileSync(f, 'utf8')).replace(/\s+/g, ' ').match(BANNED);
      return hit ? [`${relative(ROOT, f)}: ${hit[0]}`] : [];
    });
  expect(offenders).toEqual([]);
});
