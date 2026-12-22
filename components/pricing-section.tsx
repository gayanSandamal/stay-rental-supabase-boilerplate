'use client';

import { Check, Home, Building2, Zap, Star, Clock, Package } from 'lucide-react';
import { ScrollReveal } from './scroll-reveal';
import Link from 'next/link';

import { Tr } from '@/lib/i18n/client';
import { msg } from '@/lib/i18n/msg';
const RENTER_PLANS = [
  {
    name: msg('Free'),
    price: 'LKR 0',
    period: msg('forever'),
    description: msg('Everything you need to find a home'),
    features: [
      msg('Browse all verified listings'),
      msg('View full property details'),
      msg('Contact landlords directly'),
      msg('Up to 3 saved alerts'),
    ],
    cta: msg('Get Started Free'),
    href: '/listings',
    highlighted: false,
    icon: Home,
  },
  {
    name: 'Premium',
    price: 'LKR 300',
    period: msg('/month'),
    description: msg('For serious renters who want an edge'),
    features: [
      msg('Everything in Free'),
      msg('Early access to new listings (24h head start)'),
      msg('Unlimited saved alerts'),
      msg('Exclusive listings first'),
    ],
    cta: msg('Upgrade to Premium'),
    // Not `?plan=premium` — the tier is a billing outcome, activated manually by
    // ops after payment, never a signup query parameter.
    href: '/sign-up',
    highlighted: true,
    icon: Zap,
  },
];

const LANDLORD_PLANS = [
  {
    name: msg('Free'),
    price: 'LKR 0',
    period: msg('forever'),
    features: [msg('Unlimited active listings'), msg('Direct contact'), msg('Phone & WhatsApp on listing'), msg('List on Easy Rent')],
    icon: Building2,
  },
  {
    name: 'Starter',
    price: 'LKR 900',
    period: msg('/month'),
    features: [msg('Unlimited active listings'), msg('1 free Boost per month'), msg('Higher visibility'), msg('Renewal reminders')],
    icon: Building2,
  },
  {
    name: 'Pro',
    price: 'LKR 2,500',
    period: msg('/month'),
    features: [msg('Unlimited active listings'), msg('3 free Boosts per month'), msg('Featured priority'), msg('Listing performance'), msg('Faster approval'), msg('Custom profile URL')],
    icon: Zap,
  },
  {
    name: 'Agency',
    price: 'LKR 5,000',
    period: msg('/month'),
    features: [msg('Unlimited active listings'), msg('6 free Boosts per month'), msg('Agency badge'), msg('Team support'), msg('Bulk renewals'), msg('Priority support')],
    icon: Building2,
  },
];

const VISIBILITY_ADDONS = [
  { name: 'Boost', price: 'LKR 250', period: msg('per 7 days'), description: msg('Improved ranking and exposure'), icon: Zap },
  { name: 'Featured', price: 'LKR 500', period: msg('per 7 days'), description: msg('Top placement in search'), icon: Star },
  { name: 'Urgent', price: 'LKR 150', period: msg('per 7 days'), description: msg('Urgent badge for quick action'), icon: Clock },
];

const BUNDLES = [
  { name: 'Quick Results Pack', price: 'LKR 350', description: msg('Boost + Urgent (7 days each)'), icon: Zap },
  { name: 'Priority Exposure Pack', price: 'LKR 650', description: msg('Featured + Urgent (7 days each)'), icon: Star },
  { name: 'Landlord Starter Bundle', price: 'LKR 1,000', description: msg('Starter 30 days + 1 Boost'), icon: Package },
];

