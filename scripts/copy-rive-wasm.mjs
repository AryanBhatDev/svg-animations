// Copies the Rive runtime's WASM from the installed @rive-app/canvas package to
// public/rive/rive.wasm, so the hero animation self-hosts it at the version the
// JS expects (lib/hero-animation/rive-runtime.ts). The copy is a build output,
// ignored by git; it runs before dev, build and test.
import { copyFileSync, mkdirSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const require = createRequire(import.meta.url);
const source = join(dirname(require.resolve("@rive-app/canvas")), "rive.wasm");
const target = join(root, "public", "rive", "rive.wasm");

mkdirSync(dirname(target), { recursive: true });
copyFileSync(source, target);
