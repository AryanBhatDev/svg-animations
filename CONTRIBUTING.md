# Contributing to Quiver

Thanks for helping. For anything larger than a small fix, please open an issue first so we can agree on the approach.

## Setup

You need Node.js 24.

```bash
npm ci
npm run dev    # http://localhost:3000
```

## Before you open a pull request

```bash
npm run lint
npm test
npm run build
npx tsc --noEmit
```

Run `npm run test:e2e` too when you change a page or the editor.

## Adding or changing an icon

- Follow the recipe in [documentation.md](documentation.md) and the motion rules in [docs/motion-brief.md](docs/motion-brief.md).
- Draw it yourself on the 24 grid. Don't copy or trace icons from another library.
- Give it one motion that says what the icon means, starting and ending on the static icon.

Contributions are released under the [MIT licence](LICENSE).
