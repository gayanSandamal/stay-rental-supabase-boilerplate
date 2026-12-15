# Product Marketing Context

**Document version:** v1
**Last updated:** 2026-12-15

> Read by every marketing skill in `.claude/skills/`. Drafted from the codebase,
> `docs/market-position-2026-11.md` and `marketing/facebook/README.md`. Fields
> marked **TODO (owner)** need Gayan's answer; never fill them with guesses.

## ⚠️ Hard rules (read before writing any copy)

**Never say, anywhere:**
- "no commission", "no brokers", "no middlemen", "direct from the owner"
- "100% free" / "free of charge" for the whole platform
- "affordable", "budget friendly", "best value"
- "1–12 months only", "not for short stays"
- "Easy Rent (Pvt) Ltd", "the company", or any registered-company wording.
  Easy Rent is not incorporated; the legal name lives only in `lib/legal.ts`.
- Anything promising renters alerts over WhatsApp (alerts are email only).
- A phone number in a social caption.

**Why:** brokers and agents are expected to be the main source of income, and
commission terms are not settled (decided 2026-11-28). Some live site copy
(`lib/free-copy.ts`) still says "no commission" / "100% Free of Charge". That is
known debt, not the standard; don't copy it.

**Safe claims:** free to list (unlimited, every plan); free to search and
contact, with no account needed; every contact number verified on WhatsApp;
every listing reviewed before it goes live; search by power backup, water
source and fiber; list by sending photos on WhatsApp; owners **and agents**
welcome; short- or long-term rentals.

## Product Overview
**One-liner:** The rental site built for Sri Lanka: search by power backup, water and fiber, every number checked on WhatsApp, and listing is as easy as sending photos.
**What it does:** Renters search houses, apartments and annexes across Sri Lanka with filters no competitor offers (power backup, water source, fiber, deposit months, notice period), then call or WhatsApp the advertiser directly. Owners and brokers list by WhatsApp (photos and the address, in Sinhala, Tamil or English) or on the web. Listings also go out on Easy Rent's Facebook, Instagram and TikTok with the owner's consent.
**Product category:** Rental property marketplace / "houses for rent in Sri Lanka" (how people search: "house for rent Nugegoda", "annex for rent Maharagama", "ගෙවල් කුලියට").
**Product type:** Two-sided marketplace (web + WhatsApp intake).
**Business model:** Listing is free and unlimited. Revenue comes from paid visibility (Boost LKR 250/7d, Featured LKR 500/7d, Urgent LKR 150/7d, landlord plans Starter/Pro/Agency) and, expected to be the main source, brokers and agents (model TODO (owner)). Payments are manual (bank transfer, then ops activates).

## Target Audience
**Supply side:** brokers and agents with many properties (the priority), individual landlords (houses, annexes, apartments), and owners renting short stays.
**Demand side:** renters in the Colombo suburbs and other cities: young professionals, families, students, people relocating for work.
**Focus area (current plan):** win one cluster first: Nugegoda, Maharagama, Kottawa, Dehiwala, Malabe.
**Primary use case:** find a rental you can trust, with the facts that matter in Sri Lanka (power, water, internet) up front.
**Jobs to be done:**
- Renter: "Find me a place that won't go dark in a power cut, has reliable water and fiber, from someone who's real."
- Landlord: "Get my place in front of renters without filling in a form or paying a listing fee."
- Broker: "Put all my properties in one more channel, cheaply, and look trustworthy."

## Personas
| Persona | Cares about | Challenge | Value we promise |
|---|---|---|---|
| Broker / agent | Volume of leads, low cost, credibility | ikman charges per ad; Facebook groups are chaotic | Send all your properties on WhatsApp and we list them. Free Verified agent badge. |
| Individual landlord | Finding a reliable tenant fast, low effort | Web forms, fees, scammers | WhatsApp photos and the address; we ask the rest and list it. Weekly view report. |
| Renter | Trust, power/water/fiber, fast contact | Scams in FB/WhatsApp groups, missing info | Every number verified, every listing reviewed, filters for what matters. |

## Problems & Pain Points
**Core problem:** Rentals are advertised in scattered Facebook groups and general classifieds with no checking and none of the details Sri Lankans actually ask about.
**Why alternatives fall short:**
- ikman.lk: a general classifieds site; listing fee for rentals above about LKR 10,000/month; no power/water/fiber filters; verification is a paid badge.
- LankaPropertyWeb / house.lk: rich filters but no power/water/fiber; agent verification is paid; web-form posting.
- Facebook groups: free and huge, but no search, no verification, and scams that police have warned about (2025–2026).
**Emotional tension:** fear of advance-payment scams; worry about power cuts (CEB warns cuts could run into 2027); landlords' frustration with forms and fees.

