# Quiver: complete project documentation

Quiver is a set of original animated icons, each with one motion of its own, handed over as one self-contained React file whose only imports are `react` and `motion/react`. A developer tunes the motion with live dials, then installs the icon with one shadcn command from the `@quiver-svg` registry, which the site serves itself, or copies the file. The production home is **https://quiver-svg.com**. It is not deployed yet.

> **Status: partly out of date.** Ticket #34 (spec #33) replaced the earlier product (built on a third-party icon set) with Quiver's own icon format, starting with one icon, `bell`. Most of this document still describes the earlier product, and its full rewrite is ticket #37. Until then, where this document and the code disagree, the code wins. What is true now:
>
> - **Icons** come from `icons/`: three files per icon, `<name>.svg` (the art, each moving part a `<g data-part>`), `<name>.json` (name, title, tags, aliases, categories, an optional `featured` flag) and `<name>.motion.ts` (the motion, the dials it supports and its own defaults). `scripts/build-icons.mjs` (`npm run icons:build`, before dev, build and test) checks them through `lib/icons/source.ts` and indexes them into `lib/icons/sources.generated.ts`; `lib/catalog` reads that index. There is no third-party catalog, no alias or category JSON and no `featured.ts`.
> - **One motion per icon.** There is no Custom | Normal switch, no presets or layers, and no hand-made/family/fallback tiers (`lib/custom` is gone).
> - **The config** is flat: `{ trigger, loop, speed, intensity, size, strokeWidth, color }` (`IconConfig` in `lib/engine/runtime.tsx`; defaults and ranges in `lib/config`). Triggers: hover, click, in-view, mount, manual (Loop is a boolean, not a trigger).
> - **The URL** carries `trigger`, `loop`, `speed`, `intensity`, `size`, `stroke` and `color`, each left out at the icon's default (`configToSearchParams` / `configFromSearchParams` in `lib/url-state`). There is no `mode` or `layer` param.
> - **The editor** shows one DialKit panel: Replay, Reset to default, Trigger, Speed, Intensity and Loop (when the icon's motion file declares them), Size, Stroke width and Colour.
> - **No third-party icons** (ticket #36). The old icon packages are uninstalled. The site's chrome uses still interface icons (`INTERFACE_ICONS` in `lib/site-icons.ts`, drawn by `components/site/interface-icon.tsx`) and an original sun and moon for the theme toggle (`SITE_ICONS`). The arrow link and the copy button's check are still until the library's arrow-right and check exist. The footer reads "Original icons, drawn and animated by Quiver."

This document covers the whole repository: the product, the design system, the layout of every page, the animation Engine, the registry, testing and operations. It is written for a developer who did not write the code.

---

## Contents

1. [Product](#1-product)
2. [Stack and tooling](#2-stack-and-tooling)
3. [Repository map](#3-repository-map)
4. [Design system](#4-design-system)
5. [Site chrome: root layout, header, footer](#5-site-chrome-root-layout-header-footer)
6. [Page layouts](#6-page-layouts)
7. [Icon data](#7-icon-data)
8. [The animation config and its URL format](#8-the-animation-config-and-its-url-format)
9. [The Engine](#9-the-engine)
10. [Icon motion](#10-icon-motion)
11. [Distribution: the shadcn registry](#11-distribution-the-shadcn-registry)
12. [Hosting and DNS](#12-hosting-and-dns)
13. [Testing](#13-testing)
14. [Scripts, environment and maintenance](#14-scripts-environment-and-maintenance)
15. [Decisions, limitations and open items](#15-decisions-limitations-and-open-items)
16. [Glossary](#16-glossary)

---

## 1. Product

Source: `PRODUCT.md` and the landing direction contract in `.impeccable/surfaces/app-page-tsx.md`.

**Users.** React and Next.js developers who build with shadcn/ui. They are partway through building a product UI, already use a static icon set, and want icons that move well without writing or tuning motion code. Their job is to find the icon, check the motion looks right, install it with one command, and move on.

**Purpose.** To get a developer from "I need an animated bell" to a working component in their codebase in under a minute.

**Positioning.** Every icon gets one motion that means something, designed per icon family. It is not a generic draw-on applied to everything. The output is plain code the developer owns, installed through the standard shadcn CLI, and a tuned config is reproduced exactly from its URL.

**Product principles**

1. The icons are the proof: show them moving in real components rather than describing them.
2. One command to own it: the shortest path from seeing an icon to having its file.
3. Motion with meaning over motion for its own sake, in the product and on the site around it.
4. What you see is what you install: every demo links to the exact config it shows.

**Brand commitments.** The name is Quiver, the domain quiver-svg.com and the registry namespace `@quiver-svg`. The code is closed source: there are no GitHub links or MIT notices, and there is no third-party credit. Icon motion must mean something: one semantic motion per icon, seamless loops, no part-by-part draw-on, no broken strokes and no snap-back. The owner's quality bar is nan.fyi and svg.guide.

**Evidence rules.** The site shows the 2,151 live icons, real generated code and real install commands. It has no testimonials, user counts, customer logos, benchmarks or press, and none may be invented. Pricing (none is planned) and an Open Graph image are undecided.

**The four surfaces and their modes** (from the direction contract):

| Route | Mode | Job |
|---|---|---|
| `/` | Persuade | Show a real icon doing its move, let the visitor turn real dials, and hand over the command |
| `/icons` | Operate | Find any icon by search or category, preview it, open it |
| `/icons/<name>` | Operate | Tune the motion, then copy the file or install command |
| `/docs` | Read | Reference for the generated component |

---

## 2. Stack and tooling

| Package | Version | Role |
|---|---|---|
| `next` | 16.4.6 | App Router, Turbopack. `cacheComponents`, `partialPrefetching` and `experimental.agentFeedback` are on (`next.config.ts`). |
| `react` / `react-dom` | 19.3.0 | |
| `motion` | ^14.14.0 | Animation runtime (`motion/react`). Also the exported file's only dependency. |
| `dialkit` | ^2.2.1 | Control panel in the editor and in the landing hero |
| `prettier` | ^3.10.1 | Formats generated code, in the browser and on the server (lazy-loaded) |
| `sugar-high` | ^2.7.0 | Synchronous syntax highlighting, about 10 kB |
| `tailwindcss` / `@tailwindcss/turbopack` | 4.3.3 | Styling, loaded through a Turbopack CSS rule |
| `typescript` | ^5 | Strict, `@/*` path alias to the repo root |
| `vitest` | ^5.1.2 | Unit tests (jsdom ^31, Testing Library, `@vitejs/plugin-react`) |
| `@playwright/test` | ^1.65.1 | End-to-end tests against a production build and `next dev` |
| `sucrase` | ^3.35.1 | TypeScript to JavaScript for the runtime snapshot and the test compiler |
| `rolldown` | ^1.3.4 | Bundles a shadcn-installed component in one e2e test |
| `eslint` / `eslint-config-next` | ^9 / 16.4.6 | Next core-web-vitals and TypeScript rules |

Node 20 or newer is required.

`AGENTS.md` warns that this Next.js version has breaking changes from older releases. Read `node_modules/next/dist/docs/` before writing Next code. It also enables an agent feedback pass written by `next dev`.

---

## 3. Repository map

```
AGENTS.md                 Agent rules written by `next dev` (Next 16 warning, feedback pass)
PRODUCT.md                Product truth: users, purpose, principles, constraints
README.md                 Still the create-next-app boilerplate
documentation.md          This file
.env.example              NEXT_PUBLIC_SITE_URL
next.config.ts            Next flags, Tailwind loader rule, missing-site-URL warning
playwright.config.ts      Two projects: production build and next dev
vitest.config.mts         jsdom, test/setup.ts, @ alias
eslint.config.mjs         Next presets, ignores .claude, .agents, .taste-skill, public/assets
skills-lock.json          (untracked) agent skill lockfile

app/
  layout.tsx              Root layout: fonts, theme script, hero-entrance script, header, <main>, footer
  globals.css             The design system: tokens, Tailwind theme, shared component classes
  landing.css             Landing-only layout and the hero entrance
  page.tsx                Landing (server): looks up shapes and motion lines, renders client demos
  favicon.ico             Default create-next-app favicon
  icons/
    page.tsx              /icons (server): full catalog, categories, featured
    icon-browser.tsx      Search, categories, featured row, virtualized grid, hover previews
    icons.css             Browser-only hairline grids and tiles
    [name]/
      page.tsx            /icons/<name> (server): static params for every icon, real 404s
      editor.tsx          Editor shell, DialKit wiring, URL hydration, reset
      editor.css          Editor-only: full-width header, DialKit restyled with site tokens
      panel.ts            Config <-> DialKit controls
      playground.tsx      Stage, backgrounds, zoom, real-size strip, Reset and Replay
      icon-list.tsx       Virtualized sidebar (list or grid) and the phone-width dialog
      icon-index.ts       Lazy chunk: every icon's name, tags and aliases
      icon-glyphs.ts      Lazy chunk: every icon's shapes
      code-section.tsx    Installation (CLI | Manual) and Usage
  docs/
    page.tsx              /docs (server): sections, examples generated at build time
    docs.css              Docs-only layout and reading styles
    docs-nav.tsx          "On this page" rail and the sticky chip row (scroll-spy)
    prose.tsx             Reading primitives: P, Code, Note, CodeBlock, RefTable
    registry-install.tsx  Client: shadcn setup and install commands with the live origin
    trigger-demos.tsx     Client: one live bell per trigger
  dev/custom-preview/     Dev-only taste check page (404 in production)
  r/
    [item]/route.ts       GET /r/<icon>.json[?params]: one registry item, generated per request
    registry.json/route.ts  GET /r/registry.json: the index, prerendered

components/
  site/                   Shared chrome and atoms: SiteHeader, NavLinks, ThemeToggle, SiteFooter,
                          FooterHeight, BrandLink, LogoMark, ArrowLink, CodeBlock, CopyButton,
                          Segmented, StaticIcon
  landing/                HeroEditor, IconWall, Walkthrough, StackShowcase, CloseInstall, PauseButton

lib/
  engine/                 runtime.tsx (shared runtime), animated-icon.tsx (live preview),
                          generate.ts (code generator), runtime-source.generated.ts (snapshot), tests
  config/                 Types re-exported, BASE_CONFIG, TRIGGERS, RANGES, tuningFor, fitConfig, clampToRange
  icons/                  source.ts (reads and checks an icon's three files), geometry.ts, outline.ts,
                          sources.generated.ts (index of icons/)
  url-state/              Config <-> query string, editorHref, useUrlState
  catalog/                Icon catalog read from icons/ (featured = the metadata flag)
  icon-search/            Ranked name/alias/tag search (client-safe)
  virtual/                useVirtualGrid
  registry/               Install-command builders, registry items, useSiteUrl, usePackageManager
  docs/                   /docs content, generated from the Engine
  landing/                Landing demo configs (hero, wall, walkthrough, stack)
  code/                   sugar-high wrapper
  site.ts, site-url.ts    Site name, URL, nav links; NEXT_PUBLIC_SITE_URL resolution
  site-icons.ts           Shapes and configs for the site's own animated icons
  stored-preference.ts    localStorage-backed visitor preferences
  theme.ts                Theme get/set/subscribe and the pre-paint script

scripts/                  generate-runtime-source.mjs, build-icons.mjs
icons/                    Icon sources: <name>.svg, <name>.json, <name>.motion.ts
docs/motion-brief.md      The rules every icon motion follows
test/                     Vitest setup, compileComponent, typecheck, outline, theme contrast test
e2e/                      Playwright specs
public/                   Only create-next-app leftovers (file, globe, next, vercel, window SVGs)

.impeccable/              Design process artefacts
  surfaces/app-page-tsx.md  The site's direction contract (tracked)
  mocks/decision/*.html     Three rejected direction sketches: night-panel, signal-code, pictogram-program (tracked)
  sketch-shots/             Screenshots of those sketches (tracked)
  review/                   Design and motion review screenshots per page, theme and width (ignored)
```

---

## 4. Design system

### 4.1 Direction

The site was redesigned in late November 2026 (commits `b8c6b18` to `b19bf5d`). The direction contract (`.impeccable/surfaces/app-page-tsx.md`) defines one world for the whole site. Each page uses it at its own register: the landing persuades, the docs read and the tools operate.

> **Thesis:** Quiver is the icon that means it. The page is a quiet, exact product-marketing sheet (Linear/Stripe spacing) where the only things that move are real upstream icons doing their one designed motion.

It rejects the category default: a gradient hero over a grid of same-size feature cards and a "presets" pitch. The landing hero is the working mini-editor, not a picture of one. Three other directions were sketched and not chosen: a night-flight instrument panel, a "signal code" look and a pictogram programme. They are kept as HTML in `.impeccable/mocks/decision/`.

**The visual rules in one place:**

- **Colour.** A cool, almost colourless ink scale (hue 265, chroma at most 0.006) and one accent, a vermilion (the "fletching red"). The accent is for the primary button, the focus ring, the nav indicator, selected marks and at most one word of emphasis per section. It never fills a large area and is never a gradient.
- **Lines over boxes.** 1 px hairlines (ink at 8–10%) carry the structure. Grids are drawn with hairlines, not as cards with shadows.
- **Depth.** Cards get a hairline plus an inset top highlight in dark, or a 1 px soft drop in light. The one strong shadow (`--elev-pop`) belongs to the hero's product frame.
- **Type.** Geist for everything and Geist Mono for code, commands and numbers in data. Instrument Serif italic is the only accent voice: at most one phrase per display heading, never body text, never UI.
- **Motion.** Icons move only through the Engine. The site chrome only fades and changes colour, in 150 ms with ease-out-quint. The landing has one authored entrance.

### 4.2 Where styles live

| File | Scope | Contents |
|---|---|---|
| `app/globals.css` | Every page | Tokens for both themes, stage backgrounds, the Tailwind `@theme` mapping, the type scale, layout tokens, `page-wrap` and `scrollbar-none` utilities, base styles, DialKit header offsets below `lg`, the shared component classes, DialKit versions hidden, DialKit focus ring |
| `app/landing.css` | `/` only (imported by `app/page.tsx`) | Hero, product frame, hero entrance, icon wall, walkthrough, layers showcase, close |
| `app/icons/icons.css` | `/icons` only | Hairline grid frame and cells, tiles, category list |
| `app/icons/[name]/editor.css` | Editor only (imported by `editor.tsx`) | Edge-to-edge header on desktop, DialKit variables mapped onto site tokens, DialKit control restyling |
| `app/docs/docs.css` | `/docs` only | Grid, heading, prose, notes, code frames, reference tables, trigger demos, try-it card, rail and chip row |

**Scoping rule.** Next keeps a page you leave mounted but hidden, so its CSS stays loaded. Every page stylesheet therefore uses only classes that exist on that page (`.hero`, `.l-*`, `.ib-*`, `.docs-*`, `.editor-*`). A bare element rule or a `body:has(...)` rule would leak onto later pages. The one `body:has(.editor-shell)` rule (in `editor.css`) is deliberate: it only matches while the editor's markup is in the document.

**Never hard-code a colour.** Components use the Tailwind utilities mapped from the tokens (`bg-surface`, `text-ink-2`, `border-line`, `rounded-lg`, `shadow-card`, `text-h1`…) or the shared classes.

### 4.3 Colour tokens

All colours are OKLCH. `<html data-theme="dark|light">` selects the set. `:root` is also the dark set, so dark is what renders before any attribute is read.

| Token | Dark | Light | Use |
|---|---|---|---|
| `--bg` | `oklch(.145 .004 265)` | `oklch(1 0 0)` (white) | Page ground, code frame body, wall and grid tiles |
| `--surface` | `oklch(.175 .005 265)` | `oklch(.985 .002 265)` | Cards, panels, bands, code frame bars |
| `--surface-2` | `oklch(.21 .006 265)` | `oklch(.965 .003 265)` | Raised or hovered controls, inline code |
| `--surface-3` | `oklch(.25 .007 265)` | `oklch(.935 .004 265)` | Pressed and selected controls |
| `--line` | `oklch(.96 .005 265 / .08)` | `oklch(.2 .01 265 / .09)` | Dividers, hairline grids |
| `--line-strong` | `oklch(.96 .005 265 / .14)` | `oklch(.2 .01 265 / .16)` | Control borders |
| `--ink` | `oklch(.97 .003 265)` | `oklch(.18 .006 265)` | Headings, controls, strong text |
| `--ink-2` | `oklch(.83 .006 265)` | `oklch(.33 .008 265)` | Reading text |
| `--muted` | `oklch(.68 .008 265)` | `oklch(.48 .01 265)` | Meta, labels, captions only |
| `--accent` | `oklch(.72 .17 40)` | `oklch(.55 .2 35)` | Primary button, focus ring, indicators, selected marks |
| `--accent-ink` | `oklch(.18 .03 40)` | `oklch(.99 .005 35)` | Text on the accent |
| `--accent-soft` | accent at 12% | accent at 8% | Selection wash, slider fill while dragging |
| `--accent-line` | accent at 45% | accent at 35% | Border of selected chips and tiles |
| `--dot` | ink at 10% | ink at 12% | The dotted stage pattern |
| `--checker-a` / `-b` / `-ink` | surface / surface-2 / ink | white / `oklch(.955…)` / ink | Checkerboard stage |

**Elevation tokens** (mapped to `shadow-card`, `shadow-raised`, `shadow-pop`):

| Token | Dark | Light | Used on |
|---|---|---|---|
| `--elev-card` | inset 1 px top highlight at 4% | `0 1px 2px` at 4% | `.card`, `.field`, `.code-block`, notes, selected segment |
| `--elev-raised` | highlight, `0 1px 2px`, `0 16px 32px -16px` | soft two-layer drop | `.card-link:hover`, the walkthrough panel |
| `--elev-pop` | highlight, `0 2px 4px`, `0 32px 64px -24px` | soft two-layer drop | Hero product frame, DialKit dropdowns, the sidebar tip |

**Syntax colours** (`--code-*`, mapped to sugar-high's `--sh-*` inside `.code-block pre`). Keywords use the accent hue (dark `oklch(.76 .14 40)`), strings a cool blue, class names a violet, properties a teal. Entities use ink, and comments and punctuation use a grey. Identifiers and JSX literals use `--ink-2`.

**Selection and caret.** `::selection` is the accent at 30% with ink text. Inputs and textareas use an accent caret.

### 4.4 Stages

A `.stage` element shows a live icon. It sets `color: var(--stage-ink)`, so the icon's `currentColor` is the stage's ink. `data-bg` picks the ground:

| `data-bg` | Ground | Ink | Where |
|---|---|---|---|
| `light` | Fixed white | Fixed dark ink | Editor playground (for judging contrast, so it ignores the theme) |
| `dark` | Fixed `oklch(.145…)` | Fixed light ink | Editor playground |
| `checker` | 16 px conic checkerboard in theme colours | Theme ink | Editor playground |
| `dots` | 1 px dots on a 16 px grid over `--surface` | Theme ink | Landing hero stage, walkthrough preview, layers cards |

The playground's background defaults to the current site theme (`light` or `dark`) until the visitor picks one.

### 4.5 Typography

**Faces** are loaded with `next/font/google` in `app/layout.tsx` and exposed as CSS variables:

| Variable | Face | Tailwind | Use |
|---|---|---|---|
| `--font-geist-sans` | Geist | `font-sans` | All UI and text. Body uses `font-feature-settings: "ss01", "cv11"`. |
| `--font-geist-mono` | Geist Mono | `font-mono` | Code, commands, icon names, counts, data |
| `--font-instrument-serif` | Instrument Serif 400 italic | `font-serif` | One accent phrase per display heading |

The serif accent appears as `.l-serif` (landing), `.ib-serif` (`/icons`) and `.docs-h1__accent` (`/docs`). Each sets it about 1.08–1.1 em with slightly looser tracking, so it sits on Geist's x-height.

**Type scale** (`@theme` in `globals.css`, used as `text-display`, `text-title`, `text-h1`…):

| Token | Size | Line height | Tracking | Weight | Use |
|---|---|---|---|---|---|
| `display` | `clamp(2.75rem, 1.5rem + 4.6vw, 5rem)` (44–80 px) | 1 | -0.04em | 600 | Landing h1 |
| `title` | `clamp(2rem, 1.35rem + 2.4vw, 3.25rem)` (32–52 px) | 1.05 | -0.035em | 600 | Landing section titles |
| `h1` | `clamp(2.125rem, 1.5rem + 2.2vw, 3.25rem)` (34–52 px) | 1.05 | -0.035em | 600 | Page titles (`/icons`) |
| `h2` | `clamp(1.5rem, 1.3rem + .7vw, 1.875rem)` (24–30 px) | 1.2 | -0.025em | 600 | Sections |
| `h3` | 1.0625rem (17 px) | 1.4 | -0.015em | 600 | Sub-sections, step titles |
| `lead` | `clamp(1.0625rem, 1rem + .3vw, 1.25rem)` (17–20 px) | 1.55 | | | Intros |
| `label` | 0.8125rem (13 px) | 1.25rem | | | Labels, meta, captions |

Page-specific sizes: the docs h1 is `clamp(2.25rem, 1.7rem + 2.2vw, 3.125rem)` with -0.04em tracking, the docs h2 `clamp(1.5rem, 1.35rem + .5vw, 1.75rem)`, docs body text 16 px at line height 1.75, and landing `.l-sub` 17 px at 1.6.

**Global text rules.** `h1–h3` use `text-wrap: balance`. Leads and subs use `text-wrap: pretty`. Tables, `dd` and `.tabular` use tabular numerals. `code, kbd, pre, samp` use Geist Mono with ligatures off. Tracking never goes below -0.04em.

### 4.6 Radii

One radius family, overriding Tailwind's defaults:

| Token | Value | Use |
|---|---|---|
| `rounded-sm` | 6 px | Chips' inner marks, `kbd`, inline code, category rows, tips |
| `rounded-md` | 8 px | Buttons, fields, segmented controls |
| `rounded-lg` | 12 px | Cards, code frames, notes, hairline grids, the playground stage |
| `rounded-xl` | 16 px | Product frames (hero frame, walkthrough panel) |
| `rounded-2xl` | 20 px | Available, currently unused |
| `999px` / `rounded-full` | | Chips, the pause button, step numbers |

### 4.7 Layout tokens and breakpoints

| Token | Value | Purpose |
|---|---|---|
| `--header-h` | 3.5rem (56 px) | Header height, border included. All offsets under the header derive from it: `scroll-padding-top`, sticky `top-(--header-h)`, and `calc(100dvh - var(--header-h))` layouts. Never write 56 px. |
| `--gut` | 1.25rem (20 px), 2rem (32 px) from 640 px, 2.5rem (40 px) from 1024 px | Page side gutter |
| `page-wrap` | `width: min(100% - 2 × gut, 72rem)`, centred | The one content column (1,152 px max) shared by the header, every page and the footer |
| `--section-y` | `clamp(5.5rem, 3.5rem + 6vw, 9.5rem)` | Vertical padding of landing sections |
| `--head-gap` | `clamp(2.5rem, 1.5rem + 3vw, 4rem)` | Landing: section heading to content |
| `--footer-h` | Live footer height, set by `FooterHeight` | Lets the landing close share the last screen with the footer |
| `--docs-top` | `header-h + 2.5rem` | Docs sticky offsets |
| `--docs-measure` | 40rem | Docs reading measure |

Spacing is on a 4 px base. Bleeds (the `/icons` sticky toolbar and the docs chip row) use `-mx-(--gut)` with `px-(--gut)` so they reach the screen edge while their content stays on the gutter.

**Breakpoints** (Tailwind 4 defaults; the CSS files use the same values):

| Name | Min width | Typical change |
|---|---|---|
| (base) | 0 | Phone: everything stacks |
| `sm` | 40rem / 640 px | Gutter 32 px, wall 6 columns, larger paddings |
| `md` | 48rem / 768 px | Hero frame gets its dials rail, layers cards in a row, featured icons in 2 × 6 |
| `lg` | 64rem / 1024 px | Gutter 40 px, multi-column layouts, editor three columns, docs rail, wall 8 columns |
| `xl` | 80rem / 1280 px | Docs third column (try-it card), featured icons in one row of 12 |

Media queries also target `(pointer: coarse)` (44 px touch targets), `(hover: hover) and (pointer: fine)` (hover styles only for real pointers) and `prefers-reduced-motion`.

**Stacking order:** skip link and sidebar tip `z-50`, header `z-40`, docs chip row `z-30`, `/icons` toolbar `z-10`.

### 4.8 Shared component classes

These are in `@layer components` in `globals.css`, so a utility on the same element (`w-full`, `h-9`…) wins.

**Buttons (`.btn`).** Inline-flex, 40 px tall (44 px on coarse pointers), radius md, 16 px side padding, 14 px/500 text, gap 8 px. Transitions are transform, background, border and colour over 150 ms ease-out-quint. `:active` scales to 0.98 in 80 ms. Disabled or `aria-disabled="true"` drops to 50% opacity and ignores pointers.

| Modifier | Look | Hover (fine pointers) |
|---|---|---|
| `.btn-primary` | Accent fill, `--accent-ink` text, inner highlight and 1 px drop. One per view. | Accent mixed 10% toward ink |
| `.btn-secondary` | `--line-strong` border, `--surface` fill, card elevation | Border firms, fill `--surface-2` |
| `.btn-quiet` | No fill, muted text. `aria-pressed="true"` gives `--surface-3` and ink. | `--surface-2` and ink |
| `.btn-icon` | Square 40 px (44 px on touch), no padding | |

Under reduced motion buttons and link cards lose their transform (no press scale) but keep colour feedback.

**Segmented switch (`.segmented`).** A labelled group of toggle buttons with `aria-pressed`. 1 px line border, radius md, surface fill, 2 px padding and gap. Buttons are 34 px tall, 14 px text, muted. The pressed button gets `--surface-3`, card elevation and ink text. Modifiers:

- `-plain`: no frame, for a switch inside a bar (package managers, TS/JS)
- `-compact`: 44 px buttons on touch layouts, 32 px from `lg` (playground toolbar, editor tabs)
- `-icon`: square 36 px icon-only buttons (sidebar list/grid)

**Field (`.field`).** 40 px, full width, `--line-strong` border, radius md, surface, 15 px text, card elevation. Hover firms the border. Focus gives an accent border plus a 4 px `--accent-soft` ring. `select.field` hides the native arrow and expects a positioned chevron. The search cancel button is hidden.

**`.kbd`.** 22 px key cap, mono 12 px, 2 px bottom border.

**Chip (`.chip`).** 32 px pill with a 40 px hit area (a `::before` extends 4 px up and down), `--line-strong` border, 13 px/500 `ink-2` text. Selected (`aria-pressed`, `aria-current="true"` or `data-selected`) gives an `--accent-line` border, `--accent-soft` fill and ink text.

**Card (`.card`, `.card-link`).** Hairline border, radius lg, surface fill, card elevation. `.card-link` firms its border, turns `--surface-2` and raises on hover, and presses to 0.98.

**Link (`.link`).** Ink text, 1 px `--line-strong` underline offset 0.25em. The underline turns accent on hover.

**Inline code (`.code-inline`).** Hairline, radius sm, `--surface-2`, mono 0.85em.

**Code frame (`.code-block` > `.code-block__bar` + `pre`).** Hairline, radius lg, `--bg` body, card elevation. The bar is at least 44 px, has a bottom hairline, `--surface` fill, 13 px muted text and holds a label or controls on the left and Copy on the right. The `pre` scrolls sideways, is padded 16/18 px, uses 13 px mono at line height 1.7 (`--code-line`) and `ink-2`.

**Focus.** One ring everywhere: `:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px }`. It shows at once and never animates. Inside hairline grids and lists the offset is -2 px, so the ring stays inside the tile. DialKit's stylesheet removes outlines, so `globals.css` puts the ring back on its controls.

### 4.9 React primitives (`components/site`)

| Component | What it is |
|---|---|
| `SiteHeader` | Sticky header: skip link, `BrandLink`, main nav, a 1 px divider, `ThemeToggle` |
| `NavLinks` | Icons and Docs links with a shared-layout accent bar under the current one |
| `ThemeToggle` | Quiet icon button. The incoming icon plays its Engine choreography. |
| `SiteFooter` | Brand and description, a "Product" link list, an "Original icons" line, `quiver-svg.com` |
| `FooterHeight` | Publishes the footer's height as `--footer-h` on `<html>` with a ResizeObserver |
| `BrandLink` / `LogoMark` | Logo (an arrow in flight, `--accent-ink` on a 7 px-radius accent tile) plus "Quiver" at 15 px/600 |
| `ArrowLink` | A CTA link with a still trailing arrow (the library's animated arrow-right replaces it once it exists) |
| `CodeBlock` | The site's one code frame: bar (label or controls), `CopyButton`, focusable `pre`, optional `after` slot |
| `CopyButton` | Quiet button that copies exactly the shown text. Disabled while there is no text. On success a still check appears and the label reads "Copied" for 1.6 s (`aria-live="polite"`). Icon-only under 380 px. |
| `Segmented` | Renders `.segmented` with `size` (`default`, `compact`, `icon`) and `plain` |
| `StaticIcon` | An icon's still shape (`currentColor`, stroke 1.5, round caps and joins), decorative |

### 4.10 Motion grammar (site chrome)

From the direction contract, as implemented:

| What | Duration | Easing |
|---|---|---|
| Press (`:active`) | 80 ms, scale 0.98 | ease-out-quint |
| Hover tiles out | 120 ms | ease-out-quint |
| Control colour and border | 150 ms | ease-out-quint `cubic-bezier(.22, 1, .36, 1)` |
| Hover tiles in, label reveals | 200 ms | ease-out-quint |
| Card links | 180 ms | ease-out-quint |
| Nav indicator | spring, 0.35 s, bounce 0 | Motion `layoutId` |
| Landing hero entrance | 900 ms total | ease-out-quint |

**Rules.** Hover never moves the hovered element. Its surface changes colour and its children carry any motion. On `/icons` the glyph inside a tile takes the press, not the tile. Exits are faster than entrances (120 ms vs 200 ms). Chrome never bounces. There are no scroll reveals.

**Reduced motion.** Icons rest on their static frame until the visitor acts, the entrance becomes a 300 ms opacity fade, the nav indicator jumps, press scales are removed, and colour and state feedback stays.

### 4.11 DialKit in the site's world

DialKit ships its own glass panel look. `editor.css` maps its variables onto site tokens so the panel reads as part of the page:

- `--dial-surface*` are ink washes at 4.5%, 7.5% and 10%. Text, borders and the focus ring use ink, ink-2, muted, line, line-strong and accent. The dropdown is `--surface-2` with `--elev-pop`. Blur is 0, radius 6 px, row height 32 px.
- The panel is the column itself: no border, radius or backdrop. Sticky headers sit on `--bg`.
- Labels are 13 px/450. Values and inputs are Geist Mono 12 px tabular.
- The slider fill is a 9% ink wash. While dragging, it becomes `--accent-soft` and the 2 × 16 px handle turns accent.
- Segmented pills (Off | On) are `--surface-3` with card elevation, like the site's own switch.
- Actions (Replay, Reset) are hairline buttons that wash on hover and press to 0.98.
- The panel title ("Icon") and DialKit's "Copy parameters" button share one row at the top of the panel.

**Versions are hidden everywhere** (`.dialkit-versions-host, .dialkit-preset-manager { display: none }` in `globals.css`). Every `DialRoot` also passes `versions="menu"`. DialKit's default thumbnail gallery screenshots the whole page shortly after each panel mounts, which froze the editor for seconds. Hiding it with CSS alone did not stop the capture.

Below `lg` the controls column stops being a scroller, so `globals.css` moves DialKit's sticky panel and folder headers to `top: var(--header-h)` and puts the panel content on the page gutter.

The landing hero's DialKit panel keeps DialKit's default look apart from hiding its copy toolbar.

### 4.12 Theming mechanics

- **Default is dark**, whatever the OS says. The OS preference is never read.
- **Pre-paint restore.** An inline script in `<head>` (`themeScript` from `lib/theme.ts`) reads `localStorage["quiver-theme"]` and sets `data-theme` before first paint. `<html>` carries `suppressHydrationWarning` for this.
- **`dark:` variant.** `@custom-variant dark (&:where([data-theme="dark"], [data-theme="dark"] *))` makes Tailwind's `dark:` follow the attribute.
- **JS consumers** (DialKit's `theme` prop, the playground background, the theme toggle) use `useSyncExternalStore(subscribeTheme, getTheme, () => DEFAULT_THEME)`. `subscribeTheme` is a MutationObserver on the attribute.
- **Toggle.** `setTheme` writes the attribute and storage. During the switch the button's transition is set to `none` for two frames, so the button flips with the page instead of fading from its old colour.
- **Theme colour.** The landing page sets `viewport.themeColor` to `#0b0c0e`.

### 4.13 Accessibility conventions

- A skip link ("Skip to content") is the first focusable element. It targets `<main id="main" tabIndex={-1}>`.
- Landmarks: header, `nav[aria-label="Main"]`, main, footer with `nav[aria-label="Footer"]`. The editor uses `nav[aria-label="Icons"]` and `aside[aria-label="Controls"]`, and the docs have their own navigations.
- Toggle groups use `role="group"` with `aria-label` and `aria-pressed`. Install tabs are a real ARIA tablist with arrow keys and roving `tabIndex`.
- Live regions: result counts on `/icons` and in the sidebar, and "Copied".
- Touch targets are 44 px on coarse pointers (`.btn`, `.segmented-compact`, hero picks, `/icons` fields).
- `/` focuses the `/icons` search from anywhere and Escape clears it. The sidebar has arrow keys, PageUp/PageDown, Home and End.
- Reduced motion is honoured by icons, chrome and the hero entrance (section 4.10).
- Decorative SVGs are `aria-hidden`. Live icons that carry meaning have `role="img"` and an `aria-label`.

### 4.14 Contrast is tested

`test/theme-tokens.test.ts` parses the OKLCH tokens in `globals.css` for both themes, converts them to sRGB, composites translucent tokens and asserts WCAG ratios:

| Pair | Minimum |
|---|---|
| `ink` and `ink-2` on bg, surface, surface-2, surface-3 | 7:1 |
| `muted` on every ground | 4.5:1 |
| `accent-ink` on `accent` | 4.5:1 |
| `accent` as text on bg and surface | 4.5:1 |
| Every `--code-*` colour on surface | 4.5:1 |
| `ink` on the `accent-soft` wash over surface | 7:1 |

A new or changed colour token must pass these.

---

## 5. Site chrome: root layout, header, footer

### Root layout (`app/layout.tsx`)

```
<html data-theme="dark" class="<font vars> h-full antialiased">
  <head>  theme restore script; hero-entrance marker script
  <body class="flex min-h-full flex-col overflow-x-clip bg-bg font-sans text-ink">
    <SiteHeader />                         sticky, 56 px
    <main id="main" class="flex flex-1 flex-col">  page content
    <SiteFooter />
```

- `body` clips sideways overflow (`overflow-x-clip`), so a page can never scroll sideways. `e2e/overflow.spec.ts` checks every element's box against the screen instead of relying on `scrollWidth`.
- Metadata: `metadataBase` is `SITE_URL`, the title template is `%s · Quiver`, and the default title is "Quiver: original animated icons for React".
- **The hero-entrance marker.** A second inline script adds `m-enter` to `<html>` on a full page load. It removes it when the hero's last animated element (`.hero-specs`) finishes, or after 6 s. The landing entrance CSS only runs under `html.m-enter`, so it plays once on a real load and never on a client-side return to `/`.

### Header (`components/site/site-header.tsx`)

```
┌──────────────────────────────────────────────────────────────── page-wrap ─┐
│ [■ Quiver]                                          Icons   Docs  │  [☀]  │
│                                                     ▔▔▔▔▔ (accent bar)       │
└──────────────────────────────────────────────────────────────────────────────┘
 sticky top-0 z-40, h = --header-h (border included), bg at 85% + blur(md) + saturate(150%)
```

- It is always `sticky`, never `fixed`, so it takes up its own space and no page needs a top offset.
- **Nav links** (`NavLinks`): 44 px tall, 14 px/500, muted, ink on hover or when current. The current link (matched by pathname or its prefix, so `/icons/bell` lights "Icons") gets a 2 px accent bar 6 px below its text. The bar is one Motion `layoutId="nav-indicator"` element, so it slides between links with a 0.35 s spring and no bounce. It jumps under reduced motion (`MotionConfig reducedMotion="user"`). The list is a `layoutRoot`, so a route change's scroll reset never turns into motion.
- **Theme toggle**: `.btn-quiet .btn-icon`. It shows the sun in dark and the moon in light, using CSS (`hidden dark:block`) so the first paint is right. The icon you switch to makes one move (section 5.1).
- **On the editor** (`lg` and up) the header's content runs edge to edge with 16 px padding instead of `page-wrap`, so the brand lines up with the icon sidebar and the theme toggle with the controls column.

### 5.1 The site's own animated icons (`lib/site-icons.ts`)

The site animates its theme toggle with its own Engine, using an original sun and moon. `lib/site-icons.test.ts` checks them (and the still interface icons) with the library's own art and motion checks. They play only when the visitor acts, once and quickly, and never leave their box.

| Icon | Where | Config | Motion |
|---|---|---|---|
| sun | Theme toggle, on switching to dark | Choreography, `manual` | Its rays turn one ray's notch about the still disc (1/8 turn, `symmetry: 8`) in 0.6 s, ease-out, and land on the static frame |
| moon | Theme toggle, on switching to light | Choreography, `manual` | Rocks once about its middle, `rotate [0, -14, 5, 0]` in 0.7 s, and settles |

### Footer (`components/site/site-footer.tsx`)

```
──────────────────────────────────────────────── border-t
 [■ Quiver]                                      Product
 Original animated icons: tune each one's motion Icons
 in a live editor and copy a React component.     Docs
──────────────────────────────────────────────── border-t
 Original icons, drawn and animated by Quiver.          quiver-svg.com
```

- Upper row: one column on phones; from `sm`, a `1fr auto` grid with 48 px gap and 48 px vertical padding. The description is capped at `max-w-xs`.
- Lower row: 13 px muted, stacked on phones and spread from `sm`. Links use `.link` in `ink-2`. The domain is in mono.
- `FooterHeight` (a hidden span inside the footer) publishes `--footer-h`.

---

## 6. Page layouts

Live review screenshots for every page in both themes, at 1440 × 900 and 390 × 844, are in `.impeccable/review/` (local only, git-ignored).

### 6.1 Landing (`/`)

`app/page.tsx` is a server component. It looks up shapes in the catalog (throwing at build time if a landing icon disappears) and each icon's one-line motion from the Custom catalog. It passes only those to the client demos, whose configs live in `lib/landing`. Every demo config is a real `AnimatedIconConfig`, and every "Open in editor" link is `editorHref(name, config)`, so opening a demo shows exactly what was on screen.

Title: "Quiver: original animated icons for React". It also has an Open Graph title and description and a `summary_large_image` Twitter card (no image yet).

**Section order and rhythm.** Each `.l-sec` has `--section-y` vertical padding and a hairline top border. Its content sits in `.wrap`, which is the same width as `page-wrap`.

| # | Section | id | Ground |
|---|---|---|---|
| 1 | Hero | | `--bg` with a fading dot field |
| 2 | Icon wall: "A bell rings. A gear turns. *An arrow travels.*" | `#motion` | `--bg` |
| 3 | Walkthrough: "From pick to install in *one command*" | `#how-it-works` | Band: `--surface` |
| 4 | Layers: "Want more? Stack three layers." | `#layers` | `--bg` |
| 5 | Close: "Add an animated icon *to your app*" | `#get-started` | `--bg` |

#### Hero

```
desktop (lg+)
┌─────────────────────────────── wrap (72rem) ───────────────────────────────┐
│  (faint 24 px dot field behind the top 38rem, masked to fade out)          │
│                                                                            │
│  upstream icons                               Every one of the 2,151 upstream  │
│  that move like          (7fr)              icons opens on one motion…     │
│  they mean it  ← serif italic               [Browse icons →] [Read the docs]│
│                                              (5fr, bottom-aligned)          │
│ ┌───────────────────── hero-frame (radius 16, elev-pop) ─────────────────┐ │
│ │ [🔔][♡][⚙][⤓][🔍][➤]                         [↻]  Open in editor ↗    │ │ 52 px bar
│ ├──────────────────────────────────────────────────┬─────────────────────┤ │
│ │ · · · · · · · · · · · · · · · · · · · · · · · ·  │ Motion              │ │
│ │ · · · · · · · ·    🔔 (104–144 px)  · · · · · ·  │ Speed      ▓▓░ 1.00 │ │ stage min 22rem
│ │ · · · · · · · · · · · · · · · · · · · · · · · ·  │ Intensity  ▓▓░ 1.00 │ │ dials rail 18rem
│ │ bell  The body swings from its crown…            │ Loop       Off | On │ │
│ ├──────────────────────────────────────────────────┴─────────────────────┤ │
│ │ $ npx shadcn@latest add @quiver-svg/bell                       [Copy] │ │ 48 px, mono, --bg
│ └────────────────────────────────────────────────────────────────────────┘ │
│  2,151 upstream icons │ One file per icon… │ Depends on react… │ Installs…  │ 4 facts, hairlines
└────────────────────────────────────────────────────────────────────────────┘
```

- **Spacing:** top padding `clamp(4rem, 2rem + 6vw, 7.5rem)`, bottom `clamp(4rem, 2rem + 5vw, 6.5rem)`. The frame sits `clamp(3rem, 2rem + 3vw, 4.5rem)` below the intro. The facts sit 40 px below the frame.
- **Intro:** one column with a 28 px gap on phones. From `lg`, a `7fr | 5fr` grid aligned to the bottom with a 64 px gap. The h1 (`.l-display`, max 13ch) is built from per-word masks (`.l-word`). The last phrase, "like they mean it", is set in the serif. The lead is max 34rem. The buttons are the primary `ArrowLink` "Browse icons" and secondary "Read the docs".
- **Product frame (`HeroEditor`):**
  - **Bar:** six icon picks (bell, heart, settings, download, search, send). Each is a 36 px (44 px on touch) quiet square. The picked one is raised on `--bg` with an accent dot under it. The bar also has Replay (icon button) and "Open in editor" (icon-only under `sm`).
  - **Body:** one column; from `md`, `1fr | 18rem`. The stage is `.stage[data-bg=dots]`. The icon renders at `clamp(104px, 10vw + 40px, 144px)`. A new pick fades in from half opacity over 120 ms. The catalog's motion line sits at the bottom-left, with the icon name in mono ink.
  - **Dials:** a real DialKit panel (`id "landing-hero"`, title "Motion") with Speed, Intensity and Loop on the editor's `RANGES`, so "Open in editor" is lossless. It has a top hairline on phones and a left hairline from `md`.
  - **Command row:** an accent `$` prompt and the exact install command for what is on screen, truncated with an ellipsis, then Copy. It reads `@quiver-svg/bell` untuned and becomes the direct URL once tuned. It uses the visitor's package manager.
- **Behaviour:** the icon plays 900 ms after load (once the entrance lands), then 120 ms after every pick or dial change. Under reduced motion it rests until the visitor turns a dial or presses Replay. From then on, that instance ignores reduced motion.
- **Facts row:** 2 columns on phones, 4 from `lg` separated by hairlines, 14 px muted with ink `strong`.
- **The entrance** (`landing.css`, only under `html.m-enter` and `prefers-reduced-motion: no-preference`):
  1. The h1 words rise out of their masks (`translateY(105%) → 0`, 900 ms), staggered 0, 40, 80 and 120 ms. The serif phrase starts at 200 ms.
  2. The lead and buttons (`.hero-rise`) fade up 12 px with a 4 px blur clearing, over 560 ms from 260 ms.
  3. The frame lifts 12 px without blur, over 560 ms from 360 ms.
  4. The facts follow at 460 ms.
  5. Under reduced motion, the lead, buttons and frame only fade in over 300 ms, and nothing travels or blurs.

#### Icon wall (`IconWall`)

```
 A bell rings. A gear turns.              [Its own] or a preset [Fade][Rotate][Pop]
 An arrow travels.                        [Pulse][Bounce][Float][Shake][Wiggle]  (⏸)
 Each icon moves the way it is used…
┌────┬────┬────┬────┬────┬────┬────┬────┐   hairline grid: 1 px gaps on --line
│ ✈  │ ⚙  │ ♡  │ 📍 │ ✨ │ 🔒 │ ☁  │ 🔔•│   4 cols, 6 from 640, 8 from 1024
├────┼────┼────┼────┼────┼────┼────┼────┤   tiles square, --bg, 28 px icons
│ …  32 tiles                            │   name in mono on hover/focus
└────┴────┴────┴────┴────┴────┴────┴────┘   accent dot on the tile last played
 sparkles  The star gathers in with a twist…   (caption: name + motion line)
```

- **Header:** `.l-head--split`: the title and sub on the left; the choice chips and pause on the right, aligned to the bottom. Below 768 px the chips scroll sideways in one line with a fading right edge.
- **Tiles:** 32 icons (plane, settings, heart, map-pin, sparkles, lock, cloud, bell, wifi, star, refresh-cw, download, eye, hand, sun, feather, zap, orbit, mail, thumbs-up, leaf, anchor, volume-2, send, rocket, badge-check, fan, gift, moon-star, flame, bike, party-popper). Each tile links to its editor config.
- **"Its own" (default):** every tile is its icon's Custom animation. A beat plays one more icon every 1,100 ms, stepping 11 tiles at a time so every tile is visited once a round. The accent dot and the caption follow it. Hover or focus plays a tile.
- **A preset chip:** every tile loops that preset (from `WALL_PRESETS`), started in a sweep from the top-left corner, 0.06 s per diagonal. Draw is not offered.
- **Rest:** the wall rests off screen (IntersectionObserver), when paused, and under reduced motion. The pause button is hidden under reduced motion, because nothing loops then.

#### Walkthrough (`Walkthrough`, on the surface band)

```
 From pick to install in one command        (l-head)
 The shadcn CLI writes the component…
┌── steps (5fr) ─────────────────┐ ┌── walk-panel card (7fr, radius 16, raised) ──┐
│━━ (ink top rule on step 1)     │ │ · · · · ·   🔔 72 px   · · · ·  Open in editor│ 13rem dotted preview
│ Pick an icon                   │ ├──────────────────────────────────────────────┤
│ [🔔][🚀][♡][✨][✉][📶]          │ │ [CLI|Manual]  [npm|pnpm|yarn|bun]     [Copy]  │ code-block bar
│── Tune its motion              │ ├──────────────────────────────────────────────┤
│ [Its own|Pop|Rotate|Wiggle]    │ │ # Once per project                           │
│ [Hover|Loop|Click]             │ │ $ npx shadcn@latest registry add @quiver-svg=…│
│── Install it                   │ │ $ npx shadcn@latest add @quiver-svg/bell-ring│
│ The shadcn CLI writes…         │ │ ─────────────────────────────────────────────│
└────────────────────────────────┘ │ // Written to components/icons/bell-ring.tsx │
                                   └──────────────────────────────────────────────┘
```

- One column with a 48 px gap; from `lg`, `5fr | 7fr` with a 64 px gap.
- Steps are separated by `--line-strong` hairlines. The first step's rule is ink.
- Choices: icons bell-ring, rocket, heart, sparkles, mail and wifi; preset "Its own" (the Custom default), pop, rotate or wiggle; trigger hover, loop or click.
- The panel's **CLI** view shows the namespace setup only when the config installs by name (its own motion on hover). Otherwise it shows the direct-URL command, then a usage snippet. **Manual** shows the generated TypeScript file, generated only once Manual is opened and cached per pick (`Generating…` meanwhile). The code area is 7.5rem to 22rem tall.
- Every change replays the preview after 60 ms. The package manager switch shares the editor's remembered preference.

#### Layers showcase (`StackShowcase`)

```
 Want more? Stack three layers.                                        (⏸)
 Normal mode in the editor gives any icon up to three preset layers… Open the rocket in the editor
┌ Fade in ─ Whole icon, tween 0.5 s ┐ → ┌ Then pop ─ spring ┐ → ┌ Then wiggle ─ spring ┐
│ · · ·   🚀 88 px   · · ·          │   │ · ·  🚀  · ·      │   │ · ·  🚀  · ·         │ 12rem dotted
│ [fade]                            │   │ [fade][pop]       │   │ [fade][pop][wiggle]  │ newest chip accented
└───────────────────────────────────┘   └───────────────────┘   └──────────────────────┘
```

- Three `.card`s on `--bg`. From `md` they sit in one row with arrows between them (`1fr auto 1fr auto 1fr`). On phones they stack and the arrows rotate 90°.
- Card *n* plays the first *n* layers of fade (tween 0.5 s), pop (spring bounce 0.5) and wiggle (spring bounce 0.6), each starting after the last. All three start together every 3.6 s, only while on screen and not paused. Hovering a card restarts the cycle. Under reduced motion they rest.

#### Close

- `.l-close` is a flex column, centred vertically, with `min-height: calc(100lvh - var(--footer-h))`. From `sm` it is `max(32rem, 100svh - footer-h)`. The close and the footer therefore share the last screen exactly (`e2e/landing.spec.ts` checks this at several widths).
- `.close-grid`: stacked with a 40 px gap; from `lg`, `6fr | 6fr`, aligned to the bottom, 64 px gap. On the left are the title and sub. On the right is `CloseInstall`, a code frame titled "Install the bell ring with npm" holding the namespace command and `add @quiver-svg/bell-ring` (wrapped, not scrolled). Under it is a muted credit line linking to the docs.

### 6.2 Icon browser (`/icons`)

`app/icons/page.tsx` passes every `IconEntry` (shapes, tags, aliases, categories), the 45 categories and the 12 featured icons to the client `IconBrowser`. Title: "Icons".

```
desktop (lg+)
┌──────────────────────────── page-wrap, pt 80 px ────────────────────────────┐
│ Every upstream icon, in motion  (h1, 7/12)     2,151 icons, each with one     │
│                                              motion designed… (lead, 5/12) │
│                                                                             │
│ Featured                                               Hover one to see it move │
│ ┌──────┬──────┬──────┬──────┬──────┬──────┬──────┬──────┬──────┬──────┬──────┬──────┐
│ │  🔔  │  ♡   │  ⚙   │  ⤓   │  🔍  │  ➤   │  👁  │  ⌛  │  📶  │  🔥  │  🪐  │  🔒  │ 144 px cells
│ │bell- │heart │sett… │down… │search│ send │ eye  │hour… │ wifi │flame │orbit │ lock │ mono name
│ │Rings │Beats │Turns │Drops │Scans │Darts │Blinks│Flips │Pulses│Flick.│Circl.│Locks │ caption
│ └──────┴──────┴──────┴──────┴──────┴──────┴──────┴──────┴──────┴──────┴──────┴──────┘
│                                                                             │
│ ┌─ sticky toolbar (top: header, bleeds to screen edge, --bg, hairline) ────┐│
│ │ [🔍 Search by name, tag or alias        /]                  2,151 icons  ││
│ └──────────────────────────────────────────────────────────────────────────┘│
│ Categories     45  ┌────────┬────────┬────────┬────────┬────────┬────────┐  │
│ All icons    2151  │  A↓    │  A↑    │  Aa    │  ♿    │  ∿     │  AD    │  │ 116 px rows
│ Accessibility  36  │a-arrow…│a-arrow…│a-large…│access… │activity│  ad    │  │ min 112 px cols
│ Accounts…     122  ├────────┼────────┼────────┼────────┼────────┼────────┤  │ hairline cells
│ AI             20  │ …  virtualized                                       │  │
│ (sticky, 13rem)    └──────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────────────────────┘
```

**Header.** One column with a 20 px gap; from `lg`, a 12-column grid with the h1 across 7 columns ("Every upstream icon, *in motion*", serif on the last phrase) and the lead across 5, aligned to the bottom. Page padding is 48/64/80 px on top (base/`sm`/`lg`) and 96 px at the bottom.

**Featured.** The icons whose metadata sets `"featured": true` (today: bell).

**Hairline grid construction** (`icons.css`). `.ib-frame` is a hairline box with radius 12 and `--bg`. Each cell draws its own right and bottom line with an inset box-shadow. The list overhangs the frame by 1 px on the right and bottom, so the last column's and row's lines tuck under the frame border.

**Tiles** (`.ib-tile`). A flex column, centred. On hover or focus the surface turns `--surface` over 200 ms (120 ms out), the mono name turns ink, and a corner ↗ ("opens in the editor") fades in. Only the glyph wrapper scales to 0.98 on press. Long names wrap at hyphens onto at most two lines.

**Sticky toolbar.** It sticks under the header and bleeds to the screen edges with a hairline inset to the gutter. It holds:

- **Search:** full width on phones, up to 28rem from `sm`, 44 px tall. A `/` key cap shows on fine pointers, and a clear button replaces it once there is text.
- **Category `<select>`** below `lg`, with counts.
- **Selected category chip** (`lg`, removable).
- **Result summary** in mono 12 px, `aria-live`. For example "34 icons match "arrow" in Arrows".

**Category rail** (`lg`). A 13rem column, sticky at `header-h + 5.75rem`, scrolling on its own up to the viewport. Its title shows "Categories" and the count 45. Rows are 32 px. The selected row is `--surface-2` and 500 weight, and its count turns accent.

**Behaviour.**

- **Search** (`lib/icon-search`) ranks matches in this order: exact name or alias, name prefix, name contains, alias contains, exact tag, tag contains. Case and outer spaces are ignored and ties stay alphabetical. Typing goes through `useDeferredValue`.
- **Shortcuts.** `/` focuses the search from anywhere unless the visitor is typing elsewhere. Escape clears it.
- **Scrolling back.** A new query or category scrolls back to the top of the results, just under the toolbar, if the visitor had scrolled past it.
- **Empty state.** A framed panel with a SearchX tile and "No icon matches "…"". If other categories hold matches, it offers "Search all categories" and "Clear filters". Otherwise it offers suggestion chips (arrow, user, file, chart, message).
- **Virtualization** (`useVirtualGrid` against window scroll): 116 px rows, 112 px minimum column width, columns counted like `repeat(auto-fill, minmax())`, 3 rows of overscan. Before measuring (server render) it renders the first 60 tiles with CSS auto-fill. Rendered rows are translated by `offset`, and the frame takes the full height plus 1 px.
- **Hover previews.** Each tile renders `<AnimatedIcon defaults={customConfig(name, nodes)} config={{ trigger: "manual" }}>`, the icon's real Custom animation:
  - A mouse must rest 80 ms on a tile before it plays, so sweeping across the grid sets nothing moving. Any movement restarts the wait.
  - A tile does not play within 150 ms of a scroll, because tiles sliding under a still pointer are not being pointed at.
  - A preview plays once per visit. Touch and focus play immediately. A click's focus does not restart a preview already playing.
  - Nothing plays under reduced motion.
- **Prefetch.** Links use `prefetch={false}` (hundreds of visible tiles would mean hundreds of requests) and call `router.prefetch()` when the visitor shows intent.

### 6.3 Editor (`/icons/<name>`)

**Route** (`app/icons/[name]/page.tsx`):

- `generateStaticParams` covers every icon, so the build prerenders 2,151 editors.
- `ensureStatic = "navigation"` makes an unknown name a real 404 rather than a streamed 200.
- `instant = false` makes a sidebar switch wait for the static page instead of flashing a Suspense fallback.
- The metadata title is `<ComponentName> animated icon`.
- `<Editor key={name}>` is keyed, so nothing carries over between icons.

**Desktop layout (`lg` and up)**: one grid, `15rem | minmax(0,1fr) | 20rem`, with rows `auto | 1fr`.

```
┌─ header runs edge to edge (16 px padding) ───────────────────────────────────────┐
├──────────────┬─────────────────────────────────────────────┬────────────────────┤
│ 2,151 icons  │ bell  <Bell />     [Light|Dark|Checker][Fit|1×|2×|4×] │ [Custom | Normal ]│
│      [≣][▦]  │ ┌─ stage (radius 12, hairline, card) ──────────┐ │ Icon        [⧉]   │
│ [🔍 Search…] │ │ 11.2× preview · 24 px export   [↶ Reset][↻ Replay]│ [   Replay      ] │
│ ░ bean       │ │                                              │ │ [Reset to default]│
│   bed        │ │                   🔔                         │ │ Trigger    Hover ▾│
│ ▓ bell  ←acc │ │                                              │ │ Speed     ▓░ 1.00 │
│   bell-check │ │──────────────────────────────────────────────│ │ Intensity ▓░ 1.00 │
│   …          │ │         🔔16      🔔24      🔔48              │ │ Loop     Off | On │
│ (virtualized,│ └──────────────────────────────────────────────┘ │ ▾ Colour          │
│  no scrollbar│   playground: 80svh, bottom hairline             │ Use Custom Color  │
│  faded edges)│ ─────────────────────────────────────────────────│ Color   #10b981 ■ │
│              │ Installation                         CLI  Manual │                   │
│ sticky,      │ ① Add the Quiver registry (once per project)     │ sticky,           │
│ 100dvh-header│ ② Add the icon                                   │ 100dvh-header,    │
│ left hairline│ Usage                                            │ scrolls on its own│
└──────────────┴─────────────────────────────────────────────────┴────────────────────┘
```

- The **icon list** (`nav`) and **controls** (`aside`) span both rows with hairlines between columns. Their content is sticky at `top: header-h`, exactly one viewport tall (`calc(100dvh - var(--header-h))`), and each scrolls on its own. The list and dials stay at hand while the visitor reads the code.
- The **main column** holds the playground (80svh) and, below it on scroll, the code section, capped at 52rem.

**Below `lg`**: one column with a hairline between each part. The playground is 70svh, then the controls (DialKit's sticky headers stick under the site header), then the code. The icon list moves into a full-screen `<dialog>` opened by an "Icons" button in the playground toolbar.

#### Playground (`playground.tsx`)

- **Toolbar.** The icon name (15 px/600) and, from `sm`, its component tag in mono. Then the Background switch (Light, Dark or Checker; it defaults to the theme) and the Zoom switch (Fit, 1×, 2× or 4×), both `Segmented` compact. On phones they become equal-width grids. Both are view-only preferences kept at module level across icon switches. They are not part of the config or the URL.
- **Stage.** Radius 12, hairline, card elevation, `data-bg`. A caption row ("11.2× preview · 24 px export") and the Reset and Replay buttons float over the top from `sm`; on phones they take their own row so they never cover the icon. Reset is `aria-disabled` (so focus stays) while the config is already the untuned default, and is icon-only on phones.
- **Zoom.** It uses CSS `zoom`, so the icon renders exactly as configured (absolute stroke included) and stays crisp. "Fit" is the largest zoom at which the icon times `OVERSHOOT` (2, enough for a full-bounce pop peaking near 1.9×) fits the stage's shorter side, capped at 16×. A fixed zoom that would crop is held back, and the caption says so: "2.3× preview (4× would crop)".
- **Real-size strip.** The icon at 16, 24 and 48 px, with mono labels, under a faint stage-ink rule.
- **Replay** restarts the main and strip icons. It does the same as the panel's Replay action.
- The preview icons use `ignoreReducedMotion`, because here the animation is the thing being tuned. They are not remounted when the trigger changes: the Engine plays a switch to mount, loop or in-view itself, and lets a play under way finish.

#### Controls

One DialKit panel, "Icon": Replay, Reset to default, Trigger (Hover, Click, In view, Mount, Manual), Speed (0.5–2), Intensity (the icon's own range, only when its motion file declares the dial), Loop (only when declared, which needs a seamless motion), Size (16–128), Stroke width (1–2.5) and a Colour folder. `panel.ts` maps config to controls and back through `fitConfig` (`lib/config`), the same clamp the URL parser uses.

- **Colour control.** DialKit would turn the string `currentColor` into a text field, so colour is a "Use Custom Color" toggle plus a swatch. On uses the swatch; off uses `currentColor`. The swatch shows `#10b981` until one is picked.
- **Fresh on every visit.** The page keys the editor by icon, and the editor keys itself on `useRouter().bfcacheId`: a link (push or replace) opens it afresh at the icon's defaults or the link's params, while Back/Forward restores the page Cache Components kept in `<Activity>`.
- **Reset to default** (stage button or panel) returns to the icon's defaults with a fresh panel id.

#### Icon list (`icon-list.tsx`)

- **Header.** A mono count ("2,151 icons" or "34 found"), the list/grid view switch (`Segmented` icon) and a search field (36 px on fine pointers).
- **Views.** List rows are 36 px (44 px in the touch dialog) with a 16 px glyph and the name. The icon-only grid has 48 px tiles (56 px on touch), at least 44 px wide (52 px), a 4 px gap and 20 px glyphs. In the grid, the name appears in a fixed-position ink tip placed above the tile (below it near the top) and kept on screen. The view is remembered in `localStorage["quiver:icon-list-view"]`.
- **Current icon.** In the list it is a `--surface-2` row with 500 weight and an accent glyph. In the grid it gets an `--accent-soft` fill and an `--accent-line` inset ring. It is centred on open; a view's saved scroll is restored if the current icon is visible there.
- **Scroller.** No visible scrollbar (`scrollbar-none`). A 10 px fade mask at the top and bottom shows there is more. Virtualized on its own scroller with 8 rows of overscan.
- **Keyboard.** Roving tabindex. Arrow keys (left and right in the grid too), PageUp/PageDown, Home and End. ArrowUp from the first row goes back to search. ArrowDown from search enters the list, and Enter in search opens the first result. Query and scroll survive switching icons (module-level state).
- **Data.** Names, tags and aliases come from the lazy `icon-index` chunk (about 70 kB gzipped). Shapes come from the `icon-glyphs` chunk once the browser is idle (about 100–110 kB gzipped). Both are fetched once and shared by every editor page. Links prefetch on hover or focus. `open()` pushes `editorHref(name)` with no query, so a new icon opens untuned.
- **Phone dialog.** A full-height `<dialog>` with its own 56 px title bar ("Icons" and "Close") and the touch-density list, focused on open. It is closed on unmount, so a hidden page can never leave the next one inert.

#### Code section (`code-section.tsx`)

```
Installation                                    CLI │ Manual     (tabs; accent underline)
──────────────────────────────────────────────────────────────
 ① Add the Quiver registry (once per project)
 │  Run this in a project set up for shadcn…
 │  ┌ [npm|pnpm|yarn|bun] ─────────────────── [Copy] ┐
 │  │ npx shadcn@latest registry add @quiver-svg=…/r/{name}.json │
 │  └──────────────────────────────────────────────┘
 │  Or add it to components.json by hand:  [components.json frame]
 ② Add the icon
    It adds components/icons/bell.tsx with your settings and installs motion.
    [npx shadcn@latest add @quiver-svg/bell]

Usage
──────────────────────────────────────────────────────────────
 Import it like any component. Props, triggers and the ref API are in the docs.
 [example.tsx frame]
```

- 40 px padding at the top (56 px from `lg`), 80 px at the bottom, 56 px between Installation and Usage. Headings are 20 px/600 with a hairline under them.
- **Steps.** A 28 px numbered circle (mono, `--surface-2`, `--line-strong` ring) and a vertical `--line-strong` rule joining the steps.
- **CLI** (the default tab). For the untuned default, two steps: register the namespace (or edit `components.json`), then `add @quiver-svg/<name>`. For anything tuned, including Normal at its default (`?mode=normal`), one quoted direct-URL command that needs no setup. The npm/pnpm/yarn/bun switch applies to every command on the site and is remembered in `localStorage["quiver:package-manager"]`.
- **Manual.** Step 1 is `npm i motion` (per package manager). Step 2 is the file `components/icons/<name>.tsx|jsx`, with a TS/JS switch. Files longer than 26 lines fold to 22 lines behind a gradient and a "Show all N lines" button, then "Fold the file" (which scrolls the frame back into view if needed). Results are tagged with their inputs, so a stale file is never shown as current. While generating, the frame is `aria-busy`, shows the last result or "Generating…", and Copy is disabled.
- The tab, language and package manager survive icon switches. Both tab panels stay mounted, so the file keeps generating in the background.

#### Shared-link hydration and URL mirroring (`useUrlState`)

1. On mount, a **layout effect** reads `location.search`. If it has params, it parses them with `configFromSearchParams(params, customDefault)` and calls `load(parsed)`.
2. `load` holds the config in `hydrating` (shown meanwhile), selects that config's tab and, for Normal, sets the layer layout so the folders rebuild.
3. Once DialKit has registered that tab's panel, an effect calls `setValues(...)`, or `resetValues()` for either default, then clears `hydrating`.
4. From then on, every config change is mirrored with `history.replaceState`: no navigation and no history entries. The untuned Custom config clears the query.

A layout effect is used because its updates render synchronously, like a click's. Without single-render loading, DialKit briefly renders a removed control with no value and throws. `flushSync` is not an option, because React rejects it inside an effect.

### 6.4 Docs (`/docs`)

A static page. Every example is written against `bell`, generated by the Engine at build time. `lib/docs/docs.test.ts` type-checks every snippet against that generated file, so the docs cannot drift from the export.

```
xl (1280+): 11rem │ 40rem article │ 15rem
┌───────────────┬───────────────────────────────────────────┬───────────────────┐
│ On this page  │ Using the generated component  ← serif    │ ┌ Try it on bell ┐│
│ ┃Install with…│ Every icon you install or copy…           │ │ [🔔] tile      ││
│  Copy and use │                                           │ │ Hover the bell…││
│  Props        │ ───────────────────────────── (hairline)  │ │[Open the bell  ││
│  The config…  │ Install with shadcn  #                    │ │  editor →]     ││
│  Overrides    │ P …  [Terminal frame] [components.json]   │ │ Browse all icons││
│  Triggers     │ ───────────────────────────────────────── │ └────────────────┘│
│  Ref control  │ Props  #   [hairline reference table]     │  sticky at        │
│  Reduced…     │ …                                         │  header + 2.5rem  │
│ (sticky rail, │                                           │                   │
│  accent left  │                                           │                   │
│  bar = current)                                           │                   │
└───────────────┴───────────────────────────────────────────┴───────────────────┘
lg (1024–1279): 11rem rail │ article (max 44rem); try-it card closes the article
< lg: article only, with a sticky chip row under the header
```

- **Grid** (`docs.css`): 48 px column gap. Vertical padding `clamp(2.5rem…4.5rem)` on top and `clamp(5rem…8rem)` at the bottom. Below `xl` the article caps its children at 44rem (except the chip row, which runs edge to edge). At `xl` the article is 40rem.
- **Head.** The h1 "Using the *generated component*" (serif phrase) and a lead at 17–18 px, line height 1.65.
- **Sections**, in order: Install with shadcn, Copy and use, Props, The config object (with "Each layer"), Overrides, Triggers, Ref control, Reduced motion. Each section is 56–72 px below the last, has a hairline top and 40 px padding. Its h2 has a `#` anchor that appears on hover or focus and turns accent on hover.
- **Reading primitives** (`prose.tsx`):
  - `P`: 16 px, line height 1.75, max 40rem.
  - `Code`: `--surface-2`, radius 5.
  - `Note`: a hairline card with a bold leading label.
  - `CodeBlock`: the shared frame. A "Terminal" label means shell highlighting, and each line gets an unselectable `$ ` prompt, so Copy copies only the command.
  - `RefTable`: a `dl` set in hairlines with a 12.5rem mono name column and an optional type under the name. The visual header row appears from 640 px.
- **Triggers list.** Each trigger is a hairline row: the trigger in mono, its description, and a live `TriggerDemo`. The demo is a 56 px tile with bell playing its own Custom motion under that trigger, plus a Play, Stop or Replay button, or a "Hover it"/"Click it" hint from 640 px. A note "Reduced motion is on" appears only under reduced motion (`.docs-reduced-only`). The loop demo then never offers Stop (the uncommitted fix).
- **"On this page".** From `lg`, a sticky rail with a hairline left edge. The current section's link gets an accent left bar. Below `lg`, a chip row sticks under the header (z-30, `--bg` at 88% with blur) and scrolls sideways to keep the current chip centred (smoothly unless reduced motion). Both use the same scroll-spy: a section is current once its top passes the upper third of the viewport, and the last section is current at the very bottom.
- **Try-it card.** A hairline card with the live hover bell, "Try it on bell", the primary `ArrowLink` "Open the bell editor" and a quiet "Browse all icons". It sits in its own sticky column at `xl`. Below `xl` it closes the article, laid out as a three-column row from 640 px.
- `RegistryInstall` is a client component, so its commands use `useSiteUrl()` (the review screenshot shows `localhost:3002` for that reason).

### 6.5 Dev-only: `/dev/custom-preview`

The owner's taste check for Custom animations. It is not linked and has `robots: noindex`. The page calls `notFound()` when `NODE_ENV` is `production`, so the build prerenders it as a 404 (checked by e2e). Under `next dev` it shows:

- every hand-made icon as a card with three live previews (hover, loop and click), its motion line, why, its parts and its intensity cap
- one section per family rule, showing the icons that test that rule hardest (each direction, framed and badge cases)
- the whole-icon fallbacks (press and tilt)

Speed and Intensity sliders are shared by all cards.

### 6.6 Other routes

- **Not found.** There is no custom `not-found.tsx`, so Next's default 404 renders inside the root layout (header and footer).
- **`/r/*`.** JSON registry routes, see [section 11](#11-distribution-the-shadcn-registry).

### 6.7 Request and data flow

```mermaid
flowchart TB
  subgraph Build["next build"]
    LS["the old icon package JSON<br/>+ aliases.json + categories.json"] --> CAT["lib/catalog"]
    CAT --> P1["/ (shapes and motion lines of shown icons)"]
    CAT --> P2["/icons (full catalog in RSC payload)"]
    CAT --> P3["/icons/&lt;name&gt; × 2,151<br/>(one icon's shapes)"]
    CAT --> P4["/docs (examples generated by the Engine)"]
    CAT --> P5["/r/registry.json"]
  end
  subgraph Browser
    P3 --> ED["Editor: DialKit panel → config"]
    ED <--> URL["URL query (replaceState)"]
    ED --> AI["&lt;AnimatedIcon&gt; preview"]
    ED --> GEN["generateComponent + Prettier → Manual tab"]
    ED --> CMD["install command (lib/registry)"]
    ED -.lazy.-> CH["icon-index / icon-glyphs chunks"]
  end
  subgraph Server["per request"]
    RI["GET /r/&lt;name&gt;.json?params"] --> ENG["configFromSearchParams → generateComponent"]
  end
  CLI["npx shadcn add @quiver-svg/&lt;name&gt;<br/>or the tuned URL"] --> RI
  CMD -.copied by user.-> CLI
```

---

## 7. Icon data

Every icon is three files in `icons/` (see the status note at the top): its art, its metadata and its motion file. `scripts/build-icons.mjs` checks each icon through `readIcon` (`lib/icons/source.ts`: the art's format and padding, the metadata against the fixed category list, the motion against the art, its declared dials and defaults, and that no moving part leaves the 24×24 box at its highest intensity) and writes `lib/icons/sources.generated.ts`. `lib/catalog` reads every icon through the same check and adds its tuning (`tuningFor`): `IconEntry` is the metadata, the art (`ArtNode[]`), the motion, and its defaults, ranges and dials. It exposes `getAllIcons()`, `getIcon(name)`, `getIconSummaries()`, `getCategories()` and `getFeaturedIcons()`.

---

## 8. The animation config and its URL format

`IconConfig` (`lib/engine/runtime.tsx`, re-exported by `lib/config`) is `{ trigger, loop, speed, intensity, size, strokeWidth, color }`. `BASE_CONFIG` is every icon's default (hover, loop off, speed 1, intensity 1, size 24, stroke 1.5, `currentColor`); an icon's motion file may override any field. `RANGES`: speed 0.5–2 (step 0.05), intensity the icon's own range (step 0.05), size 16–128 (step 1), stroke 1–2.5 (step 0.25). `fitConfig` clamps and snaps candidate values into those ranges and keeps dials the icon doesn't show at its defaults; the panel and the URL parser both use it.

**URL** (`lib/url-state`): for example `/icons/bell?trigger=click&speed=1.5&intensity=0.75&loop=1&color=ff0000`. Params are `trigger`, `loop` (`1`/`0`), `speed`, `intensity`, `size`, `stroke` and `color` (hex without `#`, or `currentColor`); each is left out at the icon's default, so an untuned icon has an empty query. Parsing never throws: unknown params (including the old `mode` and `layer`) are ignored and bad values fall back to the default. `editorHref(name, query)` builds editor links.

---

## 9. The Engine

`lib/engine` is one module with two outputs: the live `<AnimatedIcon>` and `generateComponent()`. Both run the same code.

### One runtime, two outputs

```mermaid
flowchart LR
  R["runtime.tsx<br/>// #region runtime … // #endregion"] -->|"npm run engine:runtime<br/>(predev / prebuild / pretest)"| S["runtime-source.generated.ts<br/>RUNTIME_BODY (TS), RUNTIME_BODY_JS,<br/>RUNTIME_IMPORTS(_JS)"]
  R -->|imported directly| A["animated-icon.tsx<br/>&lt;AnimatedIcon nodes defaults /&gt;<br/>live preview"]
  S --> G["generate.ts<br/>generateComponent({ name, nodes, config, language })"]
  G -->|Prettier, lazy import| F["bell.tsx / bell.jsx<br/>header + 'use client' + imports +<br/>BellConfig + Bell + runtime body"]
```

- **`runtime.tsx`** (about 1,130 lines) holds everything between `// #region runtime` and `// #endregion`: the types, presets, stroke drawing, `LayerGroups`, `PartGroups`, `usePrefersReducedMotion` and `useAnimatedIcon`. The region is pasted **verbatim** into every generated file, and the live preview imports the same code, so preview and export cannot drift. Rules for editing it:
  - Import only from `react` and `motion/react`: one named import per module, above the region, with inline `type` modifiers.
  - Write it for the people who will read it in their own repo.
  - Put comments meant for JS users on code, not on type declarations (those are removed from the JS flavour).
- **`scripts/generate-runtime-source.mjs`** snapshots the region and its imports into `runtime-source.generated.ts` (committed). The TS flavour is kept as written. For JS, top-level type and interface statements are removed with their doc comments, then sucrase strips annotations and keeps JSX. Run `npm run engine:runtime` after editing the runtime if you call `npx vitest` directly.
- **`generate.ts`** writes, in order:
  1. a header comment (upstream ISC credit, usage, how overrides work)
  2. `"use client"`
  3. merged and sorted imports
  4. `export const <Name>Config` (a literal printer that writes `Infinity`, which JSON cannot)
  5. `export const <Name> = forwardRef(…)`, rendering `<motion.svg {...svgProps}><LayerGroups …>` with the shapes as JSX
  6. `export default`
  7. the runtime body
  
  It then formats with Prettier (`babel-ts` or `babel`), loaded on first use. `componentName("alarm-clock-check")` gives `AlarmClockCheck`. A leading digit gets an `Icon` prefix.
- **`animated-icon.tsx`** is the live component. `defaults` is the full config, and `config` is the same override prop the exported component takes.

### The component contract (exported and live)

- **Props:**
  - `config` is an override: `style` and `custom` are merged key by key, `layers` is replaced, and `custom: null` turns Custom off so the layers play.
  - `size`, `color`, `strokeWidth` and `absoluteStrokeWidth` win over `config.style`.
  - `ignoreReducedMotion` opts out of reduced motion.
  - Any other SVG or Motion prop goes to the `<svg>`.
- **Ref:** `{ start(), stop() }`. With layers, `start()` stops and plays from the beginning. A Custom animation already playing plays on to its end instead. `stop()` halts where it is and ends a loop.
- **SVG defaults:** `viewBox="0 0 24 24"`, `fill="none"`, round caps and joins, `overflow="visible"`. Absolute stroke width is `strokeWidth × 24 / size`.

### Presets

Every preset ends where it starts: the icon at rest.

| Preset | Acts on | Keyframes |
|---|---|---|
| draw | shapes | `progress [0,1]` (drawn by the runtime), `opacity [0,1]` with lead `{ opacity: 0.25 }` |
| fade | shapes | `opacity [0,1]` |
| rotate | group | `rotate [0,360]` |
| pop | group | `scale [0,1]` |
| pulse | group | `scale [1,1.15,1]` |
| bounce | group | `y [0,-4,0,-1.5,0]` |
| float | group | `y [0,-2,0]` |
| shake | group | `x [0,-1.5,0,1.5,0,-1.5,0,1.5,0]` |
| wiggle | group | `rotate [0,-12,0,10,0,-6,0,4,0]` |

Distances are in viewBox units. An unknown preset falls back to `draw`. `draw`, `fade` and `pop` are entrances (`enters`): in a repeat or loop they leave the way they came in, played backwards, instead of jumping from shown to hidden.

**How draw-on works.** The runtime draws strokes itself (`drawStroke`, `trace`) instead of using Motion's `pathLength`. Motion only animates a plain number, `progress`, and the opacity lead.

- Each frame, the dash is written from scratch in the stroke's own units (`getTotalLength()`): one dash, then a gap longer than the stroke. So nothing appears early at the far end, and nothing a previous play left behind can affect the next one.
- A path made of several subpaths is hidden while it draws. Two stand-ins (`data-stroke-piece`) draw it as one pen stroke instead of all subpaths at once.
- At progress 1 the dash comes off in the same frame, so the last frame of a draw is the old upstream set's static markup.
- `settle()` strips dash attributes and inline opacity from every shape after a draw or fade, when a run starts, and when reduced motion completes a run. A finished icon matches the static icon attribute for attribute.

**Timing.**

- A tween is `{ type: "tween", duration, ease }`. A spring is `{ type: "spring", bounce, visualDuration }`, and springs end within `restDelta: 0.0005`.
- Motion springs take only two keyframes, so a multi-keyframe preset on a spring plays as a **kick**: keyframes `[rest, rest]` plus a starting velocity (`kickVelocity`) that peaks at the preset's first offset.
- On tweens, shake and wiggle swing like a pendulum. Legs back to rest use the reversed curve (`swingEase`). Bounce's fall speeds into the floor.

### Targeting, layers and composition

- `LayerGroups` wraps the shapes in one `<g data-layer={i}>` per layer, layer 0 outermost. Every layer gets a group, so shapes don't remount when a preset changes. A transform layer targeting parts also wraps each shape in `<g data-part={i}>`.
- `draw` and `fade` animate the shapes themselves. Transform presets never animate a shape: `whole` moves `[data-layer=i]`, and `parts` moves each `[data-part=i]`, staggered by `delay + i × stagger`. Because each layer has its own element, stacked transforms compose.
- Every group has `transform-box: fill-box; transform-origin: center`, so pulses and wiggles turn about their centre.
- The `<svg>` has `overflow="visible"` and no site container clips an animating icon.

### Sequencing (layers)

`start()`:

1. Stops everything and bumps a run counter.
2. Returns if reduced motion applies.
3. Snaps every layer to rest.
4. Walks the layers: a `together` layer starts with the previous one; an `after` layer awaits the previous layer's promise, repeats included.
5. Plays each layer's repeats itself (not through Motion's `repeat`): every target, staggered; wait for all; optional `repeatDelay`; next pass.

A `loop` trigger restarts once the whole sequence finishes, if the run is still current. A layer that repeats forever means later `after` layers never start.

### Choreographies (Custom)

```ts
type Choreography = {
  parts: Record<string, { shapes?: number[]; pivot?: [x, y]; symmetry?: number }>; // none = every shape
  steps: ChoreographyTrack[][];  // in order; a step's tracks play together
  maxIntensity: number;          // most intensity can scale before a part leaves the 24×24 box
};
type ChoreographyTrack = { part; duration; delay?; ease?; times? } & (
  | { keyframes: { rotate?, turn?, x?, y?, scale?, scaleX?, scaleY?: number[] } } // each starts and ends at rest
  | { draw: true; stagger?; from?: "start" | "end" }                    // draws the part's shapes on
);
```

- **Rendering.** `PartGroups` wraps each shape of a moving part in `<g data-motion-part="<name>">`, in the old upstream set's drawing order. Each part group also holds a non-painting guide `<rect data-pivot>`, 96 units square and centred on the pivot. Motion turns an SVG element about the centre of its fill box, so the guide puts that centre on the pivot. The runtime's shape selector skips guides.
- **Playback.** Steps play in order. A step's tracks start together, each after its own `delay`, and the next step waits for all of them. Moves are tweens with the track's ease, or a sine in-out per leg. Draw tracks reuse the draw preset. `from: "end"` draws from the last point back (a check's short arm first).
- **A new start never snaps.** While a Custom play is running, a new `start()` (re-hover, click, ref call) is ignored and the play finishes. A config change takes effect afterwards (`latestStart`).
- **Speed** divides every duration and delay, clamped to 0.25–3. **Intensity** scales each keyframe's distance from rest (`REST`: 0, or 1 for scales). It is clamped to `[0.25, min(2, maxIntensity)]` and never changes order or timing.
- **Turns** (`turn`, in whole turns) are never scaled by intensity. The last value is a whole number, or a multiple of `1/symmetry` (the settings gear: `symmetry: 6`, `turn: [0, 1/3]`). The part is put back at 0° in the same frame. A turn can carry `x`, `y` and `scale` on the same track, so a part can shrink a little while it turns and keep its corners in the box.
- **Loop.** After each cycle the icon rests on its static frame for `REST_BEAT` (0.6 s ÷ speed), then plays again.
  - A choreography that only turns spins on instead: linear at its average speed, `repeat: Infinity` over a whole turn, with no seam.
  - A spin that should stop brakes: it slows evenly (`BRAKE_EASE`, at least `BRAKE_MIN` 0.25 s) to the next resting angle and stops there.
  - Draw tracks undraw (backwards) before drawing again, so the icon never wipes to empty.
- **End frame.** Every keyframe track starts and ends at rest, so a finished run leaves `transform: none` on every group and every shape exactly static.

### Triggers

| Trigger | Wiring |
|---|---|
| hover | Motion `onHoverStart` |
| click | Motion `onTap` (`onClick` is typed as a possible MotionValue and fails the strict type check) |
| mount | Plays in a mount effect |
| loop | Plays on mount, restarts after each full sequence (or spins on) |
| in-view | Motion `inView()`: first time it enters, once per mount. Plays immediately without `IntersectionObserver`. |
| manual | Only `ref.start()` |

The trigger effect depends on `[trigger]` only and calls the latest `start` through a ref, so editing the config doesn't replay mount animations. Unmount calls `stop()`.

### Reduced motion

`usePrefersReducedMotion()` is the runtime's own `useSyncExternalStore` over `matchMedia("(prefers-reduced-motion: reduce)")`. Motion's `useReducedMotion` caches globally and can't be toggled in tests. Under reduced motion `start()` returns without animating, and the rest state is the final state. If the setting turns on mid-animation, running controls complete and pending layers are cancelled. `ignoreReducedMotion` opts out; the editor playground and the hero (once the visitor asks) use it.

---

## 10. Icon motion

Each icon's motion is authored by hand in `icons/<name>.motion.ts` (an `IconMotionFile`: parts with pivots, ordered steps of keyframe tracks, an intensity range, `seamless`, the dials it supports and its own defaults), following `docs/motion-brief.md` and the `svg-icon-motion` skill. There are no generated tiers.

## 11. Distribution: the shadcn registry

### What Quiver serves

| URL | Handler | Content |
|---|---|---|
| `/r/registry.json` | `app/r/registry.json/route.ts` (prerendered) | Index: `name: "quiver"`, `homepage: https://quiver-svg.com`, every icon by name, no file contents |
| `/r/<icon>.json` | `app/r/[item]/route.ts` (dynamic) | One `registry:component` item whose single file is the icon's **Custom** component in TypeScript |
| `/r/<icon>.json?<params>` | same | The same item, with the share-link params as the config (Custom tuning, or Normal) |

Each item has `name` (the upstream name), `title` (the component name), `type: registry:component`, `dependencies: ["motion"]` and one file with `target: "@components/icons/<name>.tsx"`. An unknown icon, or a path without `.json`, returns a JSON 404.

**Headers** (`registryHeaders` in `lib/registry/item.ts`). Every response is JSON with `Access-Control-Allow-Origin: *`.

| Request | `Cache-Control` |
|---|---|
| Index, and items with no query | `public, max-age=300, s-maxage=86400, stale-while-revalidate=604800` |
| Tuned items | `private, max-age=300` (some CDNs ignore the query in their cache key) |

**Why route handlers rather than `shadcn build`.** There are 2,151 icons times any config, and the source is generated by the Engine. Route handlers mean nothing is committed per icon, tuned configs use the editor's query string, and the output is always the current Engine's. `shadcn registry validate` therefore only reports that per-icon source files are missing, which is expected.

### Consumer side

```bash
# once per project (needs components.json; run `npx shadcn@latest init` if missing)
npx shadcn@latest registry add @quiver-svg=https://quiver-svg.com/r/{name}.json
# or add {"registries": {"@quiver-svg": "https://quiver-svg.com/r/{name}.json"}} to components.json

npx shadcn@latest add @quiver-svg/sparkles @quiver-svg/bell-ring
npx shadcn@latest search @quiver-svg -q bell

# a tuned icon installs from its URL (quoted: ? is a glob in zsh, & backgrounds the command)
npx shadcn@latest add "https://quiver-svg.com/r/bell-ring.json?trigger=loop"
```

```tsx
import { BellRing } from "@/components/icons/bell-ring";
<BellRing size={32} />
```

`lib/registry/index.ts` builds every command for npm (`npx`, `npm i`), pnpm (`pnpm dlx`, `pnpm add`), yarn (`yarn dlx`, `yarn add`; Yarn 2+) and bun (`bunx --bun`, `bun add`). `installsByName(config)` is true only for the untuned default. Anything else installs from `registryItemUrl`.

The only dependency is `motion` (React 18 or 19). DialKit, the old React icon package and Tailwind are not needed. The ui.shadcn.com directory lists only open-source registries, so Quiver is not listed; consumers add the namespace themselves.

### `NEXT_PUBLIC_SITE_URL`

`lib/site-url.ts` reads it, without trailing slashes, into `CONFIGURED_SITE_URL`. `SITE_URL` is that value or `http://localhost:3000`. It is **inlined at build time**. It feeds the namespace template, tuned install URLs and `metadataBase`. The registry index's `homepage` comes from `site.url`, which is hard-coded.

When it is unset:

- `next.config.ts` warns during a production build.
- Server HTML shows localhost.
- In the browser, `useSiteUrl()` swaps in `window.location.origin` after hydration, so a preview deploy never shows localhost.

### Build and run

```bash
export NEXT_PUBLIC_SITE_URL=https://quiver-svg.com
npm ci
npm run build        # prebuild regenerates the runtime snapshot; prerenders about 2,159 pages
npm start            # next start, port 3000
```

It needs a Node server: `/r/<icon>.json` is generated per request, so a static export won't work. Locally, use `localhost` with `next dev` or `next start`, which listen on both IPv4 and IPv6 (a server bound to IPv4 only made the CLI time out on `::1`).

**New upstream icons need no code.**

1. Bump `the old icon package` and `the old React icon package` together.
2. Run `npm run catalog:categories` and `npm run catalog:aliases`.
3. Add catalog rows for the new names (the catalog test fails until you do).
4. Run `npm test` and `npm run build`.
5. Deploy. CDNs may serve the old index for up to a day unless purged.

---

## 12. Hosting and DNS

Nothing is configured yet. There is no linked host and no host config file in the repo.

1. **Domain.** Confirm `quiver-svg.com` is registered to you and that you can edit its DNS.
2. **Host.** Pick one that runs a Next.js 16 Node server with route handlers and Cache Components: for example Vercel, Netlify, or `next start` behind a reverse proxy or CDN.
3. **Project.** Use Node 20+, `npm ci`, `npm run build` and `npm start`.
4. **Environment.** Set `NEXT_PUBLIC_SITE_URL=https://quiver-svg.com` in the production build environment. Preview deploys can leave it unset.
5. **DNS.** Add exactly the records the host shows: the apex as `A`/`AAAA` or `ALIAS`/flattened `CNAME`, `www` as a `CNAME`, plus any `TXT` verification. Lower the TTL before switching.
6. **Canonical host.** Redirect `www` to the apex. Registry fetches must never hit a redirect.
7. **HTTPS.** Let the host issue the certificate and enforce HTTPS. If you use CAA records, allow the host's CA.
8. **CDN.** Respect the origin's `Cache-Control`, keep the query in the cache key, and purge after deploys that change icons or the Engine.
9. **Verify.** `curl -sI https://quiver-svg.com/r/registry.json` should show 200, JSON, `public` caching and CORS `*`. A scratch app's `registry add` and `add @quiver-svg/sparkles` should work. The editor and `/docs` should show the real domain.

---

## 13. Testing

### Unit tests (Vitest, jsdom): 22 files, 2,788 tests

The convention is **no unit tests for UI**. Unit tests sit at public seams, and UI behaviour is covered end to end. Many tests run once per icon or per family member, which is why the count is high.

| Area | Files | What they check |
|---|---|---|
| Engine | `lib/engine/{engine,presets,layers,playback,motion,choreography}.test.tsx` | The generated component across all 7 element types; styles, JS output, props and overrides; triggers, in-view and reduced motion; every preset; draw-on endpoints and the closed-shape seam; stacked transforms; together/after sequencing and repeats; choreography parts, pivots, steps, speed, intensity caps, loops, turns and brakes; **preview markup equal to export markup** |
| Custom | `lib/custom/{custom,hand-made,families,families-played,catalog}.test.*` | Every hand-made and family choreography: real shapes, tracks ending at rest, 400–900 ms, inside the box at `maxIntensity` (via `test/outline.ts`), no squash flips; played components rest on the exact static frame; no icon draws its parts one after another; directional families move the right way; the catalog equals the live resolution |
| URL state | `lib/url-state/url-state.test.ts` | Round-trips, fallbacks, the 3-layer cap, `mode`, the Custom default, old links opening in Normal |
| Registry | `lib/registry/{install,item,site-url}.test.*`, `app/r/[item]/route.test.ts` | Commands per package manager, item and index shape, every hand-made icon compiling and type-checking as installed, headers, the site-URL fallback |
| Catalog and search | `lib/catalog/catalog.test.ts`, `lib/icon-search/search.test.ts` | Categories, featured names, ranking |
| Docs | `lib/docs/docs.test.ts` | Every snippet type-checks against the generated bell |
| Site | `test/theme-tokens.test.ts`, `lib/code/highlight.test.ts`, `lib/site-icons.test.ts` | Contrast, highlighting keeps the text, site and interface icons pass the library's art and motion checks |

Helpers: `test/compile-component.ts` compiles generated source with sucrase and evaluates it with only `react` and `motion/react` resolvable. `test/typecheck.ts` type-checks it strictly against the real types. `test/outline.ts` samples outlines for box checks. Engine tests stub `matchMedia` and `IntersectionObserver`. Motion animations run in real time in jsdom.

### End-to-end (Playwright)

`playwright.config.ts` has two Chromium projects, each with its own web server:

- **`chromium`** runs every spec against a production build (`npm run build && npx next start -p $E2E_PORT`, default port 3100), with DialKit's `productionEnabled` as deployed.
- **`dev`** runs only tests tagged `@dev` against `next dev` (port `E2E_PORT + 1`) with a 120 s timeout. React logs some warnings only in development, so the no-console-error tests live here.

| Spec | Covers |
|---|---|
| `editor.spec.ts` | Dials update the URL and code; copy; install by name vs URL per package manager; keyboard tabs and fold; shared links survive refresh; layers add/remove/round-trip; out-of-range links; panel Replay; switching icons opens defaults and Back restores; Reset and Reset layer; no versions UI; 4× zoom never crops |
| `custom.spec.ts` | Opens on Custom with only its controls; each tab keeps its tweaks; `mode=normal` links and Reset; bell rings and ends on its static frame, in the editor and as a shadcn-installed component bundled with rolldown |
| `custom-preview.spec.ts` | The dev preview's live cards; a 404 in production |
| `icon-sidebar.spec.ts` | List and grid, current icon in view, view remembered, grid search, arrow keys, no scrollbar, phone dialog |
| `open-icon.spec.ts` | Opening icons causes no long tasks (guards the DialKit versions freeze) |
| `landing.spec.ts` | Walkthrough command and package manager, Manual file, hero has no versions UI, close and footer share the last screen, no sideways scroll |
| `docs.spec.ts` | Namespace setup and install by name |
| `header.spec.ts` | Header never covers content; anchors land below it; DialKit headers stick below it |
| `nav-indicator.spec.ts` | Indicator placement, slide between links, instant under reduced motion |
| `site-icons.spec.ts` | Theme toggle, arrow and copy-check motion, and their reduced-motion behaviour |
| `overflow.spec.ts` | Nothing past the screen edge on every page across widths |

`reuseExistingServer` reuses any server on those ports locally, even another checkout's. Pass unique `E2E_PORT` values or set `CI=1`.

---

## 14. Scripts, environment and maintenance

### Scripts

| Command | What it does |
|---|---|
| `npm run dev` | `next dev` (predev regenerates the runtime snapshot) |
| `npm run build` | `next build` (prebuild regenerates the snapshot) |
| `npm start` | `next start` |
| `npm run lint` | ESLint |
| `npm test` / `npm run test:watch` | Vitest (pretest regenerates the snapshot) |
| `npm run test:e2e` | Playwright |
| `npm run engine:runtime` | Snapshot `runtime.tsx` into `runtime-source.generated.ts` |
| `npm run icons:build` | Check `icons/` and index it into `lib/icons/sources.generated.ts` (before dev, build and test) |

### Environment variables

| Variable | Where | Purpose |
|---|---|---|
| `NEXT_PUBLIC_SITE_URL` | Build | Public origin for commands and `metadataBase` |
| `E2E_PORT` / `E2E_DEV_PORT` | Tests | Playwright server ports (3100 / +1) |
| `CI` | Tests | Fresh servers, one retry, `.only` forbidden |

### Visitor preferences (localStorage)

| Key | Values | Set by |
|---|---|---|
| `quiver-theme` | `dark`, `light` | Theme toggle |
| `quiver:package-manager` | `npm`, `pnpm`, `yarn`, `bun` | Every package-manager switch |
| `quiver:icon-list-view` | `list`, `grid` | Editor sidebar |

`createStoredPreference` (`lib/stored-preference.ts`) is a `useSyncExternalStore` store that falls back to memory when storage throws. Playground background and zoom, install tab and code language are kept in module memory only, for the session.

### Maintenance recipes

- **Edit the design system.** Change tokens in `globals.css` for both themes and run the contrast test. Add a page-specific rule only to that page's stylesheet, using that page's class prefix. After editing CSS, Turbopack's cache has sometimes served stale styles: stop the server, delete `.next/dev` and `.next/cache`, and restart.
- **Edit the runtime.** Keep the region rules (section 9), run `npm run engine:runtime` and commit the snapshot.
- **Add a hand-made choreography.** Follow `docs/motion-brief.md`, then:
  1. Add an entry to `HAND_MADE`, naming parts by shape index with real pivots and every track starting and ending at rest.
  2. Comment what moves and why.
  3. Set `maxIntensity` to what `highestIntensity()` reports (capped at 2).
  4. Mark its catalog row `hand-made` with the same parts.
  
  The tests then hold it to the box, end frame, duration and reduced motion, and the preview page picks it up.
- **Add a family rule.** Add it to `FAMILIES` in the right order with globs and a resolver, add its `rules` row in the catalog, update member rows, and add representative icons to `SHOWN` in the preview page.
- **Add a config field.** Add the type in the runtime, the default in `lib/config`, a URL param (omitted at default, with a parse fallback), and a panel control using `RANGES`.
- **Update upstream.** See section 11. If `site-icons.test.ts` fails, copy the new shapes into `SITE_ICON_NODES`.

---

## 15. Decisions, limitations and open items

### Decisions

- **One motion per icon.** The editor, `/icons` previews, links without params, Reset, copied code and `@quiver-svg/<name>` all give the icon's motion at its defaults; a tuned config installs from its URL.
- **CLI first.** The code section opens on the CLI tab. The full file is one click away under Manual.
- **Closed source.** Distribution is the site and its registry only. There is no licence notice: every icon is original.
- **Registry from route handlers**, not `shadcn build`.
- **No settings carry over between icons.** Each icon opens at its defaults. Reset is "as opened".
- **One set of ranges** (`RANGES`) for sliders and URLs.
- **Old links stay Normal** if they carry any Normal-only param.
- **Pivot guides** instead of measured origins (jsdom has no `getBBox`, and measuring could differ between preview and export).
- **sugar-high over Shiki**: synchronous, about 10 kB, identical on server and client, fast enough to re-highlight on every dial change.
- **DialKit versions hidden** with CSS and `versions="menu"` (the screenshot freeze).
- **Dark by default**, ignoring the OS.
- **One authored entrance, no scroll reveals.** The only things that move on the site are icons and the nav indicator.

### Known limitations

- **`/icons` payload.** It ships the whole catalog (about 213 kB gzipped) so search and the grid are instant.
- **Prettier on every editor open.** The Manual panel is mounted from the start, so every editor open loads Prettier and generates the file.
- **Intensity above the cap.** The slider goes to 2 for every icon, but each choreography clamps to its own `maxIntensity` (for example basketball 1, bell 1.4, tilt 1.2), so the top of the slider can do nothing.
- **Icons that fill their box** travel little. Spinning arrows with far corners shrink slightly while they turn.
- **Geometry-based family matching.** A new upstream icon whose shapes differ from its family's may fall to its fallback without notice. The catalog test fails until its row says so.
- **Repeat forever** blocks any later `after` layer. Switching a layer between transform+parts and other modes remounts shapes.
- **Custom and the `config` prop.** A Custom component ignores a `layers` override until `custom: null` is passed with it.
- **Colours** are hex or `currentColor` only; named or `rgb()` colours can't be represented in the URL.
- **CDN delay.** Registry caches can serve a day-old index after an icon upgrade unless the host purges.
- **Landscape tablets.** The walkthrough's code area can be squeezed on short landscape tablets.

### Open items before launch

1. **Hosting and DNS** (section 12), including `NEXT_PUBLIC_SITE_URL` in the production build.
2. **Post-deploy check**: the `curl` checks and a real `registry add` and `add @quiver-svg/<name>` against quiver-svg.com. The registry has only been verified against a local production server.
3. **`README.md`** is still create-next-app boilerplate. Replace it or point it here.
4. **Assets.** `public/` holds only unused create-next-app SVGs, `app/favicon.ico` is the default, and there is no Open Graph image although the landing declares a large-image Twitter card. `eslint.config.mjs` still ignores `public/assets/**` from a removed "moments" loader.
5. **`DESIGN.md`.** The direction contract says the build "ends with the finish review, the verdict, DESIGN.md". Section 4 of this file covers the design system, but no `DESIGN.md` exists yet.
6. **Commit the pending work**: the reduced-motion fix in `app/docs/trigger-demos.tsx` and the `.gitignore` additions.
7. **150 planned hand-made icons** play their fallback until they are built.

---

## 16. Glossary

| Term | Meaning |
|---|---|
| **Engine** | `lib/engine`: the runtime shared by the live preview and every generated file |
| **Custom** | An icon's default animation: its fixed choreography, tuned only by speed, intensity, loop, trigger and colour |
| **Normal** | The preset-and-layers editor: up to three layers of nine presets |
| **Choreography** | Plain data describing a Custom animation: parts, pivots, steps of tracks, `maxIntensity` |
| **Hand-made / family / fallback** | The three Custom tiers: designed per icon, one design per family read from geometry, or a whole-icon press or tilt |
| **Static frame** | The icon's exact static art, which every animation must start from and end on |
| **Layer** | One preset with its target, timing, delay and repeats; layers start together or after each other |
| **Trigger** | What starts the animation: hover, click, loop, in-view, mount or manual |
| **Stage** | The `.stage` ground a live icon sits on (light, dark, checker or dots) |
| **Hairline** | A 1 px `--line` rule; the site's main structural device |
| **Accent voice** | Instrument Serif italic, at most one phrase per display heading |
| **Registry item** | `/r/<icon>.json`, what `npx shadcn add` downloads |
| **Direction contract** | `.impeccable/surfaces/app-page-tsx.md`, the design rules for the whole site |
