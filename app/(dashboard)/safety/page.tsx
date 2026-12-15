import { LegalPage, LegalSection } from '@/components/legal-page';
import { LEGAL } from '@/lib/legal';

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
          Easy Rent puts you in touch with owners and agents directly. We review listings, but we
          do not inspect properties or check who owns them, and we never handle rent or deposits.
          These steps protect you whichever site you rent through.
        </p>
      }
    >
      <LegalSection id="before-you-pay" n={next()} title="Before you pay anything">
        <ul>
          <li>
            <strong>See the property in person first.</strong> Never pay an advance, deposit or
            &ldquo;booking fee&rdquo; for a place you have not visited.
          </li>
          <li>
            <strong>Check who you are dealing with.</strong> Ask to see the deed (or the
            owner&rsquo;s written authority, if you are dealing with an agent) and match the name
            to their national identity card.
          </li>
          <li>
            <strong>If an agent is involved, agree any fee in writing</strong> before the viewing,
            and know who it is payable to.
          </li>
          <li>
            <strong>Put the tenancy in writing</strong> — rent, advance, deposit, notice period,
            who pays utilities, and the condition of the property.
          </li>
          <li>
            <strong>Pay the owner or their authorised agent only</strong>, by a traceable method,
            and get a signed receipt every time.
          </li>
        </ul>
      </LegalSection>

      <LegalSection id="warning-signs" n={next()} title="Warning signs">
        <ul>
          <li>Rent far below others in the same area.</li>
          <li>The &ldquo;owner&rdquo; is abroad and asks you to pay before handing over keys by courier.</li>
          <li>Pressure to pay today because &ldquo;many people are interested&rdquo;.</li>
          <li>Requests to pay by gift card, cryptocurrency, money transfer service or to a third person&rsquo;s account.</li>
          <li>Requests for your bank login, card number, OTP codes or copies of your NIC before a viewing.</li>
          <li>A number on the listing that is different from the one you end up speaking to.</li>
        </ul>
        <p>
          Easy Rent will never ask you for a password, one-time code or payment over the phone or
          WhatsApp in order to see or rent a property.
        </p>
      </LegalSection>

      <LegalSection id="report" n={next()} title="Report a listing">
        <p>
          If a listing looks wrong, email{' '}
          <a href={`mailto:${LEGAL.reportEmail}`}>{LEGAL.reportEmail}</a> with the listing link
          and what happened. We will review it and may remove it. If you have lost money, report it
          to the Sri Lanka Police as well, and keep every message and receipt.
        </p>
      </LegalSection>
    </LegalPage>
  );
}
