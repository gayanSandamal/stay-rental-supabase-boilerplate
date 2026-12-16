import Link from 'next/link';
import { Fragment, type ReactNode } from 'react';
import { Tr } from '@/lib/i18n/client';
import { BackButton } from '@/components/navigation/back-button';
import type { Crumb } from '@/lib/navigation/sections';

/**
 * "Where am I, and how do I get out?" for every public page below `/`.
 *
 * - Phones get a back bar under the header: a 44px smart-back arrow and the
 *   page's own title. The title is plain text, never a heading — the page's
 *   <h1> stays the only top-level heading. It stops sticking on short screens
 *   (landscape, 200% zoom) so the sticky stack never eats the viewport.
 * - Every width gets the breadcrumb; phones only from two levels deep, where
 *   the back bar alone no longer tells the whole story. On phones the trail
 *   ends at the parent: the back bar already shows the page's own title, and
 *   repeating it above the <h1> printed the same words three times running.
 *
 * `trail` is the ancestors, nearest last; the last one is the arrow's parent.
 * Spec: ux-stay-rental-supabase-2026-12-15 (EXPERIENCE.md › Component Patterns).
 */
export function PageNav({
  trail,
  current,
  meta,
  className = '',
}: {
  trail: Crumb[];
  current: ReactNode;
  meta?: ReactNode;
  className?: string;
}) {
  const parent = trail[trail.length - 1];
  const showCrumbsOnPhone = trail.length >= 2;

  return (
    <>
      <div className="md:hidden [@media(min-height:500px)]:sticky top-16 z-40 flex h-12 items-center gap-1 border-b border-slate-200 bg-white/90 px-2 backdrop-blur-xl">
        <BackButton parent={parent} />
        <p className="min-w-0 flex-1 truncate text-[15px] font-semibold leading-tight text-slate-900">
          {typeof current === 'string' ? <Tr>{current}</Tr> : current}
        </p>
        {meta && <span className="shrink-0 pr-2 text-sm text-slate-600">{typeof meta === 'string' ? <Tr>{meta}</Tr> : meta}</span>}
      </div>
      <nav
        aria-label="Breadcrumb"
        className={`${showCrumbsOnPhone ? '' : 'hidden md:block'} mx-auto w-full max-w-7xl px-4 pt-1 sm:px-6 md:pt-6 lg:px-8 ${className}`}
      >
        <ol className="flex items-center gap-1.5 whitespace-nowrap text-[13px] text-slate-600">
          {trail.map((crumb, i) => {
            const last = i === trail.length - 1;
            return (
            <Fragment key={crumb.href}>
              <li className="shrink-0">
                <Link
                  href={crumb.href}
                  data-nav="breadcrumb"
                  data-nav-depth={i}
                  className="inline-flex min-h-11 items-center hover:text-teal-700 md:min-h-0"
                >
                  <Tr>{crumb.name}</Tr>
                </Link>
              </li>
              <li
                aria-hidden="true"
                className={`shrink-0 text-slate-400 ${last ? 'hidden md:block' : ''}`}
              >
                ›
              </li>
            </Fragment>
            );
          })}
          <li
            aria-current="page"
            className="hidden min-w-0 truncate font-medium text-slate-900 md:block"
          >
            {typeof current === 'string' ? <Tr>{current}</Tr> : current}
          </li>
        </ol>
      </nav>
    </>
  );
}
