import Link from 'next/link';
import { LegalPage, LegalSection } from '@/components/legal-page';
import { LEGAL } from '@/lib/legal';
import { getFeatureValue } from '@/lib/feature-flags';
import { loadFeatureFlags } from '@/lib/feature-flags-store';

const baseUrl = process.env.NEXT_PUBLIC_BASE_URL ?? 'https://easyrent.lk';

// Reads the listing-expiry flag, so it refreshes like every flag-gated page.
export const revalidate = 30;

export const metadata = {
  title: 'Terms of Service',
  description:
    'The terms that apply when you browse, list a property on, or contact an owner or agent through Easy Rent.',
  alternates: {
    canonical: `${baseUrl}/terms-of-service`,
  },
};

/*
 * Drafting notes — read before editing.
 *
 * - Every promise here must be true of the code TODAY. A term that describes a
 *   safeguard we do not run (identity checks, title checks, guaranteed
 *   takedowns on Instagram/TikTok) is worse than no term: it is the sentence a
 *   claimant quotes back at us.
 * - Never promise that something will stay free "forever" or that we will
 *   "never" charge. Section 11 reserves the right to introduce fees with
 *   notice; a marketing line that contradicts it undoes it.
 * - "Verified" means one thing on this site — see section 3. Do not let it
 *   drift into identity, ownership or quality.
 * - Bump LEGAL.effectiveDate in lib/legal.ts when the substance changes.
 */

const TOC = [
  { id: 'about', label: 'About these Terms' },
  { id: 'who-we-are', label: 'Who we are' },
  { id: 'what-we-are', label: 'What Easy Rent is — and is not' },
  { id: 'accounts', label: 'Accounts' },
  { id: 'listings', label: 'Listing a property' },
  { id: 'conduct', label: 'Things you must not do' },
  { id: 'moderation', label: 'Review, moderation and removal' },
  { id: 'content-licence', label: 'Your content and our licence to use it' },
  { id: 'imports', label: 'Adverts we invite from elsewhere' },
  { id: 'messages', label: 'WhatsApp, SMS and email' },
  { id: 'fees', label: 'Fees and paid visibility' },
  { id: 'between-users', label: 'Dealings between renters and publishers' },
  { id: 'figures', label: 'Statistics, estimates and market data' },
  { id: 'connectors', label: 'Third-party services and AI connectors' },
  { id: 'our-ip', label: 'Our intellectual property' },
  { id: 'disclaimers', label: 'Disclaimers' },
  { id: 'liability', label: 'Limitation of liability' },
  { id: 'indemnity', label: 'Indemnity' },
  { id: 'termination', label: 'Suspension and termination' },
  { id: 'changes', label: 'Changes to the service and these Terms' },
  { id: 'complaints', label: 'Reports, complaints and notices' },
  { id: 'law', label: 'Governing law and disputes' },
  { id: 'general', label: 'General' },
];

