# quiver-svg

Add [Quiver](https://quiver-svg.com) animated SVG icons to your React project as editable source files.

```sh
npx quiver-svg@latest add arrow-right bell
npx quiver-svg@latest add "https://quiver-svg.com/icons/arrow-right?speed=1.4"
npx quiver-svg@latest list
```

Icons are written to `src/components/icons` (or `components/icons` when there is no `src/`), and any missing dependencies are installed with your package manager.

| Option | |
| --- | --- |
| `-d, --dir <path>` | Write icons to another folder |
| `-c, --cwd <path>` | Run as if started in another folder |
| `-o, --overwrite` | Replace icon files that already exist |
| `-y, --yes` | Never ask questions |
| `--no-install` | Print the install command instead of running it |

Requires Node.js 18 or newer. Full docs: https://quiver-svg.com/docs
