# Adversarial Divergence Review — Temporary Rental Flag & Filter

**Target:** `_bmad-output/planning-artifacts/architecture/architecture-stay-rental-supabase-2026-09-11/ARCHITECTURE-SPINE.md`
**Lens:** Construct two implementers who each satisfy every AD as literally written, yet ship incompatible or contradictory work.
**Verdict: NEEDS-FIXES.** AD-1, AD-2, AD-3, AD-6 and AD-7 are mechanically tight (each names an exact file, an exact rule, and — for AD-3 — an exact test). AD-4 and AD-5 are prose commitments with no equivalent mechanical backstop, and grounding them against the real files shows the ambiguity is not hypothetical: the concrete anchors AD-4 assumes exist (a "Lease Terms card," a "badge... next to deposit") do not exist in the current code the way the spine assumes.

Two implementer split used throughout: **Builder A** = schema/migration/query layer (`schema.ts`, `0063_*.sql`, `filter-params.ts`, `queries.ts`) and **Builder B** = form/filter/display layer (`listing-form-config.ts`, `filter-form-config.ts`, `listing-card.tsx`, the detail page). Both read only the spine, not each other's PR.

---

## Finding 1 — AD-4's "Lease Terms card" on the detail page names a component that does not exist

**Severity: High.** This is the clearest hole: the spine's own Structural Seed and Mermaid diagram assert a target that contradicts the current file.

Grounded in `app/(dashboard)/listings/[id]/page.tsx`:
- Lines 576–612: deposit and notice period are rendered **inside** the sticky sidebar `<Card><CardTitle>Pricing</CardTitle>` — as plain text lines (`Deposit: {listing.depositMonths} months (...)`, `Notice Period: {listing.noticePeriodDays} days`), not inside any card titled "Lease Terms."
- The only two dedicated cards that exist for grouped attributes are `<CardTitle>Sri Lanka-Specific Features</CardTitle>` (line 465) and `<CardTitle>Safety & Security</CardTitle>` (line 516) — exactly the two AD-4 says NOT to use.

AD-4's rule says: "On the card and detail page it renders in a lease-terms badge/row..." and the Mermaid diagram labels the target `listing detail page<br/>Lease Terms card`. There is no such card. This forces a real fork:

- **Builder A** (mentally pattern-matching "badge/row … placed next to deposit and notice-period information") adds `isTemporary` as one more line inside the existing `Pricing` card, right after the `noticePeriodDays` line — literally "next to" the named fields, in the only place they currently live.
- **Builder B** (mentally pattern-matching the Mermaid diagram's literal node name, and the sibling convention that Safety & Security / Sri Lanka-Specific Features are each their own `<Card>`) creates a brand-new `<Card><CardTitle>Lease Terms</CardTitle>` as a peer card in the two-column layout, and — since AD-4 also says `isTemporary` is "declared alongside `depositMonths`/`noticePeriodDays`" in the form configs — reasonably extends that grouping to display too, **moving** the existing deposit/notice-period lines out of `Pricing` and into the new card.

Both followed AD-4 to the letter. The result is either a duplicated/contradictory page (both builders' PRs touch the same lines expecting different final shapes) or, if B's version lands, a `Pricing` card that Builder A silently expected to still contain notice period/deposit and no longer does — breaking Builder A's own placement assumption without either side violating a stated rule.

**Close this hole:** AD-4 should name the literal anchor — e.g. "add the row inside the existing `Pricing` card in `app/(dashboard)/listings/[id]/page.tsx`, directly below the `noticePeriodDays` line; do not create a new `Card`." Or, if a new card actually is wanted, say so explicitly and say what happens to the existing deposit/notice-period lines.

---

## Finding 2 — AD-4's "badge... next to deposit" has no consistent anchor across `listing-card.tsx`'s two view modes

**Severity: High.** Grounded in `components/listing-card.tsx`:

- **Grid view** (lines 308–318): deposit appears as **plain text**, `Deposit: {listing.depositMonths} mo`, inside the price footer (`mt-auto pt-4 border-t ...`) — not inside the pill/badge cluster.
- **List view**: there is no deposit or notice-period information rendered anywhere. The list-view content block (lines 122–185) shows title, address, price, bed/bath, view count, the feature-tag chips (`powerBackup`/`hasFiber`/`waterSource`), and publisher info — deposit is absent.
- The component has exactly two existing "badge-shaped" clusters: the top-left absolute-positioned trust/visibility overlay (`verified`/`visited`/`Featured`/`Boosted`/`Urgent`/`Agency`, lines 86–119 and 216–249) and the bottom `flex flex-wrap gap-1.5` feature-tag row (`powerBackup`/`hasFiber`/`waterSource`, lines 152–168 and 273–289). Neither is "next to deposit" in either view mode; the feature-tag row sits well above the price/deposit footer in the DOM.

This produces the same kind of fork as Finding 1, but worse because the anchor is missing entirely in one view mode:

- **Builder A**, optimizing for "badge" and visual consistency with `hasFiber`/`waterSource`, adds `isTemporary` as a pill in the feature-tag row — which exists identically in both grid and list view, so it renders everywhere, but is nowhere near "next to deposit."
- **Builder B**, optimizing for the literal "next to deposit" instruction, adds it as inline text beside `Deposit: {listing.depositMonths} mo` in the grid-view price footer — which satisfies "next to deposit" exactly, but **has no equivalent placement in list view**, since list view never shows deposit at all. Builder B either silently ships list view with no temporary indicator (contradicting the Structural Seed's flat "components/listing-card.tsx # + lease-terms badge (list + grid views)" line, which explicitly demands both) or invents a second, different placement for list view that Builder A never anticipated.

Two builders working the two view modes in parallel would, by construction, not agree on where this renders, since the AD's chosen reference point (deposit) doesn't exist as a stable anchor across both modes.

**Close this hole:** name the exact insertion point per view mode (e.g., "as a chip in the existing feature-tag row, both views, styled like `hasFiber`") rather than "next to deposit," which is true in one view and meaningless in the other.

---

## Finding 3 — AD-5's copy guardrail is asserted in prose only; no shared constant, no test, unlike the model it cites

**Severity: Medium-High.** AD-5 explicitly invokes `lib/free-copy.ts` as precedent ("This is the same class of copy guardrail as `lib/free-copy.ts`'s `isPlatformFullyFree()` gate") but then declines to require the mechanism that makes `free-copy.ts` actually work.

Grounded in `lib/free-copy.ts`: the file's whole value, per its own header comment, is that phrases like `FREE_BADGE`/`FREE_PROMISE` are **single exported constants** — "Do not inline these strings at call sites... its whole value is that it reads identically on all of them." That discipline is what prevents divergence, not the prose describing the intended meaning.

AD-5 gives one example phrasing ("a shorter-duration listing within the platform's normal mid-to-long-term terms") but:
- Says "no new shared helper is required for one flag" — explicitly declining the `free-copy.ts` pattern.
- Names three surfaces that need this copy — form help text (`listing-form-config.ts`), filter label/help text (`filter-form-config.ts`), and the card/detail badge — with no shared constant connecting them.
- Has no test analogous to `tests/unit/filter-params.test.ts` (which mechanically enforces AD-3's naming symmetry) that would fail if the wordings drift.

Concrete fork:
- **Builder A** (form copy) writes: *"Shorter-duration listing, within our normal mid-to-long-term terms."*
- **Builder B** (filter/card copy) writes: *"A shorter-term rental — still inside Easy Rent's standard mid-to-long-term lease."*

Neither uses a forbidden word ("short-stay," "nightly," "vacation"), so both are compliant with AD-5's literal rule. Both are also different strings shipped to production on different surfaces — exactly the failure `free-copy.ts` exists to prevent everywhere else on the platform, reintroduced here because AD-5 cites the pattern without requiring it.

**Close this hole:** either require a single exported constant (even a two-line addition to `lib/free-copy.ts` or a new small module) for this phrase, or add a test asserting the same string is used at all three call sites.

---

## Finding 4 — "Orthogonal to validation" is asserted, not enforced, and there's no code path it currently protects against

**Severity: Medium.** Grounded by searching every `depositMonths`/`noticePeriodDays` reference in `lib/` and `app/`: there is no cross-field Zod refinement or server-side rule today that ties these two fields' minimums to any other field — validation is presently just per-field (`min: 0` in the form config; no `.refine()` combining fields found in the create/edit form actions). So AD-5(a)'s prevented scenario (an `isTemporary=true` waiver on deposit/notice-period minimums) has no existing enforcement point to accidentally touch, and the spine adds no test (unlike AD-3's `filter-params.test.ts`) that would fail if a future PR introduced one.

This means AD-5(a) is currently just a description of what *not* to do, not a rule the codebase can check. It is not by itself a builder-vs-builder clash the way Findings 1–3 are (nobody is asked to build validation in this spine), but it is a real gap for the *next* person: a future implementer of "Deferred: Minimum/maximum duration sub-field" (see spine's Deferred section) would have no test telling them they've violated AD-5 if they add a `showIf`-gated relaxed minimum for temporary listings. Flagging it because the review brief specifically asked whether this is enforced anywhere — it is not.

---

## Finding 5 (lower confidence) — the filter checkbox's unchecked semantics are mechanically pinned by AD-3, but the product consequence is never stated, and that consequence sits in tension with platform positioning

**Severity: Low-Medium.** `FILTER_SPEC`'s `FilterKind` union (`lib/listings/filter-params.ts:21`) only has `boolTrue`, never a "filter-to-exclude" kind, and `toBoolTrue`'s own comment is explicit: "Unchecked is 'don't care', never 'must be absent'." AD-3 mandates `kind: 'boolTrue'` for `isTemporary`, so mechanically this is pinned: unchecked shows temporary and non-temporary listings mixed together with no way to exclude temporary ones from the general marketplace; checking the box narrows to temporary-only (exactly like `verifiedOnly`/`petsAllowed`).

Nowhere does the spine state this consequence in product terms, or reconcile it with CLAUDE.md's "not a short-stay/vacation product" positioning that AD-5(b) is explicitly protecting on the copy side. A builder who takes AD-5's positioning concern seriously but hasn't traced through `FilterKind`'s literal type constraints could reasonably conclude the intended default behavior is to keep temporary listings out of the general result set unless a renter opts in — and try to implement that by adding an implicit `eq(listings.isTemporary, false)` condition to `getActiveListings`'s base `where[]` array whenever the filter param is absent. Read narrowly, this doesn't even violate AD-2's letter ("may only appear in the where-clause array as an `eq()` filter") — it's still an `eq()` in the array — but it silently changes what "no filters applied" returns for every existing renter and saved search, which AD-2's *intent* ("no ranking effect," implicitly "no default-visibility effect either") clearly meant to prevent.

This is speculative compared to Findings 1–3 (a careful reader of `filter-params.ts` would not make this mistake), but it's worth closing explicitly since the review brief asked directly whether the unchecked/default semantics are pinned anywhere — they're pinned mechanically by AD-3's `boolTrue` choice, but that choice's product meaning is never spelled out as a rule, only inherited by accident of the type system.

---

## Summary Table

| # | AD(s) implicated | Ambiguity | Concrete clash |
|---|---|---|---|
| 1 | AD-4 | Names a "Lease Terms card" on the detail page that doesn't exist; deposit/notice-period live inside the `Pricing` card | Builder A adds a row inside `Pricing`; Builder B creates a new peer `Card` and moves existing fields into it |
| 2 | AD-4 | "Next to deposit" has no stable anchor across grid vs. list view in `listing-card.tsx` | Builder A puts it in the feature-tag chip row (both views, no deposit adjacency); Builder B puts it beside grid-view deposit text only, leaving list view without an indicator |
| 3 | AD-5 | Cites `free-copy.ts`'s discipline but explicitly waives its mechanism (no shared constant, no test) | Builder A and Builder B each hand-write a compliant but differently-worded sentence across form/filter/card surfaces |
| 4 | AD-5(a) | "Orthogonal to validation" has no current code path to protect and no test | Not a same-PR clash, but leaves the next implementer (e.g. the deferred min/max-duration field) with nothing to fail against |
| 5 | AD-2/AD-3 | Unchecked-filter semantics pinned by `FilterKind`'s type shape, but the product consequence (temp listings mingle by default, unexcludable) is never stated or reconciled with positioning | A builder "fixing" this via an implicit default `where[]` condition would technically satisfy AD-2's letter while breaking its intent for every renter with no filters applied |
