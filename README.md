# Quiver

Original animated SVG icons for React, at [quiver-svg.com](https://quiver-svg.com).
Every icon is drawn by Quiver on a 24 grid and carries one hand-authored
motion that says what it means: a bell rings, a heart beats, a gear turns.
Each motion starts and ends on the static icon and loops without a seam.

The library has 304 icons in 15 categories: Arrows, Interface, Communication,
Files, Media, Commerce, Finance, Devices, Weather, Charts, Security, People,
Maps, Time and Development.

On the site you browse the icons, tune one in the editor (trigger, duration, easing,
delay, intensity, loop, size, stroke, colour) and take it away as a single
self-contained component, either by copying the code or through the
shadcn-compatible registry:

```bash
npx shadcn@latest registry add @quiver-svg=https://quiver-svg.com/r/{name}.json
npx shadcn@latest add @quiver-svg/bell
# a tuned icon installs from its editor URL
npx shadcn@latest add "https://quiver-svg.com/r/bell.json?duration=0.6&loop=infinite"
```

The installed component depends only on `react` and `motion`.

Quiver is closed source; icons are distributed only through the website.

## Working on the site

```bash
npm ci
npm run dev        # http://localhost:3000
npm test           # unit tests (Vitest)
npm run lint
npm run build      # production build; run before `npx tsc --noEmit`
npm run test:e2e   # Playwright (production and dev projects)
```

Set `NEXT_PUBLIC_SITE_URL` for production builds (it is inlined into install
commands). Everything else, from the icon source format and the Engine to the
registry and the recipe for adding an icon, is in
[documentation.md](documentation.md); the rules every icon's motion follows
are in [docs/motion-brief.md](docs/motion-brief.md), and the behaviour and
performance rules every site page follows are in [docs/site-rules.md](docs/site-rules.md).
