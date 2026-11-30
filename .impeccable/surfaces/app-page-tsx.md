---
version: 1
slug: "app-page-tsx"
primary_target: "app/page.tsx"
related_targets: ["app/docs/page.tsx","app/icons/page.tsx","app/icons/[name]/page.tsx"]
---

# Landing (/) — surface brief

Scope: `/` (Persuade). The world defined here is the site-wide world: `/docs` (Read), `/icons` and `/icons/[name]` (Operate) are rebuilt in it by later passes, at their mode's register (more restraint, same atoms).

Audience: React/Next.js developers on shadcn/ui, mid-build. Job: find an icon, see it move right, install it with one command. Proof: the live icons, the real dials, the real generated file and command. No testimonials, counts beyond the 2,151 icons, logos or benchmarks.

## Direction contract

THESIS: Quiver is the icon that means it. The page is a quiet, exact product-marketing sheet (Linear/Stripe spacing) where the only things that move are real Lucide icons doing their one designed motion. Refuses the category default of a gradient hero over a grid of same-size feature cards and a "presets" pitch; the hero is the working mini-editor, not a picture of one.

OWN-WORLD:
- Type: Geist (UI, body, and display at 600 with -0.04em tracking on display sizes), Geist Mono (code, commands, numerals in data), Instrument Serif italic as the only accent voice: at most one phrase per display heading, never body, never UI. No other faces.
- Palette (Restrained, one confident accent): cool near-neutral ink scale (hue 265, chroma ≤0.006). Dark (default): bg oklch(.145 .004 265), surfaces step +.03 L. Light: bg pure white, surfaces cool off-white. One accent, vermilion (fletching red): dark oklch(.72 .17 40), light oklch(.55 .2 35). Accent = primary button, focus ring, nav indicator, selected marks, one word of emphasis per section at most. Never large fields, never gradients.
- Lines and depth: 1px hairlines (ink at 8–10%) carry structure; grids are drawn with hairlines, not boxes with shadows. Cards: hairline + inset top highlight in dark, hairline + 1px soft drop in light. One raised shadow for the hero product frame only (offset, soft blur).
- Radii: 6 (chips/kbd), 8 (buttons, fields), 12 (cards, code frames), 16 (product frames), 999 (pause/play). 
- Spacing: 4px base; section padding clamp(6rem→10rem); heading→body 1rem–1.5rem; content max 72rem, reading measure 36rem for leads; gutters 20/32/40px.
- Motion: icons only move by their Custom (designed) choreography from the Engine; site chrome uses fades and 150ms ease-out-quint. One authored page moment: the hero headline rises in once on load. Reduced motion: icons rest, nothing enters.

STORY: In one viewport the visitor sees a real icon do its meaningful move and turns real dials on it (understands). Scrolling, a hairline grid of icons each moving the way it is used, with the catalog's own one-line motion description, convinces them the motion is designed, not generic (believes). The walkthrough shows the exact command and file for their pick; the close hands them the install snippet (does).

FIRST VIEWPORT: Two-column intro on desktop: left (7/12) the display headline "Lucide icons that move *like they mean it*" (serif italic on the last phrase); right (5/12), bottom-aligned, the lead, primary "Browse icons" (accent) and secondary "Read the docs". Below, full column width, the product frame (radius 16, the only raised shadow): icon switcher bar with Replay and Open in editor; a dotted stage with the live icon at ~144px and the catalog's motion line under it; a right rail (18rem) of real DialKit dials (Speed, Intensity, Loop); a mono footer row with the exact install command for what is on screen and Copy. Then a four-fact hairline row. On phones everything stacks; the frame starts within the first screen.

MOTION (site grammar, for every page):
- Icons move only through the Engine's existing configs (Custom by default); one meaning per icon, seamless loops, no part-by-part draw-on, no snap-back.
- Easing: ease-out-quint cubic-bezier(.22,1,.36,1) for everything the site itself moves; no bounce or elastic on chrome.
- Durations: 80ms press (scale .98), 150ms control colour/border, 200ms tile/hover surfaces and reveal of labels, 300-500ms layout/indicator (nav layoutId spring, bounce 0), 900ms for the one authored entrance.
- Focal moment (landing only): on load, h1 words rise out of clip masks (40ms stagger, capped at 200ms total), then lead/CTAs/frame fade up 12px with a 4px blur clearing (260-520ms delays), then the hero icon plays its designed motion at ~900ms. Never repeated per section; no scroll reveals.
- Ambient: the icon wall plays one designed motion per 1.1s beat; it stops off screen, on Pause, and under reduced motion.
- Hover never moves the hovered element: surfaces change colour, children carry motion. Exits faster than entrances.
- Reduced motion: no travel, no blur, no autoplay. Entrance becomes a 300ms opacity fade; icons rest until the visitor acts (Replay, a dial); nav indicator jumps; colour/state feedback stays.

FORM: seed: none (pinned) — "something much better in ui, sleek design, great to look at, amazing typography in either of Instrument Serif, General Sans, Geist, Satoshi, Cal Sans, Inter. Spacing to be like the marketing pages of linear, stripe etc"

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance
