# Tech-Currency Review — Temporary Rental Flag & Filter Spine

**Reviewed:** `_bmad-output/planning-artifacts/architecture/architecture-stay-rental-supabase-2026-09-11/ARCHITECTURE-SPINE.md`
**Lens:** verify every committed decision was web-researched or reality-checked rather than asserted from training data — library/framework versions, that named technologies still exist and fit, and (greenfield) live starter defaults.
**Verdict: NEEDS-FIXES** (two factual mechanism claims contradict the actual codebase; everything else checks out; no external-tech version-currency question actually applies here — see §3).

---

## 0. Framing: does the "web-research currency" lens even apply?

No. This is a brownfield slice that introduces **zero** new libraries, frameworks, or versions — it only adds one boolean column and wires it through six *existing* files (`schema.ts`, a new numbered migration, two form configs, `filter-params.ts`, `queries.ts`, `listing-card.tsx`, one detail page). There is no starter being scaffolded, no package.json change, no new SDK. So "is the named tech current" has no target — the only thing to verify is whether the spine's claims about the *existing* project's own files, line numbers and mechanisms are accurate. That is what §1 below does. This should be stated explicitly rather than manufacturing a version-currency finding where none applies, per the task's instruction 3.

## 1. File/mechanism verification

All paths and line ranges were confirmed by reading the actual files (not graphify's summary alone — graphify's stale-graph warning was heeded, and specifics were confirmed against source).

| Claim in spine | Verified against | Result |
|---|---|---|
| `FILTER_SPEC` / `boolTrue` pattern (AD-3, e.g. `isGated: 'boolTrue'`) | `lib/listings/filter-params.ts:21,42,49,56-63,67-68` | **Accurate.** `FilterKind` includes `'boolTrue'`; `isGated`, `hasFiber`, `petsAllowed`, `utilitiesIncluded`, `hasGuard`, `hasCCTV`, `hasBurglarBars`, `parking`, `verifiedOnly`, `visitedOnly` are all `'boolTrue'`. Adding `isTemporary: 'boolTrue'` is a direct, precedented change. |
| `getActiveListings()` default ranking order, `queries.ts:451-465` (AD-2) | `lib/db/queries.ts:451-465` | **Accurate.** Line 451 is the `// Default ranking: Featured > Boost > Plan tier > verified > completeness > newest` comment; the `orderByArgs` array (featured/boost/plan-tier/urgent/verified/completeness/createdAt) runs 452-459, closed and optionally prefixed by `sortExclusiveFirst` through ~464. Ranking order is exactly `Featured → Boost → plan tier → urgent → verified → completeness → newest` (urgent sits after plan-tier in code, matching what CLAUDE.md calls the "Reimagined model" — the spine's prose order of "Featured → Boost → Urgent → plan tier" is CLAUDE.md's own phrasing, not queries.ts's literal array order, but this is CLAUDE.md's wording, not something this spine invented). |
| `sortBy` handling untouched, `queries.ts:403-446` (AD-2) | `lib/db/queries.ts:399-447` | **Accurate.** `if (filters?.sortBy) { … }` switch begins line 403 and the block (including the `sortExclusiveFirst` wrap) closes just before line 447. Range is correct to the line. |
| `splitStatements()` DO-block mis-parse bug (AD-6) | `lib/db/run-all-migrations.ts:70-100` | **Accurate.** `inDollarBlock` is set `true` on a line matching `DO $$`/`AS $$` (line 86) and cleared only on a line that is bare `$$` or `$$;` (line 92, regex `/^\s*\$\$;?\s*$/`) — exactly the bug CLAUDE.md documents. The prescribed fix (bare `ALTER TABLE … ADD COLUMN IF NOT EXISTS …;`, no `DO` block) sidesteps it correctly. |
| `MIGRATIONS` array registration requirement (AD-6) | `lib/db/run-all-migrations.ts:5-67` | **Accurate.** Array runs from `0000_soft_the_anarchist.sql` to `'0062_social_post_metrics.sql'` (line 67) with no ledger/dedup — a new entry must be manually appended, confirming the rule. |
| `tests/unit/filter-params.test.ts` enforces bidirectional field-name parity (AD-3) | `tests/unit/filter-params.test.ts:1-45` | **Accurate.** `expect([...FILTER_KEYS].sort()).toEqual(formKeys)` where `formKeys = filterFormConfig.fields.map(f => f.name).sort()` — this is exactly the "both directions" check the spine relies on to fail CI if `isTemporary` is added to only one side. |
| Lease-terms grouping precedent (AD-4) | `lib/forms/filter-form-config.ts:325` (`// ========== LEASE TERMS ==========`, `maxNoticePeriod`); `lib/forms/listing-form-config.ts:129-180` (`depositMonths`, `noticePeriodDays` under "Pricing & Terms" section) | **Accurate**, and actually stronger than the spine states — `filter-form-config.ts` has a literal `LEASE TERMS` section comment, not just adjacent fields. |
| "Safety & Security" / "Sri Lanka-Specific Features" cards to avoid (AD-4) | `app/(dashboard)/listings/[id]/page.tsx:463-466` (`Sri Lanka-Specific Features`), `:514-517` (`Safety & Security`) | **Accurate**, both card titles exist verbatim. |
| Deposit/notice-period already rendered on the detail page (structural seed row for `app/(dashboard)/listings/[id]/page.tsx`) | `app/(dashboard)/listings/[id]/page.tsx:587,607` (`listing.depositMonths`, `listing.noticePeriodDays`) | **Accurate** — this is a real, existing place to extend with a lease-terms row, not a page the spine invented a role for. |
| `listing-card.tsx` deposit display exists as a precedent for a new badge | `components/listing-card.tsx:315-316` | **Accurate** — `{listing.depositMonths && <div>Deposit: {listing.depositMonths} mo</div>}` exists; no "Lease Terms" badge exists yet, so this part of the work is genuinely new UI, consistent with the spine treating it as new (not claiming it already exists). |

## 2. Two claims that do NOT match the codebase

### Finding A — AD-7 misdescribes the actual listing-edit mechanism (Medium-High)

**Spine text (AD-7):** "`isTemporary` is edited by the listing's own landlord through the existing `validatedActionWithUser` listing-edit action, exactly like `hasFiber`/`isGated` — no new role check, no new audit log entry."

**Reality:** The landlord edit form (`app/(dashboard)/dashboard/listings/[id]/edit/edit-listing-form.tsx:88`) submits via client-side `fetch('/api/listings/${listing.id}', { method: 'PATCH', … })`. The handler, `app/api/listings/[id]/route.ts:25-30`, is a plain **API route** that calls `getUser()` directly — it is not a Next.js Server Action and does not go through `validatedActionWithUser` (the Server-Action-only helper CLAUDE.md defines in `lib/auth/middleware.ts` for `FormData`-based Server Actions). `hasFiber`/`isGated` are edited through this same PATCH route, not through a Server Action, so the *outcome* the AD wants (no new role check, no new audit entry, landlord-editable) is still correct — but the named mechanism is wrong. An implementer who takes AD-7 literally could go looking for a `validatedActionWithUser` call site that doesn't exist for this field and either invent one unnecessarily or misjudge where the auth check actually lives.

**Fix:** Reword AD-7 to name `PATCH /api/listings/[id]` (`app/api/listings/[id]/route.ts`) with its existing `getUser()`-based check, not `validatedActionWithUser`.

### Finding B — "NOT NULL DEFAULT false, same shape as every other attribute boolean" is contradicted by the schema (Medium)

**Spine text (AD-6 + Consistency Conventions table):** "add `is_temporary boolean NOT NULL DEFAULT false`" / "Boolean, `NOT NULL DEFAULT false`, no nullable 'unknown' state — same shape as every other attribute boolean on `listings`."

**Reality:** Checked `lib/db/schema.ts:171-197` — every attribute boolean the spine itself cites elsewhere as the precedent group (`utilitiesIncluded`, `hasFiber`, `isGated`, `hasGuard`, `hasCCTV`, `hasBurglarBars`, `parking`, `petsAllowed`) is declared as **nullable**, `boolean('...').default(false)`, with no `.notNull()`. The only `listings` booleans that are `.notNull().default(false)` are the verification-status pair `verified`/`visited` (lines 200, 203) — a different semantic class (platform-attested state), not landlord-declared attributes. So "same shape as every other attribute boolean" is factually the opposite of what the schema shows for the actual sibling group; `NOT NULL` would make `isTemporary` the odd one out among the fields it's explicitly grouped with (AD-4), not consistent with them.

This doesn't mean `NOT NULL` is wrong — it's arguably the *better* choice (avoids a nullable "unknown" tri-state) — but the spine justifies it with a factual claim about the existing schema that isn't true, which is exactly the kind of unverified assertion this review lens exists to catch. It should be reworded as a deliberate deviation ("stricter than the nullable sibling booleans, chosen to avoid a null/unknown state") rather than "same shape as every other attribute boolean."

## 3. No new external tech — explicitly out of scope for version-currency checking

Confirmed by reading the spine end-to-end: it names only existing project files and the existing Drizzle/`boolean`/Postgres column type, the existing config-driven form builder, the existing `FILTER_SPEC` mechanism, and existing UI components (`Card`/badges already in use). No new npm package, no new framework, no new starter, no version number appears anywhere in the document. There is therefore nothing here for "is this library version current" or "does this technology still exist" to attach to — the finding is that this category of risk simply doesn't apply to this spine, not that it was silently skipped.

## 4. Next migration number

`ls lib/db/migrations/ | sort` shows the highest existing numbered file is `0062_social_post_metrics.sql`. **`0063` is confirmed as the next free number** as of 2026-09-12.

## 5. Summary

- **Overall verdict:** needs-fixes (documentation/wording fixes only — no architectural change required).
- Every file path, line-range citation, and mechanism the spine leans on for the *filter/ranking/migration-runner* pipeline (Findings table in §1) was verified against actual source and is accurate, several more precisely than the spine even claims (e.g., a literal `LEASE TERMS` section already exists in `filter-form-config.ts`).
- Two claims about *how listings get edited* and *what "same shape" means for the new column* do not match the codebase (Findings A and B) and should be corrected before this spine is used to brief an implementer, since both could send a builder looking for a mechanism (`validatedActionWithUser`) or a precedent (`NOT NULL` siblings) that isn't there.
- `0063` is confirmed as the next free migration number.
- No new library/framework/version is introduced by this spine, so the web-research-currency lens has no applicable target here beyond reality-checking against this project's own files, which is what §1/§2 above did.
