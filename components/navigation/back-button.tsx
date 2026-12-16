'use client';

import Link from 'next/link';
import { useEffect, useState, type MouseEvent } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { pushEvent } from '@/lib/analytics/gtm';
import type { Crumb } from '@/lib/navigation/sections';

import { useTr } from '@/lib/i18n/client';
/**
 * True only when the entry before this one in THIS tab is an Easy Rent page.
 *
 * The Navigation API's `entries()` lists same-origin entries only, so
 * `currentEntry.index > 0` can never point at WhatsApp, Facebook or Google —
 * which is the whole point: a renter who arrived from a shared link must never
 * be sent back out of the site by our arrow. `history.length` cannot tell those
 * apart. Where the API is missing or blocked, we answer false and the arrow
 * goes UP instead — the safe direction.
 */
function hasPreviousSiteEntry(): boolean {
  try {
    const nav = (window as unknown as { navigation?: { currentEntry?: { index?: number } } })
      .navigation;
    const index = nav?.currentEntry?.index;
    return typeof index === 'number' && index > 0;
  } catch {
    return false;
  }
}

/**
 * The back bar's arrow — "smart back" (EXPERIENCE.md › Interaction Primitives).
 * Goes BACK to the previous Easy Rent page when there is one, restoring its
 * filters and scroll; otherwise goes UP to the page's parent. It is a real link
 * to the parent, so it still works before hydration and with JS off.
 */
export function BackButton({ parent }: { parent: Crumb }) {
  const router = useRouter();
  const pathname = usePathname();
  const tr = useTr();
  const [canGoBack, setCanGoBack] = useState(false);

  useEffect(() => {
    setCanGoBack(hasPreviousSiteEntry());
  }, [pathname]);

  function onClick(e: MouseEvent<HTMLAnchorElement>) {
    // Let "open in new tab" and friends behave like any link.
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    const back = hasPreviousSiteEntry();
    pushEvent({ event: 'back_bar_click', mode: back ? 'back' : 'up' });
    if (back) {
      e.preventDefault();
      router.back();
    }
  }

  return (
    <Link
      href={parent.href}
      onClick={onClick}
      aria-label={canGoBack ? tr('Back') : tr('Back to {page}', { page: tr(parent.name) })}
      className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-slate-900 hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700"
    >
      <ArrowLeft className="h-5 w-5" aria-hidden="true" />
    </Link>
  );
}
