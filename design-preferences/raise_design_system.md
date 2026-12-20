---
name: "RAISE Design System"
description: "A crisp, evidence-first academic research workspace design system built on Deep Navy, Royal Blue, Soft Violet, and slate neutrals."
---

## Overview

RAISE (Retrieval-Augmented Intelligent Research Exploration) is an academic research intelligence workspace designed for students, researchers, professors, and academicians. The visual language balances **Minimalism** and **Corporate / Modern** precision: generous whitespace, crisp 1px borders, pure white cards over a cool slate canvas (`#F8FAFC`), and disciplined typographic hierarchy using **Inter** and **Spline Sans Mono**.

The interface feels like an authoritative scholarly instrument—never a generic chatbot. AI-generated explanations are always visually anchored to retrieved evidence, page citations, and source metadata.

## Colors

The palette anchors on **Deep Navy Blue** (`#172554`) for primary authority, **Royal Blue** (`#3B82F6`) for interactive focus and scholarly links, and **Soft Violet** (`#8B5CF6`) reserved exclusively for AI synthesis, RAG retrieval indicators, and insight highlights.

- **Primary (`#172554`):** Primary actions, active navigation states, and brand anchors.
- **Royal Blue (`#3B82F6`) & Secondary (`#005AC2`):** Interactive accents, focus rings, and accessible secondary action fills.
- **Soft Violet (`#8B5CF6`):** AI assistant indicators, RAG evidence highlights, and synthesis badges.
- **Surface (`#F8FAFC`) & Card (`#FFFFFF`):** Cool off-white workspace canvas with pure white elevated cards and `#E2E8F0` hairline borders.
- **Text (`#0F172A` & `#64748B`):** High-contrast Dark Slate for primary reading and Slate Gray for metadata, citations, and secondary labels.
- **Success (`#16A34A`):** Open-access indicators, verified citations, and positive research metrics.

```yaml
colors:
  deep-navy: "#172554"
  royal-blue: "#3B82F6"
  soft-violet: "#8B5CF6"
  background-canvas: "#F8FAFC"
  card-white: "#FFFFFF"
  text-slate: "#0F172A"
  text-gray: "#64748B"
  success: "#12853D"
  success-container: "#DCFCE7"
  on-success-container: "#14532D"
  warning: "#AE5F05"
  warning-container: "#FEF3C7"
  on-warning-container: "#78350F"
  error: "#BA1A1A"
  error-container: "#FFDAD6"
  on-error-container: "#410002"
  primary: "#172554"
  on-primary: "#FFFFFF"
  primary-container: "#EFF0FF"
  on-primary-container: "#172554"
  secondary: "#2563EB"
  on-secondary: "#FFFFFF"
  secondary-container: "#DBEAFE"
  on-secondary-container: "#1E3A8A"
  tertiary: "#6D28D9"
  on-tertiary: "#FFFFFF"
  tertiary-container: "#EDE9FE"
  on-tertiary-container: "#4C1D95"
  vibrant-cyan: "#0891B2"
  cyan-container: "#CFFAFE"
  on-cyan-container: "#164E63"
  vibrant-emerald: "#059669"
  emerald-container: "#D1FAE5"
  on-emerald-container: "#065F46"
  vibrant-amber: "#D97706"
  amber-container: "#FEF3C7"
  on-amber-container: "#78350F"
  vibrant-rose: "#E11D48"
  rose-container: "#FFE4E6"
  on-rose-container: "#881337"
  surface: "#F8FAFC"
  surface-container-lowest: "#FFFFFF"
  surface-container-low: "#F1F5F9"
  surface-container: "#E2E8F0"
  surface-container-high: "#CBD5E1"
  on-surface: "#0F172A"
  on-surface-variant: "#64748B"
  outline: "#CBD5E1"
  outline-variant: "#E2E8F0"
```

## Typography

**Inter** serves as both the headline and body family, delivering crisp legibility across dense academic abstracts, comparison tables, and multi-pane reading views. **Spline Sans Mono** is used for DOIs, citation chips (`[Paper 1, Page 5]`), publication years, and numerical metrics with `tabular-nums`.

