# Quiver: complete project documentation

Quiver is a set of original animated icons. Each icon is drawn by Quiver and has one motion authored for what it shows: a bell rings, a gear turns, an arrow travels. A developer tunes that motion with a few dials, then installs the icon with one shadcn command from the `@quiver-svg` registry, which the site serves itself, or copies the file. Every icon is one self-contained React file whose only imports are `react` and `motion/react`. The production home is **https://quiver-svg.com**. It is not deployed yet.

This document covers the whole repository: the product, the design system, the layout of every page, the icon format, the animation Engine, the registry, testing and operations. It is written for a developer who did not write the code. Where this document and the code disagree, the code wins.

---

## Contents

1. [Product](#1-product)
2. [Stack and tooling](#2-stack-and-tooling)
3. [Repository map](#3-repository-map)
4. [Design system](#4-design-system)
5. [Site chrome: root layout, header, footer](#5-site-chrome-root-layout-header-footer)
6. [Page layouts](#6-page-layouts)
7. [Icon sources](#7-icon-sources)
8. [The config and its URL format](#8-the-config-and-its-url-format)
9. [The Engine](#9-the-engine)
10. [Adding or changing an icon](#10-adding-or-changing-an-icon)
11. [Distribution: the shadcn registry](#11-distribution-the-shadcn-registry)
12. [Hosting and DNS](#12-hosting-and-dns)
13. [Testing](#13-testing)
14. [Scripts, environment and maintenance](#14-scripts-environment-and-maintenance)
15. [Decisions, limitations and open items](#15-decisions-limitations-and-open-items)
16. [Glossary](#16-glossary)

---

## 1. Product

Source: `PRODUCT.md` and spec #33 (`gh issue view 33`), delivered by tickets #34 to #37.

**Users.** React and Next.js developers who build with shadcn/ui. They are partway through building a product UI, already use a static icon set, and want icons that move well without writing or tuning motion code. Their job is to find the icon, check the motion looks right, install it with one command, and move on.

**Purpose.** To get a developer from "I need an animated bell" to a working component in their codebase in under a minute.

**Positioning.** Every icon is original and gets one authored motion that means something. It is not a generic draw-on applied to everything. The output is plain code the developer owns, installed through the standard shadcn CLI, and a tuned config is reproduced exactly from its URL.

**Product principles**

1. The icons are the proof: show them moving in real components rather than describing them.
2. One command to own it: the shortest path from seeing an icon to having its file.
3. Motion with meaning over motion for its own sake, in the product and on the site around it.
4. What you see is what you install: every demo links to the exact config it shows.

**Brand commitments.** The name is Quiver, the domain quiver-svg.com and the registry namespace `@quiver-svg`. The code is closed source: there are no GitHub links or MIT notices. Every icon is drawn by Quiver, so there is no third-party credit. Icon motion must mean something: one semantic motion per icon, seamless loops, no part-by-part draw-on, no broken strokes and no snap-back. The owner's quality bar is nan.fyi and svg.guide.

**Evidence rules.** The site shows the live icons, real generated code and real install commands. It never types an icon count into copy: every count and category list on the site is computed from the catalog (the `/icons` lead and counters, the landing specs, the docs' icon section). It has no testimonials, user counts, customer logos, benchmarks or press, and none may be invented. Pricing (none is planned) and an Open Graph image are undecided.

**The icons today.** 304 icons in 15 categories (Arrows, Interface, Communication, Files, Media, Commerce, Finance, Devices, Weather, Charts, Security, People, Maps, Time and Development), built in reviewed batches (spec #33). Twelve are featured: bell, settings, arrow-right, heart, search, download, mail, check, eye, rocket, camera and shopping-cart.

**The four surfaces and their modes:**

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
| `vitest` | ^5.1.2 | Unit tests (jsdom, Testing Library, `@vitejs/plugin-react`) |
| `@playwright/test` | ^1.65.1 | End-to-end tests against a production build and `next dev` |
| `sucrase` | ^3.35.1 | TypeScript to JavaScript for the runtime snapshot and the test compiler |
| `rolldown` | ^1.3.4 | Bundles a shadcn-installed component in one e2e test |
| `eslint` / `eslint-config-next` | ^9 / 16.4.6 | Next core-web-vitals and TypeScript rules |

Node 20 or newer is required. The icon scripts run TypeScript directly under Node through `scripts/ts-hooks.mjs`.

`AGENTS.md` warns that this Next.js version has breaking changes from older releases. Read `node_modules/next/dist/docs/` before writing Next code. It also enables an agent feedback pass written by `next dev`.

---

## 3. Repository map

```
AGENTS.md                 Agent rules written by `next dev` (Next 16 warning, feedback pass)
PRODUCT.md                Product truth: users, purpose, principles, constraints
README.md                 Short project overview; points here
documentation.md          This file
next.config.ts            Next flags, Tailwind loader rule, missing-site-URL warning
playwright.config.ts      Two projects: production build and next dev
vitest.config.mts         jsdom, test/setup.ts, @ alias
eslint.config.mjs         Next configs, ignores .claude, .agents, .taste-skill, public/assets
skills-lock.json          Agent skill lockfile

icons/                    Icon sources, one flat folder: <name>.svg, <name>.json, <name>.motion.ts

app/
  layout.tsx              Root layout: fonts, theme script, hero-entrance script, header, <main>, footer
  globals.css             The design system: tokens, Tailwind theme, shared component classes
  landing.css             Landing-only layout and the hero entrance
  page.tsx                Landing (server): reads the shown icons from the catalog, renders client demos
  favicon.ico, icon.svg, apple-icon.png  The Quiver mark (scripts/build-favicons.mjs writes them)
  opengraph-image.tsx     The site's Open Graph image (re-exported by icons/ and docs/)
  robots.ts, sitemap.ts, manifest.ts  Crawling and install metadata (see "Metadata and crawling")
  icons/
    page.tsx              /icons (server): every icon, its categories, the featured icons
    icon-browser.tsx      Search, categories, featured row, virtualized grid, hover previews
    icons.css             Browser-only hairline grids and tiles
    (editor)/             Route group: the editor shell, shared by every /icons/<name>
      layout.tsx          Persistent shell: the icon list and the workbench; sends the icon summaries once
      sidebar.tsx         Summaries context, the sidebar and phone dialog (current icon from the pathname)
      icon-list.tsx       Virtualized sidebar (list or grid) and the phone-width dialog
      editor-store.tsx    EditorIcon (the page's icon) -> the workbench, per-provider cache
      workbench.tsx       The editor: DialKit wiring, per-visit reset, URL hydration
      panel.ts            Config <-> DialKit controls
      panel-flip.ts       Rows that come, go or move between icons glide (WAAPI FLIP)
      playground.tsx      Stage, backgrounds, zoom, real-size strip, Reset and Replay
      code-section.tsx    Installation (CLI | Manual) and Usage
      editor.css          Editor-only: full-width header, DialKit restyled with site tokens
      [name]/
        page.tsx          /icons/<name> (server): static params, real 404s; renders <EditorIcon>
  docs/
    page.tsx              /docs (server): sections, examples generated at build time
    docs.css              Docs-only layout and reading styles
    docs-nav.tsx          "On this page" rail and the sticky chip row (scroll-spy)
    prose.tsx             Reading primitives: P, Code, Note, CodeBlock, RefTable
    registry-install.tsx  Client: shadcn setup and install commands with the live origin
    trigger-demos.tsx     Client: one live bell per trigger
  dev/contact-sheet/      Dev-only review sheet of every icon's frames (404 in production)
  r/
    [item]/route.ts       GET /r/<icon>.json[?params]: one registry item, generated per request
    registry.json/route.ts  GET /r/registry.json: the index, prerendered

components/
  site/                   Shared chrome and atoms: SiteHeader, NavLinks, ThemeToggle, SiteFooter,
                          FooterHeight, BrandLink, LogoMark, ArrowLink, CodeBlock, CopyButton,
                          Segmented, StaticIcon, InterfaceIcon
  landing/                HeroEditor, IconWall, Walkthrough, TuningShowcase, CloseInstall, PauseButton

lib/
  icons/                  source.ts (reads and checks an icon's three files, CATEGORIES),
                          normalize.ts (art normaliser), frames.ts (deterministic frame sampler),
                          geometry.ts and outline.ts (stroke points, box checks),
                          sources.generated.ts (index of icons/, written by icons:build)
  engine/                 runtime.tsx (shared runtime), animated-icon.tsx (live component),
                          generate.ts (code generator), runtime-source.generated.ts and
                          runtime-constants.generated.ts (snapshots), tests
  config/                 IconConfig re-exported, BASE_CONFIG, TRIGGERS, LOOPS, RANGES, tuningFor,
                          clampToRange, fitConfig
  url-state/              Config <-> query string, editorHref, useUrlState
  catalog/                Every icon read through the source check, with its tuning
  icon-search/            Ranked name/alias/tag search (client-safe)
  virtual/                useVirtualGrid
  registry/               Install-command builders, registry items, useSiteUrl, usePackageManager
  docs/                   /docs content and snippets, generated from the Engine
  landing/                Landing demo data: PICK_ICONS, SHOWCASE_ICON, MOTION_LINES, configs
  code/                   sugar-high wrapper
  site.ts, site-url.ts    Site name, URL, nav links; NEXT_PUBLIC_SITE_URL resolution
  site-icons.ts           The site's own icons: still INTERFACE_ICONS, animated SITE_ICONS
  stored-preference.ts    localStorage-backed visitor preferences
  theme.ts                Theme get/set/subscribe and the pre-paint script

scripts/
  build-icons.mjs         npm run icons:build: check icons/ and write lib/icons/sources.generated.ts
  normalize-icon.mjs      npm run icons:normalize: rewrite icon art into the source format
  generate-runtime-source.mjs  npm run engine:runtime: snapshot the runtime region
  ts-hooks.mjs            Node module hooks so the scripts can import the TypeScript modules
docs/motion-brief.md      The rules every icon motion follows
test/                     Vitest setup, compileComponent, typecheck, theme contrast test
e2e/                      Playwright specs
public/                   Only create-next-app leftovers (file, globe, next, vercel, window SVGs)
```

---

## 4. Design system

### 4.1 Direction

The site was redesigned in late November 2026 and keeps one world for the whole site. Each page uses it at its own register: the landing persuades, the docs read and the tools operate.

> **Thesis:** Quiver is the icon that means it. The page is a quiet, exact product-marketing sheet (Linear/Stripe spacing) where the only things that move are Quiver's own icons doing their one authored motion.

It rejects the category default: a gradient hero over a grid of same-size feature cards. The landing hero is the working mini-editor, not a picture of one.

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
| `app/landing.css` | `/` only (imported by `app/page.tsx`) | Hero, product frame, hero entrance, icon wall, walkthrough, motion-tuning showcase (its classes keep the old `stack-*` prefix), close |
| `app/icons/icons.css` | `/icons` only | Hairline grid frame and cells, tiles, category list |
| `app/icons/(editor)/editor.css` | Editor only (imported by the editor layout) | Edge-to-edge header on desktop, DialKit variables mapped onto site tokens, DialKit control restyling |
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
| `dots` | 1 px dots on a 16 px grid over `--surface` | Theme ink | Landing hero stage, walkthrough preview, motion-tuning cards |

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
| `md` | 48rem / 768 px | Hero frame gets its dials rail, motion-tuning cards in a row, featured icons in 2 × 6 |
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

**Chip (`.chip`).** 32 px pill with a 40 px hit area, 44 px on coarse pointers (a `::before` extends 4 px, or 6 px, up and down), `--line-strong` border, 13 px/500 `ink-2` text. Selected (`aria-pressed`, `aria-current="true"` or `data-selected`) gives an `--accent-line` border, `--accent-soft` fill and ink text.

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
| `ThemeToggle` | Quiet icon button. The incoming icon (sun or moon) plays its motion once through the Engine. |
| `SiteFooter` | Brand and description, a "Product" link list, an "Original icons" line, `quiver-svg.com` |
| `FooterHeight` | Publishes the footer's height as `--footer-h` on `<html>` with a ResizeObserver |
| `BrandLink` / `LogoMark` | Logo (an arrow in flight, `--accent-ink` on a 7 px-radius accent tile) plus "Quiver" at 15 px/600 |
| `ArrowLink` | A CTA link with a trailing arrow: the library's own arrow-right (`SITE_ICONS["arrow-right"]`), which travels when a mouse hovers the link or keyboard focus lands on it |
| `CodeBlock` | The site's one code frame: bar (label or controls), `CopyButton`, focusable `pre`, optional `after` slot |
| `CopyButton` | Quiet button that copies exactly the shown text. Disabled while there is no text. On success the library's check (`SITE_ICONS.check`) is written on in the accent and the label reads "Copied" for 1.6 s (`aria-live="polite"`). Icon-only under 380 px. |
| `Segmented` | Renders `.segmented` with `size` (`default`, `compact`, `icon`) and `plain` |
| `StaticIcon` | An icon's still shape (`currentColor`, stroke 1.5, round caps and joins), decorative |
| `InterfaceIcon` | One of the site's still interface icons (`INTERFACE_ICONS` in `lib/site-icons.ts`: search, search-x, x, rotate-ccw, undo, play, pause, list, layout-grid, file-code, copy, chevron-down, arrow-up-right), as a decorative inline SVG, 24 px by default |

### 4.10 Motion grammar (site chrome)

As implemented:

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
- Segmented pills are `--surface-3` with card elevation, like the site's own switch.
- Actions (Replay, Reset) are hairline buttons that wash on hover and press to 0.98.
- The panel title ("Icon") and DialKit's "Copy parameters" button share one row at the top of the panel.

**Versions are hidden everywhere** (`.dialkit-versions-host, .dialkit-preset-manager { display: none }` in `globals.css`). Every `DialRoot` also passes `versions="menu"`. DialKit's default thumbnail gallery screenshots the whole page shortly after each panel mounts, which froze the editor for seconds. Hiding it with CSS alone did not stop the capture.

Below `lg` the controls column stops being a scroller, so `globals.css` moves DialKit's sticky panel and folder headers to `top: var(--header-h)` and puts the panel content on the page gutter.

The landing hero's DialKit panel keeps DialKit's default look apart from hiding its copy toolbar.

### 4.12 Theming mechanics

- **Default is dark**, whatever the OS says. The OS preference is never read.
- **Pre-paint restore.** An inline script in `<head>` (`themeScript` from `lib/theme.ts`) sets `data-theme` before first paint: `localStorage["quiver-theme"]` if saved, otherwise the system theme (`prefers-color-scheme`, site rule 41). While nothing is saved it follows changes to the OS setting live (with the same one-frame `theme-swap` as the toggle); once the toggle saves a choice, that wins. The server renders `data-theme="dark"`, and `<html>` carries `suppressHydrationWarning` for this. The Playwright projects run on a dark system (`colorScheme: "dark"`).
- **`dark:` variant.** `@custom-variant dark (&:where([data-theme="dark"], [data-theme="dark"] *))` makes Tailwind's `dark:` follow the attribute.
- **JS consumers** (DialKit's `theme` prop, the playground background, the theme toggle) use `useSyncExternalStore(subscribeTheme, getTheme, () => DEFAULT_THEME)`. `subscribeTheme` is a MutationObserver on the attribute.
- **Toggle.** `setTheme` writes the attribute and storage, and holds `theme-swap` on `<html>` for two frames. That class turns every transition off (`globals.css`), so the whole page, the button included, changes colour in one frame instead of rippling.
- **Theme colour.** The root layout sets `viewport.themeColor` per colour scheme (`#090a0c` dark, `#ffffff` light: each theme's `--bg`).

### 4.13 Accessibility conventions

- A skip link ("Skip to content") is the first focusable element. It targets `<main id="main" tabIndex={-1}>`.
- Landmarks: header, `nav[aria-label="Main"]`, main, footer with `nav[aria-label="Footer"]`. The editor uses `nav[aria-label="Icons"]` and `aside[aria-label="Controls"]`, and the docs have their own navigations.
- Toggle groups use `role="group"` with `aria-label` and `aria-pressed`. Install tabs are a real ARIA tablist with arrow keys and roving `tabIndex`.
- Live regions: result counts on `/icons` and in the sidebar, and "Copied".
- Touch targets are 44 px on coarse pointers (`.btn`, `.segmented-compact`, hero picks, `/icons` fields). Where the visual stays smaller, the hit area grows instead: `.segmented > button` gets a 44 px minimum width and an invisible 44 px-tall `::after`, `.chip::before` extends 6 px, the hero's DialKit switches get a 44 px-tall `::after`, and the `hit-area` utility (hero Replay and Open, the walkthrough's "Open in editor", docs heading anchors) grows an `::after` to 44 x 44 around the control's centre.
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
- **Metadata and crawling.** The root sets the site defaults (description, keywords, `applicationName`, authors/creator/publisher "Quiver", category, robots, formatDetection, Open Graph and a `summary_large_image` card) and `viewport.themeColor` per colour scheme (`THEME_COLORS` in `lib/seo.ts`: `#090a0c` dark, `#ffffff` light). Pages build their title, description, canonical, Open Graph and Twitter objects with `pageMetadata` (`lib/seo.ts`), since a page's `openGraph` replaces the root's outright; for the same reason `/icons` and `/docs` re-export the root `opengraph-image.tsx` (an overriding page drops the inherited file image). Icon pages use `iconPageMetadata`: title "<Title> animated icon", a description from the icon's motion line (the first sentence of its motion file's opening comment, indexed by `icons:build` into `lib/icons/motion-lines.generated.ts`) and tags, and a canonical without the query, so tuned links aren't duplicates. Each icon has its own Open Graph image (`(editor)/[name]/opengraph-image.tsx`, prerendered per icon; Twitter falls back to it). JSON-LD: a `WebSite` on the landing page (no SearchAction: `/icons` has no query param) and a `CreativeWork` per icon page, with no license claim. `robots.ts` disallows only `/dev/`; the registry (`/r/*.json`) stays crawlable as the public install source. `sitemap.ts` lists `/`, `/icons`, `/docs` and every icon page, dated by the build (`use cache` + `cacheLife("max")` keeps it static). `manifest.ts` is standalone, dark-themed, with `icon.svg` and `apple-icon.png`. The favicon set is generated by `node scripts/build-favicons.mjs` from the mark; at 16 px the fletching is dropped so the arrow doesn't read as "expand".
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

The site is its own user: `SITE_ICONS` animate through the same Engine a visitor exports. The sun and moon are drawn for the site; the arrow and the check are the library's own `arrow-right` and `check`, read from `lib/icons/sources.generated.ts` with their own art and motion (`fromLibrary`). `lib/site-icons.test.ts` checks them, and the still `INTERFACE_ICONS`, with the library's art and motion checks. They play only when the visitor acts, once and quickly (`trigger: "manual"`, loop off), and never leave their box.

| Icon | Where | Motion |
|---|---|---|
| sun | Theme toggle, on switching to dark | Its rays turn one ray's notch about the still disc (1/8 turn, `symmetry: 8`) in 0.6 s, ease-out, and land on the static frame |
| moon | Theme toggle, on switching to light | Rocks once about its middle, `rotate [0, -14, 5, 0]`, and settles |
| arrow-right | `ArrowLink`, on mouse hover or keyboard focus | The library motion: draws back, darts ahead and settles |
| check | `CopyButton`, when a copy lands (`trigger="mount"`) | The library motion: written out in one stroke |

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

### 6.1 Landing (`/`)

`app/page.tsx` is a server component. It reads the icons it shows from the catalog (`getIcon`, `getIconPreviews`) and passes each client demo only what it needs: the hero, walkthrough and showcase get a `LandingIcon` (name, title, art, motion, defaults, ranges, dials); the wall gets a `WallIcon` per catalog icon (name, title, art, motion, and only the defaults that differ from `BASE_CONFIG`), so the route's payload stays small (site rules 13 and 14). The demo data lives in `lib/landing/index.ts`: `PICK_ICONS` (bell, settings, heart, download, mail, rocket), `LANDING_ICON` (bell), `SHOWCASE_ICON` (heart), `WALKTHROUGH_TRIGGERS`, `SHOWCASE_STEPS` and `MOTION_LINES`, one sentence per icon on what its motion does, shared with the docs. Every demo config is a real `IconConfig`, and every "Open in editor" link is `landingEditorHref(icon, config)`, so opening a demo shows exactly what was on screen.

Title: "Quiver: animated icons for React", built with `pageMetadata` (canonical `/`, the site's Open Graph image, a `summary_large_image` card), plus a `WebSite` JSON-LD script.

**Section order and rhythm.** Each `.l-sec` has `--section-y` vertical padding and a hairline top border. Its content sits in `.wrap`, which is the same width as `page-wrap`.

| # | Section | id | Ground |
|---|---|---|---|
| 1 | Hero: "Icons that move *like they mean it*" | | `--bg` with a fading dot field |
| 2 | Icon wall: "A bell rings. A gear turns. *An arrow travels.*" | `#motion` | `--bg` |
| 3 | Walkthrough: "From pick to install in *one command*" | `#how-it-works` | Band: `--surface` |
| 4 | Motion tuning: "One motion, tuned to taste." | `#motion-tuning` | `--bg` |
| 5 | Close: "Add an animated icon *to your app*" | `#get-started` | `--bg` |

#### Hero

```
desktop (lg+)
┌─────────────────────────────── wrap (72rem) ───────────────────────────────┐
│  (faint 24 px dot field behind the top 38rem, masked to fade out)          │
│                                                                            │
│  Icons that move                             Every icon is drawn with one  │
│  like they mean it  ← serif italic   (7fr)   motion designed for what it…  │
│                                              [Browse icons →] [Read the docs]
│ ┌───────────────────── hero-frame (radius 16, elev-pop) ─────────────────┐ │
│ │ [bell][settings][heart][download][mail][rocket]   [↻]  Open in editor ↗│ │ 52 px bar
│ ├──────────────────────────────────────────────────┬─────────────────────┤ │
│ │ · · · · · · · · · · · · · · · · · · · · · · · ·  │ Motion              │ │
│ │ · · · · · · · ·    bell (104–144 px)  · · · · ·  │ Duration   ▓▓░ 0.86 │ │ stage min 22rem
│ │ · · · · · · · · · · · · · · · · · · · · · · · ·  │ Intensity  ▓▓░ 1.00 │ │ dials rail 18rem
│ │ bell  Rings from its crown, the clapper trailing…│ Loop       Off | On │ │
│ ├──────────────────────────────────────────────────┴─────────────────────┤ │
│ │ $ npx shadcn@latest add @quiver-svg/bell                       [Copy] │ │ 48 px, mono, --bg
│ └────────────────────────────────────────────────────────────────────────┘ │
│  Original animated icons │ One file per icon… │ Depends on react… │ Installs…│ 4 facts
└────────────────────────────────────────────────────────────────────────────┘
```

- **Spacing:** top padding `clamp(4rem, 2rem + 6vw, 7.5rem)`, bottom `clamp(4rem, 2rem + 5vw, 6.5rem)`. The frame sits `clamp(3rem, 2rem + 3vw, 4.5rem)` below the intro. The facts sit 40 px below the frame.
- **Intro:** one column with a 28 px gap on phones. From `lg`, a `7fr | 5fr` grid aligned to the bottom with a 64 px gap. The h1 (`.l-display`, max 13ch) is built from per-word masks (`.l-word`); "like they mean it" is set in the serif. The buttons are the primary `ArrowLink` "Browse icons" and secondary "Read the docs".
- **Product frame (`HeroEditor`, `components/landing/hero-editor.tsx`):**
  - **Bar:** one pick per `PICK_ICONS` entry. Each is a 36 px (44 px on touch) quiet square; the picked one is raised on `--bg` with an accent dot under it. The bar also has Replay (icon button) and "Open in editor" (icon-only under `sm`).
  - **Body:** one column; from `md`, `1fr | 18rem`. The stage is `.stage[data-bg=dots]`. The icon renders at `clamp(104px, 10vw + 40px, 144px)`. A new pick fades in from half opacity over 120 ms. The icon's `MOTION_LINES` sentence sits at the bottom-left, with the icon name in mono ink.
  - **Dials:** a real DialKit panel (`id "landing-hero"`, title "Motion"), built from the first pick: Duration (seconds per cycle, on the first pick's range), plus Intensity and a Loop toggle (Off | On) where the icon's motion supports them. Each pick keeps its own cycle until the visitor moves Duration (`heroConfig` leaves `duration` at the icon's default while the dial is untouched, and clamps every value to the icon's own ranges through `clampToRange`), so "Open in editor" is lossless. The hero has no easing, delay or stroke dials; those live in the editor.
  - **Command row:** an accent `$` prompt and the exact install command for what is on screen, truncated with an ellipsis, then Copy. It reads `@quiver-svg/bell` untuned and becomes the direct URL once tuned. It uses the visitor's package manager.
- **Behaviour:** the icon plays 900 ms after load (once the entrance lands), then 120 ms after every pick or dial change. Under reduced motion it rests until the visitor turns a dial or presses Replay.
- **Facts row:** "Original animated icons", "One file per icon, yours to edit", "Depends on react and motion", "Installs with the shadcn CLI". 2 columns on phones, 4 from `lg` separated by hairlines, 14 px muted with ink `strong`.
- **The entrance** (`landing.css`, only under `html.m-enter` and `prefers-reduced-motion: no-preference`):
  1. The h1 words rise out of their masks (`translateY(105%) → 0`, 900 ms), staggered 0, 40, 80 and 120 ms. The serif phrase starts at 200 ms.
  2. The lead and buttons (`.hero-rise`) fade up 12 px with a 4 px blur clearing, over 560 ms from 260 ms.
  3. The frame lifts 12 px without blur, over 560 ms from 360 ms.
  4. The facts follow at 460 ms.
  5. Under reduced motion, the lead, buttons and frame only fade in over 300 ms, and nothing travels or blurs.

#### Icon wall (`IconWall`)

```
 A bell rings. A gear turns.                                             (⏸)
 An arrow travels.
 Each icon moves the way it is used…
┌────┬────┬────┬────┬────┬────┐   hairline grid: 1 px gaps on --line
│ →  │ 🔔•│ 📷 │ ✓  │ ⤓  │ 👁 │   4 cols, 6 from 640, 8 from 1024
├────┼────┼────┼────┼────┼────┤   tiles square, --bg, 28 px icons
│ ♡  │ ✉  │ 🚀 │ 🔍 │ ⚙  │ 🛒 │   name in mono on hover/focus
└────┴────┴────┴────┴────┴────┘   accent dot on the tile last played
 bell  Rings from its crown, the clapper trailing each swing.   (caption)
```

- **Tiles:** every icon in the catalog, sorted by name, each on its own motion at its defaults (`trigger: "manual"`, loop off). Each tile links to its editor and its accessible name includes its motion line.
- **The beat:** one more icon plays every 1,100 ms (`BEAT`), stepping 11 tiles at a time so every tile is visited once a round. The accent dot and the caption (the icon's name and `MOTION_LINES` sentence) follow it. Hover or focus plays a tile.
- **Rest:** the wall rests off screen (IntersectionObserver), when paused and under reduced motion. The pause button (`PauseButton`) is hidden under reduced motion, because nothing plays by itself then.

#### Walkthrough (`Walkthrough`, on the surface band)

```
 From pick to install in one command        (l-head)
 The shadcn CLI writes the component…
┌── steps (5fr) ─────────────────┐ ┌── walk-panel card (7fr, radius 16, raised) ──┐
│━━ (ink top rule on step 1)     │ │ · · · · ·   bell 72 px   · · ·  Open in editor│ 13rem dotted preview
│ Pick an icon                   │ ├──────────────────────────────────────────────┤
│ [bell][settings][heart]…       │ │ [CLI|Manual]  [npm|pnpm|yarn|bun]     [Copy]  │ code-block bar
│── Tune its motion              │ ├──────────────────────────────────────────────┤
│ [Hover|Click|Mount]            │ │ $ npx shadcn@latest registry add @quiver-svg=…│
│── Install it                   │ │ $ npx shadcn@latest add @quiver-svg/bell      │
│ The shadcn CLI writes…         │ │ ─────────────────────────────────────────────│
└────────────────────────────────┘ │ usage snippet                                │
                                   └──────────────────────────────────────────────┘
```

- One column with a 48 px gap; from `lg`, `5fr | 7fr` with a 64 px gap. Steps are separated by `--line-strong` hairlines; the first step's rule is ink.
- Choices: the `PICK_ICONS`, and a trigger from `WALKTHROUGH_TRIGGERS` (hover, click, mount).
- The panel's **CLI** view shows the namespace setup only when the config installs by name (`installsByName`: the icon at its defaults). Otherwise it shows the direct-URL command. Then a usage snippet. **Manual** shows the generated TypeScript file, generated only once Manual is opened (`Generating…` meanwhile).
- Every change replays the preview after 60 ms. The package manager switch shares the editor's remembered preference.

#### Motion tuning (`TuningShowcase`, `components/landing/tuning-showcase.tsx`)

```
 One motion, tuned to taste.                                           (⏸)
 Each motion is authored once… Open the heart in the editor
┌ Softer ─ Intensity 0.5 ┐  ┌ As drawn ─ Intensity 1 ┐  ┌ Stronger ─ Intensity 1.5 ┐
│ · · ·   ♡   · · ·      │  │ · · ·   ♡   · · ·      │  │ · · ·   ♡   · · ·        │ dotted stages
└────────────────────────┘  └────────────────────────┘  └──────────────────────────┘
```

- `SHOWCASE_ICON` (the heart) at the three `SHOWCASE_STEPS` intensities (0.5, 1, 1.5, each clamped to its range), in three `.card`s on `--bg`, in a row from `md`. The CSS classes keep the old `stack-*` names (`.stack-grid`, `.stack-card`, `.stack-stage`, `.stack-icon`).
- All three play together every 2.4 s (`CYCLE_MS`), only while on screen and not paused; hovering a card restarts the cycle. Stopping remounts the icons, so they rest on the static frame, never mid-move. Under reduced motion they rest.

#### Close

- `.l-close` is a flex column, centred vertically, with `min-height: calc(100lvh - var(--footer-h))`. From `sm` it is `max(32rem, 100svh - footer-h)`. The close and the footer therefore share the last screen exactly (`e2e/landing.spec.ts` checks this at several widths).
- `.close-grid`: stacked with a 40 px gap; from `lg`, `6fr | 6fr`, aligned to the bottom, 64 px gap. On the left are the title and sub. On the right is `CloseInstall`, a code frame titled "Install the bell with npm" holding the namespace command and `add @quiver-svg/bell` (wrapped, not scrolled). Under it a muted line names the props every file takes and links to the docs.

### 6.2 Icon browser (`/icons`)

`app/icons/page.tsx` passes every icon's preview data (`getIconPreviews()`: an `IconPreview` is the list summary plus the motion and only the defaults that differ from `BASE_CONFIG`; tiles play `previewConfig(icon)`), the categories in use (`getCategories()`: the fixed list, filtered to those at least one icon belongs to) and the featured icons (the same preview objects, captioned with their titles, so the payload carries each icon once) to the client `IconBrowser`. Title: "Icons".

```
desktop (lg+)
┌──────────────────────────── page-wrap, pt 80 px ────────────────────────────┐
│ Every Quiver icon, in motion  (h1, 7/12)    304 icons, each with one motion │
│                                             designed for what it shows…     │
│ Featured                                               Hover one to see it move │
│ ┌──────┐                                                                    │
│ │ bell │  144 px cells: glyph, mono name, caption (title)                   │
│ └──────┘                                                                    │
│ ┌─ sticky toolbar (top: header, bleeds to screen edge, --bg, hairline) ────┐│
│ │ [🔍 Search by name, tag or alias        /]                    304 icons  ││
│ └──────────────────────────────────────────────────────────────────────────┘│
│ Categories         ┌────────┬────────┬────────┬────────┬────────┬────────┐  │
│ All icons      12  │  →     │  🔔    │  📷    │  ✓     │  ⤓     │  👁    │  │ 116 px rows
│ Arrows          …  │arrow-… │ bell   │ camera │ check  │download│  eye   │  │ min 112 px cols
│ (sticky, 13rem)    └────────┴────────┴────────┴────────┴────────┴────────┘  │
└─────────────────────────────────────────────────────────────────────────────┘
```

**Header.** One column with a 20 px gap; from `lg`, a 12-column grid with the h1 across 7 columns ("Every Quiver icon, *in motion*") and the lead across 5, aligned to the bottom. The lead computes the count. Page padding is 48/64/80 px on top (base/`sm`/`lg`) and 96 px at the bottom.

**Featured.** The icons whose metadata sets `"featured": true` (today: bell). One row that scrolls sideways on phones, two rows of six from `md`, one of twelve from `xl`.

**Hairline grid construction** (`icons.css`). `.ib-frame` is a hairline box with radius 12 and `--bg`. Each cell draws its own right and bottom line with an inset box-shadow. The list overhangs the frame by 1 px on the right and bottom, so the last column's and row's lines tuck under the frame border.

**Tiles** (`.ib-tile`). A flex column, centred. On hover or focus the surface turns `--surface` over 200 ms (120 ms out), the mono name turns ink, and a corner arrow-up-right ("opens in the editor") fades in. Only the glyph wrapper scales to 0.98 on press. Long names wrap at hyphens onto at most two lines.

**Sticky toolbar.** It sticks under the header and bleeds to the screen edges with a hairline inset to the gutter. It holds the search (full width on phones, up to 28rem from `sm`, 44 px tall, a `/` key cap on fine pointers and a clear button once there is text; `/` and Cmd/Ctrl+K focus it through `useSearchShortcut` in `lib/search-shortcut.ts`), a category `<select>` below `lg`, the selected category chip at `lg` (removable) and a result summary in mono 12 px, `aria-live`.

**Category rail** (`lg`). A 13rem column, sticky at `header-h + 5.75rem`, scrolling on its own up to the viewport. Rows are 32 px. The selected row is `--surface-2` and 500 weight, and its count turns accent.

**Behaviour.**

- **Search** (`lib/icon-search`) ranks matches in this order: exact name or alias, name prefix, name contains, alias contains, exact tag, tag contains. Case and outer spaces are ignored and ties stay alphabetical. Typing goes through `useDeferredValue`.
- **Shortcuts.** `/` focuses the search from anywhere unless the visitor is typing elsewhere. Escape clears it.
- **Scrolling back.** A new query or category scrolls back to the top of the results, just under the toolbar, if the visitor had scrolled past it.
- **Empty state.** A framed panel with a search-x tile and "No icon matches "…"". If other categories hold matches, it offers "Search all categories" and "Clear filters". Otherwise it offers suggestion chips (bell, notification, alert).
- **Virtualization** (`useVirtualGrid` against window scroll): 116 px rows, 112 px minimum column width, columns counted like `repeat(auto-fill, minmax())`, 3 rows of overscan. Before measuring (server render) it renders the first 60 tiles with CSS auto-fill.
- **Hover previews.** Each tile renders an `<AnimatedIcon>` with the icon's art, motion and defaults, its own trigger switched off; the tile plays it:
  - A mouse must rest 80 ms on a tile before it plays, so sweeping across the grid sets nothing moving. Any movement restarts the wait.
  - A tile does not play within 150 ms of a scroll, because tiles sliding under a still pointer are not being pointed at.
  - A preview plays once per visit. Touch and focus play immediately. A click's focus does not restart a preview already playing.
  - Nothing plays under reduced motion.
- **Prefetch.** Links use `prefetch={false}` and call `router.prefetch()` when the visitor shows intent.

### 6.3 Editor (`/icons/<name>`)

**Route** (`app/icons/(editor)/[name]/page.tsx`, inside `app/icons/(editor)/layout.tsx`):

- `generateStaticParams` covers every icon, so the build prerenders one editor per icon.
- `ensureStatic = "navigation"` makes an unknown name a real 404 rather than a streamed 200.
- `instant = false` makes a sidebar switch wait for the static page instead of flashing a Suspense fallback.
- The metadata comes from `iconPageMetadata` (`lib/seo.ts`): title "<Title> animated icon" (for example "Bell animated icon"), a description from its motion line and tags, canonical `/icons/<name>` without the query.
- The page renders only its JSON-LD and `<EditorIcon icon={icon}>` (its one icon entry, no DOM besides two scripts).
- **The shell persists.** The route-group layout `app/icons/(editor)/layout.tsx` renders the icon list column and sends the icon summaries (names, tags, aliases, still art) once, through a context the phone dialog reads too. A layout never re-renders on navigation, so switching icons keeps the list's DOM node, scroll, search text and focus; the workbench (playground, DialKit panel, code) lives in the same layout, so its DOM persists too and only its values change. The page hands its icon over through `editor-store.tsx`: it renders before the workbench in tree order and writes its entry into a per-provider cache during render (prerender and client navigation); while hydrating, when Next's `<Activity>` hydrates the page after the workbench, the workbench reads the entry from the page's JSON script. No Suspense boundary: React would stream the large workbench out of the shell and reveal it late. (A layout inside `[name]` would be a new instance per icon; the group keeps `/icons` free of the sidebar.)

**Desktop layout (`lg` and up)**: the layout's grid `15rem | minmax(0,1fr)` (icon list, page); the workbench's grid `minmax(0,1fr) | 20rem` with rows `auto | 1fr`.

```
┌─ header runs edge to edge (16 px padding) ───────────────────────────────────────┐
├──────────────┬─────────────────────────────────────────────┬────────────────────┤
│ 304 icons    │ bell  <BellIcon />  [Light|Dark|Checker][Fit|1×|2×|4×] │ Icon   [⧉]  │
│      [≣][▦]  │ ┌─ stage (radius 12, hairline, card) ──────────┐ │ [   Replay      ] │
│ [🔍 Search…] │ │ 8× preview · 24 px export   [↶ Reset][↻ Replay]│ │ [Reset to default]│
│   arrow-right│ │                                              │ │ Trigger    Hover ▾│
│ ▓ bell  ←acc │ │                   bell                       │ │ ▾ Timing          │
│   camera     │ │──────────────────────────────────────────────│ │ Intensity ▓░ 1.00 │
│   …          │ │         bell16    bell24    bell48           │ │ Loop        Off ▾ │
│ (virtualized,│ └──────────────────────────────────────────────┘ │ Size      ▓░ 24   │
│  no scrollbar│   playground: 80svh, bottom hairline             │ Stroke    ▓░ 1.50 │
│  faded edges)│ ─────────────────────────────────────────────────│ ▾ Colour          │
│              │ Installation                         CLI  Manual │ Use Custom Color  │
│ sticky,      │ ① Add the Quiver registry (once per project)     │ sticky,           │
│ 100dvh-header│ ② Add the icon                                   │ 100dvh-header,    │
│ left hairline│ Usage                                            │ scrolls on its own│
└──────────────┴─────────────────────────────────────────────────┴────────────────────┘
```

- The **icon list** (`nav`) and **controls** (`aside`) span both rows with hairlines between columns. Their content is sticky at `top: header-h`, exactly one viewport tall (`calc(100dvh - var(--header-h))`), and each scrolls on its own.
- The **main column** holds the playground (80svh) and, below it on scroll, the code section, capped at 52rem.

**Below `lg`**: one column with a hairline between each part. The playground is 70svh, then the controls (DialKit's sticky headers stick under the site header), then the code. The icon list moves into a full-screen `<dialog>` opened by an "Icons" button in the playground toolbar.

#### Playground (`playground.tsx`)

- **Toolbar.** The icon name (15 px/600) and, from `sm`, its component tag in mono. Then the Background switch (Light, Dark or Checker; it defaults to the theme) and the Zoom switch (Fit, 1×, 2× or 4×), both `Segmented` compact. Both are view-only preferences kept at module level across icon switches. They are not part of the config or the URL.
- **Stage.** Radius 12, hairline, card elevation, `data-bg`. A caption row ("8× preview · 24 px export") and the Reset and Replay buttons float over the top from `sm`; on phones they take their own row. Reset is `aria-disabled` (so focus stays) while the config is already the icon's default.
- **Zoom.** It uses CSS `zoom`, so the icon renders exactly as configured and stays crisp. "Fit" is the largest zoom at which the icon times `OVERSHOOT` (2, room so a motion is never cropped) fits the stage's shorter side, capped at 16×. A fixed zoom that would crop is held back, and the caption says so.
- **Real-size strip.** The icon at 16, 24 and 48 px, with mono labels.
- **Replay** restarts the main and strip icons, like the panel's Replay action.
- The preview icons use `ignoreReducedMotion`, because here the motion is the thing being tuned.

#### Controls (`panel.ts`)

One DialKit panel, "Icon": Replay, Reset to default, Trigger (Hover, Click, In view, Mount, Manual; Mount is the default, so an icon opens playing once and Reset returns to Mount), a Timing folder (Duration, half to twice the icon's cycle; Easing, Authored or Custom; the Curve when Custom; Delay 0–5 s), Intensity (only when the motion file declares the dial; the icon's own range), Loop (only when declared, which needs a seamless motion; a select of Off, On, Infinite and Count, with a Count slider 2–10 when Count) and Repeat delay (0–5 s, default 0.6, shown only while Loop is not Off), Size (16–128), Stroke width (1–2.5), Absolute stroke width and a Colour folder. `panelConfig` builds the controls from the icon's tuning and `configFromPanel` maps values back through `fitConfig`, the same clamp the URL parser uses.

- **Easing.** Authored (the default, and what Reset returns to) plays the icon's own per-leg eases; DialKit has no such mode, so it is a select of its own. Custom reveals DialKit's transition control as "Curve": Easing (a cubic-bezier with DialKit's editable graph and a typed "Bézier coordinates" field), Time (spring Bounce) or Physics (Stiffness, Damping, Mass). Its numbers are clamped to the icon's safe overshoot and written back, so the panel shows what plays; an icon with no room to overshoot hides Bounce. Curve, Count and Repeat delay come and go by rebuilding the panel config (`panelLayout`).
- **One Duration.** DialKit's transition control has a duration slider of its own; `editor.css` hides it and the panel feeds it the config's Duration, so the Timing folder's Duration is the only one.
- **Colour control.** DialKit would turn the string `currentColor` into a text field, so colour is a "Use Custom Color" toggle plus a swatch. On uses the swatch; off uses `currentColor`.
- **Fresh on every visit.** One panel id (`editor`) for the workbench's life. A visit is the icon name plus the page's `useRouter().bfcacheId` (new on a push or replace, kept on Back/Forward). Each visit loads the icon's defaults during render, then the URL's params if any (a layout effect, after Next writes the URL): a shared link opens as shared, Back/Forward finds the tuning `replaceState` left in its URL, and nothing carries over from the last icon. The config shows while loading, so no frame shows the old icon's values.
- **Rows glide.** Rows that appear, go or shift between icons (Intensity, Loop, Count, Repeat delay, Curve) animate with `panel-flip.ts`: armed in a layout effect before DialKit rebuilds (in its passive effect), it moves shifted rows from their old place (200 ms, `cubic-bezier(0.23, 1, 0.32, 1)`, transform only) and fades new rows in; reduced motion keeps only the fade.
- **Reset to default** (stage button or panel) loads the icon's defaults into the same panel.
- **Readout.** The stage readout and the name keep their DOM; `24 px export` is its own text node, so an unchanged value never repaints. The stage is measured before first paint.
- **The Trigger list** is a solid surface in both themes and, under reduced motion, only fades open (checked by `e2e/editor.spec.ts`).

#### Icon list (`icon-list.tsx`)

- **Header.** A mono count ("304 icons" or "3 found"), the list/grid view switch (`Segmented` icon) and a search field.
- **Views.** List rows are 36 px (44 px in the touch dialog) with a 16 px glyph and the name. The icon-only grid has 48 px tiles (56 px on touch) and 20 px glyphs; the name appears in a fixed-position ink tip kept on screen. The view is remembered in `localStorage["quiver:icon-list-view"]`.
- **Current icon.** In the list it is a `--surface-2` row with 500 weight and an accent glyph. In the grid it gets an `--accent-soft` fill and an `--accent-line` inset ring. It is centred on a cold load and on a view switch; choosing an icon from the list leaves the scroll where it is. It is marked `aria-current="page"`, read from the pathname.
- **Scroller.** No visible scrollbar (`scrollbar-none`), a 10 px fade mask at the top and bottom, virtualized with 8 rows of overscan.
- **Keyboard.** Roving tabindex. Arrow keys, PageUp/PageDown, Home and End. ArrowUp from the first row goes back to search; ArrowDown from search enters the list; Enter in search opens the first result. Query, scroll and focus survive switching icons because the list lives in the persistent layout (plain component state).
- **Opening.** Links prefetch on hover or focus. Links push `editorHref(name)` with no query, so a new icon opens untuned.
- **Phone dialog.** A full-height `<dialog>` with its own 56 px title bar ("Icons" and "Close") and the touch-density list, focused on open. Choosing an icon closes it, and it is closed on unmount, so a hidden page can never leave the next one inert.

#### Code section (`code-section.tsx`)

```
Installation                                    CLI │ Manual     (tabs; accent underline)
──────────────────────────────────────────────────────────────
 ① Add the Quiver registry (once per project)
 │  ┌ [npm|pnpm|yarn|bun] ─────────────────── [Copy] ┐
 │  │ npx shadcn@latest registry add @quiver-svg=…/r/{name}.json │
 │  └──────────────────────────────────────────────┘
 │  Or add it to components.json by hand:  [components.json frame]
 ② Add the icon
    [npx shadcn@latest add @quiver-svg/bell]

Usage
──────────────────────────────────────────────────────────────
 [example.tsx frame]
```

- **Steps.** A 28 px numbered circle and a vertical `--line-strong` rule joining the steps.
- **CLI** (the default tab). At the icon's defaults, two steps: register the namespace (or edit `components.json`), then `add @quiver-svg/<name>`. For anything tuned, one quoted direct-URL command that needs no setup. The npm/pnpm/yarn/bun switch applies to every command on the site and is remembered in `localStorage["quiver:package-manager"]`.
- **Manual.** Step 1 is `npm i motion` (per package manager). Step 2 is the file `components/icons/<name>.tsx|jsx`, with a TS/JS switch. Long files fold behind a "Show all N lines" button. Results are tagged with their inputs, so a stale file is never shown as current. While generating, the frame is `aria-busy` and Copy is disabled.
- The tab, language and package manager survive icon switches. Both tab panels stay mounted, so the file keeps generating in the background.

#### Shared-link hydration and URL mirroring (`useUrlState`)

1. On mount, a **layout effect** reads `location.search`. If it has params, it parses them with `configFromSearchParams(params, tuning)` and loads the result.
2. The editor shows that config (`hydrating`) until DialKit holds it: an effect calls `setValues(panelValues(...))`, then clears `hydrating`.
3. From then on, every config change is mirrored with `history.replaceState`: no navigation and no history entries. A config at the icon's defaults clears the query.

A layout effect is used because its updates render synchronously, like a click's, so the shared config appears in one render. `flushSync` is not an option, because React rejects it inside an effect.

### 6.4 Docs (`/docs`)

A static page (`app/docs/page.tsx`, content in `lib/docs/index.ts`). Every example is written against `bell` (`DOCS_ICON`), whose component `BellIcon` the Engine generates at build time. `lib/docs/docs.test.ts` type-checks every snippet against that generated file and checks that every icon has a motion line, so the docs cannot drift from the export.

```
xl (1280+): 11rem │ 40rem article │ 15rem
┌───────────────┬───────────────────────────────────────────┬───────────────────┐
│ On this page  │ Using the generated component  ← serif    │ ┌ Try it on bell ┐│
│ ┃Icons and…   │ Every icon you install or copy…           │ │ [bell] tile    ││
│  Install with…│ ───────────────────────────── (hairline)  │ │[Open the bell  ││
│  Copy and use │ Icons and motion  #  [table of every icon]│ │  editor →]     ││
│  Props        │ Install with shadcn  #                    │ │ Browse all icons││
│  …            │ …                                         │ └────────────────┘│
└───────────────┴───────────────────────────────────────────┴───────────────────┘
lg (1024–1279): 11rem rail │ article (max 44rem); try-it card closes the article
< lg: article only, with a sticky chip row under the header
```

- **Sections**, in order:

| id | Title | Content |
|---|---|---|
| `#icons` | Icons and motion | A table of every icon (`iconRows()`): name, title and its `MOTION_LINES` sentence |
| `#install` | Install with shadcn | `RegistryInstall`: namespace setup, `components.json` entry, install by name |
| `#usage` | Copy and use | Copying the file from the editor, `npm i motion`, a usage snippet |
| `#props` | Props | `propRows`: every prop of the generated component |
| `#config` | The config object | `BellIconConfig` and what each field means (`configFields`) |
| `#triggers` | Triggers | One row per trigger (`triggerDetails`) with a live `TriggerDemo` (bell under that trigger, with Play or Replay for manual, mount and in-view), plus a snippet |
| `#loop` | Loop | `loopRows`: Off (`loop={false}`), On, Infinite and Count, the shared rest (`loopRest`, `repeatDelay`), and a type-checked snippet |
| `#ref` | Ref control | `play()`, `stop()` and `reset()` through a ref |
| `#reduced-motion` | Reduced motion | The icon rests on its static frame; `ignoreReducedMotion` |
| `#dials` | The dials | `dialRows`: what each editor dial does, in the panel's order |
| `#urls` | Configuration links | `urlParamRows` and the example link `/icons/bell?trigger=hover&loop=infinite&duration=0.6` (`exampleConfig`) |

- **Grid** (`docs.css`): 48 px column gap. Below `xl` the article caps its children at 44rem. At `xl` the article is 40rem. Each section has a hairline top and 40 px padding; its h2 has a `#` anchor that appears on hover or focus.
- **Reading primitives** (`prose.tsx`): `P` (16 px, line height 1.75), `Code`, `Note` (a hairline card with a bold leading label), `CodeBlock` (a "Terminal" label means shell highlighting with an unselectable `$ ` prompt, so Copy copies only the command) and `RefTable` (a `dl` set in hairlines with a mono name column).
- **Reduced motion.** A note "Reduced motion is on" appears above the trigger demos only under reduced motion (`.docs-reduced-only`); the demos then rest, as the export does.
- **"On this page".** From `lg`, a sticky rail; the current section's link gets an accent left bar. Below `lg`, a chip row sticks under the header (z-30) and scrolls sideways to keep the current chip centred. Both use the same scroll-spy.
- **Try-it card.** A hairline card with the live hover bell, "Try it on bell", the primary `ArrowLink` "Open the bell editor" and a quiet "Browse all icons". It sits in its own sticky column at `xl`; below `xl` it closes the article.
- `RegistryInstall` is a client component, so its commands use `useSiteUrl()`.

### 6.5 Dev-only: `/dev/contact-sheet`

The owner's review sheet for icon art and motion (`app/dev/contact-sheet/page.tsx`). It is not linked and is a 404 in a production build (the page calls `notFound()` when `NODE_ENV` is `production`). Under `next dev` it shows every catalog icon at rest (hover it to play the real runtime) and its motion sampled at 0, 25, 50, 75 and 100% of a cycle, in both themes. Frames come from `lib/icons/frames.ts` (sampled at a progress, never the clock) and are drawn by `frame.tsx` without clipping, so a stroke that leaves the 24×24 box shows past the box's hairline. Query: `?icon=<name>` shows one icon, `?frames=<n>` samples n evenly spaced frames, `?intensity=max|<number>` plays at that intensity (clamped to the icon's range), `?theme=light|dark` shows one theme. `e2e/icon-frames.spec.ts` measures it.

### 6.6 Other routes

- **Not found.** There is no custom `not-found.tsx`, so Next's default 404 renders inside the root layout (header and footer).
- **`/r/*`.** JSON registry routes, see [section 11](#11-distribution-the-shadcn-registry).

### 6.7 Request and data flow

```mermaid
flowchart TB
  subgraph Build["npm run icons:build, then next build"]
    SRC["icons/&lt;name&gt;.svg + .json + .motion.ts"] --> BI["scripts/build-icons.mjs<br/>(readIcon checks)"]
    BI --> GEN0["lib/icons/sources.generated.ts"]
    GEN0 --> CAT["lib/catalog (readIcon + tuningFor)"]
    CAT --> P1["/ (the shown icons)"]
    CAT --> P2["/icons (every icon)"]
    CAT --> P3["/icons/&lt;name&gt; per icon"]
    CAT --> P4["/docs (examples generated by the Engine)"]
    CAT --> P5["/r/registry.json"]
  end
  subgraph Browser
    P3 --> ED["Editor: DialKit panel → config"]
    ED <--> URL["URL query (replaceState)"]
    ED --> AI["&lt;AnimatedIcon&gt; preview"]
    ED --> GEN["generateComponent + Prettier → Manual tab"]
    ED --> CMD["install command (lib/registry)"]
  end
  subgraph Server["per request"]
    RI["GET /r/&lt;name&gt;.json?params"] --> ENG["configFromSearchParams → generateComponent"]
  end
  CLI["npx shadcn add @quiver-svg/&lt;name&gt;<br/>or the tuned URL"] --> RI
  CMD -.copied by user.-> CLI
```

---

## 7. Icon sources

Every icon is three files in one flat folder, `icons/`, named by its kebab-case slug:

| File | Holds |
|---|---|
| `<name>.svg` | The art: a 24×24 root in the fixed format (stroke `currentColor`, 1.5, round caps and joins), shapes inside the padding. Each moving part is a `<g data-part="...">` group; everything outside a part stays still. |
| `<name>.json` | Metadata (`IconMetadata`): `name` (the same as the file names), `title`, `tags`, `aliases`, `categories` from the fixed list, and an optional `featured: true` |
| `<name>.motion.ts` | The motion (`IconMotionFile`, default export): `parts` with pivots (and `symmetry` for turning parts), `steps` of tracks, `seamless`, an optional `intensity` range, `dials: { intensity, loop }` and optional `defaults` for any config field |

**Categories** (`CATEGORIES` in `lib/icons/source.ts`): Arrows, Interface, Communication, Files, Media, Commerce, Finance, Devices, Weather, Charts, Security, People, Maps, Time, Development.

**The check** (`lib/icons/source.ts`). `validateArt`, `validateMetadata` and `validateMotion` return a list of problems; `readIcon` parses the art (`parseArt` into `ArtNode[]`) and throws on any problem. It checks the art's format and padding (through `geometry.ts`), the metadata's keys and categories, that the motion's parts match the art's `data-part` groups, the tracks, the declared dials (Intensity needs a range wider than 1, Loop needs `seamless`) and defaults, and that no moving part leaves the 24×24 box at its highest intensity (`overflow` in `outline.ts`).

**The index.** `scripts/build-icons.mjs` (`npm run icons:build`, run before dev, build and test) runs that check on every icon and writes `lib/icons/sources.generated.ts` (`ICON_SOURCES`: each icon's svg, metadata and motion), and `lib/icons/motion-lines.generated.ts` (`MOTION_LINES`: each icon's motion in one sentence, for page descriptions; a motion file must open with `// <name>: <sentence>.`). It fails on any problem.

**The catalog** (`lib/catalog`). It reads every source through `readIcon`, adds its tuning (`tuningFor`), and sorts by name. `IconEntry` is the metadata, the art, the motion, the dials, and its defaults and ranges. It exposes `getAllIcons()`, `getIcon(name)`, `getIconSummaries()` (list data for client lists), `getIconPreviews()` (summaries plus motion and own defaults, for hover-preview grids), `getCategories()` and `getFeaturedIcons()`.

**Normalising art.** `npm run icons:normalize -- icons/<name>.svg` (`scripts/normalize-icon.mjs` over `lib/icons/normalize.ts`) rewrites art into the format in place: it snaps coordinates to the 0.05 grid, strips editor attributes, ids and metadata, bakes translate and scale transforms, keeps the `data-part` groups and writes the root as the format asks. `--check` only reports (exit 1 if a file would change); `--stdout` prints the result.

**The frame sampler** (`lib/icons/frames.ts`). `frameAt(icon, progress, intensity)` returns each part's pose (and each drawn shape's progress) at a share of the cycle, deterministically and without Motion, the way the runtime plays it at its designed duration; `frameAt(icon, progress, intensity, { easing, duration })` samples a custom easing too (duration matters for a physics spring). `playbackAt(seconds, { delay, duration, repeatDelay, cycles })` places a moment of a play (delay, a cycle and its progress, a rest, or done). It shares the runtime's own helpers (`safeEasing`, `springEase`, `customEase`, copied into `runtime-constants.generated.ts`), so it mirrors the runtime by construction. The contact sheet (`?ease=`) and the frame-capture e2e use it.

**The icons and their motion** (`MOTION_LINES`):

| Icon | Intensity dial | Motion |
|---|---|---|
| arrow-right | 0.5–2 | Draws back, then darts ahead along its own line and settles. |
| bell | 0.5–1.5 | Rings from its crown, the clapper trailing each swing. |
| camera | 0.5–1.25 | The shutter fires: the button presses and the aperture snaps shut and open. |
| check | none | Runs back into the pen, then is written out again in one stroke. |
| download | 0.5–1.5 | The arrow drops into the tray, and the tray gives as it lands. |
| eye | none | Blinks: the lid shuts over the pupil and lifts open again. |
| heart | 0.5–2 | Beats twice, lub then dub. |
| mail | none | The flap folds open on the envelope's top edge, then closes. |
| rocket | 0.5–1.25 | The engine fires: it squats, lifts off on its flames and lands. |
| search | 0.5–2 | The glass lifts and scans left, then right, then sets down. |
| settings | none | Turns a quarter, gathering speed and braking to a stop. |
| shopping-cart | 0.5–1.5 | Rolls forward on its wheels and back. |

Every icon declares the Loop dial. None overrides the base defaults today.

---

## 8. The config and its URL format

**`IconConfig`** (defined in `lib/engine/runtime.tsx` because it ships in every file; re-exported by `lib/config`) is `{ trigger, loop, duration, easing, delay, repeatDelay, intensity, size, strokeWidth, absoluteStrokeWidth, color }`.

| Field | Values |
|---|---|
| `trigger` | `"hover" \| "click" \| "in-view" \| "mount" \| "manual"` (`TRIGGERS`) |
| `loop` | `false \| true \| "infinite" \| number` (`LOOPS`: Off, On, Infinite; or a count 2–10, `LOOP_COUNTS`) |
| `duration` | Seconds per cycle, step 0.01. Defaults to the icon's own cycle (`designedDuration`, e.g. bell 0.86); range `durationRange`: half to twice that |
| `easing` | `"authored"` (the icon's own per-leg eases; default) \| a cubic-bezier `[x1, y1, x2, y2]` \| `{ type: "spring", bounce }` \| `{ type: "physics", stiffness, damping, mass }` |
| `delay` | 0–5 s, step 0.05; before the first cycle of each play |
| `repeatDelay` | 0–5 s, step 0.05, default 0.6; the rest between cycles of every loop |
| `intensity` | The icon's own range, step 0.05; 1 moves as designed. Fixed at 1 when the motion has no range. |
| `size` | 16–128, step 1 |
| `strokeWidth` | 1–2.5, step 0.25 |
| `absoluteStrokeWidth` | `boolean`, default `false`; the stroke is `strokeWidth × 24 / size` viewBox units, so it stays `strokeWidth` pixels wide at any size |
| `color` | `currentColor` or any CSS colour (the editor and URL carry hex) |

**Loop.**

- **Off** (`false`): plays once each time it is triggered.
- **On** (`true`): repeats while triggered (while hovered, until clicked again or `stop()`, and for ever on mount and in view).
- **Infinite** (`"infinite"`): plays cycle after cycle and keeps going after the trigger ends, until `stop()`, `reset()` or another click. It waits on the static frame while the tab is hidden or the icon is offscreen, and starts a fresh cycle once it can be seen again. It never runs under reduced motion.
- **Count** (2–10): plays that many cycles in all each time it is triggered; the trigger ending (hover out) doesn't cut it short, and `stop()` or a second click ends it after the current cycle. A link writes `loop=1` for On, so counts start at 2.

Every loop rests `repeatDelay` seconds on the static frame between cycles (0.6 s by default; `0` runs them back to back). A Loop setting only takes effect when the icon's motion is `seamless`.

**Easing.** A custom easing eases every leg (each keyframe to the next, and every draw and retract) alike; keyframe values and `times` stay as designed. A cubic-bezier goes to Motion as is. A time spring (`bounce`) is a closed-form damped spring timed to settle within each leg; a physics spring runs at its own pace and holds once settled, or is quickened to settle within the leg. Both always end exactly on the keyframe. A looping spin (Loop On or Infinite on a turn-only motion) stays linear. **Overshoot safety:** each icon's `overshoot` (the share of a leg an easing may go past its keyframes, 0–1) is measured from its art (`safeOvershoot` in `lib/icons/outline.ts`, with 0.05 viewBox units to spare) and written into its motion; `safeEasing(easing, overshoot)` clamps a bezier's y values, a spring's bounce and a physics spring's damping to it, in the runtime (props), `fitConfig` (URL and panel) and the sampler. The build and the frame e2e check every icon under worst-case easings.

**`lib/config`.** `BASE_CONFIG` (`Omit<IconConfig, "duration">`) is every icon's default (trigger mount, loop off, authored easing, delay 0, repeat delay 0.6, intensity 1, size 24, stroke 1.5, absolute stroke off, `currentColor`); `tuningFor` adds the icon's own `duration`, and an icon's motion file may override any field. `RANGES` holds the fixed ranges above. `tuningFor(icon)` returns `IconTuning`: `{ defaults, ranges, dials, overshoot, easing }` — its defaults, its ranges (duration from its cycle, intensity from its motion), its dials (`repeatDelay` follows `loop`), its measured overshoot and the easing ranges it allows (`easingRanges(overshoot)`). `clampToRange` clamps and snaps a value the way DialKit's sliders do. `fitConfig(candidate, tuning)` turns candidate values from anywhere into a config the icon can show: invalid values fall back to the default, numbers are clamped and snapped, dials the icon doesn't show (Intensity, Loop, Repeat delay) stay at its defaults, a count is clamped (`fitLoop`) and an easing is clamped to the icon's overshoot (`fitEasing`). The panel and the URL parser both use it.

**URL** (`lib/url-state`). `configToSearchParams(config, tuning)` writes `trigger`, `loop` (`0`, `1`, `infinite` or a count), `duration` (seconds), `ease` (`0.4,0,0.2,1`, `spring:0.3` or `physics:300,20,1`, commas and colons raw; left out when authored), `delay`, `repeatDelay`, `intensity`, `size`, `stroke`, `absolute=1` and `color` (hex without `#`, or `currentColor`), each left out at the icon's default, so an untuned icon has an empty query (Mount is the default trigger: a link without `trigger` opens on Mount, and `trigger=hover` is written when Hover is chosen). `configFromSearchParams(params, tuning)` never throws: unknown params (the old `speed` among them) are ignored, bad values fall back to the default and out-of-range ones clamp, through `fitConfig`. `encodeEasing` and `parseEasing` handle `ease`. `editorHref(name, query)` builds every editor link. Example: `/icons/bell?trigger=hover&loop=infinite&duration=0.6`.

---

## 9. The Engine

`lib/engine` is one module with two outputs: the live `<AnimatedIcon>` and `generateComponent()`. Both run the same code.

### One runtime, two outputs

```mermaid
flowchart LR
  R["runtime.tsx<br/>// #region runtime … // #endregion"] -->|"npm run engine:runtime<br/>(predev / prebuild / pretest)"| S["runtime-source.generated.ts<br/>runtime-constants.generated.ts"]
  R -->|imported directly| A["animated-icon.tsx<br/>&lt;AnimatedIcon art motion config /&gt;<br/>live component"]
  S --> G["generate.ts<br/>generateComponent({ name, art, motion, config, language })"]
  G -->|Prettier, lazy import| F["BellIcon file (.tsx / .jsx)<br/>header + 'use client' + imports +<br/>BellIconConfig + bellMotion + BellIcon + runtime body"]
```

- **`runtime.tsx`** holds everything between `// #region runtime` and `// #endregion`: the types (`Trigger`, `Loop`, `IconConfig`, `MotionPart`, `MotionTrack`, `IconMotion`, `IconHandle`, `IconProps`), the constants, `Part`, stroke drawing, `usePrefersReducedMotion` and `useIcon`. The region is pasted **verbatim** into every generated file, and the live component imports the same code, so preview and export cannot drift. Rules for editing it:
  - Import only from `react` and `motion/react`: one named import per module, above the region, with inline `type` modifiers.
  - Write it for the people who will read it in their own repo.
  - Put comments meant for JS users on code, not on type declarations (those are removed from the JS flavour).
- **`scripts/generate-runtime-source.mjs`** snapshots the region and its imports into `runtime-source.generated.ts`, and the runtime's constants (eases, `REST`) into `runtime-constants.generated.ts` for plain-TypeScript readers such as `lib/icons`. Both are committed. For JS, top-level type statements are removed with their doc comments, then sucrase strips annotations and keeps JSX.
- **`generate.ts`** writes, in order: a header comment (what the icon is, `npm i motion`, usage examples including `loop="infinite"` and the ref), `"use client"`, merged and sorted imports, `export const <Name>Config` (the tuned config), the motion definition (`bellMotion`), `export const <Name> = forwardRef(…)` calling `useIcon` and rendering `<motion.svg>` with each part as `<Part>`, `export default`, then the runtime body. It formats with Prettier (`babel-ts` or `babel`), loaded on first use. `componentName("shopping-cart")` gives `ShoppingCartIcon`; a leading digit gets an `Icon` prefix. `usageSnippet(name)` writes the short usage example.
- **`animated-icon.tsx`** is the live component: `<AnimatedIcon art motion config {...props}>`, where `config` is the full config and props of the same name override it.

### The component contract (exported and live)

- **Props** (`IconProps`): every config field (`trigger`, `loop`, `duration`, `easing`, `delay`, `repeatDelay`, `intensity`, `size`, `strokeWidth`, `absoluteStrokeWidth`, `color`) overrides the tuned `<Name>Config` value; `ignoreReducedMotion` opts out of reduced motion; any other SVG or Motion prop goes to the `<svg>`.
- **Ref** (`IconHandle`): `play()` plays the motion (and keeps repeating it when Loop is On or Infinite, or until a count is played); `stop()` lets the current cycle finish, then rests (a spin brakes to rest) and ends an infinite loop too; `reset()` puts the icon back on its static frame at once.
- **SVG:** `viewBox="0 0 24 24"`, `fill="none"`, round caps and joins, `overflow="visible"`.

### Parts, pivots and tracks

- **`Part`** renders `<g data-part="<name>">` with `transform-box: fill-box; transform-origin: center`, holding a non-painting guide `<rect data-pivot>` that reaches 48 units each way from the pivot. Motion turns an SVG group about the centre of its fill box, so the guide puts that centre on the pivot. The runtime's shape selector skips guides.
- **Steps** play in order. A step's tracks start together, each after its own `delay`, and the next step waits for all of them. A track's `ease` is one cubic-bezier or one per leg; without one, legs use a pendulum's sine in-out (`SWING_EASE`). `times` places keyframes within the duration.
- **Keyframe tracks** animate `rotate`, `x`, `y`, `scale`, `scaleX` and `scaleY`. Each starts and ends at rest (`REST`: 0, or 1 for scales), so a finished run leaves every part exactly on the static frame. `fixed` lists keys intensity leaves as designed (a flame riding along with its rocket).
- **Turns** (`turn`, in whole turns) are never scaled by intensity. A turn ends on a whole turn or a multiple of `1/symmetry` (settings: `symmetry: 4`, `turn: [0, 1/4]`), and the part is put back at 0° in the same frame.
- **Draw tracks** (`draw: true`) draw a part's strokes on, `stagger` seconds apart, from the start or the end. The runtime draws strokes itself (`drawStroke`, `trace`) rather than through `pathLength`, so nothing appears early and a finished draw leaves the static markup. `retract` first takes the full stroke back from its tip (the draw rewound), so a draw starts on the static frame (check uses it); `retract.onward` clears it from where the draw starts towards its tip instead, so the whole cycle runs one way (snowflake: cleared from the centre out, then grown from the centre). The contact sheet dashes such a share from the shape's end (`drawFromEnd`).
- **Duration** sets the pace: every track duration and delay is scaled by `designed / duration`, clamped to 0.5–2 (`PACE`). `delay` and `repeatDelay` are seconds as set, not scaled. **Easing** replaces each leg's ease when custom (see §8). **Intensity** scales each keyframe's distance from rest, clamped to the icon's range; it never changes order or timing.

### Playback and loops

- **A new start never snaps.** While a cycle is under way, a new `play()` lets it play on rather than cutting it off; a new config takes effect from the next cycle.
- **Delay** holds the static frame before the first cycle of a play, not between loop cycles.
- **Every loop** (On, Infinite, a count) rests on the static frame for `repeatDelay` seconds between cycles. A count ends once its cycles are played.
- A motion that only turns its parts spins on instead when Loop is On or Infinite (a count plays whole cycles), ignoring a custom easing: linear at its average speed, one whole turn per repeat, no seam. When its loop ends it **brakes**: it slows evenly (`BRAKE_EASE`, at least `BRAKE_MIN` 0.25 s) to the next angle at which it looks as it does at rest.
- Draw tracks undraw (backwards) before drawing again, so the icon never wipes to empty; a retracting draw rewinds itself.

### Triggers

| Trigger | Wiring |
|---|---|
| hover | Motion `onHoverStart` plays; `onHoverEnd` stops a loop (an Infinite loop rings on) |
| click | Motion `onTap`. Looping, a click starts it and the next one stops it |
| in-view | Motion `inView()`: plays the first time it enters the viewport, then stops watching |
| mount | Plays in a mount effect |
| manual | Only `ref.current.play()` |

The trigger effect calls the latest `play` through a ref, so editing the config doesn't replay mount animations. The user's own `onHoverStart`, `onHoverEnd` and `onTap` still run.

### Reduced motion

`usePrefersReducedMotion()` is the runtime's own `useSyncExternalStore` over `matchMedia("(prefers-reduced-motion: reduce)")` (Motion's `useReducedMotion` caches globally and can't be toggled in tests). Under reduced motion `play()` does nothing and the icon rests on its static frame; an Infinite loop never runs. If the setting turns on mid-animation, the icon resets at once. `ignoreReducedMotion` opts out; the editor playground uses it.

---

## 10. Adding or changing an icon

Each icon's motion is authored by hand, following `docs/motion-brief.md` and the `svg-icon-motion` skill: one semantic motion per icon, starting and ending on the static frame, seamless when it loops.

1. Draw the art on the 24 grid and wrap each moving part in `<g data-part="<part>">`. Run `npm run icons:normalize -- icons/<name>.svg`.
2. Write `icons/<name>.json` with name, title, tags, aliases and categories from `CATEGORIES`.
3. Write `icons/<name>.motion.ts`: parts with real pivots, steps of tracks that each start and end at rest, `seamless`, the widest `intensity` range that stays inside the box, the `dials` it supports and any `defaults`. Comment what moves and why.
4. Run `npm run icons:build`; it names any problem (padding, parts, tracks, dials, box overflow).
5. Add a sentence to `MOTION_LINES` in `lib/landing/index.ts` (`lib/docs/docs.test.ts` fails without it).
6. Review it on `/dev/contact-sheet?icon=<name>` (frames at max intensity with `&intensity=max`) and in the editor, then run `npm test` and `npm run build`.

No code change is needed beyond the three files and the motion line: the catalog, browser, editor, docs table, landing wall and registry pick the icon up.

---

## 11. Distribution: the shadcn registry

### What Quiver serves

| URL | Handler | Content |
|---|---|---|
| `/r/registry.json` | `app/r/registry.json/route.ts` (prerendered) | Index: `name: "quiver"`, `homepage: https://quiver-svg.com`, every icon by name, no file contents |
| `/r/<icon>.json` | `app/r/[item]/route.ts` (dynamic) | One `registry:component` item whose single file is the icon's generated TypeScript component at its defaults |
| `/r/<icon>.json?<params>` | same | The same item, with the editor's URL params as the config |

Each item has `name` (the icon's slug), `title` (the component name, for example `BellIcon`), `description` ("Bell: an animated icon from Quiver."), `type: registry:component`, `dependencies: ["motion"]` and one file with `target: "@components/icons/<name>.tsx"`. An unknown icon, or a path without `.json`, returns a JSON 404.

**Headers** (`registryHeaders` in `lib/registry/item.ts`). Every response is JSON with `Access-Control-Allow-Origin: *`.

| Request | `Cache-Control` |
|---|---|
| Index, and items with no query | `public, max-age=300, s-maxage=86400, stale-while-revalidate=604800` |
| Tuned items | `private, max-age=300` (some CDNs ignore the query in their cache key) |

**Why route handlers rather than `shadcn build`.** Every icon times any config, with source generated by the Engine. Route handlers mean nothing is committed per icon, tuned configs use the editor's query string, and the output is always the current Engine's.

### Consumer side

```bash
# once per project (needs components.json; run `npx shadcn@latest init` if missing)
npx shadcn@latest registry add @quiver-svg=https://quiver-svg.com/r/{name}.json
# or add {"registries": {"@quiver-svg": "https://quiver-svg.com/r/{name}.json"}} to components.json

npx shadcn@latest add @quiver-svg/bell @quiver-svg/heart
npx shadcn@latest search @quiver-svg -q bell

# a tuned icon installs from its URL (quoted: ? is a glob in zsh, & backgrounds the command)
npx shadcn@latest add "https://quiver-svg.com/r/bell.json?trigger=hover&loop=infinite"
```

```tsx
import { BellIcon } from "@/components/icons/bell";
<BellIcon size={32} />
```

`lib/registry/index.ts` builds every command for npm (`npx`, `npm i`), pnpm (`pnpm dlx`, `pnpm add`), yarn (`yarn dlx`, `yarn add`; Yarn 2+) and bun (`bunx --bun`, `bun add`). `installsByName(config, tuning)` is true only for the icon's defaults. Anything else installs from `registryItemUrl`.

The only dependency is `motion` (React 18 or 19). DialKit and Tailwind are not needed. The ui.shadcn.com directory lists only open-source registries, so Quiver is not listed; consumers add the namespace themselves.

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
npm run build        # prebuild snapshots the runtime and runs icons:build
npm start            # next start, port 3000
```

It needs a Node server: `/r/<icon>.json` is generated per request, so a static export won't work. Locally, use `localhost` with `next dev` or `next start`, which listen on both IPv4 and IPv6 (a server bound to IPv4 only made the CLI time out on `::1`).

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
9. **Verify.** `curl -sI https://quiver-svg.com/r/registry.json` should show 200, JSON, `public` caching and CORS `*`. A scratch app's `registry add` and `add @quiver-svg/bell` should work. The editor and `/docs` should show the real domain.

---

## 13. Testing

### Unit tests (Vitest, jsdom): 16 files, 216 tests

The convention is **no unit tests for UI**. Unit tests sit at public seams, and UI behaviour is covered end to end.

| Area | Files | What they check |
|---|---|---|
| Engine | `lib/engine/bell.test.tsx`, `lib/engine/motion.test.tsx` | The primary seam: bell's three files through the generator, compiled with only `react` and `motion/react`, rendered and played in jsdom (triggers, loops, ref, reduced motion, end frame, preview markup equal to export markup); each kept motion feature through a generated component and a small test icon, frame by frame: steps, pivots, partial turns, braking spins, draw-on and retract |
| Icon sources | `lib/icons/source.test.ts`, `lib/icons/normalize.test.ts`, `lib/icons/frames.test.ts` | The three files read into a catalog entry or rejected with the reason; normalising leaves bell as it is and writes the format; the sampler's static end frames, keyframe times, easing and intensity |
| URL state | `lib/url-state/url-state.test.ts` | Empty query when untuned, round-trips, defaults left out, Loop values, bad values falling back |
| Registry | `lib/registry/install.test.ts`, `lib/registry/item.test.ts`, `lib/registry/site-url.test.tsx`, `app/r/[item]/route.test.ts` | Commands per package manager, item and index shape, files that type-check and compile (including an infinite Loop), headers, the site-URL fallback |
| Search | `lib/icon-search/search.test.ts` | Ranking, on the real bell and inline fixtures |
| Docs | `lib/docs/docs.test.ts` | Every icon has a motion line; every snippet type-checks against the generated `BellIcon` |
| Site | `test/theme-tokens.test.ts`, `lib/code/highlight.test.ts`, `lib/site-icons.test.ts`, `components/site/interface-icon.test.tsx` | Contrast, highlighting keeps the text, the site and interface icons pass the library's art and motion checks, `InterfaceIcon` renders |

Helpers: `test/compile-component.ts` compiles generated source with sucrase and evaluates it with only `react` and `motion/react` resolvable. `test/typecheck.ts` type-checks it strictly against the real types. `lib/icons/outline.ts` samples outlines for box checks. Engine tests stub `matchMedia` and `IntersectionObserver`.

### End-to-end (Playwright)

`playwright.config.ts` has two Chromium projects, each with its own web server:

- **`chromium`** runs every spec against a production build (`npm run build && npx next start -p $E2E_PORT`, default port 3100), with DialKit's `productionEnabled` as deployed.
- **`dev`** runs only tests tagged `@dev` against `next dev` (port `E2E_PORT + 1`) with a 120 s timeout. React logs some warnings only in development, so the no-console-error tests live here, as does the contact-sheet frame capture.

| Spec | Covers |
|---|---|
| `editor.spec.ts` | One panel with only bell's dials; dials update the URL and code; copy; Reset; panel Replay; shared links survive refresh; Loop Infinite in the URL and code, ringing on after the hover ends; the Trigger list as a solid surface that only fades under reduced motion; out-of-range links; settings never carry over; Back restores; install by name vs URL per package manager; keyboard tabs, language and fold; zoom never crops |
| `browser.spec.ts` | `/icons`: featured, search, categories, keyboard and the hover preview |
| `icon-sidebar.spec.ts` | The editor sidebar: list and grid, view remembered, search, keyboard, phone dialog |
| `icon-frames.spec.ts` | Per icon, on the dev contact sheet: first and last frames are the static art, and frames stay inside the box |
| `installed.spec.ts` | What `npx shadcn add @quiver-svg/bell` installs, bundled with rolldown into a tiny app: it rings like the preview and rests on bell's static frame |
| `open-icon.spec.ts` | Opening icons causes no long tasks (guards the DialKit versions freeze) |
| `landing.spec.ts` | Walkthrough command and package manager, Manual file, hero picks captioned with their motion, every wall tile names its motion, the motion-tuning slot at three intensities, icons stand out in both themes, no versions UI, close and footer share the last screen, no sideways scroll, no retired words |
| `docs.spec.ts` | Namespace setup and install by name; the icons, dials, Loop and configuration-link sections; the example link opens the editor tuned; no retired words |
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
| `npm run dev` | `next dev` (predev runs `engine:runtime` and `icons:build`) |
| `npm run build` | `next build` (prebuild runs the same two) |
| `npm start` | `next start` |
| `npm run lint` | ESLint |
| `npm test` / `npm run test:watch` | Vitest (pretest runs the same two before `npm test`) |
| `npm run test:e2e` | Playwright |
| `npm run engine:runtime` | Snapshot `runtime.tsx` into the generated runtime files |
| `npm run icons:build` | Check `icons/` and index it into `lib/icons/sources.generated.ts` |
| `npm run icons:normalize -- <files>` | Rewrite icon art into the source format (`--check`, `--stdout`) |

Run `npm run engine:runtime` and `npm run icons:build` yourself before calling `npx vitest` directly.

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
- **Edit the runtime.** Keep the region rules (section 9), run `npm run engine:runtime` and commit the snapshots.
- **Add or change an icon.** See section 10.
- **Add a config field.** Add the type in the runtime, the default in `lib/config`, a URL param (omitted at default; an invalid value falls back to the default), a panel control using `RANGES`, and its docs rows.

---

## 15. Decisions, limitations and open items

### Decisions

- **Original icons, one motion each.** Spec #33 replaced the earlier product, which animated a third-party icon set with stacked presets, per-family rules and generated fallbacks. All of that was removed; every icon is now drawn by Quiver with one authored motion.
- **One motion per icon.** The editor, `/icons` previews, links without params, Reset, copied code and `@quiver-svg/<name>` all give the icon's motion at its defaults; a tuned config installs from its URL.
- **Only supported dials.** An icon shows Intensity only when its motion scales and Loop only when it is seamless.
- **CLI first.** The code section opens on the CLI tab. The full file is one click away under Manual.
- **Closed source.** Distribution is the site and its registry only. There is no licence notice: every icon is original.
- **Registry from route handlers**, not `shadcn build`.
- **No settings carry over between icons.** Each icon opens at its defaults. Reset is "as opened".
- **One set of ranges** (`RANGES` plus each icon's intensity range) for sliders and URLs.
- **Pivot guides** instead of measured origins (jsdom has no `getBBox`, and measuring could differ between preview and export).
- **sugar-high over Shiki**: synchronous, about 10 kB, identical on server and client, fast enough to re-highlight on every dial change.
- **DialKit versions hidden** with CSS and `versions="menu"` (the screenshot freeze).
- **Dark by default**, ignoring the OS.
- **One authored entrance, no scroll reveals.** The only things that move on the site are icons and the nav indicator.

### Known limitations

- **Prettier on every editor open.** The Manual panel is mounted from the start, so every editor open loads Prettier and generates the file.
- **Colours** are hex or `currentColor` only in the editor and URL; named or `rgb()` colours can't be represented in the URL.
- **CDN delay.** Registry caches can serve a day-old index after new icons ship unless the host purges.
- **Landscape tablets.** The walkthrough's code area can be squeezed on short landscape tablets.
- **Showcase class names.** The motion-tuning section still uses `stack-*` classes from the section it replaced.

### Open items before launch

1. **Hosting and DNS** (section 12), including `NEXT_PUBLIC_SITE_URL` in the production build.
2. **Post-deploy check**: the `curl` checks and a real `registry add` and `add @quiver-svg/<name>` against quiver-svg.com. The registry has only been verified against a local production server (ticket #38: a fresh Next app installed icons by name and from a tuned URL; they compiled, played, took props and the ref, and rested under reduced motion, importing only `react` and `motion/react`).
3. **Assets.** `public/` holds only unused create-next-app SVGs, `app/favicon.ico` is the default, and there is no Open Graph image although the landing declares a large-image Twitter card. `eslint.config.mjs` still ignores `public/assets/**`.
4. **More icons.** The first slice is 12; more follow in reviewed batches.

---

## 16. Glossary

| Term | Meaning |
|---|---|
| **Engine** | `lib/engine`: the runtime shared by the live component and every generated file |
| **Icon source** | An icon's three files in `icons/`: art, metadata, motion |
| **Part** | A moving group of the art (`<g data-part>`), turned and scaled about its pivot |
| **Motion** | An icon's one authored animation (`IconMotion`): parts, pivots, steps of tracks, intensity range, `seamless` |
| **Dials** | What an icon lets you tune beyond trigger, timing (duration, easing, delay), size, stroke and colour: Intensity, and Loop with its Repeat delay |
| **Seamless** | A motion whose cycle ends on the pose it starts from, so Loop repeats it with no seam |
| **Static frame** | The icon's exact static art, which every motion must start from and end on |
| **Trigger** | What starts the motion: hover, click, in-view, mount or manual |
| **Duration** | Seconds per cycle; defaults to the icon's own cycle, tunable from half to twice it |
| **Easing** | Authored (the icon's own per-leg eases) or a custom curve, time spring or physics spring applied to every leg, clamped to the icon's measured **overshoot** |
| **Loop** | Off, On (repeats while triggered), Infinite (runs until stopped) or a Count of 2–10 cycles; every loop rests `repeatDelay` between cycles |
| **Stage** | The `.stage` ground a live icon sits on (light, dark, checker or dots) |
| **Hairline** | A 1 px `--line` rule; the site's main structural device |
| **Accent voice** | Instrument Serif italic, at most one phrase per display heading |
| **Registry item** | `/r/<icon>.json`, what `npx shadcn add` downloads |
| **Contact sheet** | `/dev/contact-sheet`, the dev-only review of every icon's frames |

---