export function PricingSection() {
  return (
    <section className="py-20 bg-white relative overflow-hidden">
      <div className="absolute inset-0 dot-pattern opacity-20 pointer-events-none" />

      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <ScrollReveal>
          <div className="text-center mb-16">
            <span className="inline-block px-3 py-1 text-xs font-semibold tracking-widest text-teal-800 bg-teal-50 border border-teal-200 rounded-full uppercase mb-4">
              <Tr>Simple Pricing</Tr>
            </span>
            {/* This section renders only when paid visibility is switched on,
                so it may not say "100% free of charge" — but free listing is
                still the headline, because it is what the model is built on
                (LISTING_LIMITS = 999999 on every tier) and it is what the rest
                of the site promises. Never lead this section with a price. */}
            <h2 className="text-4xl sm:text-5xl font-extrabold text-slate-900 leading-tight">
              <Tr classes={{ g: 'gradient-text' }}>{'Listing Is Always <g>Free of Charge</g>'}</Tr>
            </h2>
            <p className="mt-4 text-lg text-slate-600 max-w-2xl mx-auto">
              <Tr>Unlimited listings cost nothing, on every plan. Pay only if you want more
              visibility, faster results, or included Boosts — never to publish.</Tr>
            </p>
          </div>
        </ScrollReveal>

        {/* Renter plans */}
        <ScrollReveal>
          <div className="mb-4">
            <h3 className="text-lg font-bold text-slate-800 mb-6 flex items-center gap-2">
              <Home className="h-5 w-5 text-teal-600" />
              <Tr>For Renters</Tr>
            </h3>
          </div>
        </ScrollReveal>
        <ScrollReveal stagger className="grid md:grid-cols-2 gap-6 mb-20 max-w-4xl">
          {RENTER_PLANS.map((plan) => {
            const Icon = plan.icon;
            return (
              <div
                key={plan.name}
                className={`rounded-2xl border-2 p-7 ${
                  plan.highlighted
                    ? 'border-teal-500 bg-teal-50/50 shadow-lg shadow-teal-900/5'
                    : 'border-slate-200 bg-white'
                }`}
              >
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-10 h-10 rounded-xl bg-teal-100 flex items-center justify-center">
                    <Icon className="h-5 w-5 text-teal-600" />
                  </div>
                  <h4 className="text-xl font-bold text-slate-900"><Tr>{plan.name}</Tr></h4>
                </div>
                <div className="flex items-baseline gap-1 mb-2">
                  <span className="text-3xl font-extrabold text-slate-900">{plan.price}</span>
                  <span className="text-slate-600"><Tr>{plan.period}</Tr></span>
                </div>
                <p className="text-sm text-slate-600 mb-5"><Tr>{plan.description}</Tr></p>
                <ul className="space-y-2.5 mb-6">
                  {plan.features.map((f, i) => (
                    <li key={i} className="flex items-center gap-2 text-sm text-slate-700">
                      <Check className="h-4 w-4 text-emerald-500 shrink-0" />
                      <Tr>{f}</Tr>
                    </li>
                  ))}
                </ul>
                <Link
                  href={plan.href}
                  className={`block w-full text-center py-3 rounded-xl font-semibold text-sm transition-all ${
                    plan.highlighted
                      ? 'btn-primary-gradient text-white'
                      : 'bg-slate-100 text-slate-800 hover:bg-slate-200'
                  }`}
                >
                  <Tr>{plan.cta}</Tr>
                </Link>
              </div>
            );
          })}
        </ScrollReveal>

        {/* Landlord plans */}
        <ScrollReveal>
          <div className="mb-4">
            <h3 className="text-lg font-bold text-slate-800 mb-6 flex items-center gap-2">
              <Building2 className="h-5 w-5 text-amber-600" />
              <Tr>For Landlords</Tr>
            </h3>
          </div>
        </ScrollReveal>
        <ScrollReveal stagger className="grid md:grid-cols-2 lg:grid-cols-4 gap-6 mb-6">
          {LANDLORD_PLANS.map((plan) => {
            const Icon = plan.icon;
            return (
              <div
                key={plan.name}
                className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm hover:shadow-md transition-shadow"
              >
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-10 h-10 rounded-xl bg-amber-50 flex items-center justify-center">
                    <Icon className="h-5 w-5 text-amber-600" />
                  </div>
                  <h4 className="text-lg font-bold text-slate-900"><Tr>{plan.name}</Tr></h4>
                </div>
                <div className="flex items-baseline gap-1 mb-4">
                  <span className="text-2xl font-extrabold text-slate-900">{plan.price}</span>
                  <span className="text-sm text-slate-600"><Tr>{plan.period}</Tr></span>
                </div>
                <ul className="space-y-2">
                  {plan.features.map((f, i) => (
                    <li key={i} className="flex items-center gap-2 text-sm text-slate-700">
                      <Check className="h-4 w-4 text-emerald-500 shrink-0" />
                      <Tr>{f}</Tr>
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </ScrollReveal>
        <ScrollReveal className="mb-8">
          <div className="rounded-2xl border border-amber-200 bg-amber-50/30 p-6 sm:p-8">
            <div className="flex items-center gap-2 mb-6">
              <Package className="h-5 w-5 text-amber-600" />
              <p className="text-lg font-bold text-amber-900"><Tr>Add-ons & Bundles</Tr></p>
            </div>
            <div className="mb-6">
              <p className="text-sm font-semibold text-amber-800 mb-4"><Tr>Paid visibility add-ons</Tr></p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                {VISIBILITY_ADDONS.map((addon) => {
                  const Icon = addon.icon;
                  return (
                    <div
                      key={addon.name}
                      className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm hover:shadow-md transition-shadow"
                    >
                      <div className="flex items-center gap-3 mb-3">
                        <div className="w-10 h-10 rounded-xl bg-amber-100 flex items-center justify-center">
                          <Icon className="h-5 w-5 text-amber-600" />
                        </div>
                        <h4 className="font-bold text-slate-900">{addon.name}</h4>
                      </div>
                      <div className="text-2xl font-extrabold text-slate-900 mb-1">{addon.price}</div>
                      <p className="text-xs text-slate-500 mb-1"><Tr>{addon.period}</Tr></p>
                      <p className="text-sm text-slate-600"><Tr>{addon.description}</Tr></p>
                    </div>
                  );
                })}
              </div>
            </div>
            <div>
              <p className="text-sm font-semibold text-amber-800 mb-4"><Tr>Bundles</Tr></p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                {BUNDLES.map((bundle) => {
                  const Icon = bundle.icon;
                  return (
                    <div
                      key={bundle.name}
                      className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm hover:shadow-md transition-shadow"
                    >
                      <div className="flex items-center gap-3 mb-3">
                        <div className="w-10 h-10 rounded-xl bg-amber-100 flex items-center justify-center">
                          <Icon className="h-5 w-5 text-amber-600" />
                        </div>
                        <h4 className="font-bold text-slate-900">{bundle.name}</h4>
                      </div>
                      <div className="text-2xl font-extrabold text-slate-900 mb-1">{bundle.price}</div>
                      <p className="text-sm text-slate-600"><Tr>{bundle.description}</Tr></p>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </ScrollReveal>
        <ScrollReveal>
          <div className="text-center">
            <Link
              href="/list-your-property"
              className="btn-amber-gradient inline-flex items-center gap-2 px-8 py-3.5 rounded-xl text-white font-semibold text-base shadow-xl shadow-amber-800/25 hover:opacity-95 transition-opacity"
            >
              <Tr>List Your Property</Tr>
              <Building2 className="h-4 w-4" />
            </Link>
          </div>
        </ScrollReveal>
      </div>
    </section>
  );
}
