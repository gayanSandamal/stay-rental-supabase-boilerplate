'use client';

import { useMemo, useState, type ComponentType, type ReactNode } from 'react';
import { useSearchParams } from 'next/navigation';
import { Dialog as DialogPrimitive } from 'radix-ui';
import {
  BedDouble,
  BedSingle,
  Building2,
  Cctv,
  ChevronDown,
  DoorOpen,
  Droplet,
  Fence,
  Home,
  Layers,
  Loader2,
  PawPrint,
  ShieldCheck,
  Sofa,
  SquareParking,
  UserRoundCheck,
  Warehouse,
  Wifi,
  X,
  Zap,
  CalendarClock,
  ReceiptText,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useSearchTransition } from '@/components/search-transition';
import { filterFormConfig } from '@/lib/forms/filter-form-config';
import { useFilterCount } from '@/lib/hooks/use-filter-count';
import { CITIES } from '@/lib/intake/parser/gazetteer';
import {
  clearDraft,
  countIn,
  countPicked,
  draftFromParams,
  draftToQuery,
  type FilterDraft,
} from '@/lib/listings/filter-draft';
import type { FilterKey } from '@/lib/listings/filter-params';
import { cn } from '@/lib/utils';

import { Tr, useTr } from '@/lib/i18n/client';
import { msg } from '@/lib/i18n/msg';

/**
 * The filter panel: a sheet from the bottom on phones, a dialog above that.
 *
 * Bespoke rather than FormBuilder. That renders one full-width control per
 * field, and 33 of those is a scroll, not a choice. What renters actually pick
 * is a tap here; the rest is behind "More filters". Options and labels still
 * come from filterFormConfig, so the two cannot drift.
 *
 * TWO CONFIG FIELDS ARE LEFT OUT because they cannot work: `locationRadius`
 * needs coordinates nothing supplies, and `visitedOnly` matches nothing, since
 * no property has been visited. A saved URL that carries one keeps it.
 */

type Option = { value: string; label: string };

function optionsOf(name: FilterKey): Option[] {
  const field = filterFormConfig.fields.find((f) => f.name === name);
  return (field?.options ?? []).map((o) => ({ value: String(o.value), label: o.label }));
}

const TYPE_ICONS: Record<string, ComponentType<{ className?: string }>> = {
  house: Home,
  apartment: Building2,
  room: DoorOpen,
  annex: Warehouse,
  floor: Layers,
  studio: Sofa,
  boarding: BedSingle,
};

const RENT_PRESETS = [
  { label: msg('Up to 50,000'), min: '', max: '50000' },
  { label: '50,000 – 100,000', min: '50000', max: '100000' },
  { label: '100,000 – 200,000', min: '100000', max: '200000' },
  { label: msg('200,000 and up'), min: '200000', max: '' },
];

const FEATURES: Array<{ key: FilterKey; label: string; icon: ComponentType<{ className?: string }> }> = [
  { key: 'parking', label: msg('Parking'), icon: SquareParking },
  { key: 'petsAllowed', label: msg('Pets Allowed'), icon: PawPrint },
  { key: 'utilitiesIncluded', label: msg('Utilities Included'), icon: ReceiptText },
  { key: 'isGated', label: msg('Gated Community'), icon: Fence },
  { key: 'hasGuard', label: msg('Security Guard'), icon: UserRoundCheck },
  { key: 'hasCCTV', label: 'CCTV', icon: Cctv },
  { key: 'hasBurglarBars', label: msg('Burglar Bars'), icon: ShieldCheck },
  { key: 'isTemporary', label: msg('Temporary'), icon: CalendarClock },
];

const MORE_KEYS: FilterKey[] = [
  'minArea',
  'maxArea',
  'maxNoticePeriod',
  'minACUnits',
  'minFans',
  'ventilation',
  'fiberISP',
  'minParkingSpaces',
  'minWaterTankSize',
  'maxServiceCharge',
];

export function FilterModal({ isOpen, onClose }: { isOpen: boolean; onClose: () => void }) {
  return (
    <DialogPrimitive.Root open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-[60] bg-slate-900/50 duration-200 data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=closed]:animate-out data-[state=closed]:fade-out-0" />
        <DialogPrimitive.Content
          aria-describedby={undefined}
          // Focusing the first control would open the keyboard or a picker on a phone.
          onOpenAutoFocus={(e) => {
            e.preventDefault();
            (e.currentTarget as HTMLElement | null)?.focus();
          }}
          className={cn(
            'fixed z-[60] flex flex-col bg-white shadow-xl outline-none',
            'data-[state=open]:animate-in data-[state=closed]:animate-out motion-reduce:!animate-none',
            'inset-x-0 bottom-0 h-[92dvh] rounded-t-2xl',
            'data-[state=open]:duration-300 data-[state=closed]:duration-200 ease-out',
            'max-sm:data-[state=open]:slide-in-from-bottom max-sm:data-[state=closed]:slide-out-to-bottom',
            'sm:inset-0 sm:m-auto sm:h-[min(85vh,48rem)] sm:max-w-2xl sm:rounded-2xl',
            'sm:data-[state=open]:fade-in-0 sm:data-[state=open]:zoom-in-95 sm:data-[state=closed]:fade-out-0 sm:data-[state=closed]:zoom-out-95'
          )}
        >
          {/* Mounted per opening, so it always starts from what is applied. */}
          <FilterPanel onClose={onClose} />
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}

