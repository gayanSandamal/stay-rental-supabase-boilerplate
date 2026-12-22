'use client';

import { useSearchParams } from 'next/navigation';
import { X } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useSearchTransition } from '@/components/search-transition';

import { Tr, useTr } from '@/lib/i18n/client';
import { msg } from '@/lib/i18n/msg';
import { propertyTypeLabel } from '@/lib/listings/property-types';
import { utilityLabel } from '@/lib/listings/display';
import { TEMPORARY_RENTAL_LABEL } from '@/lib/forms/listing-form-config';

export function ActiveFiltersChips() {
  const searchParams = useSearchParams();
  const { isPending, navigate } = useSearchTransition();
  /** The chip on its way out, so a tap answers before the results do. */
  const [leaving, setLeaving] = useState<string | null>(null);
  const tr = useTr();

  // Get all active filters with their display values
  const activeFilters = useMemo(() => {
    const filters: Array<{ key: string; label: string; value: string }> = [];
    
    // Helper to get filter label
    const cap = (v: string) => v.charAt(0).toUpperCase() + v.slice(1);
    const num = (v: string) => Number(v).toLocaleString('en-US');
    const getFilterLabel = (key: string, value: string): string => {
      switch (key) {
        case 'search':
          return tr('Search: {value}', { value });
        case 'city':
          return tr('City: {value}', { value });
        case 'district':
          return tr('District: {value}', { value });
        case 'propertyType':
          return tr(propertyTypeLabel(value));
        case 'bedrooms':
          return value === '1' ? tr('1 bedroom') : tr('{n} bedrooms', { n: value === '5' ? '5+' : value });
        case 'bathrooms':
          return value === '1' ? tr('1 bathroom') : tr('{n} bathrooms', { n: value === '3' ? '3+' : value });
        case 'minPrice':
          return tr('Min: LKR {amount}', { amount: num(value) });
        case 'maxPrice':
          return tr('Max: LKR {amount}', { amount: num(value) });
        case 'minArea':
          return tr('Min area: {n} sq ft', { n: value });
        case 'maxArea':
          return tr('Max area: {n} sq ft', { n: value });
        case 'depositMonths':
          return tr('Max deposit: {n} months', { n: value });
        case 'maxServiceCharge':
          return tr('Max service charge: LKR {amount}', { amount: num(value) });
        case 'powerBackup':
          return tr('Power: {value}', { value: tr(utilityLabel(value) ?? cap(value)) });
        case 'waterSource':
          return tr('Water: {value}', { value: tr(utilityLabel(value) ?? cap(value)) });
        case 'minWaterTankSize':
          return tr('Min tank: {n} L', { n: value });
        case 'fiberISP':
          return tr('ISP: {value}', { value });
        case 'minACUnits':
          return tr('Min AC: {n}+', { n: value });
        case 'minFans':
          return tr('Min fans: {n}+', { n: value });
        case 'ventilation':
          return tr('Ventilation: {value}', { value: tr(cap(value)) });
        case 'minParkingSpaces':
          return tr('Parking: {n}+ spaces', { n: value });
        case 'maxNoticePeriod':
          return tr('Max notice: {n} days', { n: value });
        case 'isTemporary':
          return tr(TEMPORARY_RENTAL_LABEL);
        case 'locationRadius':
          return tr('Within {n} km', { n: value });
        case 'hasFiber':
          return tr('Fiber Internet');
        case 'utilitiesIncluded':
          return tr('Utilities Included');
        case 'isGated':
          return tr('Gated Community');
        case 'hasGuard':
          return tr('Security Guard');
        case 'hasCCTV':
          return 'CCTV';
        case 'hasBurglarBars':
          return tr('Burglar Bars');
        case 'parking':
          return tr('Parking');
        case 'petsAllowed':
          return tr('Pets Allowed');
        case 'verifiedOnly':
          return tr('Verified Only');
        case 'visitedOnly':
          return tr('Visited Only');
        case 'sortBy': {
          const sortLabels: Record<string, string> = {
            newest: msg('Newest First'),
            oldest: msg('Oldest First'),
            price_asc: msg('Price: Low to High'),
            price_desc: msg('Price: High to Low'),
            area_desc: msg('Area: Largest'),
            area_asc: msg('Area: Smallest'),
            bedrooms_desc: msg('Bedrooms: Most'),
            bedrooms_asc: msg('Bedrooms: Least'),
          };
          return tr('Sort: {value}', { value: sortLabels[value] ? tr(sortLabels[value]) : value });
        }
        default:
          return `${key}: ${value}`;
      }
    };

    // Iterate through all search params
    searchParams.forEach((value, key) => {
      if (key === 'signed_up') return; // UI-only param for success banner
      if (value && value !== 'newest') { // Exclude default sort
        filters.push({
          key,
          label: getFilterLabel(key, value),
          value,
        });
      }
    });

    return filters;
  }, [searchParams, tr]);

  const removeFilter = (key: string) => {
    const params = new URLSearchParams(searchParams.toString());
    params.delete(key);
    setLeaving(key);
    navigate(`/listings?${params.toString()}`, { replace: true });
  };

  const clearAllFilters = () => {
    setLeaving('*');
    navigate('/listings', { replace: true });
  };

  if (activeFilters.length === 0) {
    return null;
  }

  return (
    <div className="flex sm:flex-wrap items-center gap-2 mb-3 sm:mb-6 -mx-4 px-4 sm:mx-0 sm:px-0 overflow-x-auto no-scrollbar">
      <span className="hidden sm:inline text-sm text-gray-600 mr-1"><Tr>Filters:</Tr></span>
      {activeFilters.map((filter) => (
        <button
          key={filter.key}
          onClick={() => removeFilter(filter.key)}
          aria-label={tr('Remove filter: {label}', { label: filter.label })}
          className={`inline-flex flex-shrink-0 whitespace-nowrap items-center gap-1.5 px-3 py-2 sm:py-1.5 bg-teal-100 text-teal-900 rounded-full text-sm font-medium hover:bg-teal-200 transition duration-200 animate-in fade-in zoom-in-95 motion-reduce:animate-none ${
            isPending && (leaving === filter.key || leaving === '*') ? 'scale-95 opacity-30' : ''
          }`}
        >
          <span>{filter.label}</span>
          <X className="h-3.5 w-3.5" />
        </button>
      ))}
      {activeFilters.length > 1 && (
        <button
          onClick={clearAllFilters}
          className="inline-flex flex-shrink-0 whitespace-nowrap items-center gap-1 px-3 py-1.5 text-gray-600 hover:text-gray-900 text-sm font-medium underline"
        >
          <Tr>Clear all</Tr>
        </button>
      )}
    </div>
  );
}
