---
name: 'Temporary Rental Flag & Filter'
type: architecture-spine
purpose: build-substrate
altitude: feature
paradigm: config-driven attribute pipeline
scope: 'Adding a landlord-declared "temporary rental only" boolean to Easy Rent listings, and a matching search filter, without disturbing ranking or lease-term validation'
status: final
created: '2026-09-11'
updated: '2026-09-12'
binds: []
sources: []
companions: []
---

# Architecture Spine — Temporary Rental Flag & Filter

## Design Paradigm

**Config-driven attribute pipeline.** Easy Rent already has one consistent path for every listing attribute, evidenced by `isGated`, `hasFiber`, `verified`, `petsAllowed`, etc. This feature is not a new pattern — it is one more instance of the existing pipeline, and the point of this spine is to fix *where in that pipeline* the new attribute sits, since that's the part an implementer could get wrong by pattern-matching on the nearest example instead of the right one.

```
schema.ts column  →  numbered SQL migration  →  form-config field (create/edit + filter)
      →  FILTER_SPEC entry  →  getActiveListings() where-clause  →  card/detail badge
```

Every layer is keyed by the **same field name**; `tests/unit/filter-params.test.ts` enforces that the filter layers agree with each other in both directions. Nothing here introduces a new layer or a new pattern — it only says which existing group each layer's new entry belongs to.

## Invariants & Rules

```mermaid
flowchart LR
    A["lib/db/schema.ts<br/>isTemporary column (nullable, default false)"] --> B["lib/db/migrations/0063_*.sql<br/>ADD COLUMN IF NOT EXISTS"]
    A --> C["lib/forms/listing-form-config.ts<br/>checkbox + canonical label/helperText"]
    A --> D["lib/forms/filter-form-config.ts:325<br/>checkbox in existing LEASE TERMS section"]
    D <-.tested bidirectional match.-> E["lib/listings/filter-params.ts<br/>FILTER_SPEC.isTemporary: boolTrue"]
    E --> F["lib/db/queries.ts<br/>getActiveListings() where-clause only"]
    C -.reused label/helperText.-> G["components/listing-card.tsx<br/>Feature tags chip (list + grid)"]
    C -.reused label/helperText.-> H["detail page<br/>existing Pricing card"]
    F --> G
    F --> H
```

### AD-1 — Landlord-declared toggle, never derived

- **Binds:** the `isTemporary` field, everywhere it appears.
- **Prevents:** a future builder inferring "temporary" from `noticePeriodDays`, `depositMonths`, or a date field instead of reading a stored flag — which would make the value silently disagree with what the landlord actually declared.
- **Rule:** `isTemporary` is a plain landlord-editable boolean, set only through the listing create/edit form, read only as a stored column. No code path computes or overrides it from other fields.

### AD-2 — Filter facet only, no ranking effect

- **Binds:** `getActiveListings()` in `lib/db/queries.ts`.
- **Prevents:** the default ranking order (`Featured → Boost → Urgent → plan tier → verified → completeness → newest`, `queries.ts:451-465`) silently picking up a new tie-break on `isTemporary` because it sits near the other boolean columns being read.
- **Rule:** `isTemporary` may only appear in the `where`-clause array (as an `eq()` filter, exactly like `verifiedOnly`/`isGated`). It must never appear inside the `orderBy` construction. `sortBy` handling (`queries.ts:403-446`) is untouched. Because the only supported `FilterKind` for a boolean is `boolTrue` (unchecked = no filter applied), temporary listings intentionally remain mixed into default, unfiltered browse results exactly like any other listing — the flag narrows results only when a renter actively checks it. This is the deliberate outcome of choosing "filter facet only," not an oversight to close later.

### AD-3 — Naming symmetry across the filter pipeline

- **Binds:** `lib/db/schema.ts`, `lib/forms/filter-form-config.ts`, `lib/listings/filter-params.ts`, `lib/db/queries.ts`, `components/active-filters-chips.tsx`, `app/api/listings/route.ts` (POST), `app/api/listings/[id]/route.ts` (the `PUT` handler — NOT `PATCH`, which is a separate ops-only status/verification handler in the same file), `app/(dashboard)/dashboard/listings/[id]/edit/edit-listing-form.tsx`.
- **Prevents:** the exact bug class `filter-params.ts`'s own header comment documents — a field present in the form config but absent from `FILTER_SPEC` (or vice versa), which renders a chip while `getActiveListings` silently ignores it. The **same class of bug hits the write path, and did**: both the create (POST) and edit (`PUT`) API routes build their insert/update objects from a hardcoded, manually-maintained list of field names (not derived from the form config), so a field can be fully wired through schema/forms/filters/display and still never persist — exactly what happened here (caught only once a user reported the badge never appearing; no test covers this).
- **Rule:** the field is named `isTemporary` identically everywhere: the `schema.ts` column (snake_case `is_temporary` in SQL), the `listing-form-config.ts` field key, the `filter-form-config.ts` field key, and the `FILTER_SPEC` key (kind `boolTrue`). It is added to `FILTER_SPEC` and `filterFormConfig` in the same change — `tests/unit/filter-params.test.ts` fails otherwise. Four further sites the test does **not** cover, each a manual list that must be kept in sync by hand:
  - `active-filters-chips.tsx` — a `switch (key)` per filter param with a `default` fallback (missing a case degrades to a raw `key: value` chip; doesn't break).
  - `app/api/listings/route.ts` (POST) — the destructured request-body fields **and** the `listingData` insert object (missing a field silently drops it; doesn't break — this is what actually happened).
  - `app/api/listings/[id]/route.ts`'s `PUT` handler — the `updates` object **and** the `CONTENT_FIELDS` re-approval-trigger array (same silent-drop failure mode).
  - `edit-listing-form.tsx`'s `defaultValues` — the edit form's pre-fill object (missing a field shows the form-config default instead of the stored value, so an already-`true` flag renders as unchecked on open).

### AD-4 — Grouped with lease terms, not security or resilience

- **Binds:** `lib/forms/listing-form-config.ts`, `lib/forms/filter-form-config.ts`, `components/listing-card.tsx`, the listing detail page (`app/(dashboard)/listings/[id]/page.tsx`).
- **Prevents:** an implementer copying the nearest boolean example (`isGated`, in the Security section) and placing `isTemporary` there, mixing a lease-duration fact into a physical-safety grouping — and, symmetrically, two independent builders (one on the form/filter side, one on the display side) each picking a different, plausible-but-unconfirmed anchor for "near the other lease fields," producing a filter that exists but a display that doesn't match it, or a new card component nobody asked for.
- **Rule, pinned to concrete anchors that already exist:**
  - `lib/forms/filter-form-config.ts` already has a `LEASE TERMS` section (`filter-form-config.ts:325`, where `maxNoticePeriod` lives) — `isTemporary` is added inside that existing section, not a new one.
  - `lib/forms/listing-form-config.ts` — declared as a plain field positioned next to `depositMonths`/`noticePeriodDays`, with no `showIf` dependency on any other field (it's an independent fact, not conditional on property type or another toggle).
  - `components/listing-card.tsx` — added to the existing **"Feature tags"** chip row (list view `152-168`, grid view `272-289`, the same row `hasFiber`/`powerBackup`/`waterSource` already render in) — in **both** render sites, not just one. It does **not** go into the separate "Trust and visibility badges" overlay group (`215-249`, verified/featured/boosted/urgent/agency) — that group is status/visibility signals, a different concern.
  - Detail page — added as a line inside the existing **`Pricing`** card (`page.tsx:579` `CardTitle`), immediately after the `Deposit` (`587-591`) and `Notice Period` (`607-609`) lines. No new card component is created.

### AD-5 — Orthogonal to every other lease field and to platform positioning

- **Binds:** `isTemporary`'s validation, copy, and help text everywhere it's surfaced.
- **Prevents:** (a) a validation rule that lets `isTemporary=true` waive or shrink the `depositMonths`/`noticePeriodDays` minimums that apply to every other listing; (b) three independent call sites (form help text, filter label, card/detail copy) each hand-writing their own compliant-sounding sentence that individually pass but collectively drift — exactly the class of divergence `lib/free-copy.ts`'s single-source `isPlatformFullyFree()` gate exists to prevent for pricing copy, just for this claim instead.
- **Rule:**
  - No cross-field validation exists today between `isTemporary` and `depositMonths`/`noticePeriodDays`, and none may be added — this AD is preventive for future work (e.g. the deferred min/max-duration sub-field), not a fix to an existing coupling.
  - The label and helper copy are defined **once**, as a pair of exported constants (e.g. co-located with the field definition in `lib/forms/listing-form-config.ts`), and every other surface (`filter-form-config.ts`, `listing-card.tsx`, the detail page) imports and reuses that pair rather than writing its own string. Wording must read only as "a shorter-duration listing within the platform's normal mid-to-long-term terms" — never "short-stay," "nightly," "vacation," or similar.

### AD-6 — Migration shape

- **Binds:** the new numbered SQL migration.
- **Prevents:** the two known replay hazards this codebase has already been burned by: a migration that isn't safe to run forever (`db:migrate-all` replays every file, every deploy, with no ledger), and a `DO $$ … $$;` block that `splitStatements()` mis-parses and silently drops the rest of the file on replay.
- **Rule:** add the column matching its actual sibling booleans' shape (`hasFiber`, `isGated`, `hasGuard`, `hasCCTV`, `hasBurglarBars`, `parking`, `petsAllowed` — all nullable, `.default(false)`, no `.notNull()`, per `schema.ts:172-196`) — **not** the `verified`/`visited` shape, which is a different, NOT NULL semantic class. Migration: a bare `ALTER TABLE listings ADD COLUMN IF NOT EXISTS is_temporary boolean DEFAULT false;` — no `DO` block. Register the file in the `MIGRATIONS` array in `run-all-migrations.ts`. Run `pnpm db:migrate-all` against production and confirm with `pnpm db:check-drift` **before** the deploy that adds the column to `schema.ts` reads/writes it, per CLAUDE.md's existing migration-ordering rule.

### AD-7 — Not an audited/admin action

- **Binds:** `audit_action` enum, `logListingAction`.
- **Prevents:** treating this like a visibility/moderation activation (which are ops-only and audited) and adding an unnecessary `audit_action` value or admin gate.
- **Rule:** `isTemporary` is edited by the listing's own landlord through the existing listing-edit path — the client form (`edit-listing-form.tsx`) `PATCH`ing `app/api/listings/[id]/route.ts`, which checks ownership via `getUser()` — exactly like `hasFiber`/`isGated` already do. No new role check, no new audit log entry.

## Consistency Conventions

| Concern | Convention |
| --- | --- |
| Naming | `isTemporary` everywhere (schema column `is_temporary`, form field, filter param, `FILTER_SPEC` key) — see AD-3. No `Only`-suffixed alias (that pattern is reserved for filters over a pre-existing, differently-named column, e.g. `verifiedOnly` → `verified`; this is a new column with a self-describing name). |
| Data & formats | Boolean, nullable, `.default(false)`, no `.notNull()` — matches `hasFiber`/`isGated`/`petsAllowed` etc. (`verified`/`visited` are `NOT NULL` but are a different, unrelated semantic class — don't copy that shape). |
| State & cross-cutting | No new validation branch, no new `audit_action`, no ranking interaction (AD-2, AD-5, AD-7). Mutated only via the existing listing edit Server Action. |

## Structural Seed

```text
lib/db/schema.ts                       # + isTemporary column on listings (nullable, default false)
lib/db/migrations/0063_*.sql           # new file; registered in run-all-migrations.ts
lib/forms/listing-form-config.ts       # + checkbox field next to depositMonths/noticePeriodDays
                                        #   + exported {label, helperText} constants (AD-5's single source)
lib/forms/filter-form-config.ts:325    # + checkbox field inside the existing LEASE TERMS section
lib/listings/filter-params.ts          # + FILTER_SPEC.isTemporary: 'boolTrue'
lib/db/queries.ts                      # getActiveListings(): + eq(listings.isTemporary, ...) in where[]
components/listing-card.tsx:152-168    # + chip in the existing "Feature tags" row (list view)
components/listing-card.tsx:272-289    # + chip in the existing "Feature tags" row (grid view)
app/(dashboard)/listings/[id]/page.tsx:579-609  # + line inside the existing Pricing card
components/active-filters-chips.tsx    # + case 'isTemporary' (AD-3's 4th, test-uncovered site)
app/api/listings/route.ts              # POST: + isTemporary in destructured body + listingData (5th site — the actual write-path bug)
app/api/listings/[id]/route.ts         # PUT (not PATCH): + isTemporary in updates + CONTENT_FIELDS (6th site — same bug)
app/(dashboard)/dashboard/listings/[id]/edit/edit-listing-form.tsx  # + isTemporary in defaultValues (7th site — edit-form pre-fill)
tests/unit/filter-params.test.ts       # existing test; asserts the new field both ways, no edit needed
```

## Deferred

- **Minimum/maximum duration sub-field.** The user asked only for a boolean marker, not a date range. If a landlord needs to state *how* temporary, that's a new field and a new spine decision, not implied by this one — and since AD-5 forbids coupling `isTemporary` to `depositMonths`/`noticePeriodDays` validation today, that future work should add its own cross-field validation test rather than assume one already guards this boundary.
- **Saved-search alert copy.** `isTemporary` flows into saved-search alerts automatically once it's in `FILTER_SPEC` (the cron reuses `getActiveListings`), but whether alert emails should call out "temporary" matches differently is a copy decision, not an architecture one.
- **Marketing/SEO surfacing.** Whether area landing pages or the homepage should market "temporary rentals" as a distinct category is a growth/positioning call (`growth-seo-engineer` territory) constrained by, but not decided in, AD-5.
- **Ranking weight for temporary listings.** Explicitly rejected for this iteration (AD-2). If real usage shows temporary listings need to be surfaced differently, that's a new AD against `getActiveListings`, not a silent change to this one.