function FilterPanel({ onClose }: { onClose: () => void }) {
  const tr = useTr();
  const searchParams = useSearchParams();
  const { navigate } = useSearchTransition();
  const [draft, setDraft] = useState<FilterDraft>(() =>
    draftFromParams(new URLSearchParams(searchParams.toString()))
  );
  const [showMore, setShowMore] = useState(() => countIn(draft, MORE_KEYS) > 0);

  const query = draftToQuery(draft);
  const { count, loading } = useFilterCount(query);
  const picked = countPicked(new URLSearchParams(query));

  const set = (key: FilterKey, value: string) =>
    setDraft((prev) => {
      const next = { ...prev };
      if (value) next[key] = value;
      else delete next[key];
      return next;
    });
  const bind = (key: FilterKey) => ({
    value: draft[key] ?? '',
    onChange: (value: string) => set(key, value),
  });

  const cities = useMemo(() => {
    const names = CITIES.filter((c) => !draft.district || c.district === draft.district).map((c) => c.name);
    // An applied city outside our list (a catalogue town) must stay selectable.
    if (draft.city) names.push(draft.city);
    return [...new Set(names)].sort((a, b) => a.localeCompare(b));
  }, [draft.district, draft.city]);

  const chooseDistrict = (district: string) =>
    setDraft((prev) => {
      const next = { ...prev };
      if (district) next.district = district;
      else delete next.district;
      const known = CITIES.filter((c) => c.name === prev.city);
      // A town in another district would silently match nothing.
      if (district && known.length && !known.some((c) => c.district === district)) delete next.city;
      return next;
    });

  const apply = () => {
    navigate(query ? `/listings?${query}` : '/listings', { replace: true });
    onClose();
  };

  return (
    <>
      <div className="flex items-center justify-between border-b border-slate-200 pl-5 pr-3 py-3 sm:pl-6">
        <DialogPrimitive.Title className="flex items-center gap-2 text-lg font-bold text-slate-900">
          <Tr>Filters</Tr>
          {picked > 0 && (
            <span
              key={picked}
              className="min-w-6 rounded-full bg-teal-800 px-1.5 text-center text-sm font-semibold leading-6 text-white animate-in zoom-in-75 duration-150 motion-reduce:animate-none"
            >
              {picked}
            </span>
          )}
        </DialogPrimitive.Title>
        <DialogPrimitive.Close
          aria-label={tr('Close filters')}
          className="flex h-11 w-11 items-center justify-center rounded-full text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-teal-700"
        >
          <X className="h-5 w-5" />
        </DialogPrimitive.Close>
      </div>

      <div className="flex-1 space-y-7 overflow-y-auto overscroll-contain px-5 py-5 sm:px-6">
        <Section title={msg('Where')}>
          <div className="grid grid-cols-1 gap-3 min-[400px]:grid-cols-2">
            <SelectField
              label={msg('District')}
              options={optionsOf('district')}
              value={draft.district ?? ''}
              onChange={chooseDistrict}
            />
            <SelectField
              label={msg('City')}
              options={[{ value: '', label: msg('Any City') }, ...cities.map((c) => ({ value: c, label: c }))]}
              {...bind('city')}
            />
          </div>
        </Section>

        <Section title={msg('Rent per month (LKR)')}>
          <div className="flex items-end gap-2">
            <NumberField label={msg('From')} placeholder={msg('No minimum')} {...bind('minPrice')} />
            <span aria-hidden className="pb-3 text-slate-400">–</span>
            <NumberField label={msg('To')} placeholder={msg('No maximum')} {...bind('maxPrice')} />
          </div>
          <div className="flex flex-wrap gap-2 pt-1">
            {RENT_PRESETS.map((p) => {
              const on = (draft.minPrice ?? '') === p.min && (draft.maxPrice ?? '') === p.max;
              return (
                <button
                  key={p.label}
                  type="button"
                  aria-pressed={on}
                  onClick={() => {
                    set('minPrice', on ? '' : p.min);
                    set('maxPrice', on ? '' : p.max);
                  }}
                  className={pill(on)}
                >
                  <Tr>{p.label}</Tr>
                </button>
              );
            })}
          </div>
        </Section>

        <Section title={msg('Property Type')}>
          <Pills name="propertyType" options={optionsOf('propertyType')} icons={TYPE_ICONS} {...bind('propertyType')} />
        </Section>

        <div className="grid gap-7 sm:grid-cols-[3fr_2fr] sm:gap-4">
          <Section title={msg('Bedrooms')} icon={BedDouble}>
            <Pills name="bedrooms" compact options={optionsOf('bedrooms')} {...bind('bedrooms')} />
          </Section>
          <Section title={msg('Bathrooms')}>
            <Pills name="bathrooms" compact options={optionsOf('bathrooms')} {...bind('bathrooms')} />
          </Section>
        </div>

        <Section title={msg('Max Deposit (months)')}>
          <Pills
            name="depositMonths"
            compact
            options={optionsOf('depositMonths').map((o) => ({ ...o, label: o.value || o.label }))}
            {...bind('depositMonths')}
          />
        </Section>

        <Section title={msg('Power Backup')} icon={Zap}>
          <Pills
            name="powerBackup"
            // "None" as a filter finds homes WITHOUT backup, which nobody means by it.
            options={optionsOf('powerBackup').filter((o) => o.value !== 'none' || draft.powerBackup === 'none')}
            {...bind('powerBackup')}
          />
        </Section>

        <Section title={msg('Water Source')} icon={Droplet}>
          <Pills name="waterSource" options={optionsOf('waterSource')} {...bind('waterSource')} />
        </Section>

        <Section title={msg('Must have')}>
          <div className="flex flex-wrap gap-2">
            <Toggle
              icon={ShieldCheck}
              label={msg('Verified Only')}
              on={draft.verifiedOnly === 'true'}
              onChange={(on) => set('verifiedOnly', on ? 'true' : '')}
            />
            <Toggle
              icon={Wifi}
              label={msg('Fiber Internet')}
              on={draft.hasFiber === 'true'}
              onChange={(on) => set('hasFiber', on ? 'true' : '')}
            />
            {FEATURES.map((f) => (
              <Toggle
                key={f.key}
                icon={f.icon}
                label={f.label}
                on={draft[f.key] === 'true'}
                onChange={(on) => set(f.key, on ? 'true' : '')}
              />
            ))}
          </div>
        </Section>

        <div className="border-t border-slate-200 pt-2">
          <button
            type="button"
            onClick={() => setShowMore((v) => !v)}
            aria-expanded={showMore}
            aria-controls="more-filters"
            className="flex min-h-11 w-full items-center justify-between rounded-lg text-left text-[15px] font-semibold text-slate-900 focus-visible:outline-2 focus-visible:outline-teal-700"
          >
            <Tr>More filters</Tr>
            <ChevronDown
              className={cn(
                'h-5 w-5 text-slate-500 transition-transform duration-200 motion-reduce:transition-none',
                showMore && 'rotate-180'
              )}
            />
          </button>
          {/* 0fr → 1fr animates to the content's own height. */}
          <div
            id="more-filters"
            inert={!showMore}
            className={cn(
              'grid transition-[grid-template-rows,opacity] duration-250 ease-out motion-reduce:transition-none',
              showMore ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
            )}
          >
            <div className="min-h-0 overflow-hidden">
              <div className="grid grid-cols-2 gap-x-3 gap-y-4 px-0.5 pb-2 pt-3">
                <NumberField label={msg('Min Area (sq ft)')} placeholder={msg('Any')} {...bind('minArea')} />
                <NumberField label={msg('Max Area (sq ft)')} placeholder={msg('Any')} {...bind('maxArea')} />
                <SelectField label={msg('Notice period')} options={optionsOf('maxNoticePeriod')} {...bind('maxNoticePeriod')} />
                <SelectField label={msg('Ventilation Quality')} options={optionsOf('ventilation')} {...bind('ventilation')} />
                <SelectField label={msg('Min AC Units')} options={optionsOf('minACUnits')} {...bind('minACUnits')} />
                <SelectField label={msg('Min Fans')} options={optionsOf('minFans')} {...bind('minFans')} />
                {draft.hasFiber === 'true' && (
                  <SelectField label={msg('Fiber ISP')} options={optionsOf('fiberISP')} {...bind('fiberISP')} />
                )}
                {draft.parking === 'true' && (
                  <SelectField label={msg('Min Parking Spaces')} options={optionsOf('minParkingSpaces')} {...bind('minParkingSpaces')} />
                )}
                {draft.waterSource?.includes('tank') && (
                  <NumberField label={msg('Min Water Tank Size (liters)')} placeholder={msg('Any')} {...bind('minWaterTankSize')} />
                )}
                {draft.propertyType === 'apartment' && (
                  <NumberField label={msg('Max Service Charge (LKR/month)')} placeholder={msg('Any')} {...bind('maxServiceCharge')} />
                )}
              </div>
            </div>
          </div>
        </div>

        <div className="border-t border-slate-200 pt-5">
          <SelectField label={msg('Sort By')} options={optionsOf('sortBy')} {...bind('sortBy')} />
        </div>
      </div>

      <div className="flex items-center gap-3 border-t border-slate-200 bg-white px-5 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] sm:rounded-b-2xl sm:px-6">
        <Button
          type="button"
          variant="ghost"
          onClick={() => setDraft(clearDraft(draft))}
          disabled={picked === 0 && !draft.sortBy}
          className="h-12 min-w-0 shrink whitespace-normal px-3 leading-tight text-slate-700"
        >
          <Tr>Clear all</Tr>
        </Button>
        <Button
          type="button"
          onClick={apply}
          className="h-12 min-w-0 flex-1 shrink whitespace-normal rounded-xl bg-teal-800 px-3 text-base font-semibold leading-tight hover:bg-teal-900"
        >
          <span aria-live="polite" className={cn('transition-opacity duration-150', loading && 'opacity-60')}>
            <ApplyLabel count={count} />
          </span>
          {loading && <Loader2 aria-hidden className="h-4 w-4 animate-spin" />}
        </Button>
      </div>
    </>
  );
}

