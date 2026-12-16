import { FormConfig } from '@/components/form-builder';
import { CITY_NAMES, DISTRICTS } from '@/lib/intake/parser/gazetteer';
import { TEMPORARY_RENTAL_LABEL, TEMPORARY_RENTAL_HELP_TEXT } from '@/lib/forms/listing-form-config';

import { msg } from '@/lib/i18n/msg';
export const filterFormConfig: FormConfig = {
  title: msg('Filter Listings'),
  layout: {
    type: 'single',
  },
  fields: [
    // ========== SEARCH & LOCATION ==========
    {
      name: 'search',
      label: msg('Search'),
      type: 'text',
      placeholder: msg('Search by title, address, description...'),
      helpText: msg('Search across title, address, and description'),
    },
    {
      name: 'city',
      label: msg('City'),
      type: 'select',
      // Built from the gazetteer, never hand-listed. The old hardcoded 12 could
      // not name Pannipitiya, Kolonnawa or Dehiwala — towns the intake pipeline
      // itself produces — so most listings were unreachable by city filter. An
      // "Other" option was worse than useless: it submitted the literal string
      // "other", which `eq(city, …)` can never match, so it always found zero.
      options: [
        { label: msg('Any City'), value: '' },
        ...CITY_NAMES.map((name) => ({ label: name, value: name })),
      ],
      helpText: msg('Not listed? Filter by district instead.'),
    },
    {
      name: 'district',
      label: msg('District'),
      type: 'select',
      // The reliable axis: 25 districts, a closed set, and every gazetteer town
      // carries one. A small town missing from the city list is still findable
      // here.
      options: [
        { label: msg('Any District'), value: '' },
        ...DISTRICTS.map((name) => ({ label: name, value: name })),
      ],
    },
    {
      name: 'locationRadius',
      label: msg('Search within radius'),
      type: 'select',
      options: [
        { label: msg('Any distance'), value: '' },
        { label: msg('Within 1 km'), value: '1' },
        { label: msg('Within 5 km'), value: '5' },
        { label: msg('Within 10 km'), value: '10' },
        { label: msg('Within 25 km'), value: '25' },
      ],
      helpText: msg('Requires location coordinates'),
    },

    // ========== PROPERTY TYPE & SIZE ==========
    {
      name: 'propertyType',
      label: msg('Property Type'),
      type: 'select',
      options: [
        { label: msg('Any Type'), value: '' },
        { label: msg('House'), value: 'house' },
        { label: msg('Apartment'), value: 'apartment' },
        { label: msg('Room'), value: 'room' },
        { label: msg('Villa'), value: 'villa' },
        { label: msg('Townhouse'), value: 'townhouse' },
      ],
    },
    {
      name: 'bedrooms',
      label: msg('Bedrooms'),
      type: 'select',
      options: [
        { label: msg('Any'), value: '' },
        { label: msg('1'), value: '1' },
        { label: msg('2'), value: '2' },
        { label: msg('3'), value: '3' },
        { label: msg('4'), value: '4' },
        { label: msg('5+'), value: '5' },
      ],
    },
    {
      name: 'bathrooms',
      label: msg('Bathrooms'),
      type: 'select',
      options: [
        { label: msg('Any'), value: '' },
        { label: msg('1'), value: '1' },
        { label: msg('2'), value: '2' },
        { label: msg('3+'), value: '3' },
      ],
    },
    {
      name: 'minArea',
      label: msg('Min Area (sq ft)'),
      type: 'number',
      placeholder: msg('0'),
      min: 0,
    },
    {
      name: 'maxArea',
      label: msg('Max Area (sq ft)'),
      type: 'number',
      placeholder: msg('Any'),
      min: 0,
    },

    // ========== PRICING ==========
    {
      name: 'minPrice',
      label: msg('Min Rent (LKR/month)'),
      type: 'number',
      placeholder: msg('0'),
      min: 0,
      helpText: msg('Minimum monthly rent'),
    },
    {
      name: 'maxPrice',
      label: msg('Max Rent (LKR/month)'),
      type: 'number',
      placeholder: msg('Any'),
      min: 0,
    },
    {
      name: 'depositMonths',
      label: msg('Max Deposit (months)'),
      type: 'select',
      options: [
        { label: msg('Any'), value: '' },
        { label: msg('3 months or less'), value: '3' },
        { label: msg('4 months or less'), value: '4' },
        { label: msg('5 months or less'), value: '5' },
        { label: msg('6 months or less'), value: '6' },
      ],
      helpText: msg('Maximum deposit requirement'),
    },
    {
      name: 'utilitiesIncluded',
      label: msg('Utilities Included'),
      type: 'checkbox',
      defaultValue: false,
      helpText: msg('Show only listings with utilities included in rent'),
    },
    {
      name: 'maxServiceCharge',
      label: msg('Max Service Charge (LKR/month)'),
      type: 'number',
      placeholder: msg('Any'),
      min: 0,
      helpText: msg('Common for apartments'),
      showIf: {
        field: 'propertyType',
        operator: 'equals',
        value: 'apartment',
      },
    },

    // ========== POWER & WATER RESILIENCE ==========
    {
      name: 'powerBackup',
      label: msg('Power Backup'),
      type: 'select',
      helpText: msg('Essential in Sri Lanka — filter by generator, solar, or UPS for properties that remain powered during outages.'),
      options: [
        { label: msg('Any'), value: '' },
        { label: msg('Generator'), value: 'generator' },
        { label: msg('Solar'), value: 'solar' },
        { label: 'UPS', value: 'ups' },
        { label: msg('Generator + Solar'), value: 'generator_solar' },
        { label: msg('None'), value: 'none' },
      ],
    },
    {
      name: 'waterSource',
      label: msg('Water Source'),
      type: 'select',
      options: [
        { label: msg('Any'), value: '' },
        { label: msg('Mains Only'), value: 'mains' },
        { label: msg('Tank'), value: 'tank' },
        { label: msg('Borehole'), value: 'borehole' },
        { label: msg('Mains + Tank'), value: 'mains_tank' },
        { label: msg('Mains + Borehole'), value: 'mains_borehole' },
      ],
    },
    {
      name: 'minWaterTankSize',
      label: msg('Min Water Tank Size (liters)'),
      type: 'number',
      placeholder: msg('0'),
      min: 0,
      helpText: msg('Minimum water tank capacity - only relevant if water source includes tank'),
      showIf: {
        field: 'waterSource',
        operator: 'contains',
        value: 'tank',
      },
    },

    // ========== INTERNET & CONNECTIVITY ==========
    {
      name: 'hasFiber',
      label: msg('Fiber Internet Available'),
      type: 'checkbox',
      defaultValue: false,
      helpText: msg('Filter by fiber availability — important for remote work and stable connectivity.'),
    },
    {
      name: 'fiberISP',
      label: msg('Fiber ISP'),
      type: 'select',
      options: [
        { label: msg('Any ISP'), value: '' },
        { label: msg('SLT Fiber'), value: 'slt' },
        { label: msg('Dialog Fiber'), value: 'dialog' },
        { label: msg('Hutch Fiber'), value: 'hutch' },
        { label: msg('Other'), value: 'other' },
      ],
      helpText: msg('Specific fiber internet provider'),
      showIf: {
        field: 'hasFiber',
        operator: 'isTrue',
        value: true,
      },
    },

    // ========== CLIMATE & COMFORT ==========
    {
      name: 'minACUnits',
      label: msg('Min AC Units'),
      type: 'select',
      options: [
        { label: msg('Any'), value: '' },
        { label: msg('1+'), value: '1' },
        { label: msg('2+'), value: '2' },
        { label: msg('3+'), value: '3' },
        { label: msg('4+'), value: '4' },
      ],
    },
    {
      name: 'minFans',
      label: msg('Min Fans'),
      type: 'select',
      options: [
        { label: msg('Any'), value: '' },
        { label: msg('1+'), value: '1' },
        { label: msg('2+'), value: '2' },
        { label: msg('3+'), value: '3' },
        { label: msg('4+'), value: '4' },
      ],
    },
    {
      name: 'ventilation',
      label: msg('Ventilation Quality'),
      type: 'select',
      options: [
        { label: msg('Any'), value: '' },
        { label: msg('Good'), value: 'good' },
        { label: msg('Fair'), value: 'fair' },
        { label: msg('Poor'), value: 'poor' },
      ],
    },

    // ========== SECURITY & SAFETY ==========
    {
      name: 'isGated',
      label: msg('Gated Community'),
      type: 'checkbox',
      defaultValue: false,
    },
    {
      name: 'hasGuard',
      label: msg('Security Guard'),
      type: 'checkbox',
      defaultValue: false,
    },
    {
      name: 'hasCCTV',
      label: msg('CCTV Available'),
      type: 'checkbox',
      defaultValue: false,
    },
    {
      name: 'hasBurglarBars',
      label: msg('Burglar Bars'),
      type: 'checkbox',
      defaultValue: false,
    },

    // ========== PARKING & AMENITIES ==========
    {
      name: 'parking',
      label: msg('Parking Available'),
      type: 'checkbox',
      defaultValue: false,
    },
    {
      name: 'minParkingSpaces',
      label: msg('Min Parking Spaces'),
      type: 'select',
      options: [
        { label: msg('Any'), value: '' },
        { label: msg('1'), value: '1' },
        { label: msg('2'), value: '2' },
        { label: msg('3+'), value: '3' },
      ],
      helpText: msg('Only relevant if parking is available'),
      showIf: {
        field: 'parking',
        operator: 'isTrue',
        value: true,
      },
    },
    {
      name: 'petsAllowed',
      label: msg('Pets Allowed'),
      type: 'checkbox',
      defaultValue: false,
    },

    // ========== LEASE TERMS ==========
    {
      name: 'maxNoticePeriod',
      label: msg('Max Notice Period (days)'),
      type: 'select',
      options: [
        { label: msg('Any'), value: '' },
        { label: msg('15 days or less'), value: '15' },
        { label: msg('30 days or less'), value: '30' },
        { label: msg('60 days or less'), value: '60' },
        { label: msg('90 days or less'), value: '90' },
      ],
    },
    {
      name: 'isTemporary',
      label: TEMPORARY_RENTAL_LABEL,
      type: 'checkbox',
      defaultValue: false,
      helpText: TEMPORARY_RENTAL_HELP_TEXT,
    },

    // ========== VERIFICATION STATUS ==========
    {
      name: 'verifiedOnly',
      label: msg('Verified Listings Only'),
      type: 'checkbox',
      defaultValue: false,
      helpText: msg('Show only verified listings'),
    },
    {
      name: 'visitedOnly',
      label: msg('Visited Properties Only'),
      type: 'checkbox',
      defaultValue: false,
      helpText: msg('Show only properties visited by our team'),
    },

    // ========== SORTING ==========
    {
      name: 'sortBy',
      label: msg('Sort By'),
      type: 'select',
      // DEFAULT IS EMPTY, AND THAT IS THE WHOLE POINT.
      //
      // `getActiveListings` applies the paid-visibility ranking (Featured >
      // Boost > plan tier > Urgent > verified > completeness > newest) ONLY when
      // `sortBy` is falsy. Any explicit value — 'newest' included — falls
      // through to a plain column sort and bypasses the ranking entirely.
      //
      // This field used to default to 'newest', and `applyFilters` writes every
      // non-empty value to the URL, so `sortBy=newest` rode along on every
      // filter apply. It was harmless only because all four consumers dropped
      // the key on the floor. The moment `parseListingFilters` started honouring
      // all 33 filters, that accident would have become a silent, site-wide
      // disabling of Boost and Featured — no error, no failing test, just
      // landlords reporting weeks later that the thing they paid for did
      // nothing.
      //
      // '' means "Recommended": omitted from the URL, omitted from the filters,
      // ranking preserved. A renter who deliberately picks "Newest First" still
      // gets newest and still bypasses the ranking, which is correct.
      options: [
        { label: msg('Recommended'), value: '' },
        { label: msg('Newest First'), value: 'newest' },
        { label: msg('Oldest First'), value: 'oldest' },
        { label: msg('Price: Low to High'), value: 'price_asc' },
        { label: msg('Price: High to Low'), value: 'price_desc' },
        { label: msg('Area: Largest First'), value: 'area_desc' },
        { label: msg('Area: Smallest First'), value: 'area_asc' },
        { label: msg('Bedrooms: Most First'), value: 'bedrooms_desc' },
        { label: msg('Bedrooms: Least First'), value: 'bedrooms_asc' },
      ],
      defaultValue: '',
    },
  ],
  submitButton: {
    label: msg('Apply Filters'),
  },
};

