'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  useTransition,
  type ReactNode,
  type RefObject,
} from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { useTr } from '@/lib/i18n/client';

/**
 * One pending state for every way of changing the results: the search box, the
 * filter panel, a removed chip, "Clear all".
 *
 * WHY. All of them are same-page navigations, and Next runs those as React
 * transitions: the old results stay on screen, untouched, until the new ones
 * are ready. Nothing said a search was running, so it read as broken. Routing
 * them through one `useTransition` gives the page something to show.
 *
 * The provider sits in the (dashboard) layout, above the header, because the
 * header's search box changes these results too.
 */
interface SearchTransition {
  isPending: boolean;
  navigate: (url: string, options?: { replace?: boolean }) => void;
  resultsRef: RefObject<HTMLDivElement | null> | null;
}

const Context = createContext<SearchTransition | null>(null);

export function useSearchTransition(): SearchTransition {
  const shared = useContext(Context);
  const router = useRouter();
  const plain = useCallback<SearchTransition['navigate']>(
    (url, o) => (o?.replace ? router.replace(url) : router.push(url)),
    [router]
  );
  return shared ?? { isPending: false, navigate: plain, resultsRef: null };
}

export function SearchTransitionProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [isPending, startTransition] = useTransition();
  const resultsRef = useRef<HTMLDivElement>(null);
  /** A search from another page starts at the top of the results page. */
  const toTop = useRef(false);

  // Done here, not with the router's own `scroll`: that left the new page at
  // the old page's scroll position (seen live, 2026-12-22).
  useEffect(() => {
    if (!toTop.current) return;
    toTop.current = false;
    window.scrollTo(0, 0);
  }, [pathname]);

  const navigate = useCallback<SearchTransition['navigate']>(
    (url, o) => {
      // Refining from halfway down a long list would otherwise leave you
      // looking at the middle, or past the end, of a different list.
      const el = resultsRef.current;
      if (el && el.getBoundingClientRect().top < 0) {
        const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        el.scrollIntoView({ block: 'start', behavior: calm ? 'auto' : 'smooth' });
      }
      toTop.current = pathname !== '/listings';
      startTransition(() => {
        if (o?.replace) router.replace(url, { scroll: false });
        else router.push(url, { scroll: false });
      });
    },
    [router, pathname]
  );

  return <Context.Provider value={{ isPending, navigate, resultsRef }}>{children}</Context.Provider>;
}

/** Past this, dimmed old results stop reading as "working on it". */
const SKELETON_AFTER_MS = 600;

/** Dims the current results while new ones load, then swaps in a skeleton if it drags on. */
export function ResultsRegion({ children, skeleton }: { children: ReactNode; skeleton: ReactNode }) {
  const { isPending, resultsRef } = useSearchTransition();
  const tr = useTr();
  const [slow, setSlow] = useState(false);

  useEffect(() => {
    if (!isPending) return;
    const t = setTimeout(() => setSlow(true), SKELETON_AFTER_MS);
    return () => {
      clearTimeout(t);
      setSlow(false);
    };
  }, [isPending]);
  const showSkeleton = isPending && slow;

  return (
    <div ref={resultsRef} aria-busy={isPending} className="scroll-mt-36 sm:scroll-mt-24">
      <span role="status" className="sr-only">
        {isPending ? tr('Searching…') : ''}
      </span>
      {showSkeleton && (
        <div className="animate-in fade-in duration-200 motion-reduce:animate-none">{skeleton}</div>
      )}
      {/* Hidden, not unmounted: it holds the view mode and loaded pages. */}
      <div
        hidden={showSkeleton}
        className={`transition-opacity duration-200 motion-reduce:transition-none ${
          isPending ? 'opacity-40 pointer-events-none' : 'opacity-100'
        }`}
      >
        {children}
      </div>
    </div>
  );
}

/** A thin moving line under the search row. Always laid out, so nothing shifts. */
export function SearchProgress() {
  const { isPending } = useSearchTransition();
  return (
    <div
      aria-hidden
      className={`absolute inset-x-0 -bottom-1.5 h-0.5 overflow-hidden rounded-full bg-teal-700/15 transition-opacity duration-200 ${
        isPending ? 'opacity-100' : 'opacity-0'
      }`}
    >
      {isPending && <div className="search-progress h-full w-1/3 rounded-full bg-teal-700" />}
    </div>
  );
}
