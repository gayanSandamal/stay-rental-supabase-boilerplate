import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { splitLocation, utilityLabel } from '@/lib/listings/display';

const read = (p: string) => readFileSync(join(process.cwd(), p), 'utf-8');

describe('utilityLabel', () => {
  it('never shows a raw enum value', () => {
    expect(utilityLabel('mains_tank')).toBe('Mains + tank');
    expect(utilityLabel('generator_solar')).toBe('Generator + solar');
    expect(utilityLabel('well_pump')).toBe('Well + pump');
  });
  it('shows nothing when there is nothing to advertise', () => {
    for (const v of ['none', '', null, undefined]) expect(utilityLabel(v)).toBeNull();
  });
});

describe('splitLocation', () => {
  it('keeps the town separate so only the street truncates', () => {
    expect(splitLocation('259/130 Airport Road', 'Anuradhapura')).toEqual({
      street: '259/130 Airport Road',
      town: 'Anuradhapura',
    });
  });
  it('does not repeat a town the address already ends with', () => {
    expect(splitLocation('Lake Rd, KANDY', 'Kandy')).toEqual({ street: 'Lake Rd', town: 'Kandy' });
    expect(splitLocation('Galle', 'Galle')).toEqual({ street: '', town: 'Galle' });
  });
  it('survives missing halves', () => {
    expect(splitLocation(null, 'Kandy')).toEqual({ street: '', town: 'Kandy' });
    expect(splitLocation('Lake Rd', null)).toEqual({ street: 'Lake Rd', town: '' });
  });
});

describe('mobile listings regressions', () => {
  it('gives every card grid an explicit phone column', () => {
    for (const f of [
      'components/enhanced-listings-grid.tsx',
      'components/featured-listings.tsx',
      'components/similar-listings.tsx',
      'app/(dashboard)/[slug]/page.tsx',
    ]) {
      expect(read(f), f).toMatch(/grid grid-cols-1 /);
    }
  });
  it('Apply Filters submits its own form, not the first on the page', () => {
    const source = read('components/filter-modal.tsx').replace(/\/\/.*$/gm, '');
    expect(source).not.toContain("document.querySelector('form')");
    expect(source).toContain("bodyRef.current?.querySelector('form')");
  });
});
