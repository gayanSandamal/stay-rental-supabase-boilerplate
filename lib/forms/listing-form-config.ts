import { FormConfig } from '@/components/form-builder';
import { UPFRONT_OPTIONS } from '@/lib/listings/upfront';
import { DISTRICTS } from '@/lib/intake/parser/gazetteer';

import { STORED_TYPE_OPTIONS } from '@/lib/listings/property-types';
import { msg } from '@/lib/i18n/msg';
// Single source for the "temporary rental" copy, reused by the create/edit form,
// the filter form, the listing card, and the detail page — never restated, so the
// wording can't drift into "short-stay"/"nightly"/"vacation" on one surface while
// staying compliant on another (Easy Rent is not a short-stay/vacation product).
export const TEMPORARY_RENTAL_LABEL = msg('Temporary Rental Only');
export const TEMPORARY_RENTAL_HELP_TEXT = msg(
  "A shorter-duration listing, still within the platform's normal mid-to-long-term lease terms. Does not change deposit or notice-period requirements."
);

export const listingFormConfig: FormConfig = {
  title: msg('Create New Listing'),
  description: msg('Fill in the details about your property. Required fields are marked with *'),
  layout: {
    type: 'custom',
    className: 'space-y-6',
  },
  fields: [
    // Basic Information Section
    {
      name: 'basicInfoSection',
      label: msg('Basic Information'),
      type: 'section',
      helpText: msg('Start with the essential details about your property'),
    },
    {
      name: 'title',
      label: msg('Title'),
      type: 'text',
      placeholder: msg('e.g., Modern 2BR Apartment in Colombo 7'),
      required: true,
      validation: {
        minLength: 10,
        maxLength: 200,
      },
    },
    {
      name: 'description',
      label: msg('Description'),
      type: 'textarea',
      placeholder: msg('Describe your property, nearby amenities, and what makes it special...'),
      rows: 5,
    },
    {
      name: 'propertyType',
      label: msg('Property Type'),
      type: 'select',
      options: STORED_TYPE_OPTIONS,
      required: true,
    },

    // Property Details Section
    {
      name: 'propertyDetailsSection',
      label: msg('Property Details'),
      type: 'section',
      helpText: msg('Specify the size and layout of your property'),
    },
    {
      name: 'bedrooms',
      label: msg('Bedrooms'),
      type: 'number',
      required: true,
      min: 1,
      defaultValue: 1,
      helpText: msg('For rooms, this is typically 1'),
    },
    {
      name: 'bathrooms',
      label: msg('Bathrooms'),
      type: 'number',
      min: 0,
      helpText: msg('For rooms, enter 0 if shared bathroom'),
    },
    {
      name: 'areaSqft',
      label: msg('Area (sq ft)'),
      type: 'number',
      min: 0,
      helpText: msg('Total area of the property'),
      showIf: {
        field: 'propertyType',
        operator: 'in',
        value: ['house', 'annex', 'apartment', 'studio'],
      },
    },

    // Location Section
    {
      name: 'locationSection',
      label: msg('Location'),
      type: 'section',
      helpText: msg('Where is your property located?'),
    },
    {
      name: 'address',
      label: msg('Address'),
      type: 'text',
      placeholder: msg('Street address'),
      // Optional when the town is one we recognise — plenty of landlords will
      // not publish an exact address, and the API still rejects a listing that
      // has neither. See computeMissingFields in lib/intake/parser/types.ts.
      helpText: msg('Optional if your town is in the list below.'),
    },
    {
      name: 'city',
      label: msg('City'),
      type: 'text',
      required: true,
      defaultValue: 'Colombo',
      // Live search over the whole ~16k-place catalogue, but still free text.
      // Sri Lanka has more villages than any list holds, and
      // lib/moderation/location.ts treats an unfamiliar town as a soft note
      // rather than a problem. Whatever is typed is canonicalised on save, so
      // "colombo 7" cannot become a bucket the `eq`-matched filter never finds.
      suggestionsUrl: '/api/locations/search',
      helpText: msg('Start typing to pick your town, or enter your own.'),
    },
    {
      name: 'district',
      label: msg('District'),
      type: 'select',
      // A closed set of 25, and filled in automatically from a known town on
      // save — only worth touching when the town is one we do not know.
      options: [
        { label: msg('Auto (from city)'), value: '' },
        ...DISTRICTS.map((name) => ({ label: name, value: name })),
      ],
      helpText: msg('Left blank we derive it from the city. Set it if your town is not listed.'),
    },

    // Pricing & Terms Section
    {
      name: 'pricingSection',
      label: msg('Pricing & Terms'),
      type: 'section',
      helpText: msg('Set the rental price and terms'),
    },
    {
      name: 'rentPerMonth',
      label: msg('Monthly Rent (LKR)'),
      type: 'number',
      required: true,
      min: 0,
      step: 0.01,
      helpText: msg('Enter the monthly rental amount in LKR'),
    },
    {
      name: 'priceNegotiable',
      label: msg('Price is negotiable'),
      type: 'checkbox',
      defaultValue: false,
    },
    {
      name: 'depositType',
      label: msg('Upfront payment'),
      type: 'toggle',
      defaultValue: 'deposit',
      options: [...UPFRONT_OPTIONS],
    },
    {
      name: 'depositMonths',
      label: msg('Deposit (months)'),
      type: 'number',
      min: 0,
      defaultValue: 3,
      helpText: msg('Number of months of rent required as deposit'),
      hideIf: { field: 'depositType', operator: 'equals', value: 'key_money' },
    },
    {
      name: 'keyMoney',
      label: msg('Key money (LKR)'),
      type: 'number',
      required: true,
      min: 1,
      step: 0.01,
      helpText: msg('The one-off amount you take upfront, instead of a deposit'),
      showIf: { field: 'depositType', operator: 'equals', value: 'key_money' },
    },
    {
      name: 'serviceCharge',
      label: msg('Service Charge (LKR/month)'),
      type: 'number',
      min: 0,
      step: 0.01,
      helpText: msg('Common for apartments'),
      showIf: {
        field: 'propertyType',
        operator: 'equals',
        value: 'apartment',
      },
    },
    {
      name: 'utilitiesIncluded',
      label: msg('Utilities Included in Rent'),
      type: 'checkbox',
      defaultValue: false,
      helpText: msg('Check if water, electricity, and other utilities are included'),
    },
    {
      name: 'noticePeriodDays',
      label: msg('Notice Period (days)'),
      type: 'number',
      min: 0,
      defaultValue: 30,
      helpText: msg('Number of days notice required before moving out'),
    },
    {
      name: 'isTemporary',
      label: TEMPORARY_RENTAL_LABEL,
      type: 'checkbox',
      defaultValue: false,
      helpText: TEMPORARY_RENTAL_HELP_TEXT,
    },

    // Utilities & Infrastructure Section
    {
      name: 'utilitiesSection',
      label: msg('Utilities & Infrastructure'),
      type: 'section',
      helpText: msg('Power, water, and internet connectivity'),
    },
    {
      name: 'powerBackup',
      label: msg('Power Backup'),
      type: 'select',
      options: [
        { label: msg('None'), value: '' },
        { label: msg('Generator'), value: 'generator' },
        { label: msg('Solar'), value: 'solar' },
        { label: 'UPS', value: 'ups' },
      ],
      helpText: msg('Type of backup power available'),
    },
    {
      name: 'waterSource',
      label: msg('Water Source'),
      type: 'select',
      options: [
        { label: msg('Select source'), value: '' },
        { label: msg('Mains'), value: 'mains' },
        { label: msg('Tank'), value: 'tank' },
        { label: msg('Borehole'), value: 'borehole' },
        { label: msg('Mains + Tank'), value: 'mains_tank' },
        { label: msg('Mains + Borehole'), value: 'mains_borehole' },
      ],
      helpText: msg('Primary water source for the property'),
    },
    {
      name: 'waterTankSize',
      label: msg('Water Tank Size (liters)'),
      type: 'number',
      min: 0,
      helpText: msg('Capacity of water tank if applicable'),
      showIf: {
        field: 'waterSource',
        operator: 'contains',
        value: 'tank',
      },
    },
    {
      name: 'hasFiber',
      label: msg('Fiber Internet Available'),
      type: 'checkbox',
      defaultValue: false,
      helpText: msg('Check if fiber internet connection is available'),
    },
    {
      name: 'fiberISPs',
      label: msg('Fiber ISPs (comma-separated)'),
      type: 'text',
      placeholder: msg('e.g., SLT, Dialog'),
      helpText: msg('List available fiber internet providers'),
      showIf: {
        field: 'hasFiber',
        operator: 'isTrue',
        value: true,
      },
    },

    // Climate & Comfort Section
    {
      name: 'climateSection',
      label: msg('Climate & Comfort'),
      type: 'section',
      helpText: msg('Cooling and ventilation features'),
    },
    {
      name: 'acUnits',
      label: msg('AC Units'),
      type: 'number',
      min: 0,
      helpText: msg('Total number of air conditioning units'),
    },
    {
      name: 'fans',
      label: msg('Fans'),
      type: 'number',
      min: 0,
      helpText: msg('Total number of ceiling or standing fans'),
    },
    {
      name: 'ventilation',
      label: msg('Ventilation'),
      type: 'select',
      options: [
        { label: msg('Select quality'), value: '' },
        { label: msg('Excellent'), value: 'excellent' },
        { label: msg('Good'), value: 'good' },
        { label: msg('Fair'), value: 'fair' },
        { label: msg('Poor'), value: 'poor' },
      ],
      helpText: msg('Overall air circulation and ventilation'),
    },

    // Security Features Section
    {
      name: 'securitySection',
      label: msg('Security Features'),
      type: 'section',
      helpText: msg('Safety and security measures'),
    },
    {
      name: 'isGated',
      label: msg('Gated Community'),
      type: 'checkbox',
      defaultValue: false,
      helpText: msg('Property is within a gated community or compound'),
      showIf: {
        field: 'propertyType',
        operator: 'in',
        value: ['house', 'annex', 'apartment', 'studio'],
      },
    },
    {
      name: 'hasGuard',
      label: msg('Security Guard'),
      type: 'checkbox',
      defaultValue: false,
      helpText: msg('24/7 security guard or security service available'),
      showIf: {
        field: 'propertyType',
        operator: 'in',
        value: ['house', 'annex', 'apartment', 'studio'],
      },
    },
    {
      name: 'hasCCTV',
      label: 'CCTV',
      type: 'checkbox',
      defaultValue: false,
      helpText: msg('Closed-circuit television cameras installed'),
      showIf: {
        field: 'propertyType',
        operator: 'in',
        value: ['house', 'annex', 'apartment', 'studio'],
      },
    },
    {
      name: 'hasBurglarBars',
      label: msg('Burglar Bars'),
      type: 'checkbox',
      defaultValue: false,
      helpText: msg('Security bars on windows and doors'),
      showIf: {
        field: 'propertyType',
        operator: 'in',
        value: ['house', 'annex', 'apartment', 'studio'],
      },
    },

    // Additional Features Section
    {
      name: 'featuresSection',
      label: msg('Additional Features'),
      type: 'section',
      helpText: msg('Parking, pets, and other amenities'),
    },
    {
      name: 'parking',
      label: msg('Parking Available'),
      type: 'checkbox',
      defaultValue: false,
      helpText: msg('Check if parking space is available'),
    },
    {
      name: 'parkingSpaces',
      label: msg('Parking Spaces'),
      type: 'number',
      min: 0,
      helpText: msg('Total number of parking spaces available'),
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
      helpText: msg('Check if tenants are allowed to keep pets'),
    },

    // Media Section
    {
      name: 'mediaSection',
      label: msg('Property Photos'),
      type: 'section',
      helpText: msg('Visual representation helps attract more tenants'),
    },
    {
      name: 'photos',
      label: msg('Upload Photos'),
      type: 'image-upload',
      required: false,
      // No maxImages / no count in the help text: the uploader reads
      // `maxPhotosPerListing` itself and states the limit, so hardcoding it here
      // would go stale the moment ops change the flag.
      maxSizeInMB: 5,
      helpText: msg('Add photos of your property (optional). Images are automatically compressed and optimized.'),
      defaultValue: [],
    },

    // Visibility Section
    {
      name: 'visibilitySection',
      label: msg('Listing Visibility'),
      type: 'section',
      helpText: msg('Premium options for listing visibility'),
    },
    {
      name: 'exclusive',
      label: msg('Exclusive Listing (Premium renters only)'),
      type: 'checkbox',
      defaultValue: false,
      helpText: msg('Only visible to Premium subscribers. Requires ops approval or Premium landlord plan.'),
    },
    {
      // Consent to share on Easy Rent's own social accounts.
      //
      // Defaults to FALSE and always will: permission to republish someone's
      // property photos to a public audience has to be given, never assumed.
      //
      // Web landlords are asked here, at creation, rather than after publish
      // like WhatsApp landlords — Meta's 24h customer-service window has long
      // closed for anyone who signed up on the website, so there is no reliable
      // way to ask them in chat later. The go-live notification carries a
      // second chance for anyone who leaves this unticked.
      name: 'shareOnSocial',
      label: msg("Share on Easy Rent's social channels"),
      type: 'checkbox',
      defaultValue: false,
      helpText:
        msg('Let us post this listing to our Facebook page, Instagram and TikTok to reach more tenants. Your phone number is never included — tenants still contact you through Easy Rent. You can ask us to remove it at any time.'),
    },

    // Contact Information Section
    {
      name: 'contactSection',
      label: msg('Contact Information'),
      type: 'section',
      helpText: msg('How can interested tenants reach you?'),
    },
    {
      name: 'contactNumbers',
      label: msg('Contact Numbers'),
      type: 'contact-numbers',
      required: true,
      defaultValue: [],
      helpText: msg('Select at least one contact number to display on this listing. You can add new numbers if needed.'),
      validation: {
        custom: (value: any) => {
          if (!Array.isArray(value) || value.length === 0) {
            return msg('Please select at least one contact number');
          }
          return null;
        },
      },
    },
  ],
  submitButton: {
    label: msg('Create Listing'),
    loadingLabel: msg('Creating...'),
  },
  cancelButton: {
    label: msg('Cancel'),
    show: true,
  },
};

