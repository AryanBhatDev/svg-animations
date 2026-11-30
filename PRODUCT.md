# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

React and Next.js developers who build with shadcn/ui. They are mid-build on a product UI, already use Lucide icons, and want those icons to move well (a bell that rings, an arrow that travels) without writing or tuning motion code themselves. Their job: find the icon, check the motion looks right, install it with one command, and move on.

## Product Purpose

Quiver animates any of the 2,151 Lucide icons and hands the result over as one self-contained React file whose only dependencies are `react` and `motion/react`. Every icon opens on a hand-designed default motion that says what the icon means; developers can tune speed, intensity, trigger and colour with live dials, or switch to layered Normal mode for full control. Success is a developer going from "I need an animated bell" to a working component in their codebase in under a minute.

## Positioning

Every icon gets one motion that means something, designed per icon family (gears turn, bells ring, arrows travel to their line), not a generic draw-on applied to everything. The output is plain code the developer owns, installed through the standard shadcn CLI from the `@quiver-svg` registry, with tuned configs reproduced exactly by URL.

## Operating Context

- Discovery: `/icons` search and categories; the landing page's live demos.
- Tuning: `/icons/<name>` editor with playground, zoom, backgrounds, DialKit panel, Custom | Normal switch.
- Delivery: `npx shadcn@latest add @quiver-svg/<name>` or a tuned registry URL; or copy the file (TS/JS) and `npm i motion`.
- Reference: `/docs` documents props, the config object, overrides, triggers, ref control and reduced motion; examples are generated from the real Engine and type-checked.
- Package-manager choice (npm/pnpm/yarn/bun) is remembered across the site.

## Capabilities and Constraints

- Next.js 16 App Router, React 19, Tailwind 4, motion 14, DialKit. Pages are mostly static; the editor route is prerendered for every icon.
- The site uses its own Engine for its chrome icons (theme toggle, arrow links, copy check).
- All motion respects `prefers-reduced-motion`.
- Closed source: no GitHub links, no MIT notices. Lucide's ISC credit stays.
- Domain: quiver-svg.com; registry namespace `@quiver-svg`.
- Undecided: pricing (none planned so far), Open Graph image.

## Brand Commitments

- Name: Quiver. Domain quiver-svg.com.
- Icon motion must mean something: one semantic motion per icon, seamless loops, no part-by-part draw-on, no broken strokes, no snap-back.
- Quality bar the owner holds the work to: nan.fyi / svg.guide.

## Evidence on Hand

- 2,151 Lucide icons, each with a live, real animation that can be shown on any page.
- Real generated code and real install commands from the Engine.
- No testimonials, user counts, logos of customers, benchmarks or press. Do not fabricate any.

## Product Principles

1. The icons are the proof: show them moving, in real components, rather than describing them.
2. One command to own it: the shortest path from seeing an icon to having its file.
3. Motion with meaning over motion for its own sake, on the product and on the site around it.
4. What you see is what you install: every demo links to the exact config it shows.

## Accessibility & Inclusion

Reduced motion is honoured everywhere (icons, site chrome, page transitions). Keyboard navigation across browser, editor list and code tabs is part of the product.
