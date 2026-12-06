// Copies DialKit's stylesheet from the installed package to
// assets/dialkit/styles.css without its remote @import of Geist Mono from
// Google Fonts. The site self-hosts Geist Mono through next/font (the same
// family name, so DialKit's `font-family: 'Geist Mono'` still finds it); the
// import was a third-party request on every editor load, and its
// `display=swap` face swapped in late over the self-hosted one, moving the
// panel's values and the stage caption. The copy is a build output, ignored by
// git; it runs before dev, build and test.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const require = createRequire(import.meta.url);
const source = join(dirname(require.resolve("dialkit")), "styles.css");
const target = join(root, "assets", "dialkit", "styles.css");

const css = readFileSync(source, "utf8");
const stripped = css.replace(/@import\s+(url\()?\s*['"]?https?:\/\/[^;]*;\s*/g, "");
if (/@import\s+(url\()?\s*['"]?https?:/.test(stripped)) throw new Error("dialkit/styles.css: a remote @import survived");

mkdirSync(dirname(target), { recursive: true });
writeFileSync(target, stripped);
