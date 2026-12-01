// Normalises icon art into the source format, in place:
//
//   npm run icons:normalize -- icons/<name>.svg [more.svg ...]
//   npm run icons:normalize -- --check icons/*.svg   (report only; exit 1 if any would change)
//   npm run icons:normalize -- --stdout drawing.svg  (print the result, write nothing)
//
// It snaps coordinates to the 0.05 grid, strips editor attributes, ids and
// metadata, bakes translate/scale transforms, keeps the data-part groups and
// writes the root as the format asks (lib/icons/normalize.ts). It exits 1 on
// art it can't bake, or when the result still breaks the format (padding).
import { readFileSync, writeFileSync } from "node:fs";
import "./ts-hooks.mjs";

const { normalizeIcon } = await import("../lib/icons/normalize.ts");

const args = process.argv.slice(2);
const check = args.includes("--check");
const stdout = args.includes("--stdout");
const files = args.filter((arg) => !arg.startsWith("--"));
if (!files.length) {
  console.error("Usage: npm run icons:normalize -- [--check | --stdout] <file.svg> [...]");
  process.exit(1);
}

let failed = false;
for (const file of files) {
  let result;
  try {
    result = normalizeIcon(readFileSync(file, "utf8"));
  } catch (error) {
    console.error(`✗ ${file}: ${error.message}`);
    failed = true;
    continue;
  }
  const { svg, changes, problems } = result;
  if (stdout) process.stdout.write(svg);
  else if (!changes.length) console.log(`✓ ${file}: already normal`);
  else if (check) {
    console.log(`✗ ${file} would change:\n  - ${changes.join("\n  - ")}`);
    failed = true;
  } else {
    writeFileSync(file, svg);
    console.log(`✓ ${file} normalised:\n  - ${changes.join("\n  - ")}`);
  }
  if (problems.length) {
    console.error(`✗ ${file} still breaks the format:\n  - ${problems.join("\n  - ")}`);
    failed = true;
  }
}
process.exit(failed ? 1 : 0);
