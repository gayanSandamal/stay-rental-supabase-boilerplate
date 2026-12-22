import { Zap, Droplet, Wifi, ShieldCheck, MapPin, Clock, Wallet } from 'lucide-react';
import { ScrollReveal } from './scroll-reveal';
import { isFeatureEnabled } from '@/lib/feature-flags';
import { Tr } from '@/lib/i18n/client';

import { msg } from '@/lib/i18n/msg';
const FEATURES = [
  {
    icon: ShieldCheck,
    // "Checked Before It Goes Live" was not true while autoPublishWhatsAppIntakes
    // is on — WhatsApp listings can publish before anyone looks at them.
    title: msg('Reviewed Listings'),
    // Was: "Every landlord provides ownership documents and a government-issued
    // ID. Our ops team cross-checks before publishing." None of that exists —
    // there is no document, ID or deed upload anywhere in the app, and
    // `landlords.kycVerified` is written only by the seed scripts. What DOES
    // happen: WhatsApp OTP for owners who verify (3 of 238 live listings on
    // 2026-12-22, so never claim it for all), automated text
    // and image moderation, unverified numbers stripped from descriptions, and
    // an ops review before publishing.
    description:
      msg('We review listings and remove those that break our rules, and a badge marks contact numbers verified on WhatsApp. Always view a property before paying anything.'),
    tag: msg('Reviewed'),
    gradient: 'from-emerald-600 to-teal-700',
    tagColor: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  },
  {
    icon: Zap,
    title: msg('Power Resilience Filters'),
    description:
      msg('Filter by generator, solar, UPS, or utility only. Find properties that match your power needs — crucial for Sri Lanka.'),
    tag: msg('Sri Lanka Specific'),
    gradient: 'from-amber-500 to-amber-700',
    tagColor: 'bg-amber-50 text-amber-700 border-amber-200',
  },
  {
    icon: Droplet,
    title: msg('Water Source Info'),
    description:
      msg('Know the water source before you commit — mains, tank, borehole. Essential transparency for long-term rentals.'),
    tag: msg('Full Transparency'),
    gradient: 'from-sky-500 to-teal-600',
    tagColor: 'bg-sky-50 text-sky-700 border-sky-200',
  },
  {
    icon: Wifi,
    title: msg('Fiber Internet Ready'),
    description:
      msg('Filter by fiber availability and ISP options per property. Remain connected seamlessly — perfect for remote workers.'),
    tag: msg('Work From Home'),
    gradient: 'from-teal-600 to-teal-800',
    tagColor: 'bg-teal-50 text-teal-800 border-teal-200',
  },
  {
    icon: MapPin,
    title: msg('Hyper-Local Focus'),
    description:
      msg('Built from the ground up for the Sri Lankan rental market. Every filter, every field, every feature designed locally.'),
    tag: msg('Built for SL'),
    gradient: 'from-amber-600 to-amber-800',
    tagColor: 'bg-amber-50 text-amber-800 border-amber-200',
  },
  {
    icon: Clock,
    title: msg('Direct Contact'),
    description:
      msg('Contact landlords directly via call or WhatsApp. No booking fees.'),
    tag: msg('Easy to Use'),
    gradient: 'from-teal-700 to-teal-900',
    tagColor: 'bg-teal-50 text-teal-800 border-teal-200',
  },
  {
    id: 'plans',
    icon: Wallet,
    // Was "Affordable Plans" / "Budget Friendly". Affordability is a comparison
    // — it invites the reader to go and check what ikman charges. Free of
    // charge is not a comparison, so this card leads with the price even when
    // paid visibility is on: listings are free and unlimited on every tier by
    // design (LISTING_LIMITS = 999999).
    title: msg('Free to List, Free to Rent'),
    description:
      msg('Browsing, viewing and contacting owners costs nothing, and listing a property is free and unlimited. Optional paid visibility is the only thing we ever charge for.'),
    tag: msg('No Listing Fees'),
    gradient: 'from-emerald-500 to-teal-600',
    tagColor: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  },
];

// Copy for the "plans" card when paid visibility is off — i.e. when literally
// nothing on the platform costs money, which is the default and current state.
const FREE_PLANS_CARD = {
  title: msg('Totally, 100% Free of Charge'),
  description:
    msg('Not a trial, not a first-month offer. Browse, view and contact owners and agents free — and list unlimited properties free.'),
  tag: msg('100% Free'),
};

export function KeyDifferentiators() {
  const pricingEnabled = isFeatureEnabled('enablePricingSection');
  return (
    <section className="py-20 bg-[#F7F4ED] relative overflow-hidden">
      <div className="absolute inset-0 dot-pattern opacity-30 pointer-events-none" />

      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <ScrollReveal>
          <div className="text-center mb-14">
            <span className="inline-block px-3 py-1 text-xs font-semibold tracking-widest text-teal-800 bg-teal-50 border border-teal-200 rounded-full uppercase mb-4">
              <Tr>Why Easy Rent</Tr>
            </span>
            <h2 className="text-4xl sm:text-5xl font-extrabold text-slate-900 leading-tight">
              <Tr classes={{ g: 'gradient-text' }}>{'We Solve What Others <g>Ignore</g>'}</Tr>
            </h2>
            <p className="mt-4 text-lg text-slate-600 max-w-2xl mx-auto">
              <Tr>
                {pricingEnabled
                  ? 'Renting in Sri Lanka has unique challenges. We built every feature to tackle them head-on.'
                  : 'Renting in Sri Lanka has unique challenges. We built every feature to tackle them head-on — and made the whole thing 100% free of charge.'}
              </Tr>
            </p>
          </div>
        </ScrollReveal>

        <ScrollReveal stagger className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {FEATURES.map((f, i) => {
            const Icon = f.icon;
            const isPlans = 'id' in f && f.id === 'plans';
            const title = isPlans && !pricingEnabled ? FREE_PLANS_CARD.title : f.title;
            const description = isPlans && !pricingEnabled ? FREE_PLANS_CARD.description : f.description;
            const tag = isPlans && !pricingEnabled ? FREE_PLANS_CARD.tag : f.tag;
            return (
              <div
                key={i}
                className="group bg-white rounded-2xl p-7 border border-slate-200/80 card-hover card-glow shadow-sm"
              >
                <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${f.gradient} flex items-center justify-center mb-5 shadow-md group-hover:scale-110 transition-transform duration-300`}>
                  <Icon className="h-6 w-6 text-white" />
                </div>

                <span className={`inline-block px-2.5 py-0.5 text-[10px] font-bold tracking-wider uppercase rounded-full border mb-3 ${f.tagColor}`}>
                  <Tr>{tag}</Tr>
                </span>

                <h3 className="text-lg font-bold text-slate-900 mb-2"><Tr>{title}</Tr></h3>
                <p className="text-slate-600 text-sm leading-relaxed"><Tr>{description}</Tr></p>
              </div>
            );
          })}
        </ScrollReveal>
      </div>
    </section>
  );
}
