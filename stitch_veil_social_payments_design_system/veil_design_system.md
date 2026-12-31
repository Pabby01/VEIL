---
name: "VEIL — Privacy-First Social Payments"
description: "Unified dual-theme design system combining Obsidian Vault (dark mode) and Kinetic Daylight (light mode) with AnomaPay brand colors and geometric Outfit + DM Sans typography."
---

## Overview

VEIL is a privacy-focused social payments application for mobile (iOS/Android) and responsive web. Built on Anoma's privacy technology, it lets friends, students, young professionals, and communities split bills, pool contributions, and send private payments without exposing financial history or requiring blockchain literacy.

The visual direction pairs **Obsidian Vault** as the signature dark mode (deep obsidian surfaces, crisp 1px hairlines, and an inverted warm-stone hero balance card) with **Kinetic Daylight** as the companion light mode (warm blush alabaster canvas, elevated pure-white cards, and a bold obsidian hero balance card). Across both themes, **Outfit** and **DM Sans** deliver friendly, high-legibility financial clarity, supported by tactile controls and purposeful 3D privacy objects.

## Colors

VEIL's palette is anchored in the official AnomaPay brand kit—**Anoma Crimson**, **Anoma Acid Lime**, **Obsidian**, and **Warm Blush Stone**—expanded into contrast-compliant semantic roles for both dark and light themes.

- **Brand Accents:** `anoma-crimson` (`#F51C2B`) and `anoma-lime` (`#C4FC50`) are preserved verbatim for brand identity, privacy rings, 3D lighting, and status highlights.
- **Interactive Primary:** Uses `#C0001A` with crisp `#FFFFFF` text to guarantee WCAG AA contrast (6.2:1) on filled primary action buttons across both themes.
- **Inverted Hero Balance Card:** In dark mode (`dark-hero-card`), the primary wallet card uses Warm Blush Stone (`#F5ECEC`) with Obsidian ink (`#131313`); in light mode (`light-hero-card`), it flips to Obsidian (`#131313`) with Pure White (`#FFFFFF`) text.
- **Privacy & Confirmation Status:** `secondary` in dark mode (`#C4FC50`) and `secondary-container` in light mode (`#C4FC50` with `#141F00` text) signal shielded sessions and confirmed settlements. Never use status colors decoratively.

```yaml
colors:
  anoma-crimson: "#F51C2B"
  anoma-lime: "#C4FC50"
  anoma-obsidian: "#131313"
  anoma-stone: "#F5ECEC"
  anoma-grey: "#999999"
  anoma-white: "#FFFFFF"
  light:
    surface: "#F5ECEC"
    surface-container-low: "#FAF5F5"
    surface-container: "#FFFFFF"
    surface-container-high: "#EAE0E0"
    on-surface: "#131313"
    on-surface-variant: "#5F5E5E"
    outline: "#929090"
    outline-variant: "#E4D8D8"
    primary: "#C0001A"
    on-primary: "#FFFFFF"
    primary-container: "#FFDAD6"
    on-primary-container: "#410003"
    hero-card: "#131313"
    on-hero-card: "#FFFFFF"
    secondary: "#4A6700"
    on-secondary: "#FFFFFF"
    secondary-container: "#C4FC50"
    on-secondary-container: "#141F00"
    error: "#BA1A1A"
    on-error: "#FFFFFF"
  dark:
    surface: "#131313"
    surface-container-low: "#1C1B1B"
    surface-container: "#252323"
    surface-container-high: "#313030"
    on-surface: "#FFFFFF"
    on-surface-variant: "#ADABAA"
    outline: "#787776"
    outline-variant: "#2E2B2B"
    primary: "#C0001A"
    on-primary: "#FFFFFF"
    primary-container: "#2E1416"
    on-primary-container: "#FFB3AD"
    hero-card: "#F5ECEC"
    on-hero-card: "#131313"
    secondary: "#C4FC50"
    on-secondary: "#141F00"
    secondary-container: "#1F2913"
    on-secondary-container: "#C4FC50"
    error: "#FFB4AB"
    on-error: "#690005"
```

## Typography

VEIL uses the **Kinetic Daylight** typographic pairing across both themes: **Outfit** for display balances, screen titles, and section headings, paired with **DM Sans** for body copy, labels, and lists. **JetBrains Mono** is reserved strictly for short invite codes, asset tickers, and verification hashes when disclosed.

All financial figures, balances, progress percentages, and timestamps must apply `tabular-nums` so numbers align cleanly across lists and cards.

