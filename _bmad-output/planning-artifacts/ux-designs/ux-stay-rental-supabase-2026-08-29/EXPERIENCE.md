---
name: Easy Rent Back Office
description: How the internal ops surfaces behave when the work stops being a feed you can read and becomes a queue you must work.
status: draft
project: stay-rental-supabase
updated: 2026-08-31
design_spine: DESIGN.md
scope:
  - app/(dashboard)/back-office/whatsapp-intakes
  - app/(dashboard)/back-office/moderation
  - app/(dashboard)/back-office/social
  - app/(dashboard)/back-office/listings
---

# Easy Rent Back Office — Experience Spine

> Peer to [DESIGN.md](DESIGN.md), which owns *how it looks*. This document owns *how it works*. Where a mock or an existing screen disagrees with either spine, **the spines win**.

## The problem being fixed

All four operational surfaces are built as **reverse-chronological card feeds with a hard row cap and no way to narrow**. Verified in the code, 2026-08-31:

| Surface | Cap | Filter | Search | Pagination | Bulk |
|---|---|---|---|---|---|
| [social/page.tsx:70](app/(dashboard)/back-office/social/page.tsx:70) | `limit(200)` | — | — | — | retry-all-failed only |
| [moderation/page.tsx:33](app/(dashboard)/back-office/moderation/page.tsx:33) | `100` / `15` / `50` | — | — | — | — |
| [whatsapp-intakes/page.tsx:25](app/(dashboard)/back-office/whatsapp-intakes/page.tsx:25) | `limit(100)` | — | — | — | — |
| [listings/page.tsx:32](app/(dashboard)/back-office/listings/page.tsx:32) | **none** | — | — | — | — |

Two distinct failures follow, and they need different fixes:

1. **Legibility.** Every row is fully expanded — whole captions per platform, whole photo grids per listing. A screen shows ~8 items where it should show ~40.
2. **Correctness.** A cap with no pagination doesn't just truncate, it **silently loses work**. Intake #101 needing a human answer falls off the bottom and nobody ever learns it existed. The Listings page has the mirror problem: no cap at all, so it degrades until it times out.

Fixing (1) without (2) produces a prettier screen that still drops work. The spine treats (2) as the primary requirement.

## Foundation

- **Form factor: desktop-first web, ≥1280px the design target.** Rows degrade to a stacked two-line block below `lg`; no back-office flow is optimised for phone. `[ASSUMPTION]` — the moderation flow involves comparing photo grids, which is impractical on a phone, and the existing layout already treats mobile as a fallback with a hamburger sidebar. **Correct this tag if ops actually triage from phones**, because it changes the row anatomy fundamentally.
- **Operators: 1–3 people, `ops` or `admin` global role.** `[ASSUMPTION]` — team size was not specified. This drives the "no assignment / no claim" decision under State Patterns; a team of 8 would need row-level claiming.
- **Volume target: 5,000 listings, ~200 intakes/day, ~4 social posts per published listing.** `[ASSUMPTION]` — the number to design for was never given. Production held ~3 users and 0 active listings on 2026-08-27, so this is anticipatory. Every decision below holds at these numbers; **if the real target is 10× this, virtualization moves from optional to required.**
- **UI system: Tailwind 4 + the shadcn-style primitives in `components/ui/`.** Both spines inherit from it and specify only the delta.
- **Gap to close first:** `components/ui/` today has `avatar, button, card, dialog, dropdown-menu, input, label, radio-group, switch`. It has **no table, no tabs, no checkbox, no select, no badge, no pagination, no tooltip, no skeleton**. Nothing in this spine is buildable until those primitives exist. That is the first slice of work, not an afterthought.
- **Server-first.** Lists load in Server Components from `lib/db/queries.ts`; filter/page state lives in `searchParams`. Client components only for selection, the drawer, and keyboard handling. This matches the existing architecture and keeps every view linkable.

## Information Architecture

The sidebar stays as-is. Each of the four surfaces adopts the **same three-zone structure**, so an operator learns one screen and knows all four:

```
ALARM ZONE   things that are wrong right now · unbounded · never paginated
FILTER BAR   status tabs with counts · search · date range · sticky
WORK LIST    rows · paginated · sorted by the queue's own urgency
```

The organising principle is **triage over chronology**. Reverse-chronological is the right order for a log and the wrong order for a queue. Each surface sorts by *what needs a human first*, not by *what happened last*.

### WhatsApp Intakes
- **Alarm zone:** intakes at `needs_info` past `NEEDS_INFO_MAX_ROUNDS` — the cap is 2, then a human takes over. These are landlords actively waiting on a person, and they are currently indistinguishable from any other row.
- **Tabs:** `Needs a human` · `In conversation` · `Published` · `Rejected` · `All`
- **Search:** phone number, profile name, listing ID, message text.
- **Sort:** oldest-waiting first within the alarm zone; newest first elsewhere.
- **Row:** status · channel · landlord name + `+94…` · photo count · age · message excerpt (2 lines) · linked listing · primary action.

