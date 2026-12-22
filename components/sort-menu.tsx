'use client';

import { useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { ArrowUpDown, ChevronDown } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useSearchTransition } from '@/components/search-transition';
import { filterFormConfig } from '@/lib/forms/filter-form-config';
import { withSort } from '@/lib/listings/filter-draft';
import { cn } from '@/lib/utils';

import { Tr, useTr } from '@/lib/i18n/client';

const OPTIONS = (filterFormConfig.fields.find((f) => f.name === 'sortBy')?.options ?? []).map((o) => ({
  value: String(o.value),
  label: o.label,
}));

/**
 * The order of the results, beside the results. Not in the filter panel: an
 * order is not a filter, and there it took three taps and an Apply.
 *
 * '' is "Recommended" and leaves the URL without `sortBy`, which is what keeps
 * the paid-visibility ranking on (see filterFormConfig).
 */
export function SortMenu() {
  const searchParams = useSearchParams();
  const { isPending, navigate } = useSearchTransition();
  const tr = useTr();
  /** The choice on its way, so the button answers before the results do. */
  const [picked, setPicked] = useState('');

  const applied = searchParams.get('sortBy') ?? '';
  const value = isPending && picked !== applied ? picked : applied;
  // An unknown ?sortBy= is ignored by the server, so it reads as Recommended.
  const current = OPTIONS.find((o) => o.value === value) ?? OPTIONS[0];
  const sorted = current.value !== '';

  return (
    // Not modal: that locks page scroll, which shifts the page sideways.
    <DropdownMenu
      modal={false}
      onOpenChange={(open) => open && setPicked(applied)}
    >
      <DropdownMenuTrigger asChild>
        <Button
          variant="outline"
          size="sm"
          // Fixed: Radix's generated id differs between server and browser here,
          // which would leave the menu named by an element that does not exist.
          id="sort-menu"
          aria-label={tr('Sort: {value}', { value: tr(current.label) })}
          className={cn(
            'h-10 min-w-0 shrink gap-1.5 rounded-lg sm:h-9',
            sorted
              ? 'border-teal-700 bg-teal-50 text-teal-900 hover:bg-teal-100 hover:text-teal-900'
              : 'hover:bg-slate-50 hover:text-slate-900'
          )}
        >
          <ArrowUpDown className="h-4 w-4" />
          {/* No room for "Price: Low to High" on a phone; the tint says it is on. */}
          <span className="truncate sm:hidden"><Tr>Sort</Tr></span>
          <span className="hidden sm:inline"><Tr>{current.label}</Tr></span>
          <ChevronDown className="hidden h-4 w-4 opacity-60 sm:block" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" aria-labelledby="sort-menu" className="min-w-56 rounded-xl p-1.5">
        <DropdownMenuRadioGroup
          value={current.value}
          onValueChange={(next) => {
            if (next === current.value) return;
            setPicked(next);
            const qs = withSort(new URLSearchParams(searchParams.toString()), next);
            navigate(qs ? `/listings?${qs}` : '/listings', { replace: true });
          }}
        >
          {OPTIONS.map((o) => (
            <DropdownMenuRadioItem
              key={o.value}
              value={o.value}
              className="min-h-11 cursor-pointer rounded-lg focus:bg-teal-50 focus:text-teal-900 data-[state=checked]:font-semibold data-[state=checked]:text-teal-900 sm:min-h-9"
            >
              <Tr>{o.label}</Tr>
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
