# Quiver

Original animated SVG icons for React, at [quiver-svg.com](https://quiver-svg.com).

[Website](https://quiver-svg.com) · [Icons](https://quiver-svg.com/icons) · [Docs](https://quiver-svg.com/docs) · [npm](https://www.npmjs.com/package/quiver-svg)

[![Quiver's home page: a bell icon in the editor next to its motion dials](docs/images/quiver.webp)](https://quiver-svg.com)

Every icon is drawn by Quiver on a 24 grid and carries one hand-authored
motion that says what it means: a bell rings, a heart beats, a gear turns.
Each motion starts and ends on the static icon and loops without a seam.

The library has 304 icons in 15 categories: Arrows, Interface, Communication,
Files, Media, Commerce, Finance, Devices, Weather, Charts, Security, People,
Maps, Time and Development.

On the site you browse the icons, tune one in the editor (trigger, duration, easing,
delay, intensity, loop, size, stroke, colour) and take it away as a single
self-contained component, either by copying the code or with the `quiver-svg`
CLI:

```bash
npx quiver-svg@latest add bell
# a tuned icon installs from its editor link (keep the quotes)
npx quiver-svg@latest add "https://quiver-svg.com/icons/bell?duration=0.6&loop=infinite"
```

The installed component depends only on `react` and `motion`.

## Key decisions

- **The preview and the export share one runtime.** A generator embeds the Engine the site runs into every
  exported component, so a tuned icon can't drift from the one you install ([lib/engine](lib/engine), [lib/code](lib/code)).
- **You own the file.** The CLI writes an editable source file instead of adding a package to import from. The
  tradeoff: updates mean running `add` again.
- **The URL is the config.** Tuned settings live in the editor link, and install files are generated from it
  per request ([lib/url-state](lib/url-state), [lib/install](lib/install)).

## Working on the site

```bash
npm ci
npm run dev        # http://localhost:3000
npm test           # unit tests (Vitest)
npm run lint
npm run build      # production build; run before `npx tsc --noEmit`
npm run test:e2e   # Playwright (production and dev projects)
```

Set `NEXT_PUBLIC_SITE_URL` for production builds (it is inlined into the
share links tuned install commands use). Everything else, from the icon source format and the Engine to the
install API and the recipe for adding an icon, is in
[documentation.md](documentation.md); the rules every icon's motion follows
are in [docs/motion-brief.md](docs/motion-brief.md), and the behaviour and
performance rules every site page follows are in [docs/site-rules.md](docs/site-rules.md).

## Contributing

Issues and pull requests are welcome. Start with [CONTRIBUTING.md](CONTRIBUTING.md).

## License

[MIT](LICENSE)
