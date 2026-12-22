import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { whatsAppChatLink } from '@/lib/whatsapp-link';

describe('whatsAppChatLink', () => {
  it.each([
    '0771234567',
    '077 123 4567',
    '0094771234567',
    '+94 77 123 4567',
    '94771234567',
    '771234567',
  ])('turns %s into the international form wa.me needs', (typed) => {
    expect(whatsAppChatLink(typed)).toBe('https://wa.me/94771234567');
  });

  it.each(['+61434012345', '61434012345', '0061434012345'])(
    'keeps the foreign number %s',
    (typed) => {
      expect(whatsAppChatLink(typed)).toBe('https://wa.me/61434012345');
    }
  );

  it.each([null, undefined, '', 'call me', '07712345', '07712345678'])(
    'returns null for %s rather than a dead link',
    (typed) => {
      expect(whatsAppChatLink(typed)).toBeNull();
    }
  );

  it.each(['app/(dashboard)/listings/[id]/page.tsx', 'lib/mcp/tools/renter.ts'])(
    '%s does not build its own wa.me link',
    (file) => {
      const source = readFileSync(file, 'utf8');
      expect(source).toContain('whatsAppChatLink(');
      expect(source).not.toContain('https://wa.me/');
    }
  );
});
