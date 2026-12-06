---
name: Quiver
description: Original animated icons for React. A quiet, precise frame so the icons are the only thing that moves.
colors:
  # Dark theme (key) and light theme (key-light). Source of truth: app/tokens.css.
  bg: "#0a0a0b"
  bg-light: "#ffffff"
  surface: "#111113"
  surface-light: "#fafafa"
  surface-2: "#18181b"
  surface-2-light: "#f4f4f5"
  surface-3: "#1f1f23"
  surface-3-light: "#ebebed"
  ink: "#f5f5f6"
  ink-light: "#0a0a0b"
  ink-2: "#c9cacd"
  ink-2-light: "#3a3b40"
  muted: "#8e9096"
  muted-light: "#64666c"
  accent: "#ff6b35"
  accent-light: "#c2380a"
  accent-ink: "#1a0a04"
  accent-ink-light: "#ffffff"
  line: "#ffffff14"
  line-light: "#0a0a0b14"
  line-strong: "#ffffff24"
  line-strong-light: "#0a0a0b24"
  accent-soft: "#ff6b351f"
  accent-soft-light: "#c2380a14"
typography:
  display:
    fontFamily: "Instrument Serif, Georgia, serif"
    fontSize: "clamp(3rem, 1.6rem + 5.2vw, 5.75rem)"
    fontWeight: 400
    lineHeight: 0.98
    letterSpacing: "-0.02em"
  title:
    fontFamily: "Instrument Serif, Georgia, serif"
    fontSize: "clamp(2.25rem, 1.5rem + 2.8vw, 3.75rem)"
    fontWeight: 400
    lineHeight: 1.02
    letterSpacing: "-0.015em"
  h1:
    fontFamily: "Geist, system-ui, sans-serif"
    fontSize: "clamp(2rem, 1.5rem + 1.9vw, 3rem)"
    fontWeight: 600
    lineHeight: 1.08
    letterSpacing: "-0.032em"
  h2:
    fontFamily: "Geist, system-ui, sans-serif"
    fontSize: "clamp(1.5rem, 1.3rem + 0.7vw, 1.875rem)"
    fontWeight: 600
    lineHeight: 1.2
    letterSpacing: "-0.024em"
  h3:
    fontFamily: "Geist, system-ui, sans-serif"
    fontSize: "1.0625rem"
    fontWeight: 600
    lineHeight: 1.4
    letterSpacing: "-0.012em"
  lead:
    fontFamily: "Geist, system-ui, sans-serif"
    fontSize: "clamp(1.0625rem, 1rem + 0.3vw, 1.25rem)"
    fontWeight: 400
    lineHeight: 1.55
  prose:
    fontFamily: "Geist, system-ui, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.7
  body:
    fontFamily: "Geist, system-ui, sans-serif"
    fontSize: "0.9375rem"
    fontWeight: 400
    lineHeight: 1.6
  control:
    fontFamily: "Geist, system-ui, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 500
    lineHeight: "1.25rem"
  label:
    fontFamily: "Geist, system-ui, sans-serif"
    fontSize: "0.8125rem"
    fontWeight: 500
    lineHeight: "1.25rem"
  micro:
    fontFamily: "Geist, system-ui, sans-serif"
    fontSize: "0.75rem"
    fontWeight: 500
    lineHeight: "1rem"
    letterSpacing: "0.01em"
  caption:
    fontFamily: "Geist Mono, ui-monospace, monospace"
    fontSize: "0.6875rem"
    fontWeight: 400
    lineHeight: "1rem"
  code:
    fontFamily: "Geist Mono, ui-monospace, monospace"
    fontSize: "0.8125rem"
    fontWeight: 400
    lineHeight: 1.7
rounded:
  xs: "4px"
  sm: "6px"
  md: "8px"
  lg: "12px"
  xl: "16px"
  2xl: "24px"