function ApplyLabel({ count }: { count: number | null }) {
  // Unknown is not zero: a failed count must not tell a renter nothing matches.
  if (count === null) return <Tr>Show listings</Tr>;
  if (count === 0) return <Tr>No listings match</Tr>;
  if (count === 1) return <Tr>Show 1 listing</Tr>;
  return <Tr vars={{ n: count.toLocaleString('en-US') }}>{'Show {n} listings'}</Tr>;
}

function Section({
  title,
  icon: Icon,
  children,
}: {
  title: string;
  icon?: ComponentType<{ className?: string }>;
  children: ReactNode;
}) {
  return (
    <fieldset className="min-w-0 space-y-2.5">
      <legend className="flex items-center gap-1.5 text-[15px] font-semibold text-slate-900">
        {Icon && <Icon className="h-4 w-4 text-slate-500" />}
        <Tr>{title}</Tr>
      </legend>
      {children}
    </fieldset>
  );
}

const pill = (on: boolean) =>
  cn(
    'inline-flex min-h-11 cursor-pointer select-none items-center justify-center gap-1.5 rounded-xl border px-3.5 text-sm font-medium transition duration-150 active:scale-[0.97] motion-reduce:transition-none sm:min-h-10',
    'has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-teal-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700',
    on
      ? 'border-teal-800 bg-teal-800 text-white'
      : 'border-slate-300 bg-white text-slate-700 hover:border-slate-400 hover:bg-slate-50'
  );

