import Link from 'next/link';
import type { ReactNode } from 'react';
import { LEGAL } from '@/lib/legal';

/** Shared chrome for the Terms, Privacy Policy and other legal pages. */
export function LegalPage({
  title,
  intro,
  toc,
  children,
}: {
  title: string;
  intro?: ReactNode;
  toc?: Array<{ id: string; label: string }>;
  children: ReactNode;
}) {
  return (
    <main className="min-h-screen bg-white">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <Link
          href="/"
          className="text-sm text-teal-600 hover:text-teal-700 mb-8 inline-block"
        >
          ← Back to Home
        </Link>

        <h1 className="text-3xl font-bold text-slate-900 mb-2">{title}</h1>
        <p className="text-slate-500 text-sm mb-8">
          Effective: {LEGAL.effectiveDate}
        </p>

        {intro && (
          <div className="text-slate-600 leading-relaxed mb-8 space-y-3">{intro}</div>
        )}

        {toc && toc.length > 0 && (
          <nav
            aria-label="Contents"
            className="mb-12 rounded-lg border border-slate-200 bg-slate-50 p-5"
          >
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-3">
              Contents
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
              Terms of Service
            </Link>
            {' · '}
            <Link href="/privacy-policy" className="text-teal-700 hover:underline">
              Privacy Policy
            </Link>
            {' · '}
            <Link href="/safety" className="text-teal-700 hover:underline">
              Renting safely
            </Link>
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
  title: string;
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
