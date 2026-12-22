/**
 * A query that never answers must not take the instance down with it.
 *
 * THE INCIDENT. 2026-12-01 19:33-19:35Z: one instance held a pooler connection
 * idle for 100 seconds while two requests for /listings/46 waited on it until
 * Vercel killed them at 60s. Postgres and every other instance were healthy,
 * and postgres-js's 2s `idle_timeout` never fired, so the stall was inside that
 * instance. With `max: 1` one stuck connection stalls every query on it. Same
 * shape as 2026-09-12 and 2026-11-05.
 *
 * WHAT THE LOG LINES SAY SO FAR (2026-12-22): four stalls in an hour, each
 * `no_reply`, each with 3 to 6 queries waiting. NOT caused by the driver
 * pipelining: measured on the wire through Supavisor, this app never has two
 * queries unanswered on one connection, so `max_pipeline` changes nothing.
 *
 * WHAT THIS DOES. Every query drizzle runs gets a timer. If it has not
 * answered in time, the connection pool is replaced with a fresh one and
 * the old one destroyed, which rejects everything stuck on it. A read is then
 * retried once on the fresh pool. A write is not, because nobody can know
 * whether it was applied. Either way the request ends in seconds, not at 60.
 *
 * WHAT IT RECORDS. One `[db-watchdog]` line per stall saying whether the event
 * loop was blocked (the timer itself fired late) or the loop was free and the
 * query simply got no answer. That is the evidence the next incident needs. It
 * logs the SQL text only: parameters can hold phone numbers and emails.
 *
 * WHY NOT `statement_timeout`. That cancels slow work on the server. This
 * stall had nothing running on the server.
 */

import type { Sql } from 'postgres';

/** Healthy queries here take milliseconds. Twenty-second ones were seen only while the DB was starved. */
export const STALL_MS = 10_000;
/**
 * First try for a read that can simply be run again. Short, because the visitor
 * is waiting and a second attempt costs milliseconds. The second attempt gets
 * the full STALL_MS, so a database that is slow rather than silent still answers.
 */
export const READ_STALL_MS = 4_000;
/** A transaction holds one connection for several statements, so it gets longer. */
export const TRANSACTION_STALL_MS = 25_000;
/** A timer this late means the event loop was blocked, not the socket. */
const LOOP_BLOCKED_MS = 1_500;

export class QueryStalledError extends Error {
  constructor(seconds: number) {
    super(`Database query did not answer within ${seconds}s; the connection was reset.`);
    this.name = 'QueryStalledError';
  }
}

/** Reads are safe to run twice. Anything else might already have been applied. */
export function isRetryableRead(query: string): boolean {
  // Names out first. The words below are also column names: `"updated_at"` made
  // the first version refuse almost every query this app runs, so no stalled
  // page was ever retried (seen live, 2026-12-22).
  const q = query.replace(/"[^"]*"/g, ' ').trimStart().toLowerCase();
  if (!/^(select|with)\b/.test(q)) return false;
  return !/\b(insert|update|delete|merge|share|nextval|setval|pg_(try_)?advisory\w*)\b/.test(q);
}

type Log = (message: string, detail: Record<string, unknown>) => void;

interface WatchdogOptions {
  create: () => Sql;
  stallMs?: number;
  readStallMs?: number;
  transactionStallMs?: number;
  log?: Log;
  now?: () => number;
}

/**
 * A client facade for drizzle with the same surface it uses: `options`,
 * `unsafe` and `begin`. `current()` exposes the live pool for tests.
 */
export function watchedClient(opts: WatchdogOptions) {
  const stallMs = opts.stallMs ?? STALL_MS;
  const readStallMs = opts.readStallMs ?? READ_STALL_MS;
  const txStallMs = opts.transactionStallMs ?? TRANSACTION_STALL_MS;
  const log: Log = opts.log ?? ((m, d) => console.error(m, d));
  const now = opts.now ?? Date.now;

  const first = opts.create();
  let client = first;
  let inFlight = 0;
  /** Pools this watchdog destroyed. A query that fails on one was a stall victim. */
  const retired = new WeakSet<Sql>();

  /** Swap in a fresh pool, keeping drizzle's parser setup, and destroy the stuck one. */
  function rotate(stuck: Sql) {
    if (stuck !== client) return; // another stall already replaced it
    const fresh = opts.create();
    Object.assign(fresh.options.parsers, first.options.parsers);
    Object.assign(fresh.options.serializers, first.options.serializers);
    client = fresh;
    retired.add(stuck);
    stuck.end({ timeout: 0 }).catch(() => {});
  }

  /** Run `work` on the current pool; reject and rotate if it outlives `limit`. */
  function guard<T>(query: string, limit: number, work: (c: Sql) => Promise<T>): Promise<T> {
    const used = client;
    const started = now();
    inFlight++;
    return new Promise<T>((resolve, reject) => {
      let done = false;
      const timer = setTimeout(() => {
        if (done) return;
        done = true;
        const late = now() - started - limit;
        log('[db-watchdog] query stalled; resetting the connection', {
          after_ms: now() - started,
          // Late timer = the process was busy. On time = the socket went quiet.
          cause: late > LOOP_BLOCKED_MS ? 'event_loop_blocked' : 'no_reply',
          timer_late_ms: late,
          in_flight: inFlight,
          sql: query.slice(0, 160),
        });
        rotate(used);
        reject(new QueryStalledError(Math.round(limit / 1000)));
      }, limit);
      work(used).then(
        (value) => {
          if (done) return;
          done = true;
          clearTimeout(timer);
          resolve(value);
        },
        (error) => {
          if (done) return;
          done = true;
          clearTimeout(timer);
          // Stuck on the same pool as a query whose timer fired first: its
          // reset is what failed this one, so it is a stall too (and retryable).
          reject(retired.has(used) ? new QueryStalledError(Math.round(limit / 1000)) : error);
        }
      );
    }).finally(() => {
      inFlight--;
    });
  }

  async function run<T>(query: string, work: (c: Sql) => Promise<T>): Promise<T> {
    if (!isRetryableRead(query)) return guard(query, stallMs, work);
    try {
      return await guard(query, readStallMs, work);
    } catch (error) {
      if (!(error instanceof QueryStalledError)) throw error;
      return guard(query, stallMs, work);
    }
  }

  const facade = {
    // drizzle installs its parsers on this object once; rotate() copies them.
    options: first.options,
    unsafe(query: string, params?: unknown[], queryOptions?: unknown) {
      const exec = (values: boolean) =>
        run(query, (c) => {
          const pending = c.unsafe(query, params as any[], queryOptions as any);
          return (values ? pending.values() : pending) as Promise<any>;
        });
      return {
        values: () => exec(true),
        then: (ok?: (v: any) => unknown, fail?: (e: unknown) => unknown) => exec(false).then(ok, fail),
      };
    },
    begin(...args: unknown[]) {
      return guard('BEGIN (transaction)', txStallMs, (c) => (c.begin as any)(...args));
    },
    current: () => client,
  };
  return facade;
}