/** One of several. Real radios, so arrow keys and screen readers just work. */
function Pills({
  name,
  options,
  icons,
  value,
  onChange,
  compact,
}: {
  name: string;
  options: Option[];
  icons?: Record<string, ComponentType<{ className?: string }>>;
  value: string;
  onChange: (value: string) => void;
  compact?: boolean;
}) {
  return (
    <div className="flex flex-wrap gap-2">
      {options.map((o) => {
        const on = value === o.value;
        const Icon = icons?.[o.value];
        return (
          <label key={o.value} className={cn(pill(on), 'relative', compact && 'min-w-11 px-3')}>
            <input
              type="radio"
              name={`filter-${name}`}
              checked={on}
              onChange={() => onChange(o.value)}
              className="absolute inset-0 cursor-pointer opacity-0"
            />
            {Icon && <Icon className="h-4 w-4" />}
            <Tr>{o.label}</Tr>
          </label>
        );
      })}
    </div>
  );
}

function Toggle({
  icon: Icon,
  label,
  on,
  onChange,
}: {
  icon: ComponentType<{ className?: string }>;
  label: string;
  on: boolean;
  onChange: (on: boolean) => void;
}) {
  return (
    <label className={cn(pill(on), 'relative')}>
      <input
        type="checkbox"
        checked={on}
        onChange={(e) => onChange(e.target.checked)}
        className="absolute inset-0 cursor-pointer opacity-0"
      />
      <Icon className="h-4 w-4" />
      <Tr>{label}</Tr>
    </label>
  );
}

// text-base on phones: iOS zooms the page into any control smaller than 16px.
const control =
  'h-11 w-full min-w-0 rounded-xl border border-slate-300 bg-white px-3 text-base text-slate-900 transition-colors hover:border-slate-400 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/25 sm:text-sm';

function SelectField({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: Option[];
  value: string;
  onChange: (value: string) => void;
}) {
  const tr = useTr();
  return (
    <label className="flex min-w-0 flex-col justify-end gap-1.5">
      <span className="text-sm text-slate-600">
        <Tr>{label}</Tr>
      </span>
      <span className="relative block">
        <select
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className={cn(control, 'appearance-none truncate pr-9', value && 'border-teal-700 font-medium')}
        >
          {options.map((o) => (
            <option key={o.value} value={o.value}>
              {tr(o.label)}
            </option>
          ))}
        </select>
        <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
      </span>
    </label>
  );
}

/** Digits in, thousands separators on screen, plain digits in the draft. */
function NumberField({
  label,
  placeholder,
  value,
  onChange,
}: {
  label: string;
  placeholder: string;
  value: string;
  onChange: (value: string) => void;
}) {
  const tr = useTr();
  return (
    <label className="flex min-w-0 flex-1 flex-col justify-end gap-1.5">
      <span className="text-sm text-slate-600">
        <Tr>{label}</Tr>
      </span>
      <input
        inputMode="numeric"
        autoComplete="off"
        value={/^\d+$/.test(value) ? Number(value).toLocaleString('en-US') : value}
        onChange={(e) => onChange(e.target.value.replace(/\D/g, '').slice(0, 9))}
        placeholder={tr(placeholder)}
        className={cn(control, value && 'border-teal-700 font-medium')}
      />
    </label>
  );
}
