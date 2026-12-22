import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Brokers and agents are Easy Rent's main source of income (decided
 * 2026-11-28). Copy that sells the site as "no commission", "no brokers",
 * "no middlemen" or "direct from the owner" tells our best customers they are
 * the problem, and on a broker's own listing it is simply untrue for the
 * renter reading it.
 *
 * The one allowed exception is CONSENT_TEMPLATE_TEXT in lib/imports/message.ts:
 * it is the exact body registered with Meta, and changing it in code without
 * re-registering breaks delivery for every recipient. Remove the line there
 * only together with a new Meta registration.
 */
const ROOT = join(__dirname, '..', '..');
const DIRS = ['app', 'components', 'lib'];
const ALLOWED = new Set(['lib/imports/message.ts']);
const BANNED =
  /no commission|never takes? a commission|take no commission|no brokers?\b|no middlem[ae]n|direct from (the )?owners?|deal (directly )?with the owner directly|no agent fees?/i;

function walk(dir: string, out: string[] = []): string[] {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) {
      if (name === 'migrations' || name === 'node_modules') continue;
      walk(path, out);
    } else if (/\.tsx?$/.test(name) && !name.includes('.test.')) {
      out.push(path);
    }
  }
  return out;
}

/** Drop comments so a rule that NAMES the banned phrase is not a violation. */
function stripComments(src: string): string {
  return src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`])\/\/.*$/gm, '$1');
}

describe('copy never sells against brokers', () => {
  const files = DIRS.flatMap((d) => walk(join(ROOT, d)));

  it('finds the source files', () => {
    expect(files.length).toBeGreaterThan(100);
  });

  it('no public string claims no commission / no brokers / direct from owner', () => {
    const offenders = files
      .map((f) => relative(ROOT, f))
      .filter((rel) => !ALLOWED.has(rel))
      .flatMap((rel) =>
        stripComments(readFileSync(join(ROOT, rel), 'utf8'))
          .split('\n')
          .filter((line) => BANNED.test(line))
          .map((line) => `${rel}: ${line.trim()}`),
      );
    expect(offenders).toEqual([]);
  });
});
