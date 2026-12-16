---
name: Easy Rent Navigation Experience
description: Information architecture and wayfinding behavior across the public marketplace, landlord dashboard and back office.
status: final
project: stay-rental-supabase
updated: 2026-12-15
design_spine: DESIGN.md
sources:
  - APP_OVERVIEW.md
  - _bmad-output/planning-artifacts/ux-designs/ux-stay-rental-supabase-2026-08-29/ (back office, inherited by reference)
  - _bmad-output/planning-artifacts/ux-designs/ux-broker-pivot-2026-09-12/ (dashboard broker surfaces, inherited by reference)
---

# Easy Rent Navigation — Experience Spine

## Foundation

Responsive web, **mobile-first**: the primary visitor is a renter on a phone who taps an Easy Rent link shared on Facebook or WhatsApp. The page opens inside that app's built-in browser, often with no address bar and with a Back button that leaves the site. The stack is Next.js App Router with Tailwind 4 and the shadcn-style primitives in `components/ui/`. `DESIGN.md` owns how navigation looks; this file owns how it works.

**The problem this solves (2026-12-15):** on pages like `/rentals` a visitor sees no back affordance, no breadcrumb and no "you are here". The cause is the header lighting an item only on an exact URL match, so `/rentals`, `/rentals/<area>` and `/listings/<id>` light nothing, and `/rentals` has no breadcrumb.

**The rule that governs everything below:** every page answers two questions without scrolling: *where am I?* and *how do I get out?*

## Information Architecture

Every page has exactly one **parent**. The parent defines the breadcrumb, the fallback for the back arrow, and which header section is lit.

### Public marketplace

| Page | Parent | Header section lit | Breadcrumb |
|---|---|---|---|
| `/` | — | Home | none |
| `/listings` | `/` | Browse Listings | Home › Browse Listings |
| `/listings/<id>` | the listing's area page if it has one, else `/listings` | Browse Listings | Home › Areas › Nugegoda › *2BR house…* — or Home › Browse Listings › *title* |
| `/rentals` | `/` | Areas | Home › Areas |
| `/rentals/<area>` | `/rentals` | Areas | Home › Areas › Nugegoda |
| `/list-your-property` | `/` | List Property | Home › List Property |
| `/how-to-use` | `/` | How to Use | Home › How to Use |
| `/<slug>` (publisher profile) | `/` | none | Home › *publisher name* |
| `/safety`, `/request`, `/privacy-policy`, `/terms-of-service` | `/` | none | Home › *page title* |

The header gains **Areas** (`/rentals`) as a top-level item, between Browse Listings and List Property. **Search** sits in the header on every page.

`[ASSUMPTION]` A listing's breadcrumb goes through its area, rather than through Browse Listings, when its city has a live area page. This matches the breadcrumb already sent to Google in the listing's structured data. Validate it with breadcrumb-click data.

`[ASSUMPTION]` City area pages sit directly under Areas, not under their district (Home › Areas › Nugegoda, not Home › Areas › Colombo › Nugegoda). Three levels is the most a phone line holds comfortably.

→ Composition reference: [mockups/key-mobile-listing.html](mockups/key-mobile-listing.html) (mobile, arrived from WhatsApp; menu open on an area page) and [mockups/key-desktop-area.html](mockups/key-desktop-area.html) (desktop area page). The spine wins on conflict.

### Landlord dashboard (`/dashboard/**`)

Keeps its own menu (Overview, Listings, Analytics, Business Account, Saved Alerts, Connected apps, Settings, Security). The sidebar is lit by section prefix, the same rule as the header. Pages more than one level deep get the back bar and breadcrumb:

| Page | Parent | Breadcrumb |
|---|---|---|
| `/dashboard/listings/new` | `/dashboard/listings` | Listings › New listing |
| `/dashboard/listings/<id>` | `/dashboard/listings` | Listings › *title* |
| `/dashboard/listings/<id>/edit` | `/dashboard/listings/<id>` | Listings › *title* › Edit |
| `/dashboard/listings/<id>/social` | `/dashboard/listings/<id>` | Listings › *title* › Social |

### Back office (`/back-office/**`)

Keeps its own menu, per the 2026-08-29 back-office spine. Detail pages get the same pattern, for example Imports › #482, Business accounts › *name* › Add member, and Social › Post #123.

## Voice and Tone

| Do | Don't |
|---|---|
| Back-bar title is the page's own noun: "Nugegoda", "All areas", "Edit listing" | "Back", "Go back", "Previous page" |
| Breadcrumb names match the header item: "Areas", not "Rentals by Area in Sri Lanka" | A breadcrumb that renames the section |
| Listing crumb is its title, truncated: "2BR house in Nugegoda…" | The listing's internal id |
| Search placeholder is a real example: "Nugegoda, Kandy, Colombo 5…" | "Search…" |

Labels stay in English for now, and every component must survive a Sinhala or Tamil label 1.5–2× longer (2026-12-15).

## Component Patterns

Visual specs are in `DESIGN.md` › Components.

| Component | Where | Behavioral rules |
|---|---|---|
| **Header** | Every public page | Lights the item whose section contains the current page (a prefix match from the IA table), never only an exact URL. At most one item is lit; Home is lit only on `/`. |
| **Header search** | Every public page | Desktop: a field with the accessible name "Search rentals" that submits to `/listings?q=`; its placeholder is never its only label. Mobile: a search icon button named "Search rentals" that opens the search screen with the field focused. Never takes the renter to the homepage first. |
| **Back bar** | Mobile, every page except `/` | Sits directly under the header. Contains a 44px back arrow, the page's own title (one line, truncated, plain text and never a heading, since the page's `<h1>` is the only top-level heading) and an optional count ("16 rentals"). The arrow uses **smart back** (see Interaction Primitives). |
| **Breadcrumb** | Desktop on every page below `/`; mobile under the back bar on pages two or more levels deep | Ancestors are links; the current crumb is plain text with `aria-current="page"`. On mobile it's one line that scrolls sideways, scrolled to the end. It's also emitted as `BreadcrumbList` structured data, generated from the same parent map so the two never disagree. |
| **Mobile menu** | Mobile | Same items and the same lit-section rule as the desktop header. The toggle reads "Open menu" or "Close menu" and carries `aria-expanded` and `aria-controls`. Closes when a link is tapped, on route change, and on Escape; Escape returns focus to the toggle. |
| **Dashboard and back-office menus** | `/dashboard/**`, `/back-office/**` | Unchanged components. The only change is lit-by-section. Deeper pages add the back bar and breadcrumb. |

## State Patterns

| State | Treatment |
|---|---|
| Arrived from outside (WhatsApp, Facebook, Google, a typed URL) | No Easy Rent history in this tab. The back arrow goes to the **parent**, never off-site. |
| Arrived from another Easy Rent page | The back arrow returns to that exact page, with its filters, search text and scroll position. |
| Area page no longer exists (it dropped below the listing minimum) | The listing's parent falls back to `/listings`, so the breadcrumb never links to a 404. |
| Hero pages before scrolling | The transparent header is kept. The back bar is not shown on `/`, and on the other hero pages it appears with the solid header once the page scrolls. `[ASSUMPTION]` |
| Signed-in landlord browsing the public site | Same public navigation. The dashboard is reached from the user menu. |
| Loading (route change) | The header, back bar and breadcrumb render from the URL alone and appear immediately. Only the page title in the back bar waits for data when it's a listing title, showing a short placeholder bar until then. |

## Interaction Primitives

**Smart back (decided 2026-12-15).**

