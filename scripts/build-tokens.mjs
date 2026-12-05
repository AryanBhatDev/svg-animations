// Mirrors the colour tokens of app/tokens.css (the one token module) into
// lib/design/tokens.generated.ts for code that can't read CSS variables:
// Open Graph images, the favicon script, theme-color metadata.
// Runs before dev, build and test; lib/design/tokens.test.ts fails if stale.
import "./ts-hooks.mjs";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { root } from "./ts-hooks.mjs";

const { renderTokensModule } = await import("../lib/design/parse-tokens.ts");
const css = readFileSync(join(root, "app/tokens.css"), "utf8");
writeFileSync(join(root, "lib/design/tokens.generated.ts"), renderTokensModule(css));
