# Quiver: how it is built

Quiver lets you animate any of the 2,151 Lucide icons with live dials and take the result away as one self-contained React file. You can copy the file or install it with the shadcn CLI from the `@quiver-svg` registry that the site serves itself. Production home: **https://quiver-svg.com** (not deployed yet, see [Hosting and DNS](#7-hosting-and-dns-for-quiver-svgcom)).

This document is for a developer who did not write the code. Every claim in it was checked against the code on `quiver-v1`. The Vitest suite (324 tests), the Playwright suite (76 tests, including the `next dev` project) and `npm run build` were run to confirm them, after the Round 4 tracer (ticket #27: the draw-on seam fix, Engine choreography, the Custom | Normal switch, bell) was merged.

## Contents

1. [Overview, stack and repo map](#1-overview-stack-and-repo-map)
2. [Icon data: why nothing is downloaded per icon](#2-icon-data-why-nothing-is-downloaded-per-icon)
3. [The animation config and its URL format](#3-the-animation-config-and-its-url-format)
4. [The Engine](#4-the-engine)
5. [Pages and flows](#5-pages-and-flows)
6. [Distribution: the shadcn registry](#6-distribution-the-shadcn-registry)
7. [Hosting and DNS for quiver-svg.com](#7-hosting-and-dns-for-quiver-svgcom)
8. [Visual system and theming](#8-visual-system-and-theming)
9. [Testing, scripts and maintenance](#9-testing-scripts-and-maintenance)
10. [Decisions, limitations and open items](#10-decisions-limitations-and-open-items)

---

## 1. Overview, stack and repo map

### What it does

- **`/`** is the landing page. It has a live mini-editor, a wall of animated icons, a pick-tune-install walkthrough and a stacked-layers showcase.
- **`/icons`** is the browser: every icon, with search, categories and hover previews.
- **`/icons/<name>`** is the editor: an icon list, a playground, a DialKit control panel and the install/code section.
- **`/docs`** is the reference for the generated component.
- **`/r/*`** is the shadcn registry: a JSON index plus one generated component per icon, optionally tuned by query params.

The exported file renders the icon's real SVG shapes inline. Its only imports are `react` and `motion/react`. DialKit and lucide-react are never part of it.

### Stack (from `package.json`)

| Package | Version | Role |
|---|---|---|
| `next` | 16.4.6 | App Router, Turbopack, `cacheComponents` + `partialPrefetching` on |
| `react` / `react-dom` | 19.3.0 | |
| `motion` | ^14.14.0 | Animation runtime (`motion/react`), also the exported file's only dependency |
| `lucide-static` | ^1.84.0 | Icon shapes (`icon-nodes.json`) and tags (`tags.json`) |
| `lucide-react` | ^1.84.0 | Source of aliases (build script only), plus the site's own UI icons |
| `dialkit` | ^2.2.1 | Control panel in the editor and the landing hero |
| `prettier` | ^3.10.1 | Formats generated code, in the browser and on the server |
| `sugar-high` | ^2.7.0 | Syntax highlighting (about 10 kB, synchronous) |
| `tailwindcss` / `@tailwindcss/turbopack` | 4.3.3 | Styling |
| `typescript` | ^5 | |
| `vitest` | ^5.1.2 (jsdom ^31.0.1, Testing Library) | Unit tests at public seams |
| `@playwright/test` | ^1.65.1 | End-to-end tests against a production build |
| `sucrase` | ^3.35.1 | TS to JS for the runtime snapshot and the test compiler |
| `eslint` / `eslint-config-next` | ^9 / 16.4.6 | Lint |

Node 20 or newer is needed. Local runs used Node 24.18.

### Repo map

```
app/
  layout.tsx            Root layout: fonts, theme script, sticky header, <main>, footer, metadataBase
  globals.css           The whole visual system (tokens, Tailwind theme, .btn/.card/.code-block…)
  landing.css           Landing-only layout and motion (hero entrance, sections, close)
  page.tsx              Landing page (server): picks icon shapes from the catalog, renders client demos
  icons/
    page.tsx            /icons (server): passes the full catalog to the browser component
    icon-browser.tsx    Search, categories, featured row, virtualized grid, hover previews
    [name]/
      page.tsx          /icons/<name> (server): generateStaticParams for every icon, 404s unknown names
      editor.tsx        The editor: layout, Custom | Normal tabs, DialKit wiring, URL hydration, reset
      panel.ts          Config <-> DialKit controls (Custom's five, Normal's style, trigger, layer folders, actions)
      playground.tsx    Stage, background, zoom, real-size strip, Replay/Reset
      icon-list.tsx     Virtualized sidebar (list/grid), phone dialog
      icon-index.ts     Lazy chunk: every icon's name, tags and aliases (search data)
      icon-glyphs.ts    Lazy chunk: every icon's shapes (sidebar glyphs)
      code-section.tsx  Installation (CLI | Manual) and Usage
  docs/                 /docs page, scroll-spy nav, registry install block, live trigger demos
  dev/custom-preview/   Dev-only taste check for the hand-made batch (a 404 in production builds)
  r/
    [item]/route.ts     GET /r/<icon>.json?<params>: one registry item, generated per request
    registry.json/route.ts  GET /r/registry.json: the index, prerendered
components/
  site/                 Header, footer, nav (shared-layout indicator), theme toggle, ArrowLink,
                        CodeBlock, CopyButton, Segmented, StaticIcon, BrandLink, LogoMark, FooterHeight
  landing/              Hero editor, statement icon, icon wall, walkthrough, stack showcase,
                        close install, pause button, Moments loader
lib/
  engine/               The Engine: runtime.tsx (shared runtime), animated-icon.tsx (live preview),
                        generate.ts (code generator), runtime-source.generated.ts (snapshot)
  config/               Default config, value RANGES, fitToRange
  custom/               Every icon's Custom default: hand-made choreographies (hand-made.ts), family
                        rules that read each icon's geometry (families.ts, over geometry.ts), the
                        whole-icon press/tilt fallback; the Custom catalog (catalog.ts over
                        custom-catalog.json: tier, motion, parts, pivot and why for every icon)
  url-state/            Config <-> query string, editorHref, useUrlState hook
  catalog/              Icon catalog (shapes, tags, aliases, categories), featured list,
                        vendored aliases.json and categories.json
  icon-search/          Ranked name/alias/tag search (client-safe)
  virtual/              useVirtualGrid (windowing for the grid and the sidebar)
  registry/             Install-command helpers (client-safe), registry items (server),
                        useSiteUrl, usePackageManager
  docs/                 /docs content, generated from the Engine
  landing/              Landing demo configs
  code/                 sugar-high wrapper
  site.ts, site-url.ts  Site name/URL/nav, NEXT_PUBLIC_SITE_URL resolution
  stored-preference.ts  localStorage-backed visitor preferences (icon-list view, package manager)
  site-icons.ts         Shapes and configs for the site's own animated icons
  theme.ts              Theme get/set/subscribe, the pre-paint theme script
scripts/                generate-runtime-source.mjs, generate-icon-aliases.mjs, generate-icon-categories.mjs
docs/motion-brief.md    The rules every Custom choreography follows
test/                   Vitest setup, compileComponent, typecheck, outline (box check), theme contrast test
e2e/                    Playwright specs
public/assets/moments/  Vendored landing "moment" loader (letters-assemble)
```

---

## 2. Icon data: why nothing is downloaded per icon

Nothing fetches icons one by one at build time or at runtime, and no icon files are committed. Every icon's geometry already ships in two JSON files inside the `lucide-static` npm package. Quiver reads those files once and treats an icon as data, not as a file or a component.

### Where each piece comes from

| Data | Source | When |
|---|---|---|
| Shapes | `lucide-static/icon-nodes.json`: `{ "<name>": [[tag, attrs], …] }`, 2,151 icons, 7 element types (path, circle, rect, line, ellipse, polyline, polygon) | Imported at build time |
| Tags | `lucide-static/tags.json` | Imported at build time |
| Aliases | `lib/catalog/aliases.json` (committed): 280 icons, 314 alias names. `scripts/generate-icon-aliases.mjs` builds it by parsing `lucide-react/dist/esm/dynamicIconImports.mjs`, where an alias key points at another icon's module file. | Regenerated by hand (`npm run catalog:aliases`) |
| Categories | `lib/catalog/categories.json` (committed): 45 categories, every icon in at least one, tagged with the Lucide version (1.84.0). `scripts/generate-icon-categories.mjs` downloads the Lucide source tarball at the tag matching the installed `lucide-static`, reads `categories/*.json` and `icons/*.json`, and resolves `$extends:`/`$group:` references. Categories are in no npm package. | Regenerated by hand (`npm run catalog:categories`). Needs network, so it never runs during a build. |

`lib/catalog/index.ts` joins these into `IconEntry { name, nodes, tags, aliases, categories }`, sorted by name, and exposes `getAllIcons()`, `getIcon(name)` (canonical names only) and `getCategories()`. It is about 1.5 MB of JSON, so it is imported only by server code (pages, route handlers, `generateStaticParams`). Client components receive just the shapes they need.

### Build time vs runtime

- **Build time:** `/icons/[name]` has `generateStaticParams` over every icon, so `next build` prerenders 2,159 pages (2,151 editors, plus `/`, `/icons`, `/docs`, `/r/registry.json` and the rest). The `/docs` examples are generated by the Engine at build time. `/r/registry.json` is prerendered.
- **Runtime, server:** `/r/<icon>.json` runs the Engine on each request (then the CDN caches it).
- **Runtime, browser:** the Engine animates the live preview, and the generator plus Prettier produce the code you copy. Prettier is dynamically imported on first use.

### What ships to the browser per page

Measured on a production build (`next start`, gzip sizes):

| Page | HTML (with RSC payload) | Notes |
|---|---|---|
| `/icons` | 1.29 MB raw, about 213 kB gzipped | The full catalog (shapes, tags, aliases, categories for all 2,151 icons) is in the payload, because the grid renders and searches all of them. Initial JS is about 245 kB gzipped. |
| `/icons/<name>` | about 48 kB raw, 9 kB gzipped | Only that icon's shapes. Initial JS is about 326 kB gzipped (React, Next, Motion, DialKit). |
| editor, lazy | search index chunk about 71 kB gzipped; glyph chunk about 100 kB gzipped | Loaded with `import()` the first time the sidebar mounts (the glyphs once the browser is idle), then cached and shared by every editor page. |
| `/` and `/docs` | about 16 kB and 15 kB gzipped | Only the shapes of the icons they show. |

Per-icon *files* are never needed, because an icon is just its `[tag, attrs][]` list. The same list is:

- rendered by `<AnimatedIcon>` with `createElement(tag, attrs)` for the live preview,
- printed as JSX (`<path d="…" />`) into the generated file, and
- rendered still by `StaticIcon` in the sidebar.

---

## 3. The animation config and its URL format

### The domain object

The types live in the runtime (`lib/engine/runtime.tsx`), so they ship inside every exported component. `lib/config` re-exports them and owns the defaults and ranges.

```ts
type AnimatedIconConfig = {
  trigger: "hover" | "click" | "loop" | "in-view" | "mount" | "manual";
  style: { size: number; strokeWidth: number; absoluteStrokeWidth: boolean; color: string };
  layers: AnimationLayer[]; // 1 to 3 (Normal); [] for a Custom config
  custom?: CustomMotion;    // set: the icon plays this choreography instead of its layers
};

type CustomMotion = {
  speed: number;      // 1 = as designed; scales every duration, delay and the rest beat
  intensity: number;  // 1 = as designed; scales amplitudes, capped at choreography.maxIntensity
  loop: boolean;      // play again after a rest beat, until stopped
  choreography: Choreography; // fixed per icon (lib/custom), see section 4
};

type AnimationLayer = {
  preset: "draw" | "rotate" | "pop" | "bounce" | "shake" | "wiggle" | "float" | "pulse" | "fade";
  target: "whole" | "parts";
  stagger: number;              // seconds between parts (parts only)
  start: "together" | "after";  // relative to the previous layer; ignored on layer 1
  transition:
    | { type: "spring"; bounce: number; visualDuration: number }
    | { type: "tween"; duration: number; ease: [x1, y1, x2, y2] };
  delay: number;
  repeat: number;               // Infinity = forever
  repeatDelay: number;
};
```

**Two kinds of config.** Every icon opens on its **Custom** config: `customConfig(name)` in `lib/custom` (trigger `hover`, the default style, `layers: []`, and `custom` with speed 1, intensity 1, loop off and the icon's choreography). `customConfig` returns the same object for the same icon. A **Normal** config is the preset-and-layers config below, with no `custom`; `defaultConfig` is the Normal default (the global default every Normal tab starts from).

**Defaults** (`defaultConfig`): trigger `hover`. Style: size 24, stroke 2, absolute stroke off, colour `currentColor`. One layer: `draw`, `parts`, stagger 0.08, start `after`, tween 0.5 s with ease `[0.22, 1, 0.36, 1]`, delay 0, repeat 0, repeatDelay 0. "Staggered draw" is not a separate preset. It is `draw` targeting parts.

**Ranges** (`RANGES` in `lib/config`) are the single source for both the panel sliders and URL parsing:

| Field | Min | Max | Step |
|---|---|---|---|
| size | 8 | 256 | 1 |
| strokeWidth | 0.25 | 4 | 0.25 |
| stagger | 0 | 1 | 0.01 |
| delay, repeatDelay | 0 | 5 | 0.05 |
| repeat | 0 | 10 | 1 (or `Infinity`) |
| bounce | 0 | 1 | none |
| visualDuration, duration | 0.01 | 30 | none |
| ease x1, x2 | 0 | 1 | none |
| ease y1, y2 | -5 | 5 | none |
| speed (Custom) | 0.25 | 3 | 0.05 |
| intensity (Custom) | 0.25 | 2 | 0.05 |

`fitToRange` clamps a value and then snaps it to the step, counted from `min`, exactly as DialKit's sliders do. A shared link therefore opens with the very values the panel can display. Transition fields have no step, because DialKit's transition control keeps whatever value it is given. If you add a numeric slider, add it to `RANGES` and use it in both places.

### URL encoding (`lib/url-state`)

**Which tab a link opens** (`modeFromSearchParams`). `mode=normal`, or any of Normal's own params (`layer`, `size`, `stroke`, `abs`), opens **Normal**. Anything else, including no params at all, opens **Custom**. Links from before round 4 that carry those params therefore open in Normal and look as they did, and they re-share unchanged. An old link with only `trigger` or `color` opens Custom with that trigger or colour.

**Custom** example: `/icons/bell?trigger=click&color=ff0000&speed=1.5&intensity=0.75&loop=1`. `trigger` and `color` are encoded as below, `speed` and `intensity` are numbers (omitted at 1, fitted into `RANGES`), and `loop` is `1` (omitted when off). The untuned Custom config serialises to `""`. The choreography itself is never in the URL: it is fixed per icon.

**Normal** example: `/icons/bell?trigger=loop&size=48&stroke=1.5&abs=1&color=10B981&layer=…&layer=…`. When none of Normal's own params is needed, `mode=normal` is written first, so the Normal default serialises to `mode=normal` and a Normal config with only a trigger to `mode=normal&trigger=loop`.

| Param (Normal) | Value | Omitted when |
|---|---|---|
| `trigger` | one of the six triggers | `hover` |
| `size` | number | 24 |
| `stroke` | number | 2 |
| `abs` | `1` / `0` | off |
| `color` | hex without `#` (3, 4, 6 or 8 digits, case kept) or `currentColor` | `currentColor` |
| `layer` (repeated, at most 3) | `preset_target_stagger_start_delay_repeat_repeatDelay_<transition>` | all layers equal the default layers (otherwise every layer is written) |

The transition part is `s_<bounce>_<visualDuration>` or `t_<duration>_<x1>_<y1>_<x2>_<y2>`, and `repeat` Infinity is written `inf`. For example, `pop_whole_0_together_0.25_inf_1_s_0.4_0.3`. Only `[A-Za-z0-9._-]` is used, so nothing gets percent-encoded.

`configFromSearchParams(params, customDefault?)` takes the icon's Custom default: a link that opens Custom returns it with the link's tuning, and anything else is parsed as Normal. Without `customDefault` (for callers that only deal in Normal), every link is parsed as Normal and no params mean `defaultConfig`. It never throws:

- unknown params are ignored
- a bad enum falls back to the default
- a bad or missing number falls back to the default, and an out-of-range number is clamped and snapped
- missing trailing layer fields take `defaultLayer`'s values
- a malformed transition falls back to the default transition
- only the first 3 `layer` params count, and zero layers give the default layers

`editorHref(name, config | query)` is the one place that builds editor links.

---

## 4. The Engine

`lib/engine` is one deep module with two outputs: the live `<AnimatedIcon>` and `generateComponent()`. Both run the same code.

### One runtime, two outputs

```mermaid
flowchart LR
  R["runtime.tsx<br/>// #region runtime … // #endregion"] -->|"npm run engine:runtime<br/>(predev / prebuild / pretest)"| S["runtime-source.generated.ts<br/>RUNTIME_BODY (TS), RUNTIME_BODY_JS,<br/>RUNTIME_IMPORTS(_JS)"]
  R -->|imported directly| A["animated-icon.tsx<br/>&lt;AnimatedIcon nodes defaults /&gt;<br/>live preview"]
  S --> G["generate.ts<br/>generateComponent({ name, nodes, config, language })"]
  G -->|Prettier, lazy import| F["bell.tsx / bell.jsx<br/>header + 'use client' + imports +<br/>BellConfig + Bell + runtime body"]
```

- **`runtime.tsx`** holds everything between `// #region runtime` and `// #endregion`: the types, the presets, `LayerGroups` (and the choreography's `PartGroups`), `usePrefersReducedMotion` and `useAnimatedIcon`. The region is pasted **verbatim** into every generated file, and the playground imports the same code. Preview and export cannot drift apart. The rules: import only from `react` and `motion/react` (one named import per module, above the region, with inline `type` modifiers), and write the code for the people who will read it in their own repo.
- **`scripts/generate-runtime-source.mjs`** snapshots the region and its imports into `runtime-source.generated.ts` (committed). The TS flavour is kept as written. For the JS flavour, top-level `type`/`interface` statements are removed together with their doc comments, then sucrase strips inline annotations while keeping JSX. Put comments that JS users should see on code, not on type declarations. The browser needs the snapshot because it cannot read files. If you run `npx vitest` directly after editing the runtime, run `npm run engine:runtime` first.
- **`generate.ts`** builds the file in this order:
  1. a header comment (the Lucide ISC credit, usage, and how overrides work)
  2. `"use client"`
  3. merged imports
  4. `export const <Name>Config` (a literal printer that writes `Infinity`, which JSON cannot)
  5. `export const <Name> = forwardRef(…)`, rendering `<motion.svg {...svgProps}><LayerGroups layers choreography>` with the shapes as JSX
  6. `export default`
  7. the runtime body

  It then formats the result with Prettier's defaults (`babel-ts` or `babel`). `componentName("alarm-clock-check")` gives `AlarmClockCheck`, and a leading digit gets an `Icon` prefix. The function is async because Prettier and its babel/estree plugins load on first call.
- **`animated-icon.tsx`** is the live component. `defaults` is the full config, and `config` is the same override prop the exported component takes.

### The component contract (exported and live)

- **Props:** `config` (an override: `style` and `custom` merged key by key, `layers` replaced, `custom: null` turns the Custom animation off so the layers play), `size`, `color`, `strokeWidth`, `absoluteStrokeWidth` (these win over `config.style`), `ignoreReducedMotion`, and any other SVG/Motion prop, which is passed through to `<svg>`.
- **Ref:** `{ start(), stop() }`. With layers, `start()` always stops first, then plays from the beginning. A Custom animation already playing plays on instead (round 5): `start()` never cuts it off and sends its parts back to rest. `stop()` halts where it is and ends a loop.
- **SVG defaults:** Lucide's `viewBox="0 0 24 24"`, `fill="none"`, round caps and joins, and `overflow="visible"`. Absolute stroke width is `strokeWidth * 24 / size`.

### Presets

`PRESETS` in the runtime maps each preset to `{ shape?, keyframes, lead? }`. Every preset ends where it starts, which is the icon at rest.

| Preset | Acts on | Keyframes |
|---|---|---|
| draw | shapes | `progress [0,1]` (drawn by the runtime, see below), `opacity [0,1]` with `lead: { opacity: 0.25 }` |
| fade | shapes | `opacity [0,1]` |
| rotate | group | `rotate [0,360]` |
| pop | group | `scale [0,1]` |
| pulse | group | `scale [1,1.15,1]` |
| bounce | group | `y [0,-4,0,-1.5,0]` |
| float | group | `y [0,-2,0]` |
| shake | group | `x [0,-1.5,0,1.5,0,-1.5,0,1.5,0]` |
| wiggle | group | `rotate [0,-12,0,10,0,-6,0,4,0]` |

Distances are in viewBox units. An unknown preset falls back to `draw`.

**Draw-on closes cleanly (round 4, ticket #27).** Motion draws with a dash pattern (`pathLength="1"`, `stroke-dasharray`, sometimes `stroke-dashoffset`) and used to leave it applied after the draw. A closed shape (a rounded rect, a circle, a closed path) then rested as one open dash whose two round caps met in a bump at the seam (`align-horizontal-space-around` showed it). The runtime's `settle()` now strips those attributes and the inline opacity from every shape once its draw or fade pass finishes, when a run starts (instead of snapping shapes to a dashed "rest"), and when reduced motion completes a running animation. A finished icon is attribute-for-attribute Lucide's static markup. This applies to every draw and fade layer, to the Custom draw-on fallback and to every exported component, since they all run the same runtime.

**Draw-on is one stroke on every play, and lands on the static frame (round 5).** The owner saw icons break into "very small beads" on hover and then snap back whole. Frame sampling on the live editor showed why: Motion's SVG effect writes `pathLength="1"` only when a path value is first registered on an element, and `settle()` removed that attribute after the first play, so from the second play on Motion wrote `stroke-dasharray: 0.3 2` in user units. That is a dash 0.3 units long every 2.3 units, round-capped: beads, which then snapped to the whole stroke when `settle()` ran. Chromium also starts the dash pattern over at every subpath, so a path of several subpaths (`bitcoin`, `captions`, `banknote`…) drew them all at once. The runtime now draws the stroke itself (`drawStroke`, `trace`):

- Motion animates a plain number, the drawn share `progress`, and the shape's opacity lead. The dash is written every frame from scratch in the stroke's own units (`getTotalLength()`): one dash, a gap longer than the stroke, the stroke hidden while nothing is drawn. Nothing an earlier play leaves on the element can change the next play, and `pathLength` is never set.
- A path of several subpaths is hidden while it draws, and two stand-ins (`data-stroke-piece`, skipped by the shape selector) draw it as one pen stroke: one holds the subpaths already drawn, written exactly as in the path, the other the subpath being drawn. At progress 1 the first stand-in is the path itself, pixel for pixel, and `settle()` swaps the path back.
- At progress 1 the dash comes off in that same frame, so the last frame of a draw is the static icon (measured: 0 px different). Springs end within `restDelta: 0.0005` of rest (Motion's default, 0.005, made a pulse jump from 0.4% large to rest in its last frame).

**Round-3 changes (ticket #17) and why.** The owner reported that some animations "weren't working really well". All nine presets were reviewed frame by frame across the seven element types, and four were changed:

- **draw.** Motion's `pathLength` writes `stroke-dasharray: p (1-p)`. The next dash then starts exactly at the stroke's far end, and a round line cap shows it as a dot at point B before the line gets there. The gap is now longer than the stroke (round 5's own dash pattern keeps this), so nothing appears at B. Opacity starts at 0, so zero-length dashes and dot paths such as `M12 17h.01` are hidden at the start. It then reaches full strength in the first quarter (`lead`, always eased out), so the line draws on rather than fading in.
- **shake and wiggle** now pass through rest between swings. On tweens, `swingEase()` gives each leg its own easing: legs back to rest play the layer's curve reversed (`[1-x2, 1-y2, 1-x1, 1-y1]`), so the motion is fastest through the middle, like a pendulum.
- **bounce** keeps its keyframes. Only its tween return leg changed: the fall now speeds up into the floor instead of easing into it.
- **rotate, pop, pulse, float and fade** were unchanged.

**Timing.** A tween is `{ type: "tween", duration, ease }`. A spring is `{ type: "spring", bounce, visualDuration }`. Motion springs take only two keyframes, so a multi-keyframe preset plays on a spring as a **kick**: keyframes `[rest, rest]` plus a starting `velocity` (`kickVelocity`) computed so the spring peaks at the preset's first offset. The spring's bounce then decides how much it swings back. The editor's DialKit transition control offers Easing, Time and Physics modes. Physics values (stiffness, damping, mass) are converted back to bounce and visualDuration (`layerTransition` in `panel.ts`).

### Targeting, layers and group composition

`LayerGroups` wraps the shapes in **one `<g data-layer={i}>` per layer**, layer 0 outermost. Every layer gets a group, not only transform layers, so shapes don't remount when a preset changes. A transform layer that targets parts also wraps each shape in `<g data-part={i}>`.

- `draw` and `fade` animate the shape elements themselves (the dash pattern and opacity).
- Transform presets **never** animate a shape. With `whole` they move `[data-layer=i]`. With `parts` they move every `[data-part=i]`, staggered by `delay + i * stagger`.
- Because each layer has its own element, stacked transforms compose. A parts-rotate on top of a whole-pulse works.
- **Centred pivot.** Every group has `transformBox: fill-box; transformOrigin: center`. Motion otherwise leaves an SVG element's origin at its top-left corner, which pushes pulses and wiggles out past the edges.
- **Overflow visible** (ticket #18). The `<svg>` has `overflow="visible"`, and no site container clips an animating icon. Pop, pulse and wiggle overshoot the 24×24 box and are drawn in full.

Switching a layer between transform+parts and anything else changes the tree, so the shapes remount and reset to rest. That is acceptable.

### Choreographies: an icon's Custom animation (round 4, ticket #27)

A `Choreography` (types in the runtime, so they ship in every Custom component) is plain data:

```ts
type Choreography = {
  parts: Record<string, { shapes?: number[]; pivot?: [x, y]; symmetry?: number }>; // shapes by index; none = every shape
  steps: ChoreographyTrack[][];  // in order; a step's tracks play together
  maxIntensity: number;          // most intensity can scale before a part leaves the 24×24 box
};
type ChoreographyTrack = { part; duration; delay?; ease?; times? } & (
  | { keyframes: { rotate?, turn?, x?, y?, scale?, scaleX?, scaleY?: number[] } } // each starts and ends at rest
  | { draw: true; stagger?; from?: "start" | "end" }                    // draws the part's shapes on
);
```

- **Rendering.** `LayerGroups` hands a choreography to `PartGroups`, which wraps each shape of a part that moves (one with `keyframes`) in `<g data-motion-part="<name>">`. Shapes keep Lucide's drawing order. Parts that only draw get no group.
- **Pivots.** Motion turns and scales an SVG element about the centre of its fill box (it forces `transform-box: fill-box`, `transform-origin: 50% 50%`). So each part group also holds a guide, `<rect data-pivot fill="none" stroke="none">`, 96 units square and centred on the pivot. It paints nothing and takes no pointer events, but it makes the group's fill box centred on the pivot, which is then exactly where the part turns. The runtime's shape selector skips guides.
- **Playback.** `start()` takes the Custom path when `config.custom` is set. It settles every shape and sets every part group to identity (they are already there: a Custom play always ends on the static frame), then plays the steps in order: each step's tracks start together (each after its own `delay`) and the next step waits for all of them.
  - **A new start never snaps** (round 5, ticket #30). While a Custom play is under way (a spin included), a new `start()` (a re-hover, a click, a ref call, a mount or in-view trigger) is ignored: the play goes on to its end, so no part ever jumps to rest in one frame. Hovering out does nothing either. When the trigger or config changes mid-play, the play finishes as it began; whatever follows uses the new config (`latestStart`), and a loop's next cycle only starts if the config still loops. A spin that should stop (the loop turned off, the trigger no longer `loop`, a choreography that no longer only turns) brakes: it goes on at its own speed and slows evenly (`BRAKE_EASE`, a quadratic ease-out that starts at the spin's speed, at least `BRAKE_MIN` 0.25 s) to the next angle at which it looks as it does at rest (a multiple of `360 / symmetry`), then is put back at 0°. Layers keep the old rule: `start()` restarts them.
  - **Speed** divides every duration and delay. It is clamped to the slider's range (0.25 to 3), so a consumer's `config={{ custom: { speed: 0 } }}` plays at 0.25 rather than forever.
  - **Intensity** scales each keyframe's distance from rest (0, or 1 for scales; one `REST` map in the runtime), never the order or timing. It is clamped to the slider's range, `[0.25, min(2, maxIntensity)]`.
  - **Turns** (`turn`, ticket #28; a track either turns or rotates a part, never both, which the type enforces) spin a part, in turns (`[0, 1]`, or `[0, 1.03, 1]` for an overshoot). Intensity never scales them (a wheel goes round once at any intensity). The last value must be a whole number, or (round 5) a multiple of `1 / symmetry` when the part declares its rotational `symmetry` (the `settings` gear has 6 teeth: `symmetry: 6`, `turn: [0, 1 / 3]` turns it two teeth). Once the track finishes the part is put back at 0°, the same frame, so the end-frame rule holds. `lib/custom/custom.test.ts` checks each declared symmetry against the part's real outline.
  - **Turn and scale together** (round 5). A turn combines with `x`, `y`, `scale`, `scaleX` and `scaleY` on one track, sharing its keyframe times and easing, so a part can shrink a little while it turns and keep its corners in the box (`refresh-cw`'s arrowheads leave it mid-turn otherwise). A track that turns plays as designed at any intensity: the shrink is sized to the turn, so intensity scales neither.
  - Moves are tweens with the track's easing (per leg if it gives an array), or a sine in-out per leg like a pendulum.
  - Draw tracks reuse the draw preset (opacity lead, long dash gap) with the track's easing, or the default draw ease, and settle each shape when it finishes.
  - **Draw from the end** (`from: "end"`, round 5). The stroke draws from its last point back to its first: the dash is slid along (`stroke-dashoffset` of `drawn - length`) so it always ends where the subpath does. A path of several subpaths draws its last subpath first, and a part of several shapes its last shape first. `check` (`M20 6 9 17l-5-5`) then draws the short arm first, the way a hand writes it. The static frame is unchanged: a finished stroke has no dash pattern or offset.
- **Loop.** A loop is seamless: each cycle's last frame is the next one's first (round 5).
  - With `loop` (or the `loop` trigger) it rests on the static frame for a beat (`REST_BEAT`, 0.6 s divided by speed), then plays again, until `stop()` or a new `start()`. Every cycle ends on the static frame, so the rest is a hold, not a jump.
  - A choreography that only turns its parts (one step of `turn: [0, n]` tracks, like `settings`) spins on instead: linear at the turn's average speed (`n × 360°` per duration, so a 60° step in 0.6 s spins at 100°/s), `repeat: Infinity` over one whole turn (360° is 0°, so the repeat has no seam, whatever the symmetry), no rest, so it never stops or winds up again. A config change (a new speed) turns on from the current angle; one that ends the spin brakes it (above).
  - Draw tracks don't wipe the drawn icon at the start of the next cycle: their shapes undraw first, the draw played backwards (last shape first), then draw again.
- **Entrances in Normal loops and repeats.** The same rule in the layer player: an entrance preset (`draw`, `fade`, `pop`, marked `enters`) leaves the way it came in, played backwards (`playPass(…, exit)`), before each pass after the first and before every pass of a looping cycle after the first, instead of jumping from shown to hidden.
- **End frame.** Every keyframe track starts and ends at rest, so a finished run leaves every part group with `transform: none` and every shape exactly static.
- **Reduced motion.** Same as layers: `start()` does nothing and the icon stays static.

**Coverage** (`lib/custom`). Held to the motion brief (`docs/motion-brief.md`: physics first, cause before effect, 400–900 ms, the exact static frame at the end, reduced motion static, intensity capped by the box).

- **Hand-made, built.** `HAND_MADE` in `lib/custom/hand-made.ts` holds 33 choreographies (tickets #28 and #32), each commented with what moves and why and the `svg-icon-motion` checklist's outcome: bell, clock, alarm-clock, basketball, accessibility (Lucide's wheelchair), heart, play, pause, sun, cloud-rain, cloud-lightning, wind, snowflake, car, plane, sailboat, arrow-right, arrow-up, download, eye, star, thumbs-up, wifi, volume-2, flame, droplet, loader-circle, settings, cog, check, circle-check, moon, search. They span swings (bell, alarm-clock, sailboat, moon), squash and stretch (basketball, droplet, pause, flame), anticipation and follow-through (play, arrows, download, thumbs-up, star), cause then effect (accessibility, sun, cloud-lightning, volume-2), pulses and falls with every shape whole (wifi's arcs radiate from the dot, cloud-rain's drops fall), turns (clock, wheel, loader-circle, and settings, cog and snowflake by their symmetry), strokes being made (check and circle-check drawn from the end, short arm first; cloud-lightning's bolt) and a blink (eye). No hand-made icon draws its parts one after another.
- **Bell, in detail.** The body (shape 1) swings about its crown, `(12, 2)`, in a decaying ring: `rotate [0, 6, -5, 3.5, -2, 1, 0]` over 0.75 s, sine-eased per leg. The clapper (shape 0) starts 0.06 s later and swings further, so it trails each swing and strikes the rim. The clapper alone would read as a wobble; the body alone would ring silently. `maxIntensity: 1.4` (8.4°) is where the rim's corners reach the box.
- **Caps.** Each `maxIntensity` is the highest intensity at which no part's stroke (default width, scaled with its part) leaves the 24×24 box, capped at the slider's top (2) and below the point where a squash would flip a shape. `test/outline.ts` samples every shape's real outline (paths with curves and arcs, circles, rects…) and moves it through every pose its tracks pass through (the eases' overshoot included), the way Motion composes translate, scale and rotate about the pivot. Icons that fill the box (basketball, heart, star, play) get little room; a choreography with only turns or draws takes 2.
- **Family rules** (round 5, ticket #31). `FAMILIES` in `lib/custom/families.ts` is an ordered list of 58 rules, one per family in the `svg-icon-motion` skill's pattern table and a few more (framed arrows, badge arrows, gears on objects, badge plus/x/minus, charts). Each rule has name globs and a resolver. The resolver reads the icon's shapes with `lib/custom/geometry.ts` (the same outline sampler the tests use) and finds what the motion needs: the arrowheads (two equal wings at about a right angle, wherever they are drawn) and so each arrow's own direction; the line an arrow travels to (a straight stroke across its way, furthest along it); the frame (the largest shape); a lock's shackle (an arch standing on a rect); a magnifier's lens and handle; a check mark (a short and a long leg, about 1:2, drawn from the short leg's end); a cog's teeth; a clock's hands and axle; a signal's source dot and its arcs. It then sizes the motion to the room it has: `room()` searches how far the actor can travel before a round cap leaves the box or comes within a stroke's width of the stage, so an arrow travelling to its line stops just short (the rule's `cap` keeps it short at every intensity), and `maxIntensity` is the highest 0.05 step (to 2) at which every pose stays inside the box (on each part's convex hull, so it is quick). A design too big at intensity 1 is scaled down; one that would have to shrink below half, or that finds nothing to move, passes the icon on to the next matching rule, or the fallback. Order matters: the specific before the general, an object's own verb (a bell rings, a heart beats) before a badge's (a plus pops). `resolveFamily(name, nodes)` caches the result per name (about 0.5 ms an icon).
- **Which icon plays what.** `choreographyFor(name, nodes)` returns the hand-made choreography, else the family's, else `WHOLE_ICON[fallbackFor(name)]`. `customConfig(name, nodes)` wraps it; every caller that has the icon's shapes passes them (the icon grid, the editor, the registry route, the preview). Without shapes, a non-hand-made icon takes its fallback.
- **The catalog.** `lib/custom/custom-catalog.json` is the one data file covering every icon (2,151): a row per icon with its tier and, for hand-made icons, a one-line motion, the moving parts and why. Its `rules` hold one row per family rule: the model icon it was designed on, motion, parts, pivot and why (the globs live in `families.ts`). A family row names its rule; a fallback row names `press` or `tilt` and takes that one's text. `lib/custom/catalog.ts` resolves rows (`catalogEntries`, `catalogEntry`, `familyRuleFor`); `*-off` icons never match a rule (the thing is stopped). The rows say what each icon plays, and `catalog.test.ts` keeps them equal to the live resolution: 33 hand-made built, 674 on a family rule, 1,294 on the fallback (565 press, 729 tilt), and 150 planned hand-made icons no rule takes, which play their fallback until they are built. It is server-side in practice (about 130 kB).

**Whole-icon fallbacks** (round 5, tickets #30 and #31). `WHOLE_ICON` in `lib/custom` holds two choreographies that move the whole icon as one piece about its centre and draw nothing, so every shape is whole on every frame. `fallbackFor(name)` picks `press` for flat things (frames, panels, screens, cards, text and layout glyphs, by name prefix) and `tilt` for objects:

- `press`: `scale [1, 0.9, 1]`, times `[0, 0.3, 1]`, ease out both legs, 0.5 s; `maxIntensity` 2 (shrinking about the centre only draws strokes in).
- `tilt`: `rotate [0, -5, 2, 0]`, times `[0, 0.35, 0.7, 1]`, 0.6 s; `maxIntensity` 1.2.

`lib/custom/custom.test.ts` checks both against every Lucide icon's outline, at the slider's lowest intensity and at the cap: none leaves the box (or goes further out than it already is at rest). `hand-made.test.tsx` plays them and checks the exact static frame at the end.

### Sequencing and engine-owned repeat cycles (ticket #16)

`start()` works in these steps:

1. Stop everything and bump the run counter.
2. If reduced motion applies, return.
3. Snap every layer's targets to rest (`duration: 0`), so a replay never leaves a waiting layer frozen mid-pose.
4. `playAll()` walks the layers in order. A `together` layer starts at once, with the one before it. An `after` layer awaits the previous layer's promise, repeats included.
5. `playLayer()` runs the repeats itself, not through Motion's `repeat`. Each pass animates every target (staggered), waits for all of them, optionally waits `repeatDelay` at rest, then starts the next pass. No part starts over while others are still playing, and there is no flicker between cycles.
6. A **loop** trigger restarts once the whole sequence has finished, if the run is still current. `stop()` or a new `start()` bumps the counter, which cancels waiting layers and loops.

A layer that repeats forever means later `after` layers never start.

### Triggers

| Trigger | Wiring |
|---|---|
| hover | Motion `onHoverStart` |
| click | Motion `onTap`. `onClick` is typed as a possible MotionValue and fails the strict type check. |
| mount | plays in a mount effect |
| loop | plays on mount, restarts after each full sequence |
| in-view | Motion `inView()`, plays the first time it enters, once per mount. Plays immediately without `IntersectionObserver`. |
| manual | only `ref.start()` |

The trigger effect depends on `[trigger]` only and calls the latest `start` through a ref. Editing the config therefore doesn't replay mount animations. Unmount calls `stop()`.

### Reduced motion

`usePrefersReducedMotion()` is the runtime's own `useSyncExternalStore` over `matchMedia("(prefers-reduced-motion: reduce)")`. Motion's `useReducedMotion` caches globally and can't be toggled in tests. When reduced motion is on, `start()` returns without animating, and the rest state is the final state. If the setting turns on mid-animation, running controls `complete()` and pending layers are cancelled. Pass `ignoreReducedMotion` to opt out. The editor playground does, because there the animation is the thing being tuned.

---

## 5. Pages and flows

### Request and data flow

```mermaid
flowchart TB
  subgraph Build["next build"]
    LS["lucide-static JSON<br/>+ aliases.json + categories.json"] --> CAT["lib/catalog"]
    CAT --> P1["/ (shapes of shown icons)"]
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

### `/` (landing)

`app/page.tsx` is a server component. It looks up shapes in the catalog and passes only those to client demos. Their configs live in `lib/landing` and are all real `AnimatedIconConfig`s, linked into the editor with `editorHref`, so opening a demo shows exactly what you saw. The sections, in order:

- **Hero.** Headline, CTAs and three facts, with `HeroEditor` beside them: four icons (bell-ring, heart, rocket, settings), each drawing on and then making its own move on a spring. Three real DialKit dials (bounce, duration, stroke width, with ranges inside `RANGES`) and an "Open in editor" link. It replays after each change. Under reduced motion the icon moves only once the visitor asks.
- **Statement.** "Every icon can move", with the sparkles icon drawing on in view. The letters-assemble "moment" from `public/assets/moments`, mounted by `Moments`, adds no motion under reduced motion.
- **Icon wall.** Each tile loops its own preset. A preset switch plays one preset on every tile, swept corner to corner. It pauses off screen and has a pause button. Each tile links to its editor config.
- **Walkthrough.** Pick an icon, a preset and a trigger, then see the CLI command (with namespace setup when the config is the default) or the generated file in the Manual tab. Generation happens only once Manual is opened. It shares the package-manager preference with the editor.
- **Layers showcase.** Three rocket cards on one clock with one, two and three layers (draw, then pop, then wiggle), running only while on screen.
- **Close.** The install snippet (`CloseInstall`). Its height uses the footer's live `--footer-h`.

### `/icons` (browser)

`app/icons/page.tsx` passes every `IconEntry`, the categories and the 12 featured icons (`lib/catalog/featured.ts`) to `IconBrowser`.

- **Search.** `createIconSearch` (in `lib/icon-search`) ranks matches: exact name or alias, then name prefix, name contains, alias contains, exact tag, and tag contains. Ties keep alphabetical order. Case and spaces are ignored. Typing uses `useDeferredValue`. `/` focuses the search from anywhere, and a new filter scrolls back to the top of the results, just under the sticky toolbar.
- **Categories.** A sidebar list with counts at `lg`, a `<select>` below it, and a chip for the selected category.
- **Virtualization.** `useVirtualGrid` windows the grid against window scroll. It uses 112 px rows, a 100 px minimum tile width and an 8 px gap, and computes columns like `repeat(auto-fill, minmax())`. It renders 60 tiles before the grid has measured itself (server render). Tab traversal works thanks to overscan.
- **Hover previews.** Tiles render `<AnimatedIcon defaults={customConfig(name)} config={{ trigger: "manual" }}>`, so each tile previews its icon's Custom animation (bell rings, the rest draw on). They call `ref.start()` on pointer enter or focus, skipped under reduced motion. Links use `prefetch={false}` (prefetching hundreds of visible tiles would mean hundreds of requests) and call `router.prefetch()` on intent.

### `/icons/[name]` (editor)

**Route.** It is fully static: `generateStaticParams` over every icon, plus `ensureStatic = "navigation"`, so an unknown name is a real 404 rather than a streamed 200. `instant = false` makes a sidebar switch wait for the static page instead of flashing a Suspense fallback. `<Editor key={name}>` is keyed, so nothing carries over between icons.

**Layout.**

- **Desktop (`lg`+):** one grid, `14rem | 1fr | 20rem`. The icon list (`nav`) and the controls (`aside`) span the page height, and their content is sticky under the header, one viewport tall, each scrolling on its own. The main column holds the playground (`80svh`) with the code section below it.
- **Below `lg`:** it stacks as playground (`70svh`), controls, then code, on the page gutter. The icon list opens from an "Icons" button as a full-screen `<dialog>`.

**Custom | Normal** (round 4, ticket #27). A `Segmented` switch labelled "Animation" sits at the top of the controls column, above the DialKit panel, with Custom selected when an icon opens.

- **Custom** shows only Replay, Reset to default, a trigger select, Speed and Intensity sliders (from `RANGES`), a Loop toggle and a Colour folder ("use currentColor" toggle plus swatch). It has no size, stroke or layers. `customPanelConfig`, `customFromPanel` and `customPanelValues` in `panel.ts` map it to and from the config. The result is always the icon's Custom default with the panel's tuning.
- **Normal** is the panel described below, unchanged. It starts from `defaultConfig`, not from a copy of Custom.
- **One panel per tab.** `DialRoot` shows every registered panel, so only the open tab's panel is registered. The `useDialKitController` id is `editor-<n>-<visit>-<mode>`. DialKit keeps a panel's values under its id while the panel is away, so each tab keeps its own tweaks during a visit, layer folders included (`panelLayers` is editor state). Normal-only derivations (layers, style) run only on the Normal tab.

**DialKit panel, Normal tab** (`panel.ts`). `PANEL` is built once: Replay, Reset to default, a trigger select and a Style folder. Style has size and stroke sliders from `RANGES`, an absolute-stroke toggle, a "use currentColor" toggle and a colour swatch, because DialKit would turn the string `currentColor` into a text field. Layer folders `Layer 1` to `Layer 3` are added from `layerFolders(panelLayers)`. Each folder has:

- a start rule (from layer 2 on)
- preset and target
- stagger (parts only)
- one timing transition control
- delay
- repeat forever, a repeat count (unless forever) and a repeat delay (only when repeating)
- Reset layer N, and Remove layer N while there is more than one layer

"Add layer" appears below three layers and appends `NEW_LAYER` (pop, whole, after). DialKit has no conditional controls, so when `layersLayout()` changes (which controls apply), the folders are rebuilt from the current values. `applyPanelAction()` handles reset, reset-layer, add and remove. `RANGES` keeps the sliders and URL parsing identical.

**The `versions="menu"` freeze (ticket #21).** Opening an icon used to freeze the page for about 6 s. The root cause was DialKit's default versions mode, a thumbnail gallery that screenshots the whole page (every element's computed style, in one task) about 900 ms after each panel mounts. Hiding it with CSS didn't stop the capture. Both the editor and the landing hero now pass `<DialRoot versions="menu">`, which mounts nothing that captures. `e2e/open-icon.spec.ts` guards it with long-task timing. Versions stay hidden by a CSS rule in `globals.css` (`.dialkit-versions-host, .dialkit-preset-manager { display: none }`).

**Sidebar** (`icon-list.tsx`, ticket #20).

- **Views.** A list (glyph beside each name) or an icons-only grid (the name in a fixed-position tip on hover or focus). The toggle (an icon-only `Segmented`) is remembered in `localStorage` under `quiver:icon-list-view`, through `createStoredPreference` (`lib/stored-preference.ts`). That helper is a `useSyncExternalStore` store that falls back to memory when storage throws, and the package-manager preference uses it too.
- **Scrolling.** Virtualized with `useVirtualGrid` on the panel's own scroller. No scrollbar is visible (`scrollbar-none`, with a mask fading the edges). The current icon is highlighted and centred, and a view's scroll position is restored if the current icon is in view there.
- **Keyboard.** Roving tabindex, arrow keys, Home and End. ArrowDown from the search enters the list, and Enter opens the first result. The query and scroll survive switching icons (module-level).
- **Data.** Names and search come from the lazy `icon-index` chunk. Glyphs come from the `icon-glyphs` chunk once the browser is idle, so names, search and the first code generation aren't held up. Links prefetch on intent.

**Playground and zoom** (`playground.tsx`).

- **Toolbar.** A background switch (Light, Dark or Checker; it defaults to the site theme) and a zoom switch (Fit, 1×, 2× or 4×). Both are view-only preferences kept at module level across icon switches, not part of the config or the URL.
- **Zoom.** Magnification uses CSS `zoom`, so the icon renders exactly as configured (absolute stroke included) and stays crisp. The zoom is capped so an animating icon is never cropped: the icon times `OVERSHOOT` (2, which covers a pop on a full-bounce spring peaking near 1.9×) must fit the stage's shorter side. "Fit" is that largest safe zoom (at most 16×). A fixed zoom that would crop is held back to it, and the caption says so ("Preview 2.3× (4× would crop)"). An e2e test checks 4× on a 256 px looping pop and pulse frame by frame.
- **Stage.** A caption ("Preview N× · exports at S px") and a strip at the real sizes 16, 24 and 48.
- **Replay** restarts the main icon and the strip icons. It is the same as the panel's Replay action.
- **Icon keying.** The preview icons are not keyed by trigger (they were until round 5): remounting snapped a looping icon to rest. The Engine's trigger effect plays a switch to mount, loop or in-view itself, and a play under way finishes (a spin brakes to its next resting pose).

**Reset.** "Reset to default" in the playground and in either tab's panel calls `reset()`. It returns the editor to how the icon opens: Custom, untuned, and the Normal tab back at `defaultConfig`. It bumps `visit`, so both tabs get fresh DialKit panel ids, and it selects Custom. The playground button is `aria-disabled` while the config is already the untuned Custom one (an empty query), so focus stays put. "Reset layer N" resets one layer (layer 1 to the default layer, later layers to `NEW_LAYER`).

**No carry-over** (a round-2 owner decision that reverses the spec's original story 18). Switching icons opens the next one on its untuned Custom config. DialKit keeps a panel's values under its id after unmount, so each editor instance gets its own id (`editor-<n>`, from a module counter, not `useId`). The sidebar's `open()` pushes `editorHref(name)` with no query. Back still restores a page Next kept hidden, because that instance and its id survive.

**Shared-link hydration (ticket #15).** `useUrlState(config, load, customDefault)`:

1. In a **layout effect** on mount, if `location.search` has params, it parses them with `configFromSearchParams(params, customDefault)` and calls `load(parsed)`.
2. `load` sets `hydrating` (shown as the config meanwhile) and selects the parsed config's tab. For a Normal config it also sets `panelLayers`, so the folders rebuild in the parsed layout.
3. After DialKit registers that tab's panel (its registration effect runs before the editor's), an editor effect calls `setValues(customPanelValues(parsed))` or `setValues(panelValues(parsed))`. For either default it calls `resetValues()` instead. Then it clears `hydrating`.
4. From then on, every config change is mirrored with `history.replaceState`: no navigation and no history entries. The untuned Custom config clears the query. Switching to an untouched Normal tab writes `?mode=normal`.

A layout effect is used because its updates render synchronously, like a click's. Before #15 this used `flushSync`, which React rejects inside an effect. The reason for single-render loading still holds: without it DialKit briefly renders a removed control with no value and throws. `setValues` ignores controls the panel doesn't have yet, which is why the folders are rebuilt first.

**Code section** (`code-section.tsx`). It has two parts, Installation and Usage.

Installation has tabs **CLI | Manual** (an ARIA tablist with arrow keys). Both panels stay mounted, so the component keeps generating in the background. The chosen tab survives icon switches.

- **CLI** (the default). For the default config (untuned Custom), it shows step 1, add the registry once (the `registry add` command, or the `components.json` entry by hand), and step 2, `npx shadcn@latest add @quiver-svg/<name>`. For anything else, including Normal at its default (`?mode=normal`), it shows one command with the quoted direct URL. An npm/pnpm/yarn/bun switch applies to every command on the site and is remembered in `localStorage` under `quiver:package-manager`.
- **Manual.** Step 1 is `npm i motion` (per package manager). Step 2 is the file `components/icons/<name>.tsx|jsx`, with a TS/JS switch. The file folds to 22 lines with "Show all N lines" and "Fold the file". A result is shown only if it matches the current inputs, so a stale one never appears. While generating, the frame is `aria-busy` and Copy is disabled.

Usage is `usageSnippet(name, "@/components/icons/<name>")` plus a link to `/docs`.

**Code frames and copy.** Every code frame on the site (the editor, `/docs`, the landing close) is the shared `CodeBlock` (`components/site/code-block.tsx`): a `.code-block` bar holding a label or controls, a `CopyButton`, a focusable `pre`, and an optional `after` slot (the editor's fold control). `CopyButton` writes exactly the text shown. `lib/code/highlight.test.ts` guards that the highlighted output's text equals the source. The check icon draws on through the Engine.

### `/docs`

A static page with sections: Install with shadcn, Copy and use, Props, The config object, Overrides, Triggers, Ref control, Reduced motion. Every example is written against `bell` as generated by the Engine at build time. `lib/docs/docs.test.ts` type-checks every snippet against that generated file, so the docs can't drift from the export. The trigger list has live `TriggerDemo`s running the same Engine, each playing bell's own Custom motion under that trigger. `RegistryInstall` is a client component, so its commands use `useSiteUrl()`.

Layout: three columns at `xl` (a sticky "On this page" scroll-spy, a 40 rem article, a sticky "Try it on bell" card), two at `lg`, and under `lg` a chip row that sticks under the header and follows the same scroll-spy. Where the side card has no column (under `xl`) it closes the article instead. Styles live in `app/docs/docs.css` (docs-only classes); `app/docs/prose.tsx` holds the reading primitives (paragraphs, inline code, notes, highlighted code frames, hairline reference tables) that the page and `RegistryInstall` share.

### `/dev/custom-preview` (development only, ticket #28)

The owner's taste check for the hand-made batch. Not linked and not in any sitemap. The page calls `notFound()` when `NODE_ENV` is `production`, before anything streams, so the build prerenders it as a 404 (verified by e2e against `next start`); under `next dev` it renders every `HAND_MADE` icon as a card with three live previews (hover, loop, click), its one-line motion, why, its parts and its intensity cap, plus Speed and Intensity sliders shared by all cards. It also carries `robots: noindex`.

### `/r/*` registry routes

See [section 6](#6-distribution-the-shadcn-registry).

### The site's own animated icons (ticket #23)

The site uses its own Engine for its chrome icons. `lib/site-icons.ts` holds copies of the Lucide shapes for sun, moon, arrow-right and check (`lib/site-icons.test.ts` keeps them identical to `lucide-static`), with real configs:

- **Theme toggle.** The icon you switch to makes one designed move: the sun turns one ray's notch (an eighth of a turn, landing on its own frame), the moon rocks once and settles. Both are Engine choreographies; the trigger is `manual`, so they never play on load.
- **`ArrowLink`.** The CTA arrow redraws on mouse hover or keyboard focus, but not on touch.
- **`CopyButton`.** The check draws on when a copy lands (`mount`).

They play only when the visitor acts, never leave their box, and respect reduced motion. The header's active-link bar is a Motion shared-layout `layoutId` transition (ticket #22) with a quick spring that has no overshoot. It jumps instead under reduced motion (`MotionConfig reducedMotion="user"`). A `layoutRoot` keeps route-change scroll resets from turning into motion.

---

## 6. Distribution: the shadcn registry

### What Quiver serves

| URL | Handler | Content |
|---|---|---|
| `/r/registry.json` | `app/r/registry.json/route.ts` (prerendered) | Index: `name: "quiver"`, `homepage: https://quiver-svg.com`, every icon (by name, so installing one gets its Custom component), no file contents |
| `/r/<icon>.json` | `app/r/[item]/route.ts` (dynamic) | One `registry:component` item. Its single file is `generateComponent({ name, nodes, config: configFromSearchParams(query, customConfig(name)) })` in TypeScript. With no query, that is the icon's **Custom** component. |
| `/r/<icon>.json?<params>` | same | Same item, with the share-link params as the config: Custom tuning, or Normal (`mode=normal`, or old links with layer/size/stroke/abs params), which exports exactly as before round 4 |

Each item has `name` (the Lucide name), `type: registry:component`, `dependencies: ["motion"]` and one file with `target: "@components/icons/<name>.tsx"`. It lands at `<your components alias>/icons/<name>.tsx`. An unknown icon, or a path without `.json`, returns a JSON 404. The index and the items were validated against `https://ui.shadcn.com/schema/registry.json` and `registry-item.json` during ticket #25 (not in the unit suite, which stays offline).

**Headers** (`registryHeaders(params)` in `lib/registry/item.ts`). Every response is `Content-Type: application/json` with `Access-Control-Allow-Origin: *`. The cache policy depends on the query:

| Request | `Cache-Control` |
|---|---|
| `/r/registry.json` and `/r/<icon>.json` with no query (`REGISTRY_HEADERS`) | `public, max-age=300, s-maxage=86400, stale-while-revalidate=604800` |
| `/r/<icon>.json?<params>`, a tuned item (`TUNED_REGISTRY_HEADERS`) | `private, max-age=300` |

Default contents change only with a deploy, so CDNs keep them for a day and serve stale copies for up to a week while they revalidate. Browsers get 5 minutes, and the CLI doesn't cache. Tuned items stay out of shared caches, because some CDNs key on the pathname alone and would hand every tuned install the default component. The JSON 404 carries neither header.

**Why route handlers instead of `shadcn build`.** `shadcn build` compiles committed source files into static JSON, one per item. Quiver has 2,151 icons times any config, and the source is generated by the Engine. Route handlers give:

- nothing committed per icon (no `public/r`, no per-icon source)
- tuned configs through the same query string as the editor's share link
- output that is always the current Engine's

`shadcn registry validate` therefore only reports that per-icon source files are missing, which is expected, and it finds no schema errors.

### Using it (consumer side)

The project needs a `components.json`. Run `npx shadcn@latest init` if it has none.

**1. Register the namespace once.** Either use the CLI, which writes the entry for you (verified to exist in shadcn CLI 4.23.1):

```bash
npx shadcn@latest registry add @quiver-svg=https://quiver-svg.com/r/{name}.json
```

or add the entry to `components.json` by hand:

```json
{
  "registries": {
    "@quiver-svg": "https://quiver-svg.com/r/{name}.json"
  }
}
```

**2. Add one icon or several:**

```bash
npx shadcn@latest add @quiver-svg/sparkles
npx shadcn@latest add @quiver-svg/sparkles @quiver-svg/bell-ring
npx shadcn@latest search @quiver-svg -q bell      # find names (reads /r/registry.json)
```

```tsx
import { BellRing } from "@/components/icons/bell-ring";
<BellRing size={32} />
```

**3. Tuned icons.** A namespace name can't carry a config, so the editor's CLI tab shows the direct URL instead. It needs no namespace setup. Quote the URL, because `?` is a glob in zsh and `&` backgrounds the command in any shell:

```bash
npx shadcn@latest add "https://quiver-svg.com/r/bell-ring.json?trigger=loop"
```

For other package managers, use `pnpm dlx`, `yarn dlx` (Yarn 2+ only; Yarn 1 users should use npx) or `bunx --bun`. The site's helpers in `lib/registry/index.ts` produce all four.

**Dependencies.** Only `motion` (the file imports `motion/react`), which the CLI installs from the item. React 18 or 19. No DialKit, no lucide-react, no Tailwind requirement.

**Listing.** The ui.shadcn.com registry directory accepts only open-source registries, so Quiver isn't eligible. Consumers add the namespace themselves.

### How a new icon gets into the registry

The catalog is whatever the installed Lucide packages contain, so new icons need no code:

1. Bump `lucide-static` and `lucide-react` to the same version.
2. Run `npm run catalog:categories` (network) and `npm run catalog:aliases`.
3. Run `npm test` (this checks featured names and the site-icon shape copies) and `npm run build`.
4. Deploy. The new names are in `/r/registry.json`, and `@quiver-svg/<name>` installs them.

CDNs may serve the old index for up to a day unless the host purges on deploy.

### `NEXT_PUBLIC_SITE_URL`

`lib/site-url.ts` reads `NEXT_PUBLIC_SITE_URL` (trailing slashes stripped) into `CONFIGURED_SITE_URL`. `SITE_URL` is that value, or `http://localhost:3000`. It is **inlined at build time**, so set it before `npm run build`. It is used for:

- the namespace template and tuned install URLs
- `metadataBase` in `app/layout.tsx`

The registry index's `homepage` comes from `site.url` in `lib/site.ts`, which is hard-coded to `https://quiver-svg.com`.

When the variable is unset:

- `next.config.ts` prints a warning during a production build (seen in this run), naming `site.url` as the value to set.
- Server-rendered HTML shows `http://localhost:3000`.
- In the browser, `useSiteUrl()` swaps in `window.location.origin` after hydration, so a preview deploy never shows localhost.

`.env.example` documents it as `NEXT_PUBLIC_SITE_URL=https://quiver-svg.com`.

### Build and publish commands

**Production:**

```bash
export NEXT_PUBLIC_SITE_URL=https://quiver-svg.com   # or set it in the host's build env
npm ci
npm run build        # prebuild regenerates the Engine runtime snapshot
npm start            # next start, port 3000 (-p to change)
curl -sI https://quiver-svg.com/r/registry.json      # 200, application/json, public, CORS *
curl -s  https://quiver-svg.com/r/bell.json | head
```

It needs a Node server: `/r/<icon>.json` is generated per request, so a static export won't work.

**Local development:**

```bash
npm run dev                                  # or: npm run build && npx next start -p 3125
# in a consumer app with components.json:
npx shadcn@latest registry add @quiver-svg=http://localhost:3125/r/{name}.json
npx shadcn@latest add @quiver-svg/sparkles @quiver-svg/bell-ring
```

Use `localhost` with `next dev` or `next start`, which listen on IPv4 and IPv6. A server bound to IPv4 only made the CLI time out on `::1`. For production, re-point the namespace URL in `components.json`. Ticket #25 verified this end to end in a fresh Next 16 consumer: the files landed at `components/icons/`, `motion@^14.14.0` was installed, `tsc` and `next build` passed, and both icons animated in a browser.

---

## 7. Hosting and DNS for quiver-svg.com

Nothing is configured yet. There is no linked host, no `vercel.json` and no other host config in the repo, and nothing below has been done.

1. **Domain.** Confirm `quiver-svg.com` is registered to you and that you can edit its DNS.
2. **Host.** Pick one that runs a Next.js 16 Node server (route handlers, Cache Components/PPR): for example Vercel, Netlify, or a container or VM running `next start` behind a reverse proxy or CDN.
3. **Project.** Create it from the repo with Node 20+. Install with `npm ci`, build with `npm run build`, start with `npm start` (managed Next hosts detect these). The build prerenders 2,159 pages, so expect a sizeable `.next` output.
4. **Environment.** In Production, at build time, set `NEXT_PUBLIC_SITE_URL=https://quiver-svg.com`. For preview deploys, either leave it unset (the browser falls back to the preview origin) or set the preview URL.
5. **DNS.** Add the domain in the host's dashboard, then create exactly the records the host shows. Use the host's values; typical forms are:
   - apex `quiver-svg.com`: an `A` record to the host's IPv4 (plus `AAAA` if given), or `ALIAS`/`ANAME`/flattened `CNAME` if your DNS supports it
   - `www.quiver-svg.com`: a `CNAME` to the host's target
   - any `TXT` verification record the host asks for

   Remove conflicting old `A`/`CNAME` records, and lower the TTL (for example to 300) before switching.
6. **Canonical host.** Redirect `www` to the apex. The namespace URL and `NEXT_PUBLIC_SITE_URL` must use `https://quiver-svg.com`, so registry fetches never hit a redirect.
7. **HTTPS.** Let the host issue the certificate (automatic once DNS resolves), or use Let's Encrypt on your own server. Enforce HTTP to HTTPS. If you use CAA records, allow the host's CA.
8. **CDN.** Respect the origin's `Cache-Control`. Tuned items are sent `private`, so they are safe even on a CDN that ignores query strings, but keeping the query in the cache key is still the right setting. Purge after a deploy that changes icons or the Engine.
9. **Verify** after propagation:
   - `curl -sI https://quiver-svg.com/r/registry.json` shows 200, `application/json`, `cache-control: public, …` and `access-control-allow-origin: *`.
   - In a scratch app, `registry add` and then `add @quiver-svg/sparkles` work.
   - The editor's CLI tab and `/docs` show `https://quiver-svg.com/…`, never localhost.

---

## 8. Visual system and theming

All of it lives in `app/globals.css`. Components use the Tailwind utilities it maps (`bg-surface`, `text-ink-2`, `border-line`, `rounded-lg`, `shadow-card`, `text-h2`…) or its shared classes. Never hard-code a colour.

- **Palette.** A warm graphite neutral (hue 75–85, very low chroma), so the icons stay the vivid element, plus one accent: lime `oklch(.89 .18 122)` in dark, green in light.

  | Token | Use |
  |---|---|
  | `bg` | page ground |
  | `surface`, `surface-2`, `surface-3` | panels and cards, then raised and hovered controls, then pressed and selected controls |
  | `line`, `line-strong` | dividers, control borders |
  | `ink` | headings and controls |
  | `ink-2` | reading text |
  | `muted` | meta only |
  | `accent` | primary button, focus ring, active nav bar, selected marks |
  | `accent-ink`, `accent-soft`, `accent-line` | text on the accent, selection wash, selection border |
  | `--code-*` | syntax colours, mapped to sugar-high's `--sh-*` |

  The rules: one filled accent button per view, the accent never on large areas, no new hues. `test/theme-tokens.test.ts` enforces WCAG contrast for every token pair: ink and ink-2 at 7:1 or more, muted at 4.5:1 or more, and code colours at 4.5:1 or more on the surface.
- **Dark and light.** Dark is the default. `<html data-theme="dark|light">` selects the set. An inline script in `<head>` (`lib/theme.ts`) restores the saved choice (localStorage key `quiver-theme`) before first paint. The OS preference isn't read. Tailwind's `dark:` variant follows the attribute. Components that need the theme in JS (DialKit, the playground background) subscribe to the attribute with a MutationObserver.
- **Scales.** Radius: sm 6, md 10 (buttons, fields), lg 14 (cards, code frames), xl 18, 2xl 22. These override Tailwind's defaults. Shadows: `shadow-card`, `shadow-raised`, `shadow-pop`, never on buttons. Type: `text-h1` (clamp 32–48), `text-h2`, `text-h3` (17), `text-lead`, `text-label` (13), with reading text at 16 px, `leading-7`. Easing: `ease-out-quint`, 150 ms for controls.
- **Shared classes.** `.btn` (`-primary`, `-secondary`, `-quiet`, `-icon`; 44 px tall), `.segmented` (with modifiers `-plain` inside a bar, `-compact` for the playground toolbar (44 px, 32 px from `lg`) and `-icon` for square icon-only buttons; the `Segmented` component renders them), `.field`, `.chip`, `.card` / `.card-link`, `.link`, `.code-inline`, `.code-block` (with `.code-block__bar`), `.kbd`.
- **Header offset.** The header is `sticky` on every page, never `fixed`, and exactly `--header-h` (3.5 rem) tall, border included. `html { scroll-padding-top: var(--header-h) }` clears it for anchors and focus. Sticky elements use `top-(--header-h)`, and viewport layouts use `calc(100dvh - var(--header-h))`. Never hard-code 56 px. Next keeps a left page mounted but hidden, so `body:has(...)` rules leak onto later pages; avoid them. `e2e/header.spec.ts` guards this.
- **Gutters.** `--gut` is 24 px on phones, 48 from 640 px and 80 from 1024 px. `page-wrap` gives `min(100% - 2 × gut, 1280px)`, and the header, every page and the footer share those edges. Bleeds (the `/icons` toolbar, the docs chip row) use `-mx-(--gut)`. The landing page has its own section rhythm tokens (`--padt`, `--padb`, `--head-gap`) in `landing.css`.
- **Spacing pass (ticket #26).** A polish pass, not a redesign, on a 4 px rhythm with the values centralised in tokens:
  - fixed the landing close running into the footer on short desktops (it now uses `--footer-h`)
  - put the stacked editor on the page gutter
  - tightened the `/icons` grid on phones
  - kept bleeds on the gutter token
  - gave the docs tables one name column and code frames one rhythm
  - lined up the editor sidebar with the playground toolbar

  A new `e2e/overflow.spec.ts` checks 375–1440 px for any element past the screen edge. Body clips sideways overflow, so `scrollWidth` alone would hide it.

---

## 9. Testing, scripts and maintenance

### Scripts

| Command | What it does |
|---|---|
| `npm run dev` | `next dev` (predev regenerates the runtime snapshot) |
| `npm run build` | `next build` (prebuild regenerates the snapshot) |
| `npm start` | `next start` |
| `npm run lint` | ESLint (Next core-web-vitals + TS) |
| `npm test` | `vitest run` (pretest regenerates the snapshot) |
| `npm run test:watch` | Vitest in watch mode |
| `npm run test:e2e` | Playwright |
| `npm run engine:runtime` | snapshot `runtime.tsx` into `runtime-source.generated.ts` |
| `npm run catalog:aliases` | regenerate `lib/catalog/aliases.json` from lucide-react |
| `npm run catalog:categories` | regenerate `lib/catalog/categories.json` from the Lucide source tarball (network) |

### Unit tests (Vitest, jsdom)

The project convention is **no unit tests for UI**: unit tests sit at public seams, and UI behaviour is covered end to end. Round-2 review fixes (#24) removed the panel and landing unit tests for this reason. The seams are:

- **Engine** (`lib/engine/*.test.tsx`): the generated component across all 7 element types, applied styles, JS output, the config prop and standard props, triggers, reduced motion, in-view, presets, draw-on endpoints, the closed-shape seam (a finished draw is exactly the static markup), choreographies (`choreography.test.tsx`: part groups and pivots, step order, intensity scaling and cap, speed, loop rest beat, end frame, draw tracks, reduced motion, the `custom` override), swing physics, timing, parts targeting, stacked transforms, together/after sequencing, repeat cycles, and **preview markup equal to export markup**. Two helpers support these tests:
  - `test/compile-component.ts` compiles generated source with sucrase and evaluates it with only `react` and `motion/react` resolvable.
  - `test/typecheck.ts` type-checks it strictly against the real React and Motion types.
- **URL state:** round-trips, fallbacks, the 3-layer cap, `mode`, the per-icon Custom default and old links opening in Normal.
- **Custom defaults** (`lib/custom/custom.test.ts`): bell's design (the clapper lagging), the press/tilt fallback, a family icon's choreography needing its shapes, the Custom component compiling and type-checking; and for every hand-made icon: parts naming real shapes, every track ending at rest (turns on a whole turn), a 400–900 ms hover length, and staying inside the box at `maxIntensity` without a squash flipping a shape (`test/outline.ts`). The batch must include bell, clock, alarm-clock, basketball, accessibility, heart, play and pause, about 30 icons in all.
- **Hand-made, played** (`lib/custom/hand-made.test.tsx`): each icon's generated component moves when started, then rests on the exact static markup, and stays static under reduced motion.
- **Custom catalog** (`lib/custom/catalog.test.ts`): one row for every icon in the icon catalog and nothing else, each with tier, motion, parts and why; every built choreography listed with the parts that actually move; one rule row per family (motion, pivot, why, a real model icon), covering every family of the skill's pattern table; every row equal to what the icon plays.
- **Family rules** (`lib/custom/families.test.ts`): no icon anywhere draws its parts on one after another (a draw is one stroke, or several check marks each written whole); every `*-to-line`, `*-from-line`, `arrow-*`, `chevron-*`, `move-*`, `log-in` and `log-out` icon moves each moving part its own way (the name's direction, a diagonal, each of two opposed ways, or outwards for `move`); for to-line/from-line the line is in no moving part, and a to-line arrow stops within half a unit of its line but never closer than a stroke's width, at its `maxIntensity`; and for every family icon: real shapes in one part each, every track ending at rest (turns on a whole turn or a symmetry step, checked against the outline), 400–900 ms, inside the box at the lowest intensity, 1 and `maxIntensity`. `families-played.test.tsx` plays one icon of each family as its generated component and checks it moves, keeps every shape whole (but a check) and rests on the exact static frame.
- **Registry:** install commands (Custom by name, Normal by URL), item and index shape, no params giving the Custom component, every hand-made icon installing with its choreography (compiled, and type-checked together in one program), Normal links exporting as before, the route handlers, the site-URL fallback.
- **Catalog and search:** categories, featured names, ranking.
- **Docs:** every snippet type-checks against the generated bell.
- **Theme tokens:** contrast. **Highlight:** text is preserved. **Site icons:** shapes match Lucide.

Engine tests stub `matchMedia` and `IntersectionObserver` with `vi.stubGlobal`. Motion's JS animations run in jsdom in real time.

### End-to-end (Playwright)

`playwright.config.ts` defines two Chromium projects, each with its own web server:

- **`chromium`** runs every spec against a **production build**: `npm run build && npx next start -p $E2E_PORT` (default 3100). DialKit runs with `productionEnabled` there, exactly as deployed.
- **`dev`** runs only tests tagged `@dev` against `npx next dev -p $E2E_DEV_PORT` (default `E2E_PORT + 1`), with a 120 s timeout because dev compiles each route on first request. React logs some warnings, such as flushSync inside a lifecycle, only in development. The shared-link "no console error" test is tagged `@dev` for that reason.

The specs cover:

| Spec | Covers |
|---|---|
| `editor.spec.ts` | panel, copy, shared links with layers, reset, add/remove, install command, keyboard tabs and fold |
| `custom.spec.ts` | opens on Custom with only its five controls, Normal and back keeps each tab's tweaks, `mode=normal` links and Reset, bell rings on hover in the editor and in a shadcn-installed component, no console errors |
| `custom-preview.spec.ts` | `/dev/custom-preview` in dev: the batch's cards, hover/loop/click previews moving and coming back to rest, no console errors; a 404 in the production build |
| `icon-sidebar.spec.ts` | list and grid views |
| `open-icon.spec.ts` | no long tasks when opening icons |
| `landing.spec.ts`, `docs.spec.ts` | landing demos, docs |
| `header.spec.ts`, `nav-indicator.spec.ts` | header offset, nav indicator |
| `site-icons.spec.ts` | the site's own icons |
| `overflow.spec.ts` | nothing past the screen edge |

The shadcn-installed check in `custom.spec.ts` fetches `/r/bell.json` from the server under test, writes its file into a throwaway app under `node_modules/.installed-*`, bundles it with `rolldown` (a dev dependency) and runs it with `page.setContent`. That is the file `npx shadcn add @quiver-svg/bell` installs, running against the real React and Motion.

Locally, `reuseExistingServer` reuses any server on either port, including another checkout's. Pass unique `E2E_PORT`/`E2E_DEV_PORT` values, or set `CI=1` to force fresh servers.

### Environment variables

| Variable | Where | Purpose |
|---|---|---|
| `NEXT_PUBLIC_SITE_URL` | build | Public origin for install commands and `metadataBase` (section 6) |
| `E2E_PORT` | tests | Playwright production-server port (default 3100) |
| `E2E_DEV_PORT` | tests | Playwright dev-server port (default `E2E_PORT + 1`) |
| `CI` | tests | Forces a fresh server, enables retries and forbids `.only` |

### Maintenance

- **Updating Lucide:** follow the four steps in [How a new icon gets into the registry](#how-a-new-icon-gets-into-the-registry). If `lib/site-icons.test.ts` fails, copy the new shapes into `SITE_ICON_NODES`. The landing page throws at build time if one of its icons disappears.
- **Editing the runtime:** keep the region rules (section 4), then run `npm run engine:runtime` (automatic before dev, build and test) and commit the regenerated snapshot.
- **Adding a hand-made choreography:** follow `docs/motion-brief.md`. Add an entry to `HAND_MADE` in `lib/custom/hand-made.ts`: name the parts by shape index, put pivots where the object really hinges, start and end every keyframe track at rest, and comment what moves and why. Set its catalog row to `hand-made` with the same part names. Set `maxIntensity` to the highest value `highestIntensity(choreography, nodes)` in `test/outline.ts` reports (capped at 2); the batch tests then hold it to the box, the end frame, the hover length and reduced motion, and the preview page picks it up.
- **Lucide adds or renames icons:** `lib/custom/catalog.test.ts` fails until `custom-catalog.json` has a row for each new name (`{"tier": "fallback", "fallback": "press"}` or `"tilt"`, or `{"tier": "family", "rule": …}` for the rule that resolves it).
- **Adding a config field:** add it to the types in the runtime, the default in `lib/config`, a URL param (omitted when default) with a parse fallback so old links still parse, and a panel control using `RANGES`.
- **Dev-server gotcha:** after editing `globals.css`, Turbopack's persistent cache has served stale CSS. Stop the server, delete `.next/dev` and `.next/cache`, and restart.

---

## 10. Decisions, limitations and open items

### Decisions

- **CLI first.** The code section opens on the CLI tab (shadcn install), and the full file sits behind Manual. Most users want one command. The file is still one click away and always generated.
- **Closed source.** The code isn't published. Distribution is the site and its shadcn registry only, with no `owner/repo` addresses and no listing in the shadcn directory (which requires open source). The only credit and licence shown is Lucide's ISC notice, which every generated file keeps.
- **Versions hidden with CSS.** DialKit has no switch to turn versions off, so one rule in `globals.css` hides them. Delete it to bring them back. Ticket #19 asked for versions to be commented out, but there was no versions code to comment out. Panels also pass `versions="menu"` to avoid the screenshot freeze (section 5).
- **Registry from route handlers**, not `shadcn build` (section 6).
- **No settings carry-over** between icons. Each icon opens at the defaults, with explicit Reset buttons.
- **One set of ranges** (`RANGES`) for sliders and URLs, so links reproduce exactly.
- **Custom is the default** (round 4). The editor, `/icons` previews, share links without params, Reset, copied code and `@quiver-svg/<name>` all give the icon's Custom animation. Normal at its default is a tuned config (`?mode=normal`), so it installs from its URL. That includes the landing walkthrough's "Draw on hover".
- **Old links stay Normal** when they carry any Normal-only param (`layer`, `size`, `stroke`, `abs`), not only layer params. Custom has no size or stroke, so opening such a link in Custom would silently drop them.
- **Reset is "as opened"**: Custom untuned and Normal back at the global default, from either tab.
- **Pivot guides over a measured origin.** Motion forces `transform-box: fill-box` on animated SVG elements, so the pivot is set by a non-painting guide rect centred on it rather than by measuring each part (jsdom has no `getBBox`, and measuring would differ between preview and export).
- **sugar-high over Shiki:** it is synchronous, about 10 kB, and identical on server and client, fast enough to re-highlight on every dial change.

### Known limitations and trade-offs

- **Landscape tablets.** On short landscape tablets, the landing walkthrough's code area is still squeezed. This was left over from #26.
- **`/icons` payload.** `/icons` ships the whole catalog (about 213 kB gzipped HTML) so search and the grid work instantly offline of the server. A slimmer payload with lazily loaded shapes is possible.
- **Prettier on every editor open.** The Manual panel is mounted, hidden, from the start, so every editor open loads Prettier and generates the file even if the visitor stays on CLI.
- **Repeat forever.** A layer that repeats forever blocks any later `after` layer.
- **Shape remounts.** Switching a layer between transform+parts and other modes remounts the shapes, which resets them to rest.
- **Intensity above the cap.** The Intensity slider goes to 2 for every icon, but a choreography clamps it to its own `maxIntensity` (1 for basketball, 1.4 for bell, 1.1 for an arrow that travels to its line), so the top of the slider can do nothing.
- **Icons that fill the box** travel little: their rule sizes the move to the room left (move-right and the trash lid move about one unit, the rocket darts about one), and spinning arrows with far corners (refresh, rotate) shrink a little while they turn.
- **Family coverage.** About a third of the icons are on a family rule; the rest press or tilt. A rule reads geometry, so a new Lucide icon whose shapes differ from its family's may silently fall to its fallback (the catalog test then fails until its row says so).
- **Family rules are planned, not applied.** The catalog lists them; their icons still draw on until a later ticket wires them to their models.
- **Custom and the `config` prop.** A Custom component ignores a `layers` override until `custom: null` is passed with it.
- **Colour.** Colours are hex or `currentColor` only. Named or `rgb()` colours can't be represented in the URL.
- **Theme.** Dark is the default regardless of the OS theme.
- **CDN delay.** Registry caches can serve a day-old index after an icon upgrade unless the host purges.

### Open items for the owner before launch

1. **Hosting and DNS:** do every step in [section 7](#7-hosting-and-dns-for-quiver-svgcom), including `NEXT_PUBLIC_SITE_URL=https://quiver-svg.com` in the production build environment.
2. **Post-deploy check:** run the `curl` checks and a real `registry add` and `add @quiver-svg/<name>` against quiver-svg.com. The registry has only been verified against a local production server, never behind a real CDN.
3. **`README.md`:** it is still the create-next-app boilerplate. Replace it or point it at this document.
4. **Leftover assets:** remove the unused create-next-app files in `public/` (`file.svg`, `globe.svg`, `next.svg`, `vercel.svg`, `window.svg`) and replace the default `app/favicon.ico`. There is no Open Graph image, although the landing page declares a `summary_large_image` Twitter card.
5. **Landscape tablets:** decide whether to fix the walkthrough squeeze.