### Moderation
- **Alarm zone:** two banners, always separate — **never checked** (`moderation_status = 'skipped'` while `status` is active/pending) and **stuck in queue** (`queued` for >30 min). The code comment at [moderation/page.tsx:58](app/(dashboard)/back-office/moderation/page.tsx:58) is explicit that merging these loses the signal; four listings went public because the first condition was invisible. Both banners keep their own count and their own unbounded list.
- **Tabs:** `Held` · `Never checked` · `Queued` · `Errored` · `Passed` · `All`, each with a count sourced from the existing `coverage` group-by.
- **Row:** status · language · 5-thumb strip with verdict dots · title · `#id` · city · attempt · `N public / M tracked` (amber when uncovered) · summary excerpt · *Publish anyway*.
- **Drawer:** the full manifest at expanded size, each photo's verdict and reason, per-photo *Restore*, and the permanence warning.
- **"Recently passed" is deleted as a concept** and becomes the `Passed` tab. A hard `limit(15)` is a viewport constraint pretending to be a category.

### Social
- **Alarm zone:** the existing `awaitingTakedown` block, kept **exactly as it is architecturally** — unbounded, oldest-first, outside the 200-row limit. The comment at [social/page.tsx:75](app/(dashboard)/back-office/social/page.tsx:75) explains why, and no density work may touch it.
- **Below it:** platform health (four dots) and the API-capability notice, both collapsible to a one-line summary once acknowledged — but the *takedown* banner never collapses.
- **Tabs:** `Failed` · `Queued` · `Posted` · `Dry run` · `Group drafts` · `All`.
- **Grouping stays per listing** — `groupByListing` already fixed the "four cards for one listing" problem. The group becomes a **row with an expander**, not a card: one line showing title, `#id`, listing status, and four platform pills. Expanding reveals per-platform rows. Captions move to the drawer entirely.
- **`Group drafts` is its own tab** because Facebook Groups can never be automated (Meta removed the API, April 2024) — it is a permanent manual worklist, not a transient state.

### Listings
- **Tabs:** by `listing_status` (`pending` · `active` · `rented` · `expired` · `archived` · `rejected`).
- **Search:** title, `#id`, city, landlord.
- **Filters:** business account (the existing `businessAccountId` param), city, district, visibility product active.
- **Must gain a `LIMIT` immediately.** This is the one item on the list that is a live bug rather than a scaling concern.

## Voice and Tone

The back office speaks like a **colleague who has already checked**: specific, unhedged, and willing to say when the system cannot do something.

- **Name the number and the consequence.** "4 live or pending listings have never been checked" — not "Some listings need attention."
- **Say what the operator must do, including when it's manual.** The existing copy — *"Mark for removal records the decision and gives you the link — you still have to delete the post yourself"* — is exemplary. Preserve this register everywhere.
- **Empty states distinguish "nothing here" from "nothing matches".** An empty queue says *"Nothing needs attention."* A filtered view with no results says *"No intakes match `needs a human` + `Gampaha`."* with a clear-filters action. The current pages only have the first, so a future filter would read as an empty queue — a silent lie.
- **Never a success message for something not done.** No "Removed" toast for a mark-for-removal on Instagram. "Marked — now delete it on Instagram."
- Counts in tabs are bare numerals. No "approximately", no "99+" — an operator sizing a day's work needs the real number.

## Component Patterns

Behavioral contracts; visual specs live in DESIGN.md.

- **work-row** — click anywhere opens the drawer; inline action buttons `stopPropagation`. Exactly one inline action (the 80% action); the rest in the `⋯` menu. Rows never shift height on hover or state change.
- **filter-bar** — every control writes to `searchParams` and triggers a server round-trip. Debounce search at 300ms. Filter state is shareable by URL: a link to *"held moderation in Gampaha"* is a valid way to hand work to a colleague.
- **count-tab** — counts come from a single grouped aggregate query, never from `rows.length` of a capped list. The current `neverChecked.length` is bounded by `limit(50)`, so it under-reports past 50 — a count that lies about its own severity.
- **pager** — `1–50 of 1,284`, prev/next, page size 50, `OFFSET`-based. The spine originally specified keyset pagination on `(sort_key, id)`; **built as offset instead** because every screen needs jump-to-page and a true total, the sorts differ per screen, and at the stated volume target offset costs nothing measurable. Revisit if any single queue passes ~50k rows, where deep offsets start to degrade.
- **detail-drawer** — right-anchored, `Esc` closes, `j`/`k` move between rows without closing. Owns all heavy content: full captions, full photo manifests, raw messages, full action set.
- **bulk-selection** — checkbox per row, shift-click ranges, a select-all that is explicit about scope (*"All 50 on this page"* vs *"All 1,284 matching"*). The action bar is fixed to the viewport bottom while a selection exists.
- **confirm-dialog** — reuses the existing `dialog`. Required for anything irreversible or outward-facing: publish-anyway, bulk reject, takedown confirmation. States the count and the consequence.

