/**
 * One-time codes for phone auth (lib/auth/otp.ts).
 *
 * The property that matters most here is the one that is easy to break by
 * "simplifying" the lookup: verifyOtp keys off (targetPhone, purpose) FIRST
 * and only THEN compares the submitted code against the stored hash. A
 * version that instead looked a row up BY the hash of the submitted code
 * would never find a row on a wrong guess, so `attempts` would never
 * increment and the 1,000,000-value numeric space would be free to
 * brute-force. The wrong-code tests below exist to catch that regression.
 */
import { beforeEach, describe, expect, it, vi } from 'vitest';

const state = vi.hoisted(() => ({
  findFirstResult: null as Record<string, unknown> | null,
  findManyResult: [] as Array<{ createdAt: Date }>,
  updates: [] as Array<Record<string, unknown>>,
  audits: [] as Array<Record<string, unknown>>,
}));

vi.mock('@/lib/db/drizzle', () => ({
  db: {
    query: {
      authChallenges: {
        findFirst: async () => state.findFirstResult,
        findMany: async () => state.findManyResult,
      },
    },
    update: () => ({
      set: (values: Record<string, unknown>) => ({
        where: () => {
          state.updates.push(values);
          return Promise.resolve();
        },
      }),
    }),
    insert: () => ({
      values: (values: Record<string, unknown>) => ({
        returning: async () => [{ id: 101, ...values }],
      }),
    }),
    delete: () => ({
      where: () => ({ returning: async () => [] }),
    }),
  },
}));

vi.mock('@/lib/db/audit-logger', () => ({
  logAudit: async (p: Record<string, unknown>) => {
    state.audits.push(p);
  },
}));

import {
  MAX_OTP_ATTEMPTS,
  checkSendThrottle,
  generateOtp,
  hashOtp,
  mintOtp,
  verifyOtp,
} from '@/lib/auth/otp';

const PHONE = '+94771234567';

/** A live, unspent challenge for PHONE holding CODE, unless overridden. */
function challengeFor(code: string, over: Record<string, unknown> = {}) {
  return {
    id: 5,
    purpose: 'auth',
    channel: 'sms',
    targetPhone: PHONE,
    userId: null,
    codeHash: hashOtp(code, PHONE, 'auth'),
    attempts: 0,
    expiresAt: new Date(Date.now() + 60_000),
    consumedAt: null,
    ...over,
  };
}

beforeEach(() => {
  state.findFirstResult = null;
  state.findManyResult = [];
  state.updates = [];
  state.audits = [];
  process.env.OTP_HMAC_SECRET = 'test-only-secret';
});

describe('generateOtp', () => {
  it('is always six numeric digits', () => {
    for (let i = 0; i < 50; i++) {
      expect(generateOtp()).toMatch(/^\d{6}$/);
    }
  });
});

describe('hashOtp', () => {
  it('binds the hash to the phone number, not just the code', () => {
    expect(hashOtp('123456', PHONE, 'auth')).not.toBe(hashOtp('123456', '+94770000000', 'auth'));
  });

  it('binds the hash to the purpose, not just the code and phone', () => {
    expect(hashOtp('123456', PHONE, 'auth')).not.toBe(hashOtp('123456', PHONE, 'link_mobile'));
  });
});

describe('mintOtp', () => {
  it('supersedes any live challenge for the same number+purpose', async () => {
    await mintOtp({ purpose: 'auth', channel: 'sms', targetPhone: PHONE });
    expect(state.updates[0]).toMatchObject({ consumedAt: expect.any(Date) });
  });

  it('logs otp_sent', async () => {
    await mintOtp({ purpose: 'auth', channel: 'sms', targetPhone: PHONE });
    expect(state.audits.some((a) => a.action === 'otp_sent')).toBe(true);
  });
});

