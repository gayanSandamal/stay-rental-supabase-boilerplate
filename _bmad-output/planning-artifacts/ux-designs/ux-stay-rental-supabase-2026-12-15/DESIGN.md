---
name: Easy Rent Navigation
description: Visual identity for site-wide wayfinding (header, back bar, breadcrumb, menus) across the public marketplace, landlord dashboard and back office.
status: final
project: stay-rental-supabase
updated: 2026-12-15
inherits: Tailwind 4 + shadcn-style primitives in components/ui/, and the existing public header in app/(dashboard)/layout.tsx. No new palette; this file names which existing tokens navigation uses.
colors:
  canvas: '#f7f4ed'
  surface: '#ffffff'
  surface-blur: 'rgba(255,255,255,0.9)'
  border: '#e2e8f0'
  ink: '#0f172a'
  ink-muted: '#475569'
  ink-faint: '#94a3b8'
  accent: '#0f766e'
  accent-strong: '#115e59'
  accent-tint: '#f0fdfa'
  on-accent: '#ffffff'
  on-hero: '#ffffff'
typography:
  nav-item:
    fontSize: 14px
    fontWeight: 500
  back-bar-title:
    fontSize: 15px
    fontWeight: 600
    lineHeight: 1.3
  breadcrumb:
    fontSize: 13px
    fontWeight: 400
  breadcrumb-current:
    fontSize: 13px
    fontWeight: 500
rounded:
  sm: 8px
  md: 12px
  full: 9999px
spacing:
  header-height: 64px
  back-bar-height: 48px
  tap-target-min: 44px
  gutter-mobile: 16px
  gutter-desktop: 32px
components:
  header-item-active:
    background: '{colors.accent-strong}'
    color: '{colors.on-accent}'
    rounded: '{rounded.sm}'
  header-item-idle:
    color: '{colors.ink-muted}'
    hoverBackground: '#f1f5f9'
  mobile-menu-item-active:
    background: '{colors.accent-tint}'
    color: '{colors.accent-strong}'
  back-bar:
    background: '{colors.surface-blur}'
    borderBottom: '{colors.border}'
    height: '{spacing.back-bar-height}'
    title: '{typography.back-bar-title}'
  breadcrumb:
    color: '{colors.ink-muted}'
    separator: '{colors.ink-faint}'
    current: '{colors.ink}'
  header-search:
    background: '#f1f5f9'
    placeholder: '{colors.ink-muted}'
    rounded: '{rounded.full}'
---

# Easy Rent Navigation — Design Spine

## Brand & Style

Navigation is quiet infrastructure. It sits on Easy Rent's warm off-white canvas, uses the teal the logo already carries, and never competes with listing photos. The look stays the same across all three surfaces: a renter, a landlord and an ops user all read "you are here" in the same teal.

## Colors

- `{colors.accent-strong}` (teal-800) is the active-section color, filled behind the current header item. It means "you are in this section" and nothing else. Don't use it for decoration in the nav.
- `{colors.accent-tint}` with `{colors.accent-strong}` text marks the active row in the mobile menu and the dashboard sidebar. It's the same meaning at a lower volume.
- `{colors.ink-muted}` (slate-600) is for idle nav items, breadcrumb ancestors and the search placeholder. It reads at 6.9:1 on the canvas and 7.6:1 on white; the lighter slate-500 failed on the canvas (4.33:1). `{colors.ink}` at weight 500 is for the current breadcrumb crumb.
- `{colors.on-hero}` is used on hero pages (home, How to Use, List Property), where the header is transparent until the page scrolls. That behaviour already exists and is kept.

## Typography

Nav items use `{typography.nav-item}`. The back-bar title uses `{typography.back-bar-title}` and is the most prominent text in the bar, because on a phone it *is* the "you are here". Breadcrumbs are one step smaller (`{typography.breadcrumb}`), so they read as supporting context. Every label must still fit when it becomes a Sinhala or Tamil word, which is often 1.5–2× the width. Let labels truncate with an ellipsis; never shrink the font.

## Layout & Spacing

- The header stays `{spacing.header-height}`. The back bar is `{spacing.back-bar-height}` and sits directly under it on mobile.
- Every tappable navigation element is at least `{spacing.tap-target-min}` tall. That includes breadcrumb crumbs on mobile: the hit area grows, not the text.
- Gutters are `{spacing.gutter-mobile}` on mobile and `{spacing.gutter-desktop}` on desktop, matching existing pages.

## Elevation & Depth

The header and back bar use the existing frosted treatment (switched instantly, with no fade, under `prefers-reduced-motion`) (`{colors.surface-blur}` with a hairline `{colors.border}`) once the page scrolls. No other navigation element floats. The mobile menu drops down in-flow under the header with a single soft shadow.

## Shapes

Header items and menu rows use `{rounded.sm}`. Header search is a pill (`{rounded.full}`). The back arrow is an icon button with a circular hit area.

## Components

- **Header item.** Idle: `{components.header-item-idle}`. Active section: `{components.header-item-active}`. Active is decided by section, not exact URL; see EXPERIENCE.md.
- **Back bar (mobile).** Left: a back arrow (lucide `ArrowLeft`, 20px) in a 44px circle. Then the page title, truncated to one line. Right: an optional quiet count or action (for example "16 rentals"). Background `{components.back-bar.background}`.
- **Breadcrumb.** Ancestors in `{colors.ink-muted}`, `›` separators in `{colors.ink-faint}`, decorative and `aria-hidden`, and the current crumb in `{colors.ink}` at 500. On mobile it's a single line that scrolls sideways, scrolled to the end so the current crumb is always visible.
- **Header search.** A pill button with a search icon. On desktop it can expand into a field; on mobile it opens the search screen.

## Do's and Don'ts

| Do | Don't |
|---|---|
| Light exactly one header item: the current section | Light nothing because the URL is one level deeper |
| Keep the back arrow at 44px or larger | Use a 12px text "‹ back" link as the only way out |
| Truncate long titles with an ellipsis | Wrap the back-bar title onto two lines |
| Use teal only for "you are here" | Use teal for idle links or decoration in the nav |
