// Vendors Lucide icon aliases into lib/catalog/aliases.json.
//
// Aliases are not in lucide-static's JSON. lucide-react's dynamicIconImports
// maps every name (canonical and alias) to the module file of its canonical
// icon, so an entry whose key differs from its file name is an alias.
//
// Run with `npm run catalog:aliases` after upgrading lucide-react.
import { readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const lucideReactDir = dirname(require.resolve("lucide-react/package.json"));
const source = readFileSync(join(lucideReactDir, "dist/esm/dynamicIconImports.mjs"), "utf8");

const aliases = {};
for (const [, name, file] of source.matchAll(/"([^"]+)": \(\) => import\('\.\/icons\/([^']+)\.mjs'\)/g)) {
  if (name !== file) (aliases[file] ??= []).push(name);
}
if (Object.keys(aliases).length === 0) {
  throw new Error("No aliases found: lucide-react's dynamicIconImports format changed");
}

const sorted = Object.fromEntries(
  Object.keys(aliases)
    .sort()
    .map((name) => [name, aliases[name].sort()]),
);
const out = join(dirname(fileURLToPath(import.meta.url)), "../lib/catalog/aliases.json");
writeFileSync(out, JSON.stringify(sorted, null, 2) + "\n");
console.log(`Wrote ${Object.keys(sorted).length} aliased icons to ${out}`);
