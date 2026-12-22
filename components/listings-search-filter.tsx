'use client';

import { useState, useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Loader2, Search, X } from 'lucide-react';
import { FilterButtonWithModal } from '@/components/filter-button-with-modal';
import { SearchInputWithSuggestions } from '@/components/search-input-with-suggestions';
import { SearchProgress, useSearchTransition } from '@/components/search-transition';

import { useTr } from '@/lib/i18n/client';
import { msg } from '@/lib/i18n/msg';
export function ListingsSearchFilter() {
  const router = useRouter();
  const tr = useTr();
  const searchParams = useSearchParams();
  const { isPending, navigate } = useSearchTransition();
  const applied = searchParams.get('search') || '';
  const [query, setQuery] = useState(applied);

  useEffect(() => {
    setQuery(applied);
  }, [applied]);

  const search = (text: string) => {
    // Puts the phone keyboard away, so the results are visible.
    (document.activeElement as HTMLElement | null)?.blur();
    const term = text.trim();
    if (term === applied) return;
    const params = new URLSearchParams(searchParams.toString());
    if (term) params.set('search', term);
    else params.delete('search');
    const qs = params.toString();
    navigate(qs ? `/listings?${qs}` : '/listings');
  };

  return (
    <div className="relative flex items-center gap-2 sm:gap-3">
      <form
        role="search"
        onSubmit={(e) => {
          e.preventDefault();
          search(query);
        }}
        className="flex-1 min-w-0"
      >
        <div className="relative">
          {isPending ? (
            <Loader2 aria-hidden className="absolute left-3.5 top-3.5 h-4 w-4 animate-spin text-teal-700 z-10 pointer-events-none" />
          ) : (
            <Search aria-hidden className="absolute left-3.5 top-3.5 h-4 w-4 text-slate-400 z-10 pointer-events-none" />
          )}
          <SearchInputWithSuggestions
            value={query}
            onChange={setQuery}
            onSubmit={(q, item) => {
              if (item?.kind === 'listing' && 'listingId' in item) {
                router.push(`/listings/${item.listingId}`);
              } else {
                search(q);
              }
            }}
            placeholder={msg('Search city or area')}
            variant="listings"
            inputClassName="w-full h-11 pl-10 pr-11 bg-white border border-slate-200 rounded-xl text-base sm:text-sm transition-shadow focus:outline-none focus:ring-2 focus:ring-teal-600 focus:border-transparent shadow-sm"
          />
          {query && (
            <button
              type="button"
              aria-label={tr('Clear search')}
              onClick={() => {
                setQuery('');
                search('');
              }}
              className="absolute right-0 top-0 flex h-11 w-11 items-center justify-center text-slate-400 transition-colors hover:text-slate-700 animate-in fade-in duration-150 motion-reduce:animate-none"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
      </form>
      <FilterButtonWithModal />
      <SearchProgress />
    </div>
  );
}
