'use client';

import Link from 'next/link';
import { Suspense, useState, useEffect, useRef, type FormEvent } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { Home, List, MapPin, PlusCircle, BookOpen, Menu, Search, X } from 'lucide-react';
import { UserMenu } from '@/components/user-menu';
import { NotificationCenter } from '@/components/notification-center';
import { EmailUnverifiedBanner } from '@/components/email-unverified-banner';
import { EasyRentMark } from '@/components/brand/easy-rent-logo';
import { pushEvent } from '@/lib/analytics/gtm';
import { HEADER_ITEMS, headerAriaCurrent, headerSection, type HeaderHref } from '@/lib/navigation/sections';
import { useT } from '@/lib/i18n/client';
import type { MessageKey } from '@/lib/i18n/translate';
import { LanguageSwitcher } from '@/components/i18n/language-switcher';

const ICONS = {
  '/': Home,
  '/listings': List,
  '/rentals': MapPin,
  '/list-your-property': PlusCircle,
  '/how-to-use': BookOpen,
} as const;

/**
 * Display text for each header item. `label` in HEADER_ITEMS stays English —
 * it is the analytics value (`data-nav-item`) and must not change with the
 * visitor's language, or one nav item would report under two names.
 */
const LABEL_KEYS: Record<HeaderHref, MessageKey> = {
  '/': 'nav.home',
  '/listings': 'nav.browse',
  '/rentals': 'nav.areas',
  '/list-your-property': 'nav.list',
  '/how-to-use': 'nav.howToUse',
};

/**
 * Header search. Submits straight to /listings?search= — a renter never passes
 * through the homepage to search. The placeholder is never the only label.
 */
function HeaderSearch({
  autoFocus,
  onDone,
  className = '',
}: {
  autoFocus?: boolean;
  onDone?: () => void;
  className?: string;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const t = useT();
  const [q, setQ] = useState('');

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    const term = q.trim();
    pushEvent({ event: 'header_search', from_page: pathname ?? '' });
    router.push(term ? `/listings?search=${encodeURIComponent(term)}` : '/listings');
    setQ('');
    onDone?.();
  }

  return (
    <form role="search" onSubmit={onSubmit} className={className}>
      <label className="flex items-center gap-2 rounded-full bg-slate-100 px-4 h-10 focus-within:ring-2 focus-within:ring-teal-700">
        <Search className="h-4 w-4 shrink-0 text-slate-600" aria-hidden="true" />
        <span className="sr-only">{t('header.searchLabel')}</span>
        <input
          type="search"
          name="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          autoFocus={autoFocus}
          enterKeyHint="search"
          placeholder={t('header.searchPlaceholder')}
          className="w-full min-w-0 bg-transparent text-sm text-slate-900 placeholder:text-slate-600 outline-none"
        />
      </label>
    </form>
  );
}