## State Patterns

Every list is one of six states, and each surface must handle all six:

1. **Loading** — skeleton rows at true row height so nothing reflows. Never a spinner over an empty page.
2. **Empty (unfiltered)** — the reassuring case. "Nothing needs attention."
3. **Empty (filtered)** — the ambiguous case. Names the active filters, offers to clear them.
4. **Populated** — the normal case.
5. **Over-capacity** — more matches than one page. The pager states the true total; it is never truncated silently.
6. **Degraded** — a query or health check failed. The list renders what it has with an inline error strip. Following the existing precedent that `checkSocialCredentials` "never throws by contract", **no auxiliary readout may take a work surface down.**

Per-row states: `idle` → `selected` → `acting` (button shows a spinner, row stays put) → `done` (row transitions out with a 200ms fade, or updates in place if it stays in the current filter).

**No optimistic UI on outward-facing actions.** Publish, takedown, and reject show the real server result. This product's failure history is UI that reported success it hadn't earned.

**No row claiming or assignment.** `[ASSUMPTION]` — with 1–3 operators, collision is rare and the coordination cost isn't worth it. Revisit at team size ≥5.

## Interaction Primitives

- **URL is the state.** Tab, filters, search, page, and open drawer row all serialize to `searchParams`. Refresh, back-button, and link-sharing all work. No client-only view state.
- **Keyboard-first.** `j`/`k` move the cursor, `Enter` opens the drawer, `x` toggles selection, `/` focuses search, `Esc` closes/clears, `1`–`6` switch tabs. `[ASSUMPTION]` — worth the build only if a human works these queues for sustained stretches; drop it if the queues are checked twice a day.
- **Bulk actions are the throughput lever.** Approve, reject, re-queue, and retry all accept a selection. A queue of 200 held listings worked one row at a time is the real scaling wall, not render performance.
- **Auto-refresh: never.** A queue that reorders under the cursor loses the operator's place. Instead, a passive *"12 new since you loaded — refresh"* strip below the filter bar. `[ASSUMPTION]` on the 60s poll interval.
- **Actions are idempotent and re-entrant.** Double-submit is guarded server-side; the UI disables during flight but correctness does not depend on that.

## Truth Invariants

*Product-specific section.* This codebase carries scar tissue from UI that misreported system state. A density redesign is exactly the kind of change that erases these signals in the name of tidiness. **These are not styling preferences — they are correctness requirements**, each traceable to a real incident or an explicit code comment.

| Invariant | Why | Source |
|---|---|---|
| A dry-run social post shows a **`dry run` badge and no takedown button** | A row reading `posted` for something never sent is a lie | CLAUDE.md, social section |
| Instagram/TikTok takedown is **stated as manual** at the point of action | We cannot delete there; implying we did strands a live post | CLAUDE.md, social section |
| Facebook Group rows are **paste-ready drafts, never API calls** | Meta removed the Groups API, 2024-04-22 | CLAUDE.md |
| `awaitingTakedown` is **unbounded and never paginated** | Its entire purpose is to outlive the recent-activity window | [social/page.tsx:75](app/(dashboard)/back-office/social/page.tsx:75) |
| **Never-checked** and **stuck-in-queue** are separate banners | Different failures, different fixes; hiding one behind the other loses the signal | [moderation/page.tsx:58](app/(dashboard)/back-office/moderation/page.tsx:58) |
| `N public / M tracked` mismatch stays **visible and amber** | An uncovered photo is a bug worth seeing, not a number worth hiding | [moderation/page.tsx:76](app/(dashboard)/back-office/moderation/page.tsx:76) |
| Moderation shows **original** photos, never watermarked derivatives | Watermarking first would flag our own logo | CLAUDE.md |
| Photo restore states its **permanence** at the point of action | The same image passes every future check | [moderation/page.tsx:170](app/(dashboard)/back-office/moderation/page.tsx:170) |

**Rule:** any collapse, summarize, or paginate decision must be checked against this table first. Collapsing is allowed for *volume*; it is never allowed for *warnings*.

## Accessibility Floor