spacing:
  "1": "4px"
  "2": "8px"
  "3": "12px"
  "4": "16px"
  "6": "24px"
  "8": "32px"
  "12": "48px"
  "16": "64px"
  "24": "96px"
  gutter: "20px / 32px / 40px"
  section: "clamp(88px, 56px + 6vw, 152px)"
  header: "56px"
  page-max: "1152px"
components:
  button-primary:
    backgroundColor: "{colors.accent}"
    textColor: "{colors.accent-ink}"
    rounded: "{rounded.md}"
    height: "40px"
    padding: "0 16px"
  button-secondary:
    backgroundColor: "{colors.surface-2}"
    textColor: "{colors.ink}"
    rounded: "{rounded.md}"
    height: "40px"
    padding: "0 16px"
  card:
    backgroundColor: "{colors.surface}"
    rounded: "{rounded.lg}"
    padding: "24px"
  chip:
    backgroundColor: "{colors.surface-2}"
    textColor: "{colors.ink-2}"
    rounded: "{rounded.sm}"
    height: "28px"
  brand-tile:
    backgroundColor: "{colors.accent}"
    textColor: "{colors.accent-ink}"
    rounded: "6px on a 24px tile"
---

<!-- kshv-taste step 0: the design system is this file. Keshav's house style (Allo, graphite ink, Nucleo) is not used. -->

# Design System: Quiver

## Overview

**Direction: the quiet frame.** Quiver sells motion, so the site holds still. The register is Linear and Stripe marketing craft played straight: generous space, a near-neutral graphite palette, hairlines instead of boxes, one warm accent spent sparingly, and type doing the work that decoration usually does. No themed world, no metaphor props, no gradients or glows. The icons are the only thing on the page that moves on their own; every interface motion is short, purposeful feedback.

This direction was pinned by the owner's brief (sleek Linear/Stripe restraint, no metaphor worlds, a fixed font list). Impeccable's concept roll offered only metaphor worlds, which the brief rules out, so the direction is the category standard executed at the level of Linear, Stripe and Vercel's own sites.

**Light and dark are equals.** Every colour has both values and both are designed, not inverted. With no saved choice the site follows the system setting, live (an inline `<head>` script sets `data-theme` before first paint; dark is the server fallback).

**Motion grammar.** Interface motion lasts 120–250 ms and eases out (`cubic-bezier(0.23, 1, 0.32, 1)`); something already on screen moving to a new place uses ease-in-out (`cubic-bezier(0.77, 0, 0.175, 1)`). Never ease-in, never `transition: all`, never a page-transition animation.