```yaml
typography:
  display-lg:
    fontFamily: "Inter"
    fontSize: 44px
    fontWeight: 700
    lineHeight: 52px
    letterSpacing: -0.75px
  display-lg-mobile:
    fontFamily: "Inter"
    fontSize: 32px
    fontWeight: 700
    lineHeight: 40px
    letterSpacing: -0.5px
  headline-lg:
    fontFamily: "Inter"
    fontSize: 28px
    fontWeight: 700
    lineHeight: 36px
    letterSpacing: -0.4px
  headline-md:
    fontFamily: "Inter"
    fontSize: 22px
    fontWeight: 600
    lineHeight: 28px
    letterSpacing: -0.2px
  headline-sm:
    fontFamily: "Inter"
    fontSize: 18px
    fontWeight: 600
    lineHeight: 24px
    letterSpacing: -0.1px
  title-md:
    fontFamily: "Inter"
    fontSize: 16px
    fontWeight: 600
    lineHeight: 22px
  body-lg:
    fontFamily: "Inter"
    fontSize: 16px
    fontWeight: 400
    lineHeight: 24px
  body-md:
    fontFamily: "Inter"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 21px
  body-sm:
    fontFamily: "Inter"
    fontSize: 13px
    fontWeight: 400
    lineHeight: 19px
  label-lg:
    fontFamily: "Inter"
    fontSize: 14px
    fontWeight: 600
    lineHeight: 20px
  label-md:
    fontFamily: "Inter"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 16px
  label-sm:
    fontFamily: "Inter"
    fontSize: 11px
    fontWeight: 500
    lineHeight: 14px
    letterSpacing: 0.2px
  mono-sm:
    fontFamily: "Spline Sans Mono"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 16px
```

## Layout & Spacing

Desktop-first application shell with a persistent `256px` (`w-64`) left sidebar, a `64px` (`h-16`) sticky top navigation bar, and a fluid main content workspace bounded by a `1440px` max width. A strict `4px` / `8px` spacing scale maintains alignment across cards, tables, and side-by-side reading panes. On tablet and mobile viewports, multi-column grids collapse to single-column stacks and the sidebar toggles via a top-bar menu button.

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 16px
  gutter-lg: 24px
  gutter-xl: 32px
  section: 48px
  page-margin: 24px
```

## Elevation & Depth

Hierarchy relies on **tonal surface contrast** (`#FFFFFF` cards on `#F8FAFC` canvas) paired with **1px hairline borders** (`#E2E8F0`) and **subtle ambient shadows** (`0 1px 2px rgba(15, 23, 42, 0.04)`). Interactive cards elevate slightly on hover with a subtle border tint toward `#CBD5E1` or `#3B82F6`. Avoid heavy drop shadows, neon glows, or excessive gradients.

## Shapes

Cards and major panels use `12px` (`rounded-md`) to `16px` (`rounded-lg`) corners for a calm, modern SaaS feel. Interactive controls (buttons, inputs, sidebar nav items) use `8px` (`rounded`), while source badges, citation chips, and status pills use `9999px` (`rounded-full`) or `6px` (`rounded-sm`).

```yaml
rounded:
  sm: 6px
  DEFAULT: 8px
  md: 12px
  lg: 16px
  xl: 20px
  full: 9999px
```

## Motion & Micro-interaction

Motion is crisp, purposeful, and understated. Hover states and focus rings respond in `120ms`, while drawers, tabs, and modal transitions settle in `200ms` using an ease-out curve. Avoid decorative looping animations or pulsing dots.

```yaml
motion:
  state-change:
    duration: 120ms
    delay: 0ms
    timingFunction: ease-out
  surface-enter:
    duration: 200ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
  surface-exit:
    duration: 150ms
    delay: 0ms
    timingFunction: cubic-bezier(0.3, 0, 1, 1)
```

## Voice & Content Strategy

- **Tone of voice:** Scholarly, clear, and evidence-grounded—helpful without hype.
- **Capitalisation:** Sentence case for headings, labels, and buttons; Title Case for formal academic paper titles and navigation items.
- **Terminology:** Always use "Papers", "Collections", "AI Research Assistant", and "Evidence" consistently.
- **Button labels:** Action-oriented verb phrases (`Start Exploring`, `Compare Papers`, `Ask AI About This Paper`, `Copy DOI`).
- **Numbers & citations:** Use `tabular-nums` for citation counts, years, and page references (`[Paper 1, Page 5]`).

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Badge** → `@components/badge.html` — `badge-numeric`, `badge-dot`
- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html` — `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **Input Field** → `@components/input-field.html` — `input-field-text`, `input-field-icon`
- **Table** → `@components/table.html` — `table-standard`, `table-interactive`, `table-selectable`