describe('verifyOtp', () => {
  it('fails not_found when no challenge exists for this number+purpose', async () => {
    state.findFirstResult = null;
    const result = await verifyOtp({ code: '123456', targetPhone: PHONE, purpose: 'auth' });
    expect(result).toEqual({ ok: false, reason: 'not_found' });
  });

  it('fails already_used on a consumed challenge', async () => {
    state.findFirstResult = challengeFor('123456', { consumedAt: new Date() });
    const result = await verifyOtp({ code: '123456', targetPhone: PHONE, purpose: 'auth' });
    expect(result).toEqual({ ok: false, reason: 'already_used' });
  });

  it('fails expired on a challenge past its TTL', async () => {
    state.findFirstResult = challengeFor('123456', { expiresAt: new Date(Date.now() - 1000) });
    const result = await verifyOtp({ code: '123456', targetPhone: PHONE, purpose: 'auth' });
    expect(result).toEqual({ ok: false, reason: 'expired' });
  });

  it('fails too_many_attempts once the cap is reached, without even checking the code', async () => {
    state.findFirstResult = challengeFor('123456', { attempts: MAX_OTP_ATTEMPTS });
    // Submitting the CORRECT code must still be refused — the cap is a hard
    // stop, not a "one more free try".
    const result = await verifyOtp({ code: '123456', targetPhone: PHONE, purpose: 'auth' });
    expect(result).toEqual({ ok: false, reason: 'too_many_attempts' });
  });

  it('fails wrong_code on an incorrect guess AND increments attempts on the live row', async () => {
    state.findFirstResult = challengeFor('123456', { attempts: 2 });
    const result = await verifyOtp({ code: '000000', targetPhone: PHONE, purpose: 'auth' });
    expect(result).toEqual({ ok: false, reason: 'wrong_code' });
    expect(state.updates).toContainEqual({ attempts: 3 });
    expect(state.audits.some((a) => a.action === 'otp_failed')).toBe(true);
  });

  it('does not confuse a right code sent for a different purpose', async () => {
    // The stored row is for a DIFFERENT purpose than what's being verified —
    // the lookup itself must miss, the same as any other not_found.
    state.findFirstResult = null;
    const result = await verifyOtp({ code: '123456', targetPhone: PHONE, purpose: 'link_mobile' });
    expect(result).toEqual({ ok: false, reason: 'not_found' });
  });

  it('succeeds on the correct code and consumes the challenge', async () => {
    state.findFirstResult = challengeFor('123456', { attempts: 1 });
    const result = await verifyOtp({ code: '123456', targetPhone: PHONE, purpose: 'auth' });
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.value).toMatchObject({ challengeId: 5, purpose: 'auth', targetPhone: PHONE });
    }
    expect(state.updates).toContainEqual({ consumedAt: expect.any(Date) });
    expect(state.audits.some((a) => a.action === 'otp_verified')).toBe(true);
  });

  it('never increments attempts on the success path', async () => {
    state.findFirstResult = challengeFor('123456', { attempts: 1 });
    await verifyOtp({ code: '123456', targetPhone: PHONE, purpose: 'auth' });
    expect(state.updates.some((u) => 'attempts' in u)).toBe(false);
  });
});

describe('checkSendThrottle', () => {
  const now = Date.now();

  it('allows a number with no recent history', async () => {
    state.findManyResult = [];
    expect(await checkSendThrottle(PHONE)).toMatchObject({ ok: true });
  });

  it('blocks a second send within the same minute', async () => {
    state.findManyResult = [{ createdAt: new Date(now - 5_000) }];
    const result = await checkSendThrottle(PHONE);
    expect(result).toMatchObject({ ok: false, reason: 'per_minute' });
  });

  it('blocks a 6th send within the hour even if a minute has passed', async () => {
    state.findManyResult = Array.from({ length: 5 }, (_, i) => ({
      createdAt: new Date(now - (70_000 + i * 1000)),
    }));
    const result = await checkSendThrottle(PHONE);
    expect(result).toMatchObject({ ok: false, reason: 'per_hour' });
  });

  it('blocks an 11th send within the day even if an hour has passed', async () => {
    state.findManyResult = Array.from({ length: 10 }, (_, i) => ({
      createdAt: new Date(now - (65 * 60_000 + i * 1000)),
    }));
    const result = await checkSendThrottle(PHONE);
    expect(result).toMatchObject({ ok: false, reason: 'per_day' });
  });
});
