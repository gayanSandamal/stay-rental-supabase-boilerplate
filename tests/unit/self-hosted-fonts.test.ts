import { execSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const read = (p: string) => readFileSync(join(process.cwd(), p), 'utf-8');

describe('fonts are ours, not a build-time download', () => {
  it('nothing imports next/font/google, which can fail a deploy', () => {
    const hits = execSync("grep -rlE \"from ['\\\"]next/font/google\" app components lib || true", { encoding: 'utf-8' });
    expect(hits.trim()).toBe('');
  });
  it('every file the CSS and the preload name exists and is a woff2', () => {
    const urls = [...`${read('app/fonts.css')}${read('app/layout.tsx')}`.matchAll(/\/fonts\/[\w.-]+\.woff2/g)].map((m) => m[0]);
    expect(new Set(urls).size).toBe(3);
    for (const url of urls) {
      const file = join(process.cwd(), 'public', url);
      expect(existsSync(file), url).toBe(true);
      expect(readFileSync(file).subarray(0, 4).toString('latin1'), url).toBe('wOF2');
    }
  });
  it('Sinhala is never preloaded, so English visitors do not download it', () => {
    expect(read('app/layout.tsx')).not.toContain('noto-sans-sinhala');
    expect(read('app/fonts.css')).toContain('U+0D81-0DF4');
  });
});
