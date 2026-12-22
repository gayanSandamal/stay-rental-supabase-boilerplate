import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it, vi } from 'vitest';
import { assertImportConsent, ImportConsentError } from '@/lib/imports/consent';
import { missingForPublish } from '@/lib/mcp/tools/imports';
import { parseRent, rentLabel } from '@/lib/listings/rent';
import { buildFacebookCaption, buildTikTokTitle } from '@/lib/social/caption';
import { realEstateListing } from '@/lib/seo/jsonld';
import { featureFlagDefaults } from '@/lib/feature-flags';

vi.mock('server-only', () => ({}));

const read = (p: string) => readFileSync(join(process.cwd(), p), 'utf-8');
const code = (p: string) =>
  read(p).replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');

describe('publishing without consent', () => {
  it('is accepted by the gate only when staff waived it, never over a NO', () => {
    const at = new Date();
    expect(() => assertImportConsent({ consentGrantedAt: null, consentWaivedAt: at })).not.toThrow();
    expect(() => assertImportConsent({ consentGrantedAt: null, consentWaivedAt: null })).toThrow(ImportConsentError);
    expect(() =>
      assertImportConsent({ consentGrantedAt: null, consentWaivedAt: at, consentDeclinedAt: at })
    ).toThrow(ImportConsentError);
  });

  it('never records consent nobody gave, and refuses anyone we asked', () => {
    const src = code('lib/imports/consent.ts');
    const fn = src.slice(src.indexOf('export async function waiveImportConsent'), src.indexOf('export async function declineImportConsent'));
    expect(fn).not.toContain('consentGrantedAt');
    expect(fn).toContain('isNull(postImports.consentDeclinedAt)');
    expect(fn).toContain("ne(postImports.consentOutcome, 'sent')");
  });

  it('needs the flag and the ticked box, checked on the server', () => {
    const src = code('app/(dashboard)/back-office/imports/actions.ts');
    const at = src.indexOf('export async function publishWithoutConsentAction');
    const fn = src.slice(at, src.indexOf('export async function', at + 1));
    expect(fn).toContain('allowImportWithoutConsent');
    expect(fn).toContain("formData.get('publishWithoutConsent') !== 'on'");
    expect(featureFlagDefaults.allowImportWithoutConsent).toBe(true);
  });

  it('marks the listing unconfirmed and keeps it off social', () => {
    const src = code('lib/imports/publish.ts');
    expect(src).toContain('const ownerUnconfirmed = !record.consentGrantedAt');
    expect(src).toContain('record.shareOnSocial && !ownerUnconfirmed');
    expect(src.match(/record\.shareOnSocial/g)).toHaveLength(1);
  });

  it('suppresses every badge on both surfaces, and approval cannot add one', () => {
    const pub = code('lib/listings/publisher-info.ts');
    expect(pub.match(/!listing\.ownerUnconfirmed &&/g)).toHaveLength(3);
    const detail = code('app/(dashboard)/listings/[id]/page.tsx');
    expect(detail).toContain('if (listing.ownerUnconfirmed)');
    expect(detail).toContain('contact.verified && !listing.ownerUnconfirmed');
    expect(code('app/api/listings/[id]/route.ts')).toContain('!(verified && listing.ownerUnconfirmed)');
  });
});

describe('migration 0069', () => {
  const sql = read('lib/db/migrations/0069_import_without_consent_and_optional_rent.sql');
  it('is registered and safe to replay', () => {
    expect(read('lib/db/run-all-migrations.ts')).toContain("'0069_import_without_consent_and_optional_rent.sql'");
    const body = sql.replace(/--.*$/gm, '');
    expect(body).not.toMatch(/DO \$\$|DROP COLUMN|TRUNCATE|UPDATE |DELETE FROM/i);
    for (const s of body.split(';').map((x) => x.trim()).filter(Boolean)) {
      expect(s).toMatch(/IF NOT EXISTS|DROP NOT NULL/);
    }
  });
});

describe('a listing with no stated rent', () => {
  it('reads as words, never as LKR 0', () => {
    expect(rentLabel({ rentPerMonth: null })).toBe('Price on request');
    expect(rentLabel({ rentPerMonth: null, priceNegotiable: true })).toBe('Price negotiable');
    expect(rentLabel({ rentPerMonth: '85000.00' })).toBe('LKR 85,000/mo');
    expect(rentLabel({ rentPerMonth: 85000, priceNegotiable: true })).toBe('LKR 85,000/mo (negotiable)');
    for (const v of ['', 0, '0', null, undefined, 'abc', -5]) expect(parseRent(v)).toBeNull();
    expect(parseRent('85,000')).toBe(85000);
  });

  it('publishes, captions and structured data without a price', () => {
    const l = { id: 1, title: 'House', city: 'Kandy', bedrooms: 2, rentPerMonth: null };
    expect(buildFacebookCaption(l, { baseUrl: 'https://x' })).toContain('Price on request');
    expect(buildTikTokTitle(l)).not.toContain('LKR 0');
    expect(realEstateListing(l)).not.toHaveProperty('offers');
    expect(realEstateListing({ ...l, rentPerMonth: '5000' })).toHaveProperty('offers');
    expect(
      missingForPublish({ ownerPhone: '+94771234567' }, { title: 'a', city: 'b', bedrooms: 1, rentPerMonth: null } as any)
    ).toEqual([]);
  });

  it('is never formatted with a bare Number() on any screen', () => {
    const bad: string[] = [];
    const walk = (d: string) => {
      for (const n of readdirSync(d)) {
        const f = join(d, n);
        if (statSync(f).isDirectory()) walk(f);
        else if (/\.tsx?$/.test(n) && /Number\(\w+\.rentPerMonth\)\s*\.toLocaleString/.test(readFileSync(f, 'utf-8'))) bad.push(f);
      }
    };
    for (const d of ['app', 'components', 'lib']) walk(join(process.cwd(), d));
    expect(bad).toEqual([]);
  });
});

describe('the review screen never offers a social share it will drop', () => {
  // 2026-12-08: four imports were published over a waiver with "post this to
  // Facebook, Instagram and TikTok" still ticked; publishImport rightly
  // dropped it and nothing reached social, but the screen had said otherwise.
  const src = code('app/(dashboard)/back-office/imports/[id]/review-form.tsx');

  it('disables and unticks the share box while the waiver is ticked', () => {
    expect(src).toContain('const socialBlocked = withoutConsent;');
    expect(src).toContain('const sharing = shareChoice && !socialBlocked;');
    expect(src).toMatch(/<fieldset disabled=\{locked \|\| socialBlocked\}/);
    expect(src).toMatch(/name="shareOnSocial"\s+checked=\{sharing\}/);
    expect(src).not.toContain('defaultChecked={shareOnSocial}');
  });

  it('matches the publish rule it mirrors', () => {
    const pub = code('lib/imports/publish.ts');
    expect(pub).toContain('const shareOnSocial = record.shareOnSocial && !ownerUnconfirmed;');
  });
});
