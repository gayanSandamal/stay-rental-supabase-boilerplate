/**
 * Lists every UI string sent through translation (`<Tr>`, `tr()`, `msg()`)
 * that has no Sinhala entry in lib/i18n/si/, grouped by file.
 *
 *   pnpm i18n:missing          # human-readable
 *   pnpm i18n:missing --json   # { "English": "" } skeleton to paste into a section file
 */
import { extractAll } from '../lib/i18n/extract';
import { SI } from '../lib/i18n/si';

const missing = extractAll().filter((f) => !SI[f.text]);
if (process.argv.includes('--json')) {
  const out: Record<string, string> = {};
  for (const f of missing) out[f.text] = '';
  console.log(JSON.stringify(out, null, 2));
} else {
  const byFile = new Map<string, Set<string>>();
  for (const f of missing) {
    if (!byFile.has(f.file)) byFile.set(f.file, new Set());
    byFile.get(f.file)!.add(f.text);
  }
  for (const [file, texts] of byFile) {
    console.log(`\n${file}`);
    for (const t of texts) console.log(`  ${t}`);
  }
  console.log(`\n${new Set(missing.map((f) => f.text)).size} missing`);
}
process.exit(missing.length ? 1 : 0);