function Header() {
  const pathname = usePathname();
  const t = useT();
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const toggleRef = useRef<HTMLButtonElement>(null);
  const firstPath = useRef(pathname);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // A new page closes the menu and the search row, and — on a PATH change only,
  // never a filter rewrite of the query string — moves focus to the page's
  // <h1> so a screen-reader user hears where they landed.
  useEffect(() => {
    setMobileOpen(false);
    setSearchOpen(false);
    if (pathname === firstPath.current) return;
    firstPath.current = pathname;
    const id = requestAnimationFrame(() => {
      const h1 = document.querySelector<HTMLElement>('main h1') ?? document.querySelector('h1');
      if (!h1) return;
      if (!h1.hasAttribute('tabindex')) h1.setAttribute('tabindex', '-1');
      h1.focus({ preventScroll: true });
    });
    return () => cancelAnimationFrame(id);
  }, [pathname]);

  // Escape closes the menu and hands focus back to its toggle.
  useEffect(() => {
    if (!mobileOpen && !searchOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      setMobileOpen(false);
      setSearchOpen(false);
      toggleRef.current?.focus();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [mobileOpen, searchOpen]);

  // One delegated listener for wayfinding clicks, so the breadcrumb can stay a
  // server component. Only paths and labels are sent — never free text.
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      const el = (e.target as Element | null)?.closest<HTMLElement>('[data-nav]');
      if (!el) return;
      if (el.dataset.nav === 'breadcrumb') {
        pushEvent({
          event: 'breadcrumb_click',
          depth: Number(el.dataset.navDepth ?? 0),
          target: el.getAttribute('href') ?? '',
        });
      } else if (el.dataset.nav === 'header') {
        pushEvent({ event: 'header_nav_click', item: el.dataset.navItem ?? '' });
      }
    };
    document.addEventListener('click', onClick);
    return () => document.removeEventListener('click', onClick);
  }, []);

  const isHome = pathname === '/';
  const isHeroPage = isHome || pathname === '/how-to-use' || pathname === '/list-your-property';
  const onHero = isHeroPage && !scrolled && !mobileOpen && !searchOpen;
  const section = headerSection(pathname);

  return (
    <header
      className={`sticky top-0 z-50 transition-all duration-300 motion-reduce:transition-none ${
        onHero
          ? 'bg-transparent border-b border-white/5'
          : 'bg-white/90 backdrop-blur-xl border-b border-gray-200/60 shadow-sm'
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between gap-3 h-16">
          {/* Logo */}
          <Link href="/" className="flex items-center gap-2.5 group shrink-0">
            <EasyRentMark
              size={36}
              title="Easy Rent"
              className={`shrink-0 transition-transform duration-200 group-hover:scale-105 ${onHero ? 'text-white' : 'text-teal-700'}`}
            />
            <div className="leading-none">
              <span className={`block text-[15px] font-semibold tracking-[0.2em] transition-colors duration-300 ${onHero ? 'text-white' : 'text-slate-900'}`}>
                EASY RENT
              </span>
              <span className={`hidden sm:block mt-1 text-[9px] font-medium tracking-[0.22em] leading-none transition-colors duration-300 ${onHero ? 'text-white/55' : 'text-slate-500'}`}>
                {t('header.tagline')}
              </span>
            </div>
          </Link>

          {/* Desktop nav: lit by SECTION, so /rentals/<area> still lights Areas. */}
          <nav aria-label="Main" className="hidden lg:flex items-center gap-1">
            {HEADER_ITEMS.map(({ href, label }) => {
              const current = headerAriaCurrent(pathname, href);
              return (
                <Link
                  key={href}
                  href={href}
                  aria-current={current}
                  data-nav="header"
                  data-nav-item={label}
                  className={`px-3 xl:px-4 py-2 rounded-lg text-sm font-medium whitespace-nowrap transition-all duration-200 motion-reduce:transition-none ${
                    section === href
                      ? 'bg-teal-800 text-white shadow-md shadow-teal-800/30'
                      : onHero
                      ? 'text-white/80 hover:text-white hover:bg-white/10'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                  }`}
                >
                  {t(LABEL_KEYS[href])}
                </Link>
              );
            })}
          </nav>

          {/* Right side */}
          <div className="flex items-center gap-2 sm:gap-3">
            <HeaderSearch className="hidden xl:block w-56" />
            {/* Phones get the switcher inside the menu instead: the header row
                is already full there. */}
            <div className="hidden sm:block">
              <LanguageSwitcher variant="compact" tone={onHero ? 'dark' : 'light'} />
            </div>
            <button
              type="button"
              className={`xl:hidden inline-flex h-11 w-11 items-center justify-center rounded-lg transition-colors ${onHero ? 'text-white hover:bg-white/10' : 'text-slate-600 hover:bg-slate-100'}`}
              onClick={() => {
                setSearchOpen((v) => !v);
                setMobileOpen(false);
              }}
              aria-expanded={searchOpen}
              aria-controls="site-search"
              aria-label={searchOpen ? t('header.closeSearch') : t('header.searchLabel')}
            >
              {searchOpen ? <X className="h-5 w-5" /> : <Search className="h-5 w-5" />}
            </button>
            <Suspense fallback={<div className="h-9 w-24 bg-slate-200 rounded-lg animate-pulse" />}>
              <NotificationCenter />
            </Suspense>
            <Suspense fallback={<div className="h-9 w-24 bg-slate-200 rounded-lg animate-pulse" />}>
              <UserMenu />
            </Suspense>
            {/* Menu toggle */}
            <button
              ref={toggleRef}
              type="button"
              className={`lg:hidden inline-flex h-11 w-11 items-center justify-center rounded-lg transition-colors ${onHero ? 'text-white hover:bg-white/10' : 'text-slate-600 hover:bg-slate-100'}`}
              onClick={() => {
                setMobileOpen((v) => !v);
                setSearchOpen(false);
              }}
              aria-expanded={mobileOpen}
              aria-controls="site-menu"
              aria-label={mobileOpen ? t('header.closeMenu') : t('header.openMenu')}
            >
              {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>
      </div>

      {/* Search row (below xl) */}
      {searchOpen && (
        <div id="site-search" className="xl:hidden bg-white border-t border-gray-100 shadow-lg px-4 py-3">
          <HeaderSearch autoFocus onDone={() => setSearchOpen(false)} />
        </div>
      )}

      {/* Menu drawer (below lg): same items, same lit-section rule. */}
      {mobileOpen && (
        <nav
          id="site-menu"
          aria-label="Main"
          className="lg:hidden bg-white border-t border-gray-100 shadow-lg px-4 py-3 flex flex-col gap-1"
        >
          {HEADER_ITEMS.map(({ href, label }) => {
            const Icon = ICONS[href];
            return (
              <Link
                key={href}
                href={href}
                aria-current={headerAriaCurrent(pathname, href)}
                data-nav="header"
                data-nav-item={label}
                onClick={() => setMobileOpen(false)}
                className={`flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-colors ${
                  section === href ? 'bg-teal-50 text-teal-800' : 'text-slate-700 hover:bg-slate-50'
                }`}
              >
                <Icon className="h-4 w-4" aria-hidden="true" />
                {t(LABEL_KEYS[href])}
              </Link>
            );
          })}
          <div className="mt-2 border-t border-gray-100 px-2 pt-3">
            <LanguageSwitcher variant="segmented" />
          </div>
        </nav>
      )}
    </header>
  );
}

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <section className="flex flex-col min-h-screen">
      <Header />
      <EmailUnverifiedBanner />
      {children}
    </section>
  );
}
