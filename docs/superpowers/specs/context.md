# Context: WhatsApp renter listing subscriptions (Easy Rent)

> Handoff for a new session. Paste or point the new thread at this file.
> Status: **design only. No code written, nothing committed for this feature.**
> Last updated: 2026-12-16 (WhatsApp paid-only, 3-day trial, free chat search decided).

## 1. What the user asked for (their words)

> "Once the user subscribed for particular listing (maybe they have to pay) via
> our website and the user will receive (Daily/Weekly or on pre settled days and
> times) new listings to their given verified WhatsApp number. I need you to
> refine this with best user-experience and customer psychology. based on true
> researches that have been proven recently and well recognized."

How we got here:

1. User asked whether Easy Rent is SaaS. Answer: no. It is a two-sided rental
   marketplace that earns from paid visibility (Boost, Featured, Urgent) and
   landlord plan tiers. Don't call it SaaS in pitches.
2. User asked about "GaaS / AI as a service". A separate AI-as-a-service
   business was ruled out; AI *inside* the product was recommended.
3. User picked **renter matching over WhatsApp**, then said: **"Go with B now,
   then C once brokers are on board."**
   - B = chat search plus "alert me when a match goes live".
   - C = AI features for brokers (later).
4. A chat-search design was written (renter message → filters, rules first,
   then one small SiliconFlow call → results from the website's search path,
   with a 🔔 Alert me button). **The user then rejected the alert part** and
   replaced it with the paid, scheduled subscription quoted above. That earlier
   doc is marked superseded.

## 2. Decisions

Decided:

- **WhatsApp delivery is paid-only** (user, 2026-12-16). There is no free
  WhatsApp digest. Free users are served on the website only: saved searches
  and browsing. Email alerts don't reach WhatsApp-created accounts (their
  address is on `wa.easyrent.lk`, which has no MX record).

- **Free trial: 3 days** of instant WhatsApp alerts (user, 2026-12-16; 7 days
  was too long). When it ends, send one message offering a pass, then stop.

- **WhatsApp chat search stays, free** (user, 2026-12-16). A renter messages
  what they want and gets matching listings back in the chat. It costs nothing
  to answer inside the 24-hour window their message opens, and it shows the
  service working before anyone pays. Design: the superseded chat-search doc
  (rules first, then one small SiliconFlow call, results from the website's
  search path), with its "🔔 Alert me" button replaced by an offer of the trial
  or a pass.

Still open (ask the user first):

1. **"100% free" positioning conflict.** `lib/free-copy.ts` makes the site say
   "100% free of charge" while `enablePricingSection` is off (the default, no
   override in production). Charging renters means either turning that flag on
   (which switches the free copy off and shows the LKR 500 Featured card on the
   homepage) or adding a separate renter-pricing gate and rewording the claim so
   it stays true. The user has to choose.

Unapproved assumptions (proposed by the assistant, not confirmed):

- Prices LKR 490 (2 weeks) and LKR 990 (1 month).
- Pause after 3 unopened digests in a row.
- The four calls in the superseded chat-search doc: STOP handling, anonymous
  search parity with the website, logging unmet demand, creating an account on
  opt-in.

## 3. Proposed design

### Subscribe (website)
- Renter saves a search on the website (area, budget, bedrooms, power backup,
  water source, fibre, deposit months).
- Chooses delivery: **instant**, **daily at a chosen time**, or **weekly on
  chosen days and time** (Sri Lanka time).
- Enters a WhatsApp number. **Verification:** we show a `wa.me` link with a
  pre-filled code ("EASYRENT 4821"); they send it from WhatsApp. That inbound
  message proves the number (fits the rule that only Meta-proven numbers are
  messaged) **and** opens the 24-hour reply window, so the welcome can be
  free-form.

### Plans
- **WhatsApp is paid-only** (decided). Free users get website-only saved
  searches.
- **Trial (decided):** 3 days of instant alerts, free. When it ends,
  send one message offering a pass, then stop. No free digest follows.
- **Paid passes, time-limited, no auto-renew:** 2 weeks / 1 month. People rent
  for a search that ends, so a pass matches the job; no auto-renew avoids
  "subscription trap" distrust and suits manual payment.
- **Paid perks:** instant or daily delivery at a chosen time, plus **24-hour
  early access** to new listings, reusing `newListingHideHours` in
  `lib/subscription.ts`.
- **Brokers' paid listings skip the early-access hold**, so paying renters
  never cost paying landlords their visibility.
