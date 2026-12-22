import Link from 'next/link';
import { LegalPage, LegalSection } from '@/components/legal-page';
import { LEGAL } from '@/lib/legal';
import { gtmContainerId } from '@/lib/analytics/gtm';
import { CookieSettingsLink } from '@/components/cookie-settings-link';

const baseUrl = process.env.NEXT_PUBLIC_BASE_URL ?? 'https://easyrent.lk';

export const metadata = {
  title: 'Privacy Policy',
  description:
    'What personal data Easy Rent collects, why, who it is shared with, how long it is kept, and your rights under Sri Lanka’s Personal Data Protection Act.',
  alternates: {
    canonical: `${baseUrl}/privacy-policy`,
  },
};

/*
 * Drafting notes — read before editing.
 *
 * This page is a statement of fact about what the code does. When you add a
 * processor (a new AI provider, SMS gateway, analytics tool), a new category of
 * data, or change a retention period, update the matching section here in the
 * same PR — an undisclosed processor is a PDPA problem whether or not anything
 * goes wrong. Bump LEGAL.effectiveDate in lib/legal.ts when you do.
 */

const TOC = [
  { id: 'who', label: 'Who is responsible for your data' },
  { id: 'public', label: 'What is public on Easy Rent' },
  { id: 'collect', label: 'What we collect' },
  { id: 'use', label: 'Why we use it, and on what basis' },
  { id: 'automated', label: 'Automated checks and AI' },
  { id: 'share', label: 'Who we share it with' },
  { id: 'transfers', label: 'Processing outside Sri Lanka' },
  { id: 'cookies', label: 'Cookies and analytics' },
  { id: 'retention', label: 'How long we keep it' },
  { id: 'rights', label: 'Your rights' },
  { id: 'security', label: 'Security' },
  { id: 'children', label: 'Children' },
  { id: 'changes', label: 'Changes to this policy' },
  { id: 'contact', label: 'Contact and complaints' },
];