export default async function TermsOfServicePage() {
  await loadFeatureFlags();
  const expiryDays = Number(getFeatureValue('listingExpirationDays') ?? 90);
  let n = 0;
  const next = () => ++n;

  return (
    <LegalPage
      englishOnly
      title="Terms of Service"
      toc={TOC}
      intro={
        <>
          <p>
            These Terms are a legal agreement between you and the operator of{' '}
          {LEGAL.entityName} described in section 2. Please
            read them, especially <a href="#what-we-are" className="text-teal-700 hover:underline">section 3</a>{' '}
            (what we are not), <a href="#between-users" className="text-teal-700 hover:underline">section 12</a>{' '}
            (dealing with other users) and{' '}
            <a href="#liability" className="text-teal-700 hover:underline">section 17</a> (limits on our
            liability).
          </p>
          <p>
            How we handle personal data is explained in our{' '}
            <Link href="/privacy-policy" className="text-teal-700 hover:underline">
              Privacy Policy
            </Link>
            , which forms part of these Terms.
          </p>
        </>
      }
    >
      <LegalSection id="about" n={next()} title="About these Terms">
        <p>
          These Terms apply whenever you use Easy Rent: the website at {LEGAL.siteUrl}, our
          WhatsApp service, our SMS and email messages, the landlord dashboard, and any
          connector or API we offer (together, the <strong>Service</strong>).
        </p>
        <p>
          By browsing the Service, creating an account, publishing a listing, messaging our
          WhatsApp number, or replying YES to a request to list an advert, you accept these
          Terms. If you do not accept them, do not use the Service.
        </p>
        <p>
          If you use the Service on behalf of a company, agency or other organisation, you
          confirm that you are authorised to accept these Terms for it, and &ldquo;you&rdquo;
          includes that organisation.
        </p>
      </LegalSection>

      <LegalSection id="who-we-are" n={next()} title="Who we are">
        <p>
          The Service is operated
          {LEGAL.operatorName ? ` by ${LEGAL.operatorName}, trading as ${LEGAL.entityName},` : ` by ${LEGAL.entityName},`}{' '}
          {LEGAL.isIncorporated ? 'a company incorporated' : 'a business based'} in Sri Lanka
          {LEGAL.registrationNumber ? ` (registration no. ${LEGAL.registrationNumber})` : ''}{' '}
          (&ldquo;Easy Rent&rdquo;, &ldquo;we&rdquo;, &ldquo;us&rdquo;).
          {LEGAL.registeredAddress ? ` Our registered office is ${LEGAL.registeredAddress}.` : ''}{' '}
          You can reach us at{' '}
          <a href={`mailto:${LEGAL.contactEmail}`}>{LEGAL.contactEmail}</a>.
        </p>
      </LegalSection>

      <LegalSection id="what-we-are" n={next()} title="What Easy Rent is — and is not">
        <p>
          Easy Rent is an online advertising venue. Property owners and agents
          (<strong>publishers</strong>) advertise residential properties for rent, short or long
          term, and people looking for a place (<strong>renters</strong>) find those adverts and
          contact the publisher directly by phone or WhatsApp.
        </p>
        <p>
          <strong>We are not a party to any tenancy, lease, booking or other arrangement</strong>{' '}
          between a renter and a publisher. We are not a real-estate agent, broker, property
          manager or escrow service, and we do not act for either side. We do not collect rent,
          deposits or advances, we do not inspect properties, and we do not arrange or attend
          viewings. Any agreement you make is solely between you and the other user.
        </p>
        <p>
          <strong>What &ldquo;verified&rdquo; means here.</strong> Where a contact number is
          marked verified, it means only that, at the time it was added, the person who added it
          showed they controlled that number (for example, by messaging us from it on WhatsApp
          or entering a one-time code sent to it). It does <strong>not</strong> mean that we
          have checked the person&rsquo;s identity, that they own the property or are entitled to
          let it, that the listing is accurate, or that the property exists, is available, is
          safe or is lawfully let. Labels such as &ldquo;checked&rdquo; or
          &ldquo;reviewed&rdquo; mean a listing passed our automated and/or manual content
          checks; they are not an endorsement, inspection or guarantee.
        </p>
      </LegalSection>

      <LegalSection id="accounts" n={next()} title="Accounts">
        <ul>
          <li>You must be at least 18 years old and able to enter into a binding contract.</li>
          <li>
            The information you give us must be true, current and your own. Do not create an
            account for someone else without their authority, or more than one account to get
            around a restriction we have placed on you.
          </li>
          <li>
            You are responsible for everything done through your account. Keep your password,
            your devices and any sign-in links we send you private. A sign-in link sent over
            WhatsApp, SMS or email gives access to your account — do not forward it. Tell us
            straight away if you think someone else has accessed your account.
          </li>
          <li>
            If you start using Easy Rent by messaging us on WhatsApp, we create an account linked
            to that WhatsApp number. Whoever controls that number can use the account, so keep
            control of it and tell us if you change or lose it.
          </li>
          <li>
            Business accounts: the account owner is responsible for the team members they add
            and for removing access when someone leaves.
          </li>
        </ul>
      </LegalSection>

      <LegalSection id="listings" n={next()} title="Listing a property">
        <p>Each time you publish or update a listing, you promise that:</p>
        <ul>
          <li>
            you are the owner of the property, or you are authorised in writing by the owner to
            advertise it on these terms — and if you are an agent or broker, you say so in the
            listing and keep that authority available to show us on request;
          </li>
          <li>
            the property exists, is genuinely available for rent on the terms advertised, and
            letting it does not breach any law, mortgage, lease, court order, condominium rule or
            other obligation;
          </li>
          <li>
            everything in the listing — rent, advance, deposit, any agent or service fee the
            renter will be asked to pay, location, size, facilities, power backup, water source,
            internet and photos — is accurate, complete and not misleading, and you will update
            or remove it promptly when anything changes or the property is let;
          </li>
          <li>
            every photo and every word is yours to use, or you have permission to use it, and it
            shows the actual property being advertised;
          </li>
          <li>
            every contact number on the listing is yours or belongs to someone who has agreed to
            be contacted about it;
          </li>
          <li>
            you will comply with all laws that apply to letting the property, including any
            limits on advance rent and deposits, rent-control rules where they apply, tax
            obligations, and laws against discrimination; and
          </li>
          <li>you will not ask a renter to pay any money before they have seen the property.</li>
        </ul>
        <p>
          Listings are published for a limited period (currently {expiryDays} days) and then expire unless
          renewed. We may change that period.
        </p>
      </LegalSection>

      <LegalSection id="conduct" n={next()} title="Things you must not do">
        <p>You must not use the Service to:</p>
        <ul>
          <li>
            advertise a property you are not entitled to let, a property that does not exist, or
            anything other than a property for rent (for example, sales, jobs, loans, investment
            schemes or visa offers);
          </li>
          <li>
            take advance payments, deposits, &ldquo;booking fees&rdquo; or personal or financial
            information from anyone by deception;
          </li>
          <li>post duplicate, bait-and-switch, spam or keyword-stuffed listings;</li>
          <li>
            harass, threaten, discriminate against, or misuse the personal information of any
            other user, including using a contact number for anything other than the rental it
            was published for;
          </li>
          <li>
            post content that is unlawful, defamatory, obscene, hateful, or that infringes
            anyone&rsquo;s copyright, trade mark, privacy or other rights;
          </li>
          <li>
            impersonate any person, business or Easy Rent, or misrepresent your relationship with
            a property;
          </li>
          <li>
            scrape, crawl, bulk-download or harvest listings or contact numbers, or use the
            Service to build a competing database — except through an interface we provide for
            that purpose and within its limits;
          </li>
          <li>
            probe, overload, interfere with or get around the security, rate limits or access
            controls of the Service, or introduce malware; or
          </li>
          <li>help or encourage anyone else to do any of these things.</li>
        </ul>
      </LegalSection>

      <LegalSection id="moderation" n={next()} title="Review, moderation and removal">
        <p>
          We review listings using a combination of automated rules, automated image and text
          analysis (including AI models run by third-party providers) and people. We may, at our
          discretion and without notice:
        </p>
        <ul>
          <li>hold a listing for review before or after it goes live;</li>
          <li>
            reformat a listing, generate or adjust its title, correct obvious errors, crop or
            resize photos and add our watermark;
          </li>
          <li>
            remove contact numbers or links from a listing&rsquo;s description, so that renters
            only see numbers that have been verified as described in section 3;
          </li>
          <li>refuse, unpublish, expire or delete any listing; and</li>
          <li>restrict or close any account.</li>
        </ul>
        <p>
          We do not undertake to review every listing, and automated checks make mistakes in
          both directions. The fact that a listing is live does not mean we have approved its
          content. If you think we have got a decision about your listing wrong, contact us and
          a person will look at it.
        </p>
      </LegalSection>

      <LegalSection id="content-licence" n={next()} title="Your content and our licence to use it">
        <p>
          You keep ownership of the text, photos and other material you submit
          (<strong>your content</strong>). You grant us a non-exclusive, royalty-free, worldwide
          licence, for as long as your content is on the Service and for a reasonable time
          afterwards to wind it down, to host, copy, store, reformat, translate, resize,
          watermark, display and distribute your content in order to run, promote and improve the
          Service, including in search results, in emails and WhatsApp messages to renters, and
          on Easy Rent&rsquo;s own social media accounts where you have agreed to that.
        </p>
        <p>
          When you remove a listing we take it off the website promptly. Copies may remain for a
          limited time in backups and caches, and on third-party sites that copied it. We can
          delete our own posts on our Facebook Page automatically; posts on Instagram and TikTok
          are removed by hand and may take longer, and we cannot control copies made by others.
        </p>
        <p>
          We may use anonymised and aggregated information derived from listings (for example,
          average rents by area) for any purpose, including publishing market statistics.
        </p>
      </LegalSection>

      <LegalSection id="imports" n={next()} title="Adverts we invite from elsewhere">
        <p>
          We sometimes see a rental advert published elsewhere (for example, on Facebook) and ask
          the person who posted it whether they would like it listed on Easy Rent as well. We do
          not publish such an advert unless the person replies agreeing to it. If they decline,
          we delete the copy of the advert we prepared. If you received such a request and did
          not post the advert, or you want your number removed, tell us at{' '}
          <a href={`mailto:${LEGAL.contactEmail}`}>{LEGAL.contactEmail}</a>.
        </p>
        <p>
          A person who agrees to have an advert listed this way gives the same promises as any
          other publisher under section 5.
        </p>
      </LegalSection>

      <LegalSection id="messages" n={next()} title="WhatsApp, SMS and email">
        <p>
          By giving us your number or email, or messaging us, you agree that we may contact you
          there about your account, your listings, enquiries, security and the Service itself
          (for example, one-time codes, listing status, expiry reminders and, if you are a
          publisher, performance reports). You can stop optional messages such as performance
          reports at any time — reply STOP on WhatsApp, use the unsubscribe link where an email has
          one, change your settings, or ask us. Messages essential to your account (such as security notices)
          continue while you have an account.
        </p>
        <p>
          WhatsApp is operated by Meta, and SMS and email by third-party carriers; their terms
          also apply, and normal data or messaging charges from your provider may apply. We are
          not responsible for delays or failures in delivery by those services.
        </p>
      </LegalSection>

      <LegalSection id="fees" n={next()} title="Fees and paid visibility">
        <p>
          At the date of these Terms, browsing, contacting publishers and publishing listings on
          Easy Rent are free of charge. <strong>We may introduce fees or change our prices in
          future</strong>, including for publishers, agents and businesses. A new fee will only
          apply to something you choose to do after we have announced it on the Service and,
          where you have an account, told you about it in advance; it will never apply
          retrospectively to anything you have already done.
        </p>
        <p>
          We may offer optional paid products that change where or how a listing appears (such
          as Boost, Featured, Urgent and plan subscriptions). For these:
        </p>
        <ul>
          <li>
            the price, duration and what is included are as shown at the time you order;
          </li>
          <li>
            a product is activated only after we have confirmed your payment, and its period
            starts when it is activated;
          </li>
          <li>
            they affect placement only. <strong>We do not promise any number of views, enquiries
            or tenants</strong>, or any particular position, because results depend on other
            listings and on renters;
          </li>
          <li>
            once activated, a product is non-refundable, except where we fail to provide it, or
            we remove the listing for a reason that is not your fault — in which case we will
            refund the unused part or extend it, at your choice; and
          </li>
          <li>
            if we remove a listing or close an account because you broke these Terms, no refund
            is due.
          </li>
        </ul>
        <p>
          Nothing in this section limits any right you have under the Consumer Affairs Authority
          Act, No. 9 of 2003 or other law that cannot be excluded.
        </p>
      </LegalSection>

      <LegalSection id="between-users" n={next()} title="Dealings between renters and publishers">
        <p>
          Because we are not a party to your arrangement, it is up to you to protect yourself
          before you commit to anything. In particular:
        </p>
        <ul>
          <li>
            <strong>Never pay an advance, deposit, booking fee or any other money before you have
            viewed the property in person</strong> and confirmed that the person you are dealing
            with is entitled to let it (for example, by seeing the deed or the owner&rsquo;s
            written authority and matching it to their national identity card).
          </li>
          <li>Put the tenancy in writing, and get a receipt for every payment.</li>
          <li>
            Treat any request to pay urgently, to an overseas account, by gift card or crypto, or
            to someone other than the owner or their authorised agent as a warning sign.
          </li>
        </ul>
        <p>
          More guidance is on our{' '}
          <Link href="/safety">Renting safely</Link> page. If something looks wrong, report it to
          us and, if you have lost money, to the Sri Lanka Police.
        </p>
        <p>
          You are solely responsible for your dealings with other users. To the extent the law
          allows, you release Easy Rent from claims arising out of disputes between users,
          including about the condition of a property, rent, deposits, advances or any agreement
          between you.
        </p>
      </LegalSection>

      <LegalSection id="figures" n={next()} title="Statistics, estimates and market data">
        <p>
          Figures we show — view counts, social-media reach, enquiry counts, rent comparisons and
          market trends — are estimates based on the data available to us. They may be
          incomplete, delayed or later corrected, and some come from third parties such as
          Facebook, Instagram and TikTok. They are provided for information only and are not
          valuations or professional advice. Do not rely on them alone when setting a rent or
          making a decision.
        </p>
      </LegalSection>

      <LegalSection id="connectors" n={next()} title="Third-party services and AI connectors">
        <p>
          The Service links to and relies on services run by others, including WhatsApp, Google,
          Facebook, Instagram and TikTok. Their terms apply to your use of them and we are not
          responsible for them.
        </p>
        <p>
          If you connect Easy Rent to an AI assistant or other third-party application (for
          example, as a custom connector in Claude), that application acts on your instructions
          with the permissions you grant it. Everything it does through your account is treated
          as done by you, and remains subject to these Terms. You can revoke the connection at
          any time. Check what an AI assistant proposes to publish or change before you approve
          it.
        </p>
      </LegalSection>

      <LegalSection id="our-ip" n={next()} title="Our intellectual property">
        <p>
          The Service, including its software, design, the Easy Rent name and logo, and the
          compilation of listings, belongs to us or our licensors. Apart from viewing and using
          the Service as intended and sharing links to listings, you may not copy, reproduce or
          reuse any part of it without our written permission.
        </p>
      </LegalSection>

      <LegalSection id="disclaimers" n={next()} title="Disclaimers">
        <p>
          The Service is provided <strong>&ldquo;as is&rdquo; and &ldquo;as available&rdquo;</strong>.
          To the extent the law allows, we give no warranty or representation that:
        </p>
        <ul>
          <li>
            any listing, publisher, renter or property is genuine, accurate, lawful, safe,
            available or suitable for you;
          </li>
          <li>any user is who they say they are;</li>
          <li>you will find a tenant or a home through the Service; or</li>
          <li>the Service will be uninterrupted, secure or free of errors or harmful components.</li>
        </ul>
        <p>
          Listing content is provided by publishers, not by us. Information on the Service is
          general information, not legal, financial or property advice.
        </p>
      </LegalSection>

      <LegalSection id="liability" n={next()} title="Limitation of liability">
        <p>
          Nothing in these Terms excludes or limits liability that cannot lawfully be excluded or
          limited, including liability for death or personal injury caused by our negligence, or
          for our fraud.
        </p>
        <p>Subject to that, and to the extent the law allows:</p>
        <ul>
          <li>
            we are not liable for any loss caused by another user, by a listing, by a property,
            or by any arrangement between users — including lost deposits, advances or rent;
          </li>
          <li>
            we are not liable for loss of profit, revenue, business, opportunity, goodwill or
            data, or for any indirect or consequential loss; and
          </li>
          <li>
            our total liability to you for all claims arising out of or in connection with the
            Service in any twelve-month period is limited to the greater of (a) the amount you
            paid us in that period and (b) LKR 10,000.
          </li>
        </ul>
      </LegalSection>

      <LegalSection id="indemnity" n={next()} title="Indemnity">
        <p>
          You agree to compensate Easy Rent, its directors, employees and agents for any claim,
          loss, penalty or reasonable cost (including legal fees) arising from your content, your
          listings, your dealings with other users, or your breach of these Terms or of any law.
        </p>
      </LegalSection>

      <LegalSection id="termination" n={next()} title="Suspension and termination">
        <p>
          You can stop using the Service at any time and delete your account from your account
          settings, or by asking us. We may suspend or close your account, or remove your
          content, if we reasonably believe you have broken these Terms or the law, to protect
          other users or the Service, or if we are required to by law. Where it is safe and
          lawful to do so, we will tell you why.
        </p>
        <p>
          Sections 8, 12, 13 and 16 to 23 continue to apply after your account ends.
        </p>
      </LegalSection>

      <LegalSection id="changes" n={next()} title="Changes to the service and these Terms">
        <p>
          We may change, suspend or stop any part of the Service at any time. We may update these
          Terms; the effective date at the top shows when they last changed. If a change
          materially affects your rights, we will give reasonable notice on the Service and,
          where you have an account, by email or WhatsApp before it takes effect. Continuing to
          use the Service after a change takes effect means you accept it. If you do not, stop
          using the Service and close your account.
        </p>
      </LegalSection>

      <LegalSection id="complaints" n={next()} title="Reports, complaints and notices">
        <p>
          To report a suspicious listing, fraud, unlawful content, or content that infringes your
          copyright or other rights, email{' '}
          <a href={`mailto:${LEGAL.reportEmail}`}>{LEGAL.reportEmail}</a> with the listing link
          and what is wrong. For an intellectual-property complaint, include the work you own,
          where it appears on the Service, and a statement that the information is accurate and
          that you are the owner or authorised to act for them. We will review reports and act
          on them as we consider appropriate.
        </p>
        <p>
          Legal notices to us must be sent to{' '}
          <a href={`mailto:${LEGAL.contactEmail}`}>{LEGAL.contactEmail}</a>
          {LEGAL.registeredAddress ? ` or in writing to ${LEGAL.registeredAddress}` : ''}. We
          may send notices to you through the Service or to the email or WhatsApp number on your
          account.
        </p>
      </LegalSection>

      <LegalSection id="law" n={next()} title="Governing law and disputes">
        <p>
          These Terms and any dispute arising from them or the Service are governed by the laws
          of the Democratic Socialist Republic of Sri Lanka. Before starting any proceedings,
          please contact us so we can try to resolve the matter informally; if it is not resolved
          within 30 days, either of us may refer it to the courts of Colombo, Sri Lanka, which
          will have exclusive jurisdiction, subject to any right you have to bring a complaint
          before a consumer or data-protection authority.
        </p>
      </LegalSection>

      <LegalSection id="general" n={next()} title="General">
        <ul>
          <li>
            These Terms, together with the Privacy Policy and any terms shown to you when you buy
            a paid product, are the whole agreement between you and us about the Service.
          </li>
          <li>
            If any part of these Terms is found unenforceable, the rest remains in effect, and the
            unenforceable part applies to the greatest extent the law allows.
          </li>
          <li>
            If we do not enforce a right straight away, we have not given it up.
          </li>
          <li>
            You may not transfer your rights under these Terms. We may transfer ours to a
            successor to the Service, provided your rights are not reduced.
          </li>
          <li>
            We are not responsible for failures caused by events beyond our reasonable control,
            such as power or internet outages, failures of third-party platforms, natural
            disasters, civil unrest or government action.
          </li>
          <li>
            These Terms are written in English. If we provide a translation, the English version
            prevails if there is any difference.
          </li>
        </ul>
      </LegalSection>
    </LegalPage>
  );
}