- **Payment is manual** like everything else: bank transfer or slip, then
  ops/admin activates the pass in the back office, audit-logged. No Stripe.

### Delivery
- Each digest is **one short Meta template**: "3 new places match *2BR in
  Nugegoda under LKR 80,000*" plus a **Show me** button. Tapping it opens the
  free 24-hour window, and the listings then go out free-form (cards, links).
  One paid template per digest, not one per listing.
- Empty periods: send nothing. Never send "no new listings".
- **Pause after 3 unopened digests in a row**, with one message saying how to
  resume. Protects the WABA quality rating that every landlord message relies
  on.
- **"Found a place 🎉" button** ends the subscription with a positive close
  (and gives us a success signal).
- STOP / unsubscribe works at any time, from any message.

### Behavioural reasoning (with caveats)
- Reverse trial (full features first, then step down) uses loss aversion.
  The ~24% conversion figure is **vendor-reported, not peer-reviewed**.
- User-chosen schedule (implementation intentions) and few, relevant messages
  reduce fatigue and blocking.
- Early access = scarcity that is real, not manufactured.
- Fixed-term passes with no auto-renew: transparent pricing builds trust in a
  market wary of scams.

## 4. Codebase facts the build depends on

- `savedSearches.whatsappAlerts` exists in `lib/db/schema.ts` (~line 440) and is
  **read by nothing**. Alerts today are email-only
  (`/api/cron/saved-search-alerts`), and WhatsApp accounts have a synthetic
  `@wa.easyrent.lk` email with no MX record. So WhatsApp delivery is new work.
- `lib/mcp/tools/renter.ts` hard-codes `whatsappAlerts: false` for the same
  reason.
- `newListingHideHours()` in `lib/subscription.ts` returns `undefined` unless
  `enablePricingSection` is on. Early access currently depends on that flag.
- `enableWhatsAppRenterAccounts` (`lib/feature-flags.ts`) and
  `getOrCreateWhatsAppRenter` (`lib/intake/landlord-identity.ts`) already create
  tenant accounts from WhatsApp. Reuse them; don't write a second identity
  resolver.
- Only `users.wa_phone` with `wa_phone_verified_at` set may be messaged. Never
  `users.phone`.
- Business-initiated messages must be **approved templates**
  (`sendWhatsAppTemplate`), never `sendWhatsAppText`; no free-form fallback.
  Template text lives in code as a contract with a test (see
  `lib/reports/message.ts` and `tests/unit/landlord-reports.test.ts`).
- Frequent crons run from **Supabase pg_cron**, not `vercel.json` (Hobby plan).
  Register in `lib/cron/schedule.ts`; `tests/unit/cron-schedule.test.ts`
  enforces it. Instant/daily digests need a frequent sweeper.
- Schema changes: `schema.ts` + a numbered `lib/db/migrations/00NN_*.sql`
  registered in `run-all-migrations.ts`, re-runnable forever, no `DO` blocks if
  avoidable. Run `pnpm db:migrate-all` then `pnpm db:check-drift` before deploy.
- New admin action (activating a pass) needs an `audit_action` enum value.
- Strictly sequential queries in jobs (`max: 1` pool); no `Promise.all`.
- Gate the feature behind a new flag, OFF by default.

## 5. To verify before building

- Meta marketing-template price for Sri Lanka (about **$0.073** from
  1 October 2026, from a third-party site). Confirm on Meta's pricing page;
  check whether the digest can be **Utility** (cheaper). Meta refused Utility
  for the import template because the recipient wasn't yet a customer; a paid
  subscriber who opted in should qualify, but expect Marketing as the fallback.
- Unit economics: daily digests × 30 days × template price against LKR 990.

## 6. Next steps

1. Get answers to the open decisions in section 2 ("100% free" wording).
2. Confirm prices and the pause rule.
3. Write the spec (data model: subscription/pass table, delivery schedule,
   verification codes; template text; cron sweeper; back-office activation).
4. Build behind a flag; tests for template contract, schedule, pause, STOP.
5. Ops: register the template with Meta, set flag and env vars, add go-live
   steps to `docs/whatsapp-golive-runbook.md`.

## 7. Unrelated items left hanging

- An earlier list of 10 fixes (asking landlords about power/water/fibre over
  WhatsApp, scam-safety tips, listing 48's landlord email, …) got no response.
- Item 10 (`lib/publisher-name.ts`) was being fixed in another session.
- The first design draft and this file's original copy live on the desktop in
  the `feat/whatsapp-renter-matching` worktree, which is not in this cloud
  checkout.
