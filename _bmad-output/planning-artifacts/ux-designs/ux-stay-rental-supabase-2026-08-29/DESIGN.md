---
name: Easy Rent Back Office
description: The dense, operational skin of Easy Rent's internal tools — built to stay readable when the work is measured in thousands of rows, not dozens.
status: draft
project: stay-rental-supabase
updated: 2026-08-31
inherits: tailwind-4 + shadcn-style primitives in components/ui/
colors:
  canvas: '#f9fafb'
  surface: '#ffffff'
  surface-sunken: '#f8fafc'
  surface-inset: '#f1f5f9'
  border: '#e2e8f0'
  border-strong: '#cbd5e1'
  ink: '#0f172a'
  ink-muted: '#475569'
  ink-faint: '#64748b'
  accent: '#0f766e'
  accent-wash: '#f0fdfa'
  accent-ink: '#134e4a'
  status-queued-bg: '#e0f2fe'
  status-queued-ink: '#075985'
  status-running-bg: '#e0e7ff'
  status-running-ink: '#3730a3'
  status-ok-bg: '#d1fae5'
  status-ok-ink: '#065f46'
  status-warn-bg: '#fef3c7'
  status-warn-ink: '#78350f'
  status-danger-bg: '#ffe4e6'
  status-danger-ink: '#9f1239'
  status-inert-bg: '#e2e8f0'
  status-inert-ink: '#334155'
  alarm-surface: '#fff1f2'
  alarm-border: '#fda4af'
  alarm-ink: '#881337'
  caution-surface: '#fffbeb'
  caution-border: '#fcd34d'
  caution-ink: '#78350f'
  focus-ring: '#0f766e'
typography:
  page-title:
    fontSize: '1.5rem'
    fontWeight: '700'
    lineHeight: '2rem'
  section-title:
    fontSize: '1.125rem'
    fontWeight: '600'
    lineHeight: '1.75rem'
  row-primary:
    fontSize: '0.875rem'
    fontWeight: '600'
    lineHeight: '1.25rem'
  row-secondary:
    fontSize: '0.8125rem'
    fontWeight: '400'
    lineHeight: '1.125rem'
  meta:
    fontSize: '0.75rem'
    fontWeight: '400'
    lineHeight: '1rem'
  badge:
    fontSize: '0.6875rem'
    fontWeight: '600'
    letterSpacing: '0.01em'
  numeric:
    fontVariantNumeric: 'tabular-nums'
    note: 'Every count, price, ID and timestamp. Non-negotiable — columns of digits must align.'
  mono:
    fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace'
    fontSize: '0.75rem'
    note: 'IDs, phone numbers, error strings, captions.'
rounded:
  sm: '0.25rem'
  DEFAULT: '0.375rem'
  md: '0.5rem'
  lg: '0.75rem'
  full: '9999px'
spacing:
  row-y: '0.5rem'
  row-x: '0.75rem'
  cell-gap: '0.5rem'
  section-gap: '1.5rem'
  page-pad: '1rem'
  page-pad-lg: '2rem'
  thumb: '2.5rem'
  thumb-expanded: '10rem'
components:
  work-row:
    minHeight: '2.75rem'
    paddingY: '{spacing.row-y}'
    paddingX: '{spacing.row-x}'
    borderBottom: '1px solid {colors.border}'
    hoverBg: '{colors.surface-sunken}'
    selectedBg: '{colors.accent-wash}'
    radius: '0'
  status-pill:
    radius: '{rounded.sm}'
    paddingY: '0.125rem'
    paddingX: '0.375rem'
    font: '{typography.badge}'
    minWidth: '4.5rem'
  alarm-banner:
    background: '{colors.alarm-surface}'
    border: '1px solid {colors.alarm-border}'
    color: '{colors.alarm-ink}'
    radius: '{rounded.md}'
    paddingY: '0.75rem'
    paddingX: '1rem'
  filter-bar:
    background: '{colors.surface}'
    borderBottom: '1px solid {colors.border}'
    height: '3rem'
    position: 'sticky'
    top: '0'
  count-tab:
    font: '{typography.row-secondary}'
    activeBorder: '2px solid {colors.accent}'
    activeColor: '{colors.accent-ink}'
    idleColor: '{colors.ink-faint}'
  thumb-strip:
    size: '{spacing.thumb}'
    radius: '{rounded.sm}'
    maxVisible: '5'
    overflowChip: 'true'
  detail-drawer:
    width: '32rem'
    background: '{colors.surface}'
    borderLeft: '1px solid {colors.border}'
---

# Easy Rent Back Office — Design Spine

> This spine and [EXPERIENCE.md](EXPERIENCE.md) are peers. Where any mock, screenshot, or existing screen disagrees with them, **the spines win**.

