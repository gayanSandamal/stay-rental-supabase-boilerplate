import { LegalPage, LegalSection } from '@/components/legal-page';
import { LEGAL } from '@/lib/legal';

import { Tr } from '@/lib/i18n/client';

const baseUrl = process.env.NEXT_PUBLIC_BASE_URL ?? 'https://easyrent.lk';

export const metadata = {
  title: 'Renting Safely',
  description:
    'How to avoid rental scams in Sri Lanka: what to check before you pay anything, warning signs, and how to report a suspicious listing on Easy Rent.',
  alternates: {
    canonical: `${baseUrl}/safety`,
  },
};

export default function SafetyPage() {
  let n = 0;
  const next = () => ++n;

  return (
    <LegalPage
      title="Renting safely"
      intro={
        <p>
          <Tr>Easy Rent puts you in touch with owners and agents directly. We review listings, but we
          do not inspect properties or check who owns them, and we never handle rent or deposits.
          These steps protect you whichever site you rent through.</Tr>
        </p>
      }
    >
      <LegalSection id="before-you-pay" n={next()} title={<Tr>Before you pay anything</Tr>}>
        <ul>
          <li>
            <Tr classes={{ b: 'font-semibold text-slate-800' }}>
              {'<b>See the property in person first.</b> Never pay an advance, deposit or “booking fee” for a place you have not visited.'}
            </Tr>
          </li>
          <li>
            <Tr classes={{ b: 'font-semibold text-slate-800' }}>
              {"<b>Check who you are dealing with.</b> Ask to see the deed (or the owner's written authority, if you are dealing with an agent) and match the name to their national identity card."}
            </Tr>
          </li>
          <li>
            <Tr classes={{ b: 'font-semibold text-slate-800' }}>
              {'<b>If an agent is involved, agree any fee in writing</b> before the viewing, and know who it is payable to.'}
            </Tr>
          </li>
          <li>
            <Tr classes={{ b: 'font-semibold text-slate-800' }}>
              {'<b>Put the tenancy in writing</b> — rent, advance, deposit, notice period, who pays utilities, and the condition of the property.'}
            </Tr>
          </li>
          <li>
            <Tr classes={{ b: 'font-semibold text-slate-800' }}>
              {'<b>Pay the owner or their authorised agent only</b>, by a traceable method, and get a signed receipt every time.'}
            </Tr>
          </li>
        </ul>
      </LegalSection>

      <LegalSection id="warning-signs" n={next()} title={<Tr>Warning signs</Tr>}>
        <ul>
          <li><Tr>Rent far below others in the same area.</Tr></li>
          <li><Tr>The “owner” is abroad and asks you to pay before handing over keys by courier.</Tr></li>
          <li><Tr>Pressure to pay today because “many people are interested”.</Tr></li>
          <li><Tr>Requests to pay by gift card, cryptocurrency, money transfer service or to a third person’s account.</Tr></li>
          <li><Tr>Requests for your bank login, card number, OTP codes or copies of your NIC before a viewing.</Tr></li>
          <li><Tr>A number on the listing that is different from the one you end up speaking to.</Tr></li>
        </ul>
        <p>
          <Tr>Easy Rent will never ask you for a password, one-time code or payment over the phone or
          WhatsApp in order to see or rent a property.</Tr>
        </p>
      </LegalSection>

      <LegalSection id="report" n={next()} title={<Tr>Report a listing</Tr>}>
        <p>
          <Tr>
            {'If a listing looks wrong, email us the listing link and what happened. We will review it and may remove it. If you have lost money, report it to the Sri Lanka Police as well, and keep every message and receipt.'}
          </Tr>
        </p>
        <p>
          <a href={`mailto:${LEGAL.reportEmail}`}>{LEGAL.reportEmail}</a>
        </p>
      </LegalSection>
    </LegalPage>
  );
}
