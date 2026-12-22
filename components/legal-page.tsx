import Link from 'next/link';
import type { ReactNode } from 'react';
import { LEGAL } from '@/lib/legal';
import { gtmContainerId } from '@/lib/analytics/gtm';
import { CookieSettingsLink } from '@/components/cookie-settings-link';
import { PageNav } from '@/components/navigation/page-nav';
import { HOME } from '@/lib/navigation/sections';

import { LocalDate, OnlyIn, Tr } from '@/lib/i18n/client';

/** Shared chrome for the Terms, Privacy Policy and other legal pages. */
export function LegalPage({
  title,
  intro,
  toc,
  englishOnly = false,
  children,
}: {
  title: string;
  intro?: ReactNode;
  /** The body stays English (a legal text binds in one language); say so in Sinhala. */
  englishOnly?: boolean;
  toc?: Array<{ id: string; label: string }>;
  children: ReactNode;
}) {
  return (
    <main className="min-h-screen bg-white">
      <PageNav trail={[HOME]} current={title} />
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 pb-16">

        <h1 className="text-3xl font-bold text-slate-900 mb-2"><Tr>{title}</Tr></h1>
        <p className="text-slate-500 text-sm mb-8">
          {/* English keeps the date exactly as LEGAL states it; Sinhala gets
              Sinhala month names rather than "4 December" mid-sentence. */}
          <OnlyIn locale="en">Effective: {LEGAL.effectiveDate}</OnlyIn>
          <OnlyIn locale="si">
            <Tr>Effective:</Tr>{' '}
            <LocalDate value={LEGAL.effectiveDate} options={{ year: 'numeric', month: 'long', day: 'numeric' }} />
          </OnlyIn>
        </p>

        {englishOnly && (
          <OnlyIn locale="si">
            <p
              lang="si"
              className="mb-8 rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm leading-relaxed text-amber-900"
            >
              මෙම නීතිමය ලේඛනය ඉංග්‍රීසියෙන් පමණක් ලබා දී ඇත. එහි ඉංග්‍රීසි පාඨය බලාත්මක වේ.
              ප්‍රශ්නයක් ඇත්නම් <a href={`mailto:${LEGAL.contactEmail}`} className="underline">{LEGAL.contactEmail}</a>{' '}
              වෙත ලියන්න.
            </p>
          </OnlyIn>
        )}

        {intro && (
          <div className="text-slate-600 leading-relaxed mb-8 space-y-3">{intro}</div>
        )}

        {toc && toc.length > 0 && (
          <nav
            aria-label="Contents"
            className="mb-12 rounded-lg border border-slate-200 bg-slate-50 p-5"
          >
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-3">
              <Tr>Contents</Tr>
            </p>
            <ol className="grid sm:grid-cols-2 gap-x-6 gap-y-1.5 text-sm">
              {toc.map((item, i) => (
                <li key={item.id}>
                  <a href={`#${item.id}`} className="text-teal-700 hover:underline">
                    {i + 1}. {item.label}
                  </a>
                </li>
              ))}
            </ol>
          </nav>
        )}

        <div className="space-y-10">{children}</div>

        <footer className="mt-16 border-t border-slate-200 pt-6 text-sm text-slate-500 space-y-1">
          <p>
            {LEGAL.entityName}
            {LEGAL.registrationNumber ? ` · Registration No. ${LEGAL.registrationNumber}` : ''}
          </p>
          {LEGAL.registeredAddress && <p>{LEGAL.registeredAddress}</p>}
          <p>
            <a href={`mailto:${LEGAL.contactEmail}`} className="text-teal-700 hover:underline">
              {LEGAL.contactEmail}
            </a>
          </p>
          <p className="pt-2">
            <Link href="/terms-of-service" className="text-teal-700 hover:underline">
              <Tr>Terms of Service</Tr>
            </Link>
            {' · '}
            <Link href="/privacy-policy" className="text-teal-700 hover:underline">
              <Tr>Privacy Policy</Tr>
            </Link>
            {' · '}
            <Link href="/safety" className="text-teal-700 hover:underline">
              <Tr>Renting safely</Tr>
            </Link>
            {gtmContainerId() && (
              <>
                {' · '}
                <CookieSettingsLink className="text-teal-700 hover:underline" />
              </>
            )}
          </p>
        </footer>
      </div>
    </main>
  );
}

export function LegalSection({
  id,
  n,
  title,
  children,
}: {
  id: string;
  n: number;
  title: ReactNode;
  children: ReactNode;
}) {
  return (
    <section id={id} className="scroll-mt-24">
      <h2 className="text-xl font-semibold text-slate-900 mb-3">
        {n}. {title}
      </h2>
      <div className="text-slate-600 leading-relaxed space-y-3 [&_ul]:list-disc [&_ul]:pl-6 [&_ul]:space-y-1.5 [&_strong]:text-slate-800 [&_a]:text-teal-700 [&_a:hover]:underline">
        {children}
      </div>
    </section>
  );
}