## Brand & Style

The public marketplace is warm and reassuring — it sells trust to a renter in Gampaha. **The back office is the opposite posture: a cockpit, not a brochure.** It is used by a small number of people doing repetitive, consequential work, for hours, on a laptop. It should feel like an air-traffic display — quiet, dense, unmistakable when something is wrong.

The current screens borrow the marketplace's card language: generous padding, rounded surfaces, everything expanded. That reads beautifully at twelve rows and collapses at twelve hundred. The redesign keeps the *palette* (teal accent, slate ink — the product still has one identity) and replaces the *rhythm*: cards become rows, prose becomes columns, and everything that is not needed to make the next decision is collapsed behind an affordance.

The governing aesthetic rule: **screen real estate is spent on rows, not on chrome.** A screen that shows 8 items where it could show 40 is a design failure here, even if it is prettier.

One inherited constraint that outranks aesthetics: this product has a documented history of UI that *lied* — a `posted` badge for a dry run, a "pulled" row for a post still live on Instagram, four listings that went public having never been checked. Density must never be bought by hiding a warning. See `Do's and Don'ts`.

## Colors

Inherited from Tailwind's slate/teal ramps as already used across `app/(dashboard)/back-office/**`. Nothing new is introduced; what changes is **discipline about meaning**.

- **{colors.canvas}** — the page ground. Rows sit on {colors.surface} above it, so a list reads as a single slab rather than a stack of floating cards.
- **{colors.accent}** — teal. Reserved for *navigation and links*. It is not a status. The current sidebar and `View post` links already use it correctly; nothing else may.
- **Status ramp** (`status-*`) — one pair per lifecycle state, shared across all three domains so that `queued` looks identical whether it is a moderation job, a social post, or an intake. An operator learns the colour once.
  - queued → sky · running → indigo · ok/passed/posted → emerald · warn/skipped/held-soft → amber · danger/failed/held → rose · inert/pulled/rejected → slate
- **{colors.alarm-surface} / {colors.caution-surface}** — full-width banner grounds, *not* row backgrounds. A row never paints its whole background red; the status pill carries the signal. This is what keeps a 400-row list from becoming a wall of pink.
- **{colors.ink-faint}** — metadata only (timestamps, IDs, attempt counts). If an operator must read it to decide, it is not faint.

What the palette is **not** used for: decoration, alternating row stripes (use the border instead), or hover-only meaning.

## Typography

