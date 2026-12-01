import { FormConfig } from '@/components/form-builder';
import { UPFRONT_OPTIONS } from '@/lib/listings/upfront';
import { DISTRICTS } from '@/lib/intake/parser/gazetteer';

// Single source for the "temporary rental" copy, reused by the create/edit form,
// the filter form, the listing card, and the detail page — never restated, so the
// wording can't drift into "short-stay"/"nightly"/"vacation" on one surface while
// staying compliant on another (Easy Rent is not a short-stay/vacation product).
export const TEMPORARY_RENTAL_LABEL = 'Temporary Rental Only';
export const TEMPORARY_RENTAL_HELP_TEXT =
  'A shorter-duration listing, still within the platform\'s normal mid-to-long-term lease terms. Does not change deposit or notice-period requirements.';

export const listingFormConfig: FormConfig = {
  title: 'Create New Listing',
  description: 'Fill in the details about your property. Required fields are marked with *',
  layout: {
    type: 'custom',
    className: 'space-y-6',
  },
  fields: [
    // Basic Information Section
    {
      name: 'basicInfoSection',
      label: 'Basic Information',
      type: 'section',
      helpText: 'Start with the essential details about your property',
    },
    {
      name: 'title',
      label: 'Title',
      type: 'text',
      placeholder: 'e.g., Modern 2BR Apartment in Colombo 7',
      required: true,
      validation: {
        minLength: 10,
        maxLength: 200,
      },
    },
    {
      name: 'description',
      label: 'Description',
      type: 'textarea',
      placeholder: 'Describe your property, nearby amenities, and what makes it special...',
      rows: 5,
    },
    {
      name: 'propertyType',
      label: 'Property Type',
      type: 'select',
      options: [
        { label: 'House', value: 'house' },
        { label: 'Apartment', value: 'apartment' },
        { label: 'Room', value: 'room' },
      ],
      required: true,
    },

    // Property Details Section
    {
      name: 'propertyDetailsSection',
      label: 'Property Details',
      type: 'section',
      helpText: 'Specify the size and layout of your property',
    },
    {
      name: 'bedrooms',
      label: 'Bedrooms',
      type: 'number',
      required: true,
      min: 1,
      defaultValue: 1,
      helpText: 'For rooms, this is typically 1',
    },
    {
      name: 'bathrooms',
      label: 'Bathrooms',
      type: 'number',
      min: 0,
      helpText: 'For rooms, enter 0 if shared bathroom',
    },
    {
      name: 'areaSqft',
      label: 'Area (sq ft)',
      type: 'number',
      min: 0,
      helpText: 'Total area of the property',
      showIf: {
        field: 'propertyType',
        operator: 'in',
        value: ['house', 'apartment'],
      },
    },

    // Location Section
    {
      name: 'locationSection',
      label: 'Location',
      type: 'section',
      helpText: 'Where is your property located?',
    },
    {
      name: 'address',
      label: 'Address',
      type: 'text',
      placeholder: 'Street address',
      // Optional when the town is one we recognise — plenty of landlords will
      // not publish an exact address, and the API still rejects a listing that
      // has neither. See computeMissingFields in lib/intake/parser/types.ts.
      helpText: 'Optional if your town is in the list below.',
    },
    {
      name: 'city',
      label: 'City',
      type: 'text',
      required: true,
      defaultValue: 'Colombo',
      // Live search over the whole ~16k-place catalogue, but still free text.
      // Sri Lanka has more villages than any list holds, and
      // lib/moderation/location.ts treats an unfamiliar town as a soft note
      // rather than a problem. Whatever is typed is canonicalised on save, so
      // "colombo 7" cannot become a bucket the `eq`-matched filter never finds.
      suggestionsUrl: '/api/locations/search',
      helpText: 'Start typing to pick your town, or enter your own.',
    },
    {
      name: 'district',
      label: 'District',
      type: 'select',
      // A closed set of 25, and filled in automatically from a known town on
      // save — only worth touching when the town is one we do not know.
      options: [
        { label: 'Auto (from city)', value: '' },
        ...DISTRICTS.map((name) => ({ label: name, value: name })),
      ],
      helpText: 'Left blank we derive it from the city. Set it if your town is not listed.',
    },

    // Pricing & Terms Section
    {
      name: 'pricingSection',
      label: 'Pricing & Terms',
      type: 'section',
      helpText: 'Set the rental price and terms',
    },
    {
      name: 'rentPerMonth',
      label: 'Monthly Rent (LKR)',
      type: 'number',
      required: true,
      min: 0,
      step: 0.01,
      helpText: 'Enter the monthly rental amount in LKR',
    },
    {
      name: 'priceNegotiable',
      label: 'Price is negotiable',
      type: 'checkbox',
      defaultValue: false,
    },
    {
      name: 'depositType',
      label: 'Upfront payment',
      type: 'toggle',
      defaultValue: 'deposit',
      options: [...UPFRONT_OPTIONS],
    },
    {
      name: 'depositMonths',
      label: 'Deposit (months)',
      type: 'number',
      min: 0,
      defaultValue: 3,
      helpText: 'Number of months of rent required as deposit',
      hideIf: { field: 'depositType', operator: 'equals', value: 'key_money' },
    },
    {
      name: 'keyMoney',
      label: 'Key money (LKR)',
      type: 'number',
      required: true,
      min: 1,
      step: 0.01,
      helpText: 'The one-off amount you take upfront, instead of a deposit',
      showIf: { field: 'depositType', operator: 'equals', value: 'key_money' },
    },
    {
      name: 'serviceCharge',
      label: 'Service Charge (LKR/month)',
      type: 'number',
      min: 0,
      step: 0.01,
      helpText: 'Common for apartments',
      showIf: {
        field: 'propertyType',
        operator: 'equals',
        value: 'apartment',
      },
    },
    {
      name: 'utilitiesIncluded',
      label: 'Utilities Included in Rent',
      type: 'checkbox',
      defaultValue: false,
      helpText: 'Check if water, electricity, and other utilities are included',
    },
    {
      name: 'noticePeriodDays',
      label: 'Notice Period (days)',
      type: 'number',
      min: 0,
      defaultValue: 30,
      helpText: 'Number of days notice required before moving out',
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
      label: 'Utilities & Infrastructure',
      type: 'section',
      helpText: 'Power, water, and internet connectivity',
    },
    {
      name: 'powerBackup',
      label: 'Power Backup',
      type: 'select',
      options: [
        { label: 'None', value: '' },
        { label: 'Generator', value: 'generator' },
        { label: 'Solar', value: 'solar' },
        { label: 'UPS', value: 'ups' },
      ],
      helpText: 'Type of backup power available',
    },
    {
      name: 'waterSource',
      label: 'Water Source',
      type: 'select',
      options: [
        { label: 'Select source', value: '' },
        { label: 'Mains', value: 'mains' },
        { label: 'Tank', value: 'tank' },
        { label: 'Borehole', value: 'borehole' },
        { label: 'Mains + Tank', value: 'mains_tank' },
        { label: 'Mains + Borehole', value: 'mains_borehole' },
      ],
      helpText: 'Primary water source for the property',
    },
    {
      name: 'waterTankSize',
      label: 'Water Tank Size (liters)',
      type: 'number',
      min: 0,
      helpText: 'Capacity of water tank if applicable',
      showIf: {
        field: 'waterSource',
        operator: 'contains',
        value: 'tank',
      },
    },
    {
      name: 'hasFiber',
      label: 'Fiber Internet Available',
      type: 'checkbox',
      defaultValue: false,
      helpText: 'Check if fiber internet connection is available',
    },
    {
      name: 'fiberISPs',
      label: 'Fiber ISPs (comma-separated)',
      type: 'text',
      placeholder: 'e.g., SLT, Dialog',
      helpText: 'List available fiber internet providers',
      showIf: {
        field: 'hasFiber',
        operator: 'isTrue',
        value: true,
      },
    },

    // Climate & Comfort Section
    {
      name: 'climateSection',
      label: 'Climate & Comfort',
      type: 'section',
      helpText: 'Cooling and ventilation features',
    },
    {
      name: 'acUnits',
      label: 'AC Units',
      type: 'number',
      min: 0,
      helpText: 'Total number of air conditioning units',
    },
    {
      name: 'fans',
      label: 'Fans',
      type: 'number',
      min: 0,
      helpText: 'Total number of ceiling or standing fans',
    },
    {
      name: 'ventilation',
      label: 'Ventilation',
      type: 'select',
      options: [
        { label: 'Select quality', value: '' },
        { label: 'Excellent', value: 'excellent' },
        { label: 'Good', value: 'good' },
        { label: 'Fair', value: 'fair' },
        { label: 'Poor', value: 'poor' },
      ],
      helpText: 'Overall air circulation and ventilation',
    },

    // Security Features Section
    {
      name: 'securitySection',
      label: 'Security Features',
      type: 'section',
      helpText: 'Safety and security measures',
    },
    {
      name: 'isGated',
      label: 'Gated Community',
      type: 'checkbox',
      defaultValue: false,
      helpText: 'Property is within a gated community or compound',
      showIf: {
        field: 'propertyType',
        operator: 'in',
        value: ['house', 'apartment'],
      },
    },
    {
      name: 'hasGuard',
      label: 'Security Guard',
      type: 'checkbox',
      defaultValue: false,
      helpText: '24/7 security guard or security service available',
      showIf: {
        field: 'propertyType',
        operator: 'in',
        value: ['house', 'apartment'],
      },
    },
    {
      name: 'hasCCTV',
      label: 'CCTV',
      type: 'checkbox',
      defaultValue: false,
      helpText: 'Closed-circuit television cameras installed',
      showIf: {
        field: 'propertyType',
        operator: 'in',
        value: ['house', 'apartment'],
      },
    },
    {
      name: 'hasBurglarBars',
      label: 'Burglar Bars',
      type: 'checkbox',
      defaultValue: false,
      helpText: 'Security bars on windows and doors',
      showIf: {
        field: 'propertyType',
        operator: 'in',
        value: ['house', 'apartment'],
      },
    },

    // Additional Features Section
    {
      name: 'featuresSection',
      label: 'Additional Features',
      type: 'section',
      helpText: 'Parking, pets, and other amenities',
    },
    {
      name: 'parking',
      label: 'Parking Available',
      type: 'checkbox',
      defaultValue: false,
      helpText: 'Check if parking space is available',
    },
    {
      name: 'parkingSpaces',
      label: 'Parking Spaces',
      type: 'number',
      min: 0,
      helpText: 'Total number of parking spaces available',
      showIf: {
        field: 'parking',
        operator: 'isTrue',
        value: true,
      },
    },
    {
      name: 'petsAllowed',
      label: 'Pets Allowed',
      type: 'checkbox',
      defaultValue: false,
      helpText: 'Check if tenants are allowed to keep pets',
    },

    // Media Section
    {
      name: 'mediaSection',
      label: 'Property Photos',
      type: 'section',
      helpText: 'Visual representation helps attract more tenants',
    },
    {
      name: 'photos',
      label: 'Upload Photos',
      type: 'image-upload',
      required: false,
      // No maxImages / no count in the help text: the uploader reads
      // `maxPhotosPerListing` itself and states the limit, so hardcoding it here
      // would go stale the moment ops change the flag.
      maxSizeInMB: 5,
      helpText: 'Add photos of your property (optional). Images are automatically compressed and optimized.',
      defaultValue: [],
    },

    // Visibility Section
    {
      name: 'visibilitySection',
      label: 'Listing Visibility',
      type: 'section',
      helpText: 'Premium options for listing visibility',
    },
    {
      name: 'exclusive',
      label: 'Exclusive Listing (Premium renters only)',
      type: 'checkbox',
      defaultValue: false,
      helpText: 'Only visible to Premium subscribers. Requires ops approval or Premium landlord plan.',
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
      label: "Share on Easy Rent's social channels",
      type: 'checkbox',
      defaultValue: false,
      helpText:
        'Let us post this listing to our Facebook page, Instagram and TikTok to reach more tenants. Your phone number is never included — tenants still contact you through Easy Rent. You can ask us to remove it at any time.',
    },

    // Contact Information Section
    {
      name: 'contactSection',
      label: 'Contact Information',
      type: 'section',
      helpText: 'How can interested tenants reach you?',
    },
    {
      name: 'contactNumbers',
      label: 'Contact Numbers',
      type: 'contact-numbers',
      required: true,
      defaultValue: [],
      helpText: 'Select at least one contact number to display on this listing. You can add new numbers if needed.',
      validation: {
        custom: (value: any) => {
          if (!Array.isArray(value) || value.length === 0) {
            return 'Please select at least one contact number';
          }
          return null;
        },
      },
    },
  ],
  submitButton: {
    label: 'Create Listing',
    loadingLabel: 'Creating...',
  },
  cancelButton: {
    label: 'Cancel',
    show: true,
  },
};

