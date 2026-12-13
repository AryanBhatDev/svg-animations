# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

React and Next.js developers. They are mid-build on a product UI and want icons that move well (a bell that rings, an arrow that travels) without writing or tuning motion code themselves. Their job: find the icon, check the motion looks right, install it with one command, and move on.

## Product Purpose

Quiver is a set of original animated icons, each handed over as one self-contained React file (`<Name>Icon`, for example `BellIcon`) whose only dependencies are `react` and `motion/react`. Every icon has one hand-designed motion that says what the icon means; developers tune its trigger (hover, click, in view, mount, manual), duration, easing (its own authored eases, a typed cubic-bezier with a visible curve, a time spring or a physics spring, its overshoot kept inside the icon), delay, intensity, Loop (Off, On, Infinite or a count) and repeat delay, size, stroke width (relative or absolute) and colour with live dials, and each icon shows only the dials its motion supports. Success is a developer going from "I need an animated bell" to a working component in their codebase in under a minute.

## Positioning

Every icon gets one motion that means something, designed for each icon (gears turn, bells ring, arrows travel to their line), not a generic draw-on applied to everything. The output is plain code the developer owns, installed with one command of Quiver's own CLI (`quiver-svg`), with tuned configs reproduced exactly from the editor's link.

## Operating Context

- Discovery: `/icons` search and categories; the landing page's live demos.
- Tuning: `/icons/<name>` editor with a persistent icon sidebar, playground, zoom, backgrounds, DialKit panel.
- Delivery: `npx quiver-svg@latest add <name>`, or `npx quiver-svg@latest add "<editor link>"` for a tuned config (the CLI reads `/api/v1/icons`); or copy the file (TS/JS) and `npm i motion`.
- Reference: `/docs` documents the icons and their motion, CLI install, copying the file, props, the config object, triggers, Loop, ref control (`play`, `stop`, `reset`), reduced motion, the dials and configuration links; examples are generated from the real Engine and type-checked.
- Package-manager choice (npm/pnpm/yarn/bun) is remembered across the site.

## Capabilities and Constraints

- Next.js 16 App Router, React 19, Tailwind 4, motion 14, DialKit. Pages are mostly static; the editor route is prerendered for every icon.
- The site uses its own Engine for its chrome icons: the theme toggle's sun and moon are animated, the arrow link and copy button play the library's arrow-right and check, and the other interface icons are static art drawn in the library style.
- All motion respects `prefers-reduced-motion`.
- Closed source: no GitHub links, no MIT notices, no third-party icon credit: every icon is original.
- Domain: quiver-svg.com; CLI package `quiver-svg`.
- Undecided: pricing (none planned so far), Open Graph image.

## Brand Commitments

- Name: Quiver. Domain quiver-svg.com.
- Icon motion must mean something: one semantic motion per icon, seamless loops, no part-by-part draw-on, no broken strokes, no snap-back.
- Quality bar the owner holds the work to: nan.fyi / svg.guide.

## Evidence on Hand

- Quiver's own original icons: 300 in 15 categories (Arrows, Interface, Communication, Files, Media, Commerce, Finance, Devices, Weather, Charts, Security, People, Maps, Time, Development), each with a live, real animation that can be shown on any page. Twelve are featured (bell, settings, arrow-right, heart, search, download, mail, check, eye, rocket, camera, shopping-cart). On the site, quote the count and categories only from the catalog (computed), never as a typed number.
- Real generated code and real install commands from the Engine.
- No testimonials, user counts, logos of customers, benchmarks or press. Do not fabricate any.

## Product Principles

1. The icons are the proof: show them moving, in real components, rather than describing them.
2. One command to own it: the shortest path from seeing an icon to having its file.
3. Motion with meaning over motion for its own sake, on the product and on the site around it.
4. What you see is what you install: every demo links to the exact config it shows.

## Accessibility & Inclusion

Reduced motion is honoured everywhere (icons, site chrome, page transitions). Keyboard navigation across browser, editor list and code tabs is part of the product.