## Competitive Landscape
**Direct:** ikman.lk (about 3,200 houses for rent in Colombo alone, mostly broker "MEMBER" ads); LankaPropertyWeb / house.lk (about 8,600 rentals).
**Secondary:** Facebook groups and Marketplace, WhatsApp broker groups.
**Indirect:** word of mouth, "To Let" boards, brokers working offline.

## Differentiation
- The only filters for power backup (generator/solar/UPS), water source (mains/tank/borehole) and fiber with provider.
- Free checking: WhatsApp-verified numbers and human review on every listing (competitors charge for badges).
- List by WhatsApp in Sinhala, Tamil or English. No other portal does this.
- Free, unlimited listing.
- Extra reach: listings go out on Easy Rent's own Facebook, Instagram and TikTok, with combined views shown on the listing.
- Rentals only (short or long-term): no sales, no vehicles.

## Objections & Anti-Personas
**Objections:** TODO (owner): the top 3 you actually hear. Likely: "There are hardly any listings" → answer with focus-area density; "Why not just ikman?" → free listing and the filters; "Is it really free?" → free to list and search (never "100% free").
**Anti-personas:** property sellers (no sales), vehicle and general classifieds, anyone wanting in-app booking or payments.

## Switching Dynamics
**Push:** ikman fees, Facebook group chaos and scams.
**Pull:** free listing, WhatsApp posting, power/water/fiber search, verification.
**Habit:** "everyone's on ikman / my FB group".
**Anxiety:** "Will anyone see my listing on a new site?" → the weekly view report and the social reach answer this.

## Customer Language
**Problem (verbatim):** TODO (owner): collect real phrases from landlord WhatsApp chats and renter messages.
**Use:** "free to list", "verified on WhatsApp", "reviewed by Easy Rent", "power backup", "send photos on WhatsApp", "owners and agents", "short or long-term".
**Avoid:** see Hard rules above. Also avoid "vacation rental"/"Airbnb-style".
**Sinhala:** "ගෙදර හොයන එක, දැන් ලේසියි." (Finding a home is easy now.) Separator between languages is `·`, never `/`.
**Glossary:** Boost, Featured, Urgent (paid visibility); Verified agent badge; WhatsApp verified; Reviewed by Easy Rent.

## Brand Values
Candidate values drawn from what the product already refuses. Owner to confirm the costs.
1. **We check before you see it.** Every number verified, every listing reviewed. *Cost:* slower publishing; a moderation queue someone has to clear. *Enforced:* `lib/moderation/**`, `listing_status = pending`.
2. **Silence is a no.** An imported advert never goes live without its owner's yes. *Cost:* most imports never publish. *Enforced:* `assertImportConsent` in `lib/imports/consent.ts`.
3. **Unknown is not zero.** We never show a made-up number. *Cost:* blank figures where a competitor would show something. *Enforced:* `tests/unit/public-view-counts.test.ts`.
4. **Listing stays free.** *Cost:* no revenue from supply. *Enforced:* `LISTING_LIMITS = 999999` in `lib/landlord-plans.ts`.

## Brand Voice
- **Plain and local:** short sentences, Sri Lankan context (LKR, real towns, power cuts). Not corporate.
- **Honest:** never overclaims; says what's checked and what isn't.
- **Helpful first:** scam-safety tips, practical filters.
- **Trilingual:** Sinhala-first on social, English on the site, Tamil where possible. A native speaker checks any Sinhala or Tamil Claude drafts.
Example line: "Owners: send photos and the address on WhatsApp. We ask about power, water and fiber, and list it for you."

## Proof Points
- Live on 2026-12-03: 97 active listings, 91 landlords, 12 renters; 96 listings created in the prior 7 days. Re-query before citing.
- Facebook page: 81 followers (2026-11-28).
- Testimonials: TODO (owner).
Never cite illustration numbers from `marketing/facebook/` (e.g. "412 views") as real.

## Goals
**Primary goal:** liquidity in the focus area: more good listings per search than Facebook groups, then renter traffic.
**Key conversion action:** renter taps Call/WhatsApp on a listing (contact taps per week = north-star metric). Supply-side: a landlord or broker sends a WhatsApp listing.
**Channels:** WhatsApp intake (077 071 1939), the Facebook invite comment, Sinhala reels, area SEO pages, boosted posts.
**Analytics:** GA4 G-NK9NMEJHMD via GTM-NC8VVG5B.

## Paid Ads
**Budget:** about LKR 1,000–2,000/day on Facebook boosts, only behind posts that link to a full search page.
**Target CPA / floor:** TODO (owner).
**Agent may:** read, compare, flag, draft, recommend. **May not without approval:** change budgets or bids, pause or launch, publish ads.

## Learnings
(empty, fills as work ships)

## Changelog
- v1 (2026-12-15): first draft from codebase and market-position doc.