export default function PrivacyPolicyPage() {
  let n = 0;
  const next = () => ++n;

  return (
    <LegalPage
      englishOnly
      title="Privacy Policy"
      toc={TOC}
      intro={
        <p>
          This policy explains how {LEGAL.entityName} handles personal data when you use Easy
          Rent — the website, our WhatsApp service, our messages and any connector we offer. It
          is written to meet the Personal Data Protection Act, No. 9 of 2022 of Sri Lanka
          (the <strong>PDPA</strong>). It should be read with our{' '}
          <Link href="/terms-of-service" className="text-teal-700 hover:underline">
            Terms of Service
          </Link>
          .
        </p>
      }
    >
      <LegalSection id="who" n={next()} title="Who is responsible for your data">
        <p>
          {LEGAL.operatorName ? `${LEGAL.operatorName}, trading as ${LEGAL.entityName},` : LEGAL.entityName}
          {LEGAL.registrationNumber ? ` (registration no. ${LEGAL.registrationNumber})` : ''}{' '}
          is the controller of the personal data described in this policy. For anything to do
          with your data, contact{' '}
          <a href={`mailto:${LEGAL.privacyEmail}`}>{LEGAL.privacyEmail}</a>.
        </p>
      </LegalSection>

      <LegalSection id="public" n={next()} title="What is public on Easy Rent">
        <p>
          Easy Rent exists so that renters can contact publishers directly. So, when you publish
          a listing, <strong>the listing and the contact number(s) you attach to it are shown
          publicly</strong> to anyone who views it, may appear in search engines, and may be
          shared on Easy Rent&rsquo;s own social media accounts where you have agreed to that.
          The publisher&rsquo;s display name or business name is shown too. We do not show your
          email address publicly.
        </p>
        <p>
          Before publishing, check that you are content for everything in the listing —
          including any number, name or address in the description or photos — to be public.
        </p>
      </LegalSection>

      <LegalSection id="collect" n={next()} title="What we collect">
        <p><strong>Information you give us</strong></p>
        <ul>
          <li>Account details: name, email address, password (stored only as a secure hash), phone number, preferred language and role.</li>
          <li>
            WhatsApp: your WhatsApp number and profile name, and the messages, photos and
            locations you send us, which we use to create and manage your listing or account.
          </li>
          <li>
            Listings: property details, rent and terms, location, photos and contact numbers, and
            for businesses, company and team-member details.
          </li>
          <li>Saved searches, alert preferences and saved listings.</li>
          <li>Messages you send to our support team, and reports you make about listings.</li>
          <li>Payment records for paid products: what was bought, the amount, and the bank-transfer or slip reference you give us. We do not collect card details.</li>
        </ul>

        <p><strong>Information collected automatically</strong></p>
        <ul>
          <li>
            Usage: pages viewed, searches and filters used, listings viewed, and taps on a
            listing&rsquo;s Call or WhatsApp buttons — used for analytics and to show publishers
            how their listings perform.
          </li>
          <li>
            Device and connection: IP address, browser and device type. To count unique viewers
            of a listing, we store a one-way hash of your IP address and browser combined with a
            secret value and the date, which changes every day; we do not store the IP address
            itself for that purpose.
          </li>
          <li>
            Security records: IP address and time of sign-ins, one-time-code requests and
            important account actions, kept to prevent fraud and abuse.
          </li>
          <li>Cookies — see section 8.</li>
        </ul>

        <p><strong>Information from others</strong></p>
        <ul>
          <li>
            Public adverts: when we invite the owner of a rental advert published elsewhere (for
            example, on Facebook) to list it with us, we copy the advert&rsquo;s text, photos and
            the contact number in it so that we can ask them. See section 9 for what happens to
            it.
          </li>
          <li>
            Social platforms: view and reach figures for posts about listings on our own
            Facebook, Instagram and TikTok accounts.
          </li>
          <li>Other users: a renter or publisher may report a listing or an account to us.</li>
        </ul>
      </LegalSection>

      <LegalSection id="use" n={next()} title="Why we use it, and on what basis">
        <ul>
          <li>
            <strong>To provide the Service you asked for</strong> — creating your account,
            publishing and managing listings, showing your number to renters, signing you in,
            sending one-time codes and sign-in links, and saved-search alerts. Basis: performing
            our agreement with you.
          </li>
          <li>
            <strong>To keep the Service safe</strong> — reviewing listings, detecting fraud,
            spam and duplicate listings, verifying that a number is controlled by the person
            adding it, rate-limiting and keeping security logs. Basis: our legitimate interest in
            protecting users and the Service, and legal obligations.
          </li>
          <li>
            <strong>To communicate with you</strong> — service messages, listing status and
            expiry reminders, responses to your requests, and optional performance reports.
            Basis: our agreement with you, or your consent for optional messages, which you can
            withdraw.
          </li>
          <li>
            <strong>To publish listings on our social media accounts</strong> where you have
            agreed. Basis: your consent, which you can withdraw for future posts.
          </li>
          <li>
            <strong>To understand and improve the Service</strong> — analytics, rent statistics
            (published only in aggregated form), and fixing problems. Basis: our legitimate
            interests.
          </li>
          <li>
            <strong>To meet legal requirements</strong> and to establish, exercise or defend
            legal claims. Basis: legal obligation and legitimate interests.
          </li>
        </ul>
        <p>We do not sell your personal data.</p>
      </LegalSection>

      <LegalSection id="automated" n={next()} title="Automated checks and AI">
        <p>
          We use automated rules and AI models run by third-party providers to read listing text
          and photos — for example, to extract details from a WhatsApp message, to check that
          photos show a property and contain nothing inappropriate, and to flag possible scams or
          duplicates. These checks can result in a listing being held for review, or an
          individual photo being left out. A listing is never rejected by an automated check
          alone — a person makes that decision — you can
          ask for a person to review any decision about your listing by contacting us.
        </p>
        <p>
          The text and photos sent to AI providers are listing content. Contact numbers in
          descriptions may be included in that text. Those providers process it on our behalf to
          return a result.
        </p>
      </LegalSection>

      <LegalSection id="share" n={next()} title="Who we share it with">
        <p>We share personal data only as follows:</p>
        <ul>
          <li><strong>The public</strong> — listing content and listing contact numbers, as described in section 2.</li>
          <li>
            <strong>Service providers who process data for us</strong>, under contract and only
            for our purposes:
            <ul className="mt-1.5">
              <li>Supabase — database, authentication and file storage;</li>
              <li>Vercel — website hosting, and privacy-friendly page analytics;</li>
              <li>Meta Platforms (WhatsApp Business) — sending and receiving WhatsApp messages;</li>
              <li>Resend — sending email;</li>
              <li>SMS gateway providers — sending one-time codes by SMS;</li>
              <li>AI model providers (currently SiliconFlow) — the automated checks in section 5;</li>
              <li>Google (Analytics and Tag Manager) — website analytics, see section 8.</li>
            </ul>
          </li>
          <li>
            <strong>Social media platforms</strong> — Facebook, Instagram and TikTok receive
            listing photos and text when we publish a listing to our accounts with consent. The
            post is then subject to that platform&rsquo;s own privacy policy.
          </li>
          <li>
            <strong>Applications you connect</strong> — if you connect an AI assistant or other
            app to your Easy Rent account, it receives the data it requests within the permissions
            you granted.
          </li>
          <li>
            <strong>Authorities and others where required</strong> — the police, courts or
            regulators where the law requires it, or where we reasonably believe disclosure is
            needed to prevent fraud or harm to someone; and our professional advisers.
          </li>
          <li>
            <strong>A successor</strong> — if our business or the Service is sold or reorganised,
            to the new owner, who must continue to protect it as this policy describes.
          </li>
        </ul>
        <p>
          Our staff can access account and listing data where needed to support you, review
          listings and run the Service. That access is limited to authorised staff and recorded
          in an audit log.
        </p>
      </LegalSection>

      <LegalSection id="transfers" n={next()} title="Processing outside Sri Lanka">
        <p>
          Our main database and servers are in Singapore, and some of the providers listed in
          section 6 process data in other countries, including the United States. When personal
          data leaves Sri Lanka we rely on the safeguards the PDPA permits, including contractual
          commitments from those providers to protect it, and we transfer only what is needed for
          the purpose.
        </p>
      </LegalSection>

      <LegalSection id="cookies" n={next()} title="Cookies and analytics">
        <ul>
          <li>
            <strong>Essential cookies</strong> keep you signed in and secure, and remember your
            language and your cookie choice. The Service does not work properly without them, so
            they do not need your consent.
          </li>
          <li>
            <strong>Analytics cookies — only if you agree.</strong> On the public website we use
            Google Analytics through Google Tag Manager. When you first visit we ask whether you
            accept analytics cookies. If you accept, Google Analytics sets cookies (such as{' '}
            <code>_ga</code>) to measure how the site is used: pages visited, searches and
            filters, listing views and contact taps, and where visitors come from. If you choose
            &ldquo;Essential only&rdquo;, or have not answered yet, no analytics cookies are set;
            Google Tag Manager still sends Google basic, cookieless signals (such as the page and
            the time of the visit) that do not identify your browser across visits. We remove
            phone numbers from search terms before anything is sent. Google processes this data
            under its own terms.
          </li>
          <li>
            We also use Vercel Web Analytics, which does not use cookies.
          </li>
          <li>We do not use advertising cookies.</li>
        </ul>
        <p>
          You can change your choice at any time
          {gtmContainerId() ? (
            <>
              {' '}here —{' '}
              <CookieSettingsLink className="font-semibold text-teal-700 underline" /> — or with
              the same link in the site footer
            </>
          ) : (
            <> with <strong>Cookie settings</strong> in the site footer</>
          )}
          ; choosing &ldquo;Essential only&rdquo; also deletes the analytics cookies
          already set. We ask again after six months. You can also block or delete cookies in
          your browser settings, or opt out of Google Analytics on every site with Google&rsquo;s
          browser add-on at{' '}
          <a href="https://tools.google.com/dlpage/gaoptout" target="_blank" rel="noopener noreferrer">
            tools.google.com/dlpage/gaoptout
          </a>
          . Refusing analytics does not affect your use of the Service.
        </p>
      </LegalSection>

      <LegalSection id="retention" n={next()} title="How long we keep it">
        <ul>
          <li>Account data: while your account is open. When you delete your account we de-identify it and stop using it, keeping only what we need for the purposes below.</li>
          <li>Listings you remove: taken offline at once and permanently deleted, with their photos, 30 days later.</li>
          <li>Expired listings: kept in your dashboard so you can renew them, until you delete them or your account.</li>
          <li>Unique-viewer hashes and view statistics: kept as aggregated listing statistics.</li>
          <li>One-time codes and sign-in links: expire within minutes or days; spent and expired tokens are deleted on a schedule.</li>
          <li>Security and audit logs, and payment records: as long as needed for security, to resolve disputes and to meet legal, tax and accounting obligations.</li>
          <li>
            An invitation to list an advert from elsewhere: if you decline, we delete the copied
            advert text and photos and keep only a minimal record so that we do not ask you again.
            If you do not reply, we keep it until you reply or ask us to delete it.
          </li>
          <li>Google Analytics data: 14 months.</li>
        </ul>
      </LegalSection>

      <LegalSection id="rights" n={next()} title="Your rights">
        <p>Under the PDPA you have the right to:</p>
        <ul>
          <li>access the personal data we hold about you;</li>
          <li>have inaccurate or incomplete data corrected;</li>
          <li>withdraw any consent you have given, and object to processing based on our legitimate interests;</li>
          <li>have your data erased where we no longer have grounds to keep it; and</li>
          <li>ask for a decision made solely by automated means to be reviewed by a person.</li>
        </ul>
        <p>
          You can correct most details and delete your account yourself in your account settings,
          and stop optional WhatsApp reports by replying STOP. For anything else, email{' '}
          <a href={`mailto:${LEGAL.privacyEmail}`}>{LEGAL.privacyEmail}</a>. We may need to
          confirm your identity first, and we will respond within the time the PDPA allows. Some
          rights are limited — for example, we may keep data we are legally required to keep.
        </p>
      </LegalSection>

      <LegalSection id="security" n={next()} title="Security">
        <p>
          We use technical and organisational measures appropriate to the risk, including
          encryption in transit, hashed passwords and sign-in tokens, role-based staff access and
          audit logging. No online service can be completely secure. If a personal data breach is
          likely to affect you, we will notify you and the relevant authority as the law requires.
        </p>
      </LegalSection>

      <LegalSection id="children" n={next()} title="Children">
        <p>
          The Service is not intended for anyone under 18, and we do not knowingly collect
          personal data from children. If you believe a child has given us personal data, contact
          us and we will delete it.
        </p>
      </LegalSection>

      <LegalSection id="changes" n={next()} title="Changes to this policy">
        <p>
          We will update this policy when our practices change. The effective date at the top
          shows when it last changed. If a change materially affects how we use your data, we will
          tell you on the Service and, where you have an account, by email or WhatsApp.
        </p>
      </LegalSection>

      <LegalSection id="contact" n={next()} title="Contact and complaints">
        <p>
          Questions and requests:{' '}
          <a href={`mailto:${LEGAL.privacyEmail}`}>{LEGAL.privacyEmail}</a>
          {LEGAL.registeredAddress ? `, or in writing to ${LEGAL.registeredAddress}` : ''}.
        </p>
        <p>
          If you are not satisfied with our response, you may complain to the Data Protection
          Authority of Sri Lanka.
        </p>
      </LegalSection>
    </LegalPage>
  );
}