1. Easy Rent remembers, for this browser tab only, the in-site pages visited, including query strings.
2. Tapping the back arrow:
   - if there is a previous Easy Rent page in this tab, it goes **back** to it (same effect as the browser's Back button, so filters and scroll are restored);
   - otherwise it goes **up** to the page's parent from the IA table.
3. If the tab's history can't be read (some in-app browsers block storage), the arrow behaves as "up", and its accessible name says so.
4. The arrow never takes the visitor off easyrent.lk. The phone's own Back button keeps its normal behavior; we don't intercept it.

Other primitives:

- Breadcrumb links and header items are ordinary links: long-press, open in new tab and copy link all work.
- `Esc` closes the mobile menu and the mobile search screen.
- Each link's tap area is at least 44px, even when its text is smaller.

## Accessibility Floor

- The header nav and dashboard menu are `<nav>` landmarks with distinct labels ("Main", "Dashboard", "Back office"). The breadcrumb is `<nav aria-label="Breadcrumb">` with an ordered list.
- The lit header item carries `aria-current="page"` on its exact page and `aria-current="true"` on deeper pages in its section.
- The back arrow's accessible name is "Back to *parent title*" when it will go up, and "Back" when it will go back.
- Focus is visible on every navigation element and is never hidden under the sticky header or back bar: the page sets `scroll-padding-top` to their combined height.
- When the **path** changes, focus moves to the page's `<h1>`. A change to the query string alone (filters, sorting) never moves focus.
- Nothing in the navigation relies on color alone: the lit item has its fill and its `aria-current`, and the current crumb has weight 500 as well as color.

## Responsive & Platform

| Width | Header | Back bar | Breadcrumb |
|---|---|---|---|
| < 768px | Logo, search icon, sign-in or avatar, ☰ | Shown on every page except `/` | Under the back bar, from two levels deep |
| ≥ 768px | Logo, five items, search field, sign-in or avatar | Not shown (the breadcrumb does its job) | Above the page title, on every page below `/` |

`[ASSUMPTION]` Five header items plus search fit at 768px. If they don't, How to Use moves into the ☰ menu below 1024px.

When the viewport is under 500px tall (landscape, or 200% zoom) the back bar stops sticking and scrolls with the page, so the sticky stack never covers more than a quarter of the screen.

In-app browsers (Facebook, Instagram, WhatsApp) are the primary platform, not an edge case. Test the back bar in all three before shipping.

## Key Flows

> These journeys are hypotheses (2026-12-15). No real session has been observed yet; Microsoft Clarity recordings are how they get validated.

### Nimali opens a listing from WhatsApp

Nimali, a nurse in Maharagama, gets a WhatsApp message from her sister at night: a link to a 2-bedroom house in Nugegoda.

1. She taps it. The listing opens in WhatsApp's built-in browser, so Easy Rent has no history in this tab.
2. Under the header she sees **← 2BR house in Nugegoda** and, below it, *Home › Areas › Nugegoda*. She knows she's on a rental site and where this house sits.
3. The house is above her budget. She taps **←**. Because she came from outside, it goes **up**, not out: she lands on **Nugegoda**, with 16 rentals and the area's typical rents.
4. She filters for 2 bedrooms and opens another listing.
5. **Climax:** she taps **←** again and returns to the filtered Nugegoda results exactly where she left them, not the top of the page and not WhatsApp. She opens a third listing and taps WhatsApp to contact the owner.

### Kasun searches from Google

Kasun searches "annex for rent Maharagama" on his phone and lands on `/rentals/maharagama`.

1. The header shows **Areas** lit. The back bar says **← Maharagama**.
2. Nothing suits him. He taps the search icon, types "Pannipitiya" and gets results straight away, without passing through the homepage.
3. **Climax:** he taps **←** and is back on Maharagama, so the search was a side trip, not a dead end.

### Ruwan edits a listing (landlord)

Ruwan, a broker, opens `/dashboard/listings/312/edit` from a link in his WhatsApp report.

1. The dashboard menu has **Listings** lit. The breadcrumb reads *Listings › 3BR house in Dehiwala › Edit*.
2. **Climax:** he saves and taps **←**. With no history in this tab, it goes up to the listing, not to an empty dashboard.

## Measurement

Tracking these patterns is part of the spec (decided 2026-12-15).

- **GA4 events via GTM:** `breadcrumb_click` (depth, target), `back_bar_click` (mode: `back` or `up`), `header_search` (from page), `header_nav_click` (item). Staff are excluded, as for existing events.
- **Microsoft Clarity:** session recordings and heatmaps, to see where people hesitate, rage-tap or bounce.
  - Phone numbers and contact details are **masked** in recordings.
  - Staff (ops, admin, impersonation) are excluded, as for GTM.
  - Clarity is disclosed in the Privacy Policy **before** it goes live.
- **The signals that say navigation works:** fewer sessions that end on their first page after arriving from a shared link, and more `back_bar_click` with mode `up` followed by a second `listing_view`.

## Open Questions

- Should the Areas page group city pages under their district once one district has many of them?
- Does the back bar need a page-specific action on the right (for example "Share" on a listing)? Not decided; it's left empty for now.