| Token | Value | Use |
|---|---|---|
| `--duration-instant` | 120 ms | Press feedback, hover colour, a swapped value |
| `--duration-fast` | 150 ms | Buttons, links, chips, rows |
| `--duration-base` | 200 ms | Popovers, menus, tooltips, panels |
| `--duration-slow` | 250 ms | Dialogs and the hero entrance, the largest surfaces |
| `--stagger` | 50 ms | The first gap of one entrance (the hero's); later gaps shrink, never a metronome |
| `--motion-distance` | 8 px (0 reduced) | How far an entering element travels |
| `--motion-press-scale` | 0.97 (1 reduced) | A pressed button or card |

**The Two-Variant Rule.** Every motion ships with its reduced-motion form. Under `prefers-reduced-motion: reduce` the two movement tokens collapse (no travel, no scale) while opacity and colour changes keep their durations; autoplaying loops pause. Build movement from the tokens and the reduced variant comes for free.

**The Still Frame Rule.** Site chrome never loops or animates for attention. Only icons move unprompted, and only where the visitor is looking at icons.

## Colors

A graphite scale with the faintest cool cast, and one ember accent. Values are in the frontmatter (dark theme `name`, light theme `name-light`).

### Primary

- **Ember** (`accent`): the primary action's fill, the focus ring, selected marks, the active-link mark and the brand tile. Brighter in dark so it carries the same weight on both grounds. Its label colour is `accent-ink`. `accent-soft` is the selected-row wash; `accent-line` (in app/tokens.css) is a selected edge.

### Neutral

- **Grounds** (`bg`, `surface`, `surface-2`, `surface-3`): page, then cards and panels, then raised or hovered controls, then pressed or selected controls. Steps are small; depth comes from hairlines and shadow, not from contrast between grounds.
- **Hairlines** (`line`, `line-strong`): dividers and grids, then control borders. Always translucent ink, so they sit right on any ground.
- **Ink** (`ink`, `ink-2`, `muted`): headings and controls, reading text, meta and labels. `ink` and `ink-2` hold 7:1 on every ground; `muted` holds 4.5:1 and is never used for sentences longer than a caption.

### Named Rules

**The One Ember Rule.** One filled accent element per view: the primary action. Everything else that uses the accent is a line, a mark or a wash under 12%.

**The No Wash Rule.** Page and section backgrounds are always a ground token, flat. No tinted bands, no gradients, no glows behind content.

Contrast for every pair is enforced by `test/theme-tokens.test.ts`; the hex mirror and this file by `lib/design/tokens.test.ts`.

## Typography

Three faces, all from the approved list, loaded through `next/font`.

- **Instrument Serif** (roman, italic): the display voice. Only the `display` level (the landing headline) and the `title` level (a marketing section's headline). Set at 400, tight leading, slight negative tracking. Its italic marks one phrase per headline at most.
- **Geist**: everything else. Page titles (`h1`), sections (`h2`), card titles (`h3`), leads, body, labels and UI. Headings at 600 with negative tracking that loosens as size drops.
- **Geist Mono**: code, install commands, tabular values in the editor.

### Hierarchy

`display` > `title` > `h1` > `h2` > `h3` > `lead` > `body` > `label` > `micro` > `caption`. One `display` per site (the landing hero). A page uses `h1` for its title, never `display`. Body copy is `body` or `lead`; UI text is `label`; legal and meta is `micro`. `caption` (11 px) is Geist Mono only: icon names under grid tiles and the editor's tabular read-outs; it is the floor, and never carries a sentence.

**The Contrast of Voices Rule.** The serif is a headline voice only. It never appears in buttons, navigation, labels, tables, code or body text, and never at weight other than 400.

**The Measure Rule.** Prose runs at most 65 characters wide (`--measure`).

## Layout

One content column of at most 1152 px with a side gutter of 20 px on phones, 32 px from 640 px and 40 px from 1024 px; header, every page and footer share these edges. Spacing steps on a 4 px base (4, 8, 12, 16, 24, 32, 48, 64, 96). Marketing sections are separated by the section rhythm (`--section-y`, 88–152 px), which is what makes the pages feel unhurried. The sticky header is 56 px and every offset under it uses `--header-h`.

**The Edge Rule.** Every block aligns to the column's edges or to the 12-column grid inside it; nothing floats on its own margin.

## Elevation & Depth

Depth is a hairline plus a soft shadow, never a heavy border. Cards carry `shadow-card` (a faint top highlight in dark, a 1 px drop in light). Raised surfaces (menus, popovers) carry `shadow-raised`; dialogs carry `shadow-pop`. Shadows are neutral, never tinted.

## Shapes

One radius family: 4 px marks inside a control (a segmented switch's chip, a colour swatch), 6 px chips, 8 px controls, 12 px cards and code frames, 16 px product frames, 24 px the hero stage. Corners nest: an inner radius is the outer minus the padding.

### The brand mark

A Q drawn as a thick ring whose lower-right piece has slid out along its own track, the way an icon's part moves and returns. Filled shapes only, so no stroke end or cap can overrun the shape it meets; the channels between the piece and the ring are straight and of even width. It sits on the ember tile (6 px radius on a 24 px grid) for the favicon, the app icon and the header; the bare Q in `currentColor` is available for quiet placements. Geometry: `lib/brand-mark.ts` (a heavier cut for 16 px); component: `components/site/logo-mark.tsx`.

## Components

### Buttons

Primary: ember fill, `accent-ink` label, 8 px radius, 40 px tall (44 px hit area on touch). Secondary: `surface-2` with a `line-strong` edge. On press both scale to `--motion-press-scale` over `--duration-instant`. One primary per view.

### Cards / Containers

`surface` ground, `line` edge, 12 px radius, `shadow-card`. A card that is a link firms its edge to `line-strong` on hover; it never changes size or moves its neighbours.

### Navigation

The current item is marked by weight and an ember mark, not colour alone, with `aria-current="page"`.

## Do's and Don'ts

### Do:

- Use tokens for every colour, size, radius and duration (`app/tokens.css`).
- Check every change in both themes at 1440 and 390 px.
- Give every motion a reduced-motion variant through the movement tokens.

### Don't:

- Don't add gradients, glows, tinted section bands or texture behind content.
- Don't use the serif outside display and title headlines.
- Don't animate site chrome for attention, or add page transitions.
- Don't link to GitHub or mention a licence: Quiver is distributed through the site and the `@quiver-svg` registry.

## Checker waivers

tasteskill's checker (`consistency.mjs --page software`) and Impeccable's detector are run on every route. Findings that broke a rule in this file were fixed (#56: splits moved onto the 12-column grid's middle line, the registry URL breaks after its slashes). These stay open on purpose: each conflicts with a decision above, and this file wins.

| Finding | Where | Why it stays |
|---|---|---|
| tasteskill `section-height`, `one-section`, `section-air` (one screen per section) | landing sections, the close and the footer | Layout: section height is content plus `--section-y`. Padding each section to a 900 px screen would add empty height to short sections and cut tall ones; the close shares the last screen with the footer by design (`--footer-h`). |
| tasteskill `container-edges` (a 64–120 px margin at 1440) | header, every section, footer | Layout: the column is at most 1152 px, so at 1440 the margin is 144 px. Header, pages and footer share these edges. |
| tasteskill `container-edges` "0 `.hero-text`", "needs one `.wrap`", "a `<footer>` at the top" | hero, footer | Markup names, not geometry: the checker expects its starter's classes (`.hero-text`, `.wrap`, `footer.closing`). The hero's copy is `.hero-copy` and the footer's column is `page-wrap`, on the same edges as every `.wrap`. |
| tasteskill `split-pair` "left column starts with a picture" | footer | The left column starts with the brand lockup (mark tile, then the word Quiver), which is text led by its mark (The brand mark). |
| tasteskill `no-visual` | hero | The hero's visual is the `aria-hidden` Rive animation (#57) over its poster, a CSS background and a canvas, so the checker does not count it. |
| tasteskill `container-edges` / `row-lines` on `.hero-poster` and `.hero-canvas` | hero | The checker measures the canvas box, which carries the artboard's clear margin (clipped by the hero and faded out). What is drawn, the artboard's window, runs exactly from the grid's middle line to the container's right line. |
| tasteskill `copy-headings` ("Choose the trigger", "The intensity dial tunes one motion") | walkthrough, tuning | Both name the product's own parts (the trigger, the intensity dial); the checker's noun list doesn't know them. |
| Impeccable `italic-serif-display`, `overused-font`, `oversized-h1` | display and title headlines | The type is the owner's brief: Instrument Serif with one italic phrase, Geist for the interface, display up to 92 px (Typography). |
| Impeccable `repeating-stripes-gradient` | editor stage, Checker background | The checkerboard is a functional transparency ground for judging the icon, chosen by the visitor, not decoration. |
| tasteskill landing-page checks on app and docs routes: `section-height`, `section-tile`, `one-section`, `section-gaps`, `empty-area`, `hero-screen`, `hero-fill`, `no-visual`, `text-only`, `cta`, `copy-fact`, `split-pair`, `one-heading`, `row-lines` | /icons, /icons/&lt;name&gt;, /docs, the 404 | These pages are Operate and Read surfaces (a library grid, an editor, a reference, a not-found page), not marketing sections: they are as tall as their content, hold no hero visual or fact, and keep a sticky rail or panel. |
| tasteskill `container-edges` | /icons, /icons/&lt;name&gt;, /docs, the 404 | Same 1152 px column and 144 px margin at 1440 as the landing (row above); the editor is full-bleed by design. |
| tasteskill `hidden-content` | /docs heading anchors | The `#` permalink beside each h2 is a hover and focus affordance (opacity 0 at rest, no script involved); the headings themselves are always visible. |
| tasteskill `cut-text`, `off-grid` (code) | code blocks on /docs and the editor at 390 | Code never wraps mid-token: long lines scroll inside the block (`overflow-x: auto`), and the code sits on the block's inner padding. Install commands wrap between tokens (#56). |
| tasteskill `cut-text`, scroll-snap | /icons Featured strip at 390 | The Featured row is a horizontal, snapping scroller on phones; the tile cut at the edge signals that it scrolls. |
| tasteskill `text-contrast` | /docs code comments | Comments are 6.2:1 on the dark ground, above WCAG AA (4.5:1); the checker asks AAA 7:1 for body text and code comments are secondary. |
| tasteskill `heading-scale` | editor, /icons | The editor's h1 is the icon's name in a compact tool title; the /icons h3 "Categories" is a label-sized group heading. Operate surfaces size headings by role, not level. |
| tasteskill `field-label` | /icons search, DialKit colour input | The search field's label is visually hidden behind its placeholder and search icon (the established pattern for one search box); DialKit's hex field sits in its labelled colour row and carries an aria-label. |
| tasteskill `focus-ring` | DialKit stylesheet | DialKit's own CSS removes outlines, but the site restores its 2 px accent ring on every DialKit control (verified by keyboard on /icons/snowflake). |
| tasteskill `assets` | the 404 | The checker reports the 404 status of the page it was asked to load. |

## Rive tokens

For the hero's how-to animation (#57). Rive has no translucency over the page, so hairlines and the accent wash are given both as tokens and as solid colours already composited on their ground.

| Role | Dark | Light |
|---|---|---|
| Artboard background (page `bg`) | `#0a0a0b` | `#ffffff` |
| Panel / window surface (`surface`) | `#111113` | `#fafafa` |
| Raised control (`surface-2`) | `#18181b` | `#f4f4f5` |
| Pressed / selected control (`surface-3`) | `#1f1f23` | `#ebebed` |
| Primary ink: headings, icon strokes, cursor (`ink`) | `#f5f5f6` | `#0a0a0b` |
| Reading text (`ink-2`) | `#c9cacd` | `#3a3b40` |
| Muted text, labels, inactive dials (`muted`) | `#8e9096` | `#64666c` |
| Accent: primary button, active dial, focus (`accent`) | `#ff6b35` | `#c2380a` |
| Label on accent (`accent-ink`) | `#1a0a04` | `#ffffff` |
| Divider stroke, solid on `bg` (`line`) | `#1d1d1e` | `#ececec` |
| Control border stroke, solid on `bg` (`line-strong`) | `#2d2d2d` | `#dddddd` |
| Selected-row wash, solid on `surface` (`accent-soft`) | `#2e1c17` | `#f6ebe7` |

One frame: the artboard's ground is the page's `bg` and its window is the only product frame, so the hero slot draws no border, shadow or ground of its own. The slot is sized so the window fills the visual column edge to edge; its clear margin is clipped by the hero and fades out at the edges, so the camera's pans never meet a hard line. The runtime, the `.riv` and the posters live in `assets/rive/` and are bundled with content-hashed names (one-year immutable cache), so a re-export ships under a new URL.

Strokes in the animation match the icons: 2 px at 24 px, round caps and joins. Timing follows the motion grammar above for interface beats (120–250 ms, ease-out); the icon's own motion keeps its authored timing. Under reduced motion the hero shows a static frame.