```yaml
typography:
  display-lg:
    fontFamily: "Outfit"
    fontSize: 44px
    fontWeight: 700
    lineHeight: 48px
    letterSpacing: -0.75px
  display-lg-mobile:
    fontFamily: "Outfit"
    fontSize: 32px
    fontWeight: 700
    lineHeight: 36px
    letterSpacing: -0.5px
  headline-lg:
    fontFamily: "Outfit"
    fontSize: 34px
    fontWeight: 700
    lineHeight: 40px
    letterSpacing: -0.5px
  headline-lg-mobile:
    fontFamily: "Outfit"
    fontSize: 28px
    fontWeight: 700
    lineHeight: 34px
    letterSpacing: -0.35px
  headline-md:
    fontFamily: "Outfit"
    fontSize: 22px
    fontWeight: 600
    lineHeight: 28px
    letterSpacing: -0.2px
  title-lg:
    fontFamily: "Outfit"
    fontSize: 18px
    fontWeight: 600
    lineHeight: 24px
    letterSpacing: -0.1px
  title-md:
    fontFamily: "DM Sans"
    fontSize: 16px
    fontWeight: 600
    lineHeight: 22px
    letterSpacing: 0px
  body-lg:
    fontFamily: "DM Sans"
    fontSize: 15px
    fontWeight: 400
    lineHeight: 22px
    letterSpacing: 0px
  body-md:
    fontFamily: "DM Sans"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 20px
    letterSpacing: 0px
  body-sm:
    fontFamily: "DM Sans"
    fontSize: 12px
    fontWeight: 400
    lineHeight: 16px
    letterSpacing: 0.1px
  label-lg:
    fontFamily: "DM Sans"
    fontSize: 14px
    fontWeight: 600
    lineHeight: 18px
    letterSpacing: 0.1px
  label-md:
    fontFamily: "DM Sans"
    fontSize: 12px
    fontWeight: 600
    lineHeight: 16px
    letterSpacing: 0.2px
  label-sm:
    fontFamily: "DM Sans"
    fontSize: 12px
    fontWeight: 600
    lineHeight: 14px
    letterSpacing: 0.3px
  mono-sm:
    fontFamily: "JetBrains Mono"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 16px
    letterSpacing: 0.2px
```

## Layout & Spacing

The layout follows **Obsidian Vault's** structured rhythm: a fluid single-column grid on mobile (`390px`, `20px` horizontal page padding) and a `1280px` desktop shell with a fixed `240px` left navigation rail and `12-column` fluid main workspace. A strict `4px` base unit (`8px` primary rhythm) governs all spacing.

- **Mobile Navigation:** Floating pill bottom dock (`rounded-full`) with 4 primary destinations (`Home`, `Groups`, `Requests`, `Activity`) flanking a centered crimson quick-pay action orb.
- **Desktop Navigation:** Persistent left rail with the VEIL brand mark, primary destinations, theme toggle, and user profile anchor.
- **Progressive Disclosure:** Surface only essential amounts, member avatars, and primary actions on cards; reveal fee breakdowns, privacy proofs, and individual split math inside detail sheets or secondary steps.

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 12px
  gutter-lg: 16px
  gutter-xl: 20px
  gutter-2xl: 24px
  section: 32px
  page-margin: 20px
```

## Elevation & Depth

Depth adapts deliberately between themes:

- **Dark Mode (Obsidian Vault):** Relies on tonal surface stepping (`#131313` → `#1C1B1B` → `#252323`) and crisp `1px` `dark-outline-variant` (`#2E2B2B`) hairlines rather than heavy drop shadows. Only the floating bottom dock and inverted warm-stone hero card carry a deep ambient shadow.
- **Light Mode (Kinetic Daylight):** Uses soft, low-opacity daylight shadows (`0 8px 24px -8px rgba(19, 19, 19, 0.08)`) to lift pure-white cards off the warm blush canvas, with the obsidian hero card anchored by a deeper ambient shadow.
- **3D Visual Language:** Sculpted matte obsidian and crimson-glass 3D privacy objects (shields, rings, vaults) sit cleanly inside framed containers on hero cards and onboarding screens—never as cluttered background noise.

## Shapes

Generous, tactile corner radii soften financial interactions without losing Swiss precision. Nested elements step their radius down proportionally (`inner ≈ outer - padding`).

```yaml
rounded:
  sm: 6px
  DEFAULT: 12px
  md: 16px
  lg: 20px
  xl: 24px
  full: 9999px
```

## Motion & Micro-interaction

Motion is crisp, tactile, and brief so it never slows down financial tasks. Interactive elements animate `transform`, `opacity`, and `color` only, and respect `prefers-reduced-motion`.

```yaml
motion:
  state-change:
    duration: 120ms
    delay: 0ms
    timingFunction: ease-out
  surface-enter:
    duration: 240ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
  surface-exit:
    duration: 160ms
    delay: 0ms
    timingFunction: cubic-bezier(0.3, 0, 1, 1)
  progress-fill:
    duration: 380ms
    delay: 50ms
    timingFunction: cubic-bezier(0.2, 0.8, 0.2, 1)
```

## Voice & Content Strategy

- **Tone:** Calm, clear, and social. Speak in plain human terms ("Private mode active", "Split with 4 friends", "Confirmed")—never crypto jargon ("zk-SNARK", "mempool", "gas").
- **Capitalisation:** Sentence case for headings, labels, and toast messages; concise verb-first labels on buttons (`Send Payment`, `Create Group`, `Pay $42.50`).
- **Transaction Honesty:** Always distinguish `Submitted`, `Pending`, and `Confirmed` states clearly. Never imply a payment has succeeded before confirmation.
- **Formatting:** Always pair amounts with currency symbols (`$4,820.50`, `+$64.00`) and use `tabular-nums`.

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Badge** → `@components/badge.html` — `badge-numeric`, `badge-dot`
- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html` — `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **Input Field** → `@components/input-field.html` — `input-field-text`, `input-field-icon`
- **Modal** → `@components/modal.html` — `modal-standard`, `modal-alert`, `modal-drawer`