- Lists are semantic `<table>` with real `<th>` and `scope`, not divs. Row actions are real `<button>`s; a row-as-link is an `<a>` wrapping the primary cell, not a click handler on a `<div>`.
- **Status is never colour alone.** Every pill carries its text label. This matters most in the status ramp, where sky/indigo and rose/amber are the pairs that fail for the ~8% of men with red-green colour blindness — a real risk in a small ops team.
- Focus is visible on every interactive element, using `{colors.focus-ring}` at 2px offset. Keyboard shortcuts never replace a visible control.
- The drawer is a focus trap with `role="dialog"` and `aria-modal`, returns focus to its originating row on close.
- Filter changes and action results announce via `aria-live="polite"` — "50 of 1,284 shown", "Listing #1284 published".
- Photo thumbnails carry meaningful `alt` (currently `alt=""`, which is defensible as decorative but hides the verdict); the verdict must be text, not just a coloured chip.
- Minimum target 44×44 CSS px — the driver behind `{components.work-row.minHeight}`.

## Responsive & Platform

Desktop is the design target. Below `lg` the row collapses to two lines (primary + meta), non-essential columns drop, bulk selection is hidden, and the drawer becomes a full-screen sheet. The alarm zone renders identically at every width — a live problem is not a large-screen luxury. `[ASSUMPTION]` — see Foundation.

## Key Flows

### Flow 1 — Nimali clears the intake queue

Nimali is the ops coordinator. It's 8:40am Tuesday, she has a coffee and about forty minutes before the day gets loud. Overnight, 60-odd landlords messaged the concierge number.

1. She opens **WhatsApp Intakes**. The alarm zone is the first thing on screen: *"3 landlords are waiting on a person — asked twice already."*
2. She works those three first. Each row shows the landlord's name, number, and the two-line message; she opens the drawer on the first and sees the whole conversation and which fields the accumulator still lacks.
3. She switches to the `In conversation` tab — 41 rows, page 1 of 1. She scans the status column; the bot is handling them.
4. She switches to `Published` — 18 overnight. She doesn't read them; the count is the confirmation.
5. **The climax:** she types `0777` into search. One row surfaces — a landlord from *last Thursday*, stuck at `needs_info`, nine days old. On the old screen that row was #134 of a 100-row cap: invisible, permanently. She reprocesses it and messages them herself.
6. She closes the laptop at 9:15. Every tab shows a count she has accounted for.

*What the design had to deliver:* the alarm zone, the search, and a total count she can trust. The old screen could not have surfaced step 5 at all.

### Flow 2 — Nimali works a moderation backlog

A promotion ran and 180 listings queued overnight. Yesterday's screen would have rendered 100 of them with every original photo inline.

1. She opens **Moderation**. Two banners, side by side, distinct: *"4 live or pending listings have never been checked"* and *"12 listings queued over 30 minutes — the sweeper may not be running."*
2. She reads the second one and stops. That's not a moderation job, it's an infrastructure one — she pings the developer with the cron link the banner gives her.
3. She handles the 4 never-checked first: these are **already public**, unreviewed. Four rows, five thumbnails each, verdict dots visible without opening anything.
4. She moves to the `Held` tab — 41 rows, 50 per page. Most are the same false positive: `someone is visible in it`. She shift-selects 20 of them, opens the drawer on one to confirm the pattern, then bulk-restores.
5. **The climax:** one row shows `6 public / 4 tracked` in amber. Two photos are live with no manifest entry accounting for them. She opens the drawer, sees the gap, and escalates — the automated check has a hole in it.
6. The `Held` count drops from 41 to 6. Those six get individual attention.

*What the design had to deliver:* separate banners, per-photo verdicts at thumbnail size, bulk restore, and the uncovered-photo signal surviving a density pass.

### Flow 3 — Ruwan closes out a stranded Instagram post

Ruwan is the admin. He checks **Social** on Fridays.

1. The rose banner is first on the page: *"2 still live on the platform — to remove by hand."* One has been up **11 days** since takedown.
2. The listing was archived by its landlord. The post is still on Easy Rent's Instagram, where we have no delete endpoint.
3. He clicks *Open post*, deletes it in Instagram, comes back, and clicks *I've removed it*. The row leaves the banner.
4. He scans the `Failed` tab — 3 rows, all the same expired-token error. Platform health confirms it: Facebook Page shows an amber dot.
5. **The climax:** he almost misses the `Dry run` tab showing 14. Fourteen posts that *look* posted in the database and were never sent anywhere. Because dry-run is its own tab and its own badge — not folded into `posted` for tidiness — he catches that credentials were missing for a week.

*What the design had to deliver:* the unbounded takedown banner, honest per-post state, and a dry-run tab that a density redesign would have been tempted to merge away.

## Open Questions

1. **What volume are we actually designing for, and by when?** Every `[ASSUMPTION]` in Foundation hangs off this.
2. **Do operators ever triage from a phone?** Changes the row anatomy, not just the breakpoints.
3. **How many people work these queues?** Drives claiming/assignment.
4. **Is the keyboard layer worth building**, or are these queues checked twice a day?
5. **Does Listings need the same three-zone treatment**, or is its missing `LIMIT` just a bug to fix in isolation?
