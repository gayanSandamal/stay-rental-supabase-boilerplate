/**
 * Finds every English string the UI sends through translation, so a test can
 * prove each one has Sinhala and `pnpm i18n:missing` can list the gaps.
 *
 * Node-only (reads the source tree). Recognises:
 *   <Tr …>Plain JSX text</Tr>
 *   <Tr …>{'literal'}</Tr>  and every literal of a ternary inside the braces
 *   tr('literal', …)        and every literal of a ternary inside the call
 *   msg('literal')          text translated later, elsewhere
 *
 * A string the scanner cannot see (built at runtime, read from a variable
 * without `msg()`) is not checked — that is what `msg()` is for.
 */

import { readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { normalizeMsg } from './translate';

const ROOTS = ['app', 'components', 'lib'];
const SKIP_DIRS = new Set(['node_modules', '.next', 'back-office', 'i18n']);

function walk(dir: string, out: string[]) {
  for (const name of readdirSync(dir)) {
    if (SKIP_DIRS.has(name)) continue;
    const full = path.join(dir, name);
    if (statSync(full).isDirectory()) walk(full, out);
    else if (/\.(tsx?|jsx?)$/.test(name)) out.push(full);
  }
}

const LITERAL = /'((?:[^'\\\n]|\\.)*)'|"((?:[^"\\\n]|\\.)*)"|`((?:[^`\\$]|\\.)*)`/g;

function literals(code: string): string[] {
  const out: string[] = [];
  for (const m of code.matchAll(LITERAL)) {
    // `x === 'pending' ? 'Text' : …` — the compared value is data, not text.
    const before = code.slice(0, m.index).trimEnd();
    const after = code.slice(m.index! + m[0].length).trimStart();
    if (/[=!]==?$/.test(before) || /^[=!]==?/.test(after)) continue;
    const raw = m[1] ?? m[2] ?? m[3] ?? '';
    out.push(raw.replace(/\\(['"`\\])/g, '$1'));
  }
  return out;
}

/** The text of a balanced `( … )` starting at `open`. */
function balanced(src: string, open: number): string {
  let depth = 0;
  for (let i = open; i < src.length; i++) {
    const c = src[i];
    if (c === '(') depth++;
    else if (c === ')') {
      depth--;
      if (depth === 0) return src.slice(open + 1, i);
    }
  }
  return '';
}

const ENTITIES: Record<string, string> = {
  amp: '&', apos: "'", quot: '"', lt: '<', gt: '>', nbsp: '\u00a0', rsquo: '’', lsquo: '‘', rdquo: '”', ldquo: '“', mdash: '—', ndash: '–', hellip: '…',
};

/** JSX text reaches React with its entities decoded; so must the key. */
export function decodeEntities(text: string): string {
  return text.replace(/&(#x?[0-9a-f]+|[a-z]+);/gi, (m, e: string) => {
    if (e[0] === '#') return String.fromCodePoint(e[1].toLowerCase() === 'x' ? parseInt(e.slice(2), 16) : Number(e.slice(1)));
    return ENTITIES[e.toLowerCase()] ?? m;
  });
}

export type Found = { text: string; file: string };

export function extractFromSource(src: string, file = ''): Found[] {
  const found: Found[] = [];
  const add = (t: string) => {
    const text = normalizeMsg(t);
    if (/[A-Za-z]/.test(text)) found.push({ text, file });
  };

  for (const m of src.matchAll(/<Tr\b(?:[^>{]|\{\{[^}]*\}\}|\{[^}]*\})*>([\s\S]*?)<\/Tr>/g)) {
    const body = m[1].trim();
    // `{cond ? 'a' : 'b'}` carries the text; `{helper(…)}` does not — its
    // strings are marked with msg() where they are written. Only a call
    // OUTSIDE the quotes counts: "(or the owner's …)" inside a literal is text.
    if (body.startsWith('{')) {
      if (!body.replace(LITERAL, '').includes('(')) literals(body).forEach(add);
    }
    else add(decodeEntities(body));
  }
  for (const m of src.matchAll(/\b(?:tr|msg)\(/g)) {
    const args = balanced(src, m.index! + m[0].length - 1);
    // Only the FIRST argument is text; the second is `vars`.
    const first = args.split(/,\s*\{/)[0];
    literals(first).forEach(add);
  }
  return found;
}

export function extractAll(root = process.cwd()): Found[] {
  const files: string[] = [];
  for (const r of ROOTS) walk(path.join(root, r), files);
  return files.flatMap((f) => extractFromSource(readFileSync(f, 'utf8'), path.relative(root, f)));
}
