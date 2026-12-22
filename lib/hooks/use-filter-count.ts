'use client';

import { useEffect, useState } from 'react';

const DEBOUNCE_MS = 300;
const TTL_MS = 60_000;
const cache = new Map<string, { count: number; at: number }>();

const cached = (query: string) => {
  const hit = cache.get(query);
  return hit && Date.now() - hit.at < TTL_MS ? hit.count : null;
};

/**
 * Matches for a query string that has not been applied yet. `count` is null
 * when we do not know (first load, offline, rate-limited): callers must word
 * around it, never show 0. While a new count loads, the previous one stays so
 * the button does not flicker.
 */
export function useFilterCount(query: string): { count: number | null; loading: boolean } {
  const [state, setState] = useState<{ query: string | null; count: number | null }>({
    query: null, // nothing answered yet
    count: null,
  });
  const known = cached(query);

  useEffect(() => {
    if (cached(query) !== null) return;
    const ctrl = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(`/api/listings/count?${query}`, { signal: ctrl.signal });
        const data = res.ok ? await res.json() : null;
        const count = typeof data?.count === 'number' ? data.count : null;
        if (count !== null) cache.set(query, { count, at: Date.now() });
        setState({ query, count });
      } catch (err) {
        if ((err as Error).name !== 'AbortError') setState({ query, count: null });
      }
    }, DEBOUNCE_MS);
    return () => {
      clearTimeout(timer);
      ctrl.abort();
    };
  }, [query]);

  if (known !== null) return { count: known, loading: false };
  return { count: state.count, loading: state.query !== query };
}