One family (the app's existing sans), five roles, and two hard rules.

| Role | Token | Used for |
|---|---|---|
| Page title | `{typography.page-title}` | The one `<h1>` per screen |
| Section title | `{typography.section-title}` | Group headers — "Never checked", "Awaiting takedown" |
| Row primary | `{typography.row-primary}` | The identifying string in a row: listing title, landlord name |
| Row secondary | `{typography.row-secondary}` | Supporting columns: city, platform, status text |
| Meta | `{typography.meta}` | Timestamps, IDs, counts, attempt numbers |

**Rule 1 — tabular numerals everywhere numbers stack.** `{typography.numeric}` applies to every count, ID, price, and relative age. Columns of digits that don't align are unreadable at scan speed.

**Rule 2 — monospace for machine strings.** `{typography.mono}` for listing IDs (`#1284`), phone numbers (`+94752953202`), error text, and captions. These get *compared* and *copied*, not read as prose.

Long free text (captions, moderation summaries, landlord messages) is clamped to **two lines** in a row and revealed in full only in the detail drawer. The current pages render entire multi-paragraph captions inline for every platform of every listing; that single choice is most of the vertical bloat in the Social screen.

## Layout & Spacing

The sidebar (`w-64`, teal-tinted active state) stays exactly as it is — it works, and it is the one piece of back-office chrome that already scales.

The content area changes shape:

```
┌─ page header ── title · global counts ─────────────────┐
├─ alarm zone ─── unbounded, only when non-empty ────────┤
├─ filter bar ─── sticky · tabs+counts · search · date ──┤
├─ list ───────── rows, virtualized, ~44px each ─────────┤
└─ pager ──────── "1–50 of 1,284" · prev/next ───────────┘
```

- **`{spacing.row-y}` / `{spacing.row-x}`** are the whole density story. A work row is `{components.work-row.minHeight}` — tight enough that a 1080p laptop shows ~18 rows without scrolling, tall enough for a 40px thumbnail and a comfortable click target.
- **`{spacing.section-gap}`** between the alarm zone, the filter bar, and the list. Nowhere else. Cards-with-margins are what turned three screens into infinite scroll.
- **Page padding** `{spacing.page-pad}` mobile / `{spacing.page-pad-lg}` desktop, matching the current `p-4 lg:p-8`.
- **Breakpoints.** Below `lg`, the row degrades to a two-line stacked block (primary line + meta line) and non-essential columns drop. The back office is desktop-first by intent — see `[ASSUMPTION]` in EXPERIENCE.md Foundation.

## Elevation & Depth

Flat. The back office uses **borders and tonal grounds, never shadows**, for structure. The only elevated surfaces in the system are the two that genuinely float above the page: `{components.detail-drawer}` and the existing confirm `dialog`.

This is a deliberate break from the marketplace, where cards do carry shadow. Shadow at row density produces visual noise and costs paint performance on long lists.

Layering, lightest to deepest: `{colors.canvas}` → `{colors.surface}` (the list slab) → `{colors.surface-sunken}` (row hover, sticky filter bar) → `{colors.surface-inset}` (code/caption blocks inside the drawer).

## Shapes

- `{rounded.sm}` — status pills and thumbnails. Small radius reads as "data".
- `{rounded.DEFAULT}` — buttons, inputs.
- `{rounded.md}` — banners and the list slab's outer corners.
- **Rows have no radius.** They are divided by `1px solid {colors.border}`, not separated by gaps. This is the single highest-leverage change from the current design.
- `{rounded.full}` — reserved for count chips on tabs and the platform health dot.

## Components

### work-row
The atom of the whole system. Anatomy, left to right:

`[selection checkbox] [status pill] [thumb strip] [primary identifier] [secondary columns…] [relative age] [inline action] [⋯ overflow]`

- Height `{components.work-row.minHeight}`, hover `{components.work-row.hoverBg}`, selected `{components.work-row.selectedBg}` plus a 2px `{colors.accent}` left edge.
- Exactly **one** primary inline action per row (the thing done 80% of the time — *Publish anyway*, *Reprocess*, *I've removed it*). Everything else lives in the `⋯` menu, using the existing `dropdown-menu`.
- The whole row is a click target that opens `{components.detail-drawer}`; actions inside it `stopPropagation`.

### status-pill
`{components.status-pill}`, min-width fixed so pills form a clean column. Text is the raw lifecycle value, lowercase, underscores as spaces — matching today's `status.replace('_', ' ')`. A dry-run social post shows **two** pills: `posted` plus a `dry run` pill in `{colors.status-warn-bg}`. Never one merged pill; see Do's and Don'ts.

### filter-bar
`{components.filter-bar}`, sticky. Left: `count-tab` group, one tab per lifecycle state with a live count chip. Right: a search `input` and, where relevant, a date range. All state lives in the URL query string so a view is linkable and survives a refresh.

### count-tab
`{components.count-tab}`. The count is not decoration — it is the primary signal that work exists. A zero count renders the tab dimmed, never hidden; a tab that disappears at zero teaches operators to stop looking for it.

### thumb-strip
`{components.thumb-strip}` — up to five `{spacing.thumb}` thumbnails inline with a `+N` chip for the rest, lazily loaded. Full photo grids at `{spacing.thumb-expanded}` render **only in the drawer**. The Moderation screen currently paints every original photo of every listing across four sections; that is the entire reason it feels heavy.

### alarm-banner
`{components.alarm-banner}`. Full-bleed, above the filter bar, present only when its count is non-zero, and **never paginated or collapsed**. One banner per distinct failure — never merged.

### detail-drawer
`{components.detail-drawer}`, right-anchored overlay. Holds everything the row omits: full captions per platform, the complete photo manifest with per-photo verdicts and Restore buttons, the raw landlord message, failure reasons, and the full action set. Closes on `Esc`; `j`/`k` move to the next row with the drawer open.

## Do's and Don'ts

**Do**

- Put the count in the tab, the meaning in the pill, and the detail in the drawer.
- Keep every alarm banner unbounded and unpaginated — an operator must never have to page forward to discover a live problem.
- Render `dry run`, `needs manual takedown`, and `never checked` as their own visible states, always.
- Use tabular numerals on every stacked number.
- Let the URL hold all filter/tab/page state.

**Don't**

- **Don't paint a row's full background by status.** Long lists become unreadable and colour stops meaning anything.
- **Don't merge two failures into one banner.** "4 never checked" and "3 stuck in queue" are different bugs with different fixes; the code comments in [moderation/page.tsx:57](app/(dashboard)/back-office/moderation/page.tsx:57) say so explicitly, and the design must honour it.
- **Don't let a status pill imply an action succeeded when it didn't.** A `pulled` post that is still live on Instagram must never look like a completed one.
- **Don't render full captions or full photo grids in a list row.** Ever.
- **Don't hide a state behind "recent".** "Recently passed — 15" is a viewport limit masquerading as a category.
- **Don't introduce shadow on rows**, alternating stripes, or hover-only information.
