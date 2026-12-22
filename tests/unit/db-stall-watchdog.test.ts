import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { isRetryableRead, QueryStalledError, watchedClient } from '@/lib/db/stall-watchdog';

/** A fake postgres-js pool whose queries answer, or hang, on command. */
function fakePool(name: string, behaviour: { hang: boolean }) {
  const calls: string[] = [];
  let ended = false;
  const pending: Array<() => void> = [];
  const pool: any = {
    name,
    calls,
    options: { parsers: {} as Record<string, unknown>, serializers: {} as Record<string, unknown> },
    get ended() {
      return ended;
    },
    unsafe(query: string) {
      calls.push(query);
      const p: any = new Promise((resolve, reject) => {
        if (behaviour.hang) pending.push(() => reject(new Error('CONNECTION_DESTROYED')));
        else resolve([{ from: name }]);
      });
      p.values = () => p.then(() => [[name]]);
      return p;
    },
    begin: (fn: (c: unknown) => unknown) => (behaviour.hang ? new Promise(() => {}) : Promise.resolve(fn(pool))),
    end: async () => {
      ended = true;
      pending.splice(0).forEach((f) => f());
    },
  };
  return pool;
}

describe('watchedClient', () => {
  let pools: any[];
  let hangNext: boolean[];
  let log: ReturnType<typeof vi.fn<(m: string, d: Record<string, unknown>) => void>>;
  const make = () =>
    watchedClient({
      create: () => {
        const p = fakePool(`pool${pools.length}`, { hang: hangNext[pools.length] ?? false });
        pools.push(p);
        return p;
      },
      stallMs: 1_000,
      readStallMs: 1_000,
      transactionStallMs: 3_000,
      log,
    });

  beforeEach(() => {
    vi.useFakeTimers();
    pools = [];
    hangNext = [];
    log = vi.fn<(m: string, d: Record<string, unknown>) => void>();
  });
  afterEach(() => vi.useRealTimers());

  it('passes healthy queries straight through, in both shapes drizzle uses', async () => {
    const c = make();
    await expect(c.unsafe('select 1')).resolves.toEqual([{ from: 'pool0' }]);
    await expect(c.unsafe('select 1').values()).resolves.toEqual([['pool0']]);
    expect(pools).toHaveLength(1);
    expect(log).not.toHaveBeenCalled();
  });

  it('replaces a stalled pool and retries a read on the fresh one', async () => {
    hangNext = [true, false];
    const c = make();
    (c.options.parsers as Record<string, unknown>)['1184'] = 'drizzle-parser';
    const result = c.unsafe('select * from listings where id = $1', [46]).values();
    await vi.advanceTimersByTimeAsync(1_000);
    await expect(result).resolves.toEqual([['pool1']]);
    expect(pools[0].ended).toBe(true);
    expect(c.current()).toBe(pools[1]);
    // The fresh pool must parse dates the way drizzle set the first one up.
    expect(pools[1].options.parsers['1184']).toBe('drizzle-parser');
    expect(log).toHaveBeenCalledTimes(1);
    const [, detail] = log.mock.calls[0];
    expect(detail).toMatchObject({ cause: 'no_reply', sql: 'select * from listings where id = $1' });
    expect(JSON.stringify(detail)).not.toContain('46');
  });

  it('gives a read a short first try and a long second one', async () => {
    hangNext = [true, true, false];
    const c = watchedClient({
      create: () => {
        const p = fakePool(`p${pools.length}`, { hang: hangNext[pools.length] ?? false });
        pools.push(p);
        return p;
      },
      log,
    });
    const settled = expect(Promise.resolve(c.unsafe('select "updated_at" from "a"'))).rejects.toBeInstanceOf(QueryStalledError);
    await vi.advanceTimersByTimeAsync(4_000);
    expect(pools).toHaveLength(2);
    await vi.advanceTimersByTimeAsync(9_999);
    expect(pools).toHaveLength(2);
    await vi.advanceTimersByTimeAsync(1);
    await settled;
  });

  it('never retries a write, and fails it fast instead of at the platform limit', async () => {
    hangNext = [true, false];
    const c = make();
    const write = c.unsafe('update listings set title = $1', ['x']);
    const settled = expect(write).rejects.toBeInstanceOf(QueryStalledError);
    await vi.advanceTimersByTimeAsync(1_000);
    await settled;
    expect(pools[1].calls).toEqual([]);
  });

  it('gives up after one retry, so a starved database cannot loop forever', async () => {
    hangNext = [true, true, false];
    const c = make();
    const read = c.unsafe('select 1');
    const settled = expect(read).rejects.toBeInstanceOf(QueryStalledError);
    await vi.advanceTimersByTimeAsync(2_000);
    await settled;
    expect(pools).toHaveLength(3);
  });

  it('rotates once when several queries are stuck on the same pool', async () => {
    hangNext = [true, false];
    const c = make();
    const all = Promise.all([c.unsafe('select 1'), c.unsafe('select 2'), c.unsafe('select 3')]);
    await vi.advanceTimersByTimeAsync(1_000);
    await expect(all).resolves.toHaveLength(3);
    expect(pools).toHaveLength(2);
  });

  it('says when the timer itself fired late: that is a blocked event loop', async () => {
    hangNext = [true, false];
    let t = 0;
    const c = watchedClient({
      create: () => {
        const p = fakePool(`p${pools.length}`, { hang: hangNext[pools.length] ?? false });
        pools.push(p);
        return p;
      },
      stallMs: 1_000,
      readStallMs: 1_000,
      log,
      now: () => t,
    });
    const q = c.unsafe('select 1');
    const done = Promise.resolve(q);
    await Promise.resolve(); // drizzle awaits at once; let the query start before the clock jumps
    t = 5_000;
    await vi.advanceTimersByTimeAsync(1_000);
    await done;
    expect(log.mock.calls[0][1]).toMatchObject({ cause: 'event_loop_blocked', timer_late_ms: 4_000 });
  });

  it('guards transactions without retrying them', async () => {
    hangNext = [true, false];
    const c = make();
    const tx = c.begin(async () => 'done');
    const settled = expect(tx).rejects.toBeInstanceOf(QueryStalledError);
    await vi.advanceTimersByTimeAsync(3_000);
    await settled;
    await expect(c.begin(async () => 'ok')).resolves.toBe('ok');
  });
});

describe('isRetryableRead', () => {
  it('retries plain reads only', () => {
    expect(isRetryableRead('select * from listings')).toBe(true);
    expect(isRetryableRead('  WITH x as (select 1) select * from x')).toBe(true);
    // What drizzle really sends. Column names are not statements.
    expect(
      isRetryableRead(
        'select "listings"."id", "listings"."updated_at", "u"."deleted_at", "x"."update" from "listings" where "listings"."id" = $1 limit $2'
      )
    ).toBe(true);
    expect(isRetryableRead('select updated_at, deleted_at from users')).toBe(true);
    for (const q of [
      'insert into a values (1)',
      'update a set b = 1',
      'delete from a',
      'with d as (delete from a returning *) select * from d',
      'select * from a for update',
      'select "id", "updated_at" from "a" for share',
      'with "d" as (update "a" set "b" = 1 returning *) select * from "d"',
      "select nextval('s')",
      'select pg_advisory_xact_lock(1)',
    ]) {
      expect(isRetryableRead(q), q).toBe(false);
    }
  });
});

describe('wiring', () => {
  it('drizzle talks to the watched facade, not the raw pool', () => {
    const src = readFileSync(join(process.cwd(), 'lib/db/drizzle.ts'), 'utf-8');
    expect(src).toContain('drizzle(watched as unknown as typeof client');
    expect(src).toContain('logQuery: () => holdInvocationUntilIdle(IDLE_TIMEOUT_SECONDS)');
  });
});
