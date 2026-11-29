// Vendors Lucide icon categories into lib/catalog/categories.json.
//
// Categories are not in any npm package. They live in the Lucide GitHub repo:
// `categories/<id>.json` holds each category's title and `icons/<name>.json`
// lists each icon's categories. This downloads the repo at the tag matching the
// installed lucide-static version, so the categories describe the same icon set.
//
// Run with `npm run catalog:categories` after upgrading lucide-static.
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const { version } = require("lucide-static/package.json");
const iconNames = Object.keys(require("lucide-static/icon-nodes.json"));

const url = `https://codeload.github.com/lucide-icons/lucide/tar.gz/refs/tags/${version}`;
const response = await fetch(url);
if (!response.ok) throw new Error(`Could not download ${url}: ${response.status}`);

const dir = mkdtempSync(join(tmpdir(), "lucide-categories-"));
try {
  const archive = join(dir, "lucide.tgz");
  writeFileSync(archive, Buffer.from(await response.arrayBuffer()));
  execFileSync("tar", ["-xzf", archive, "-C", dir]);
  const root = join(dir, `lucide-${version}`);
  const readJson = (file) => JSON.parse(readFileSync(file, "utf8"));

  const categories = readdirSync(join(root, "categories"))
    .filter((file) => file.endsWith(".json"))
    .map((file) => ({
      id: file.slice(0, -".json".length),
      title: readJson(join(root, "categories", file)).title,
    }))
    .sort((a, b) => a.title.localeCompare(b.title));
  const known = new Set(categories.map((category) => category.id));

  // Icon metadata may reference other entries instead of listing categories:
  // "$extends:<icon>" takes that icon's categories, "$group:<group>" a group's.
  const resolved = new Map();
  const resolve = (kind, name, seen = new Set()) => {
    const key = `${kind}:${name}`;
    if (resolved.has(key)) return resolved.get(key);
    if (seen.has(key)) return [];
    seen.add(key);
    let meta;
    try {
      meta = readJson(join(root, kind, `${name}.json`));
    } catch {
      return undefined;
    }
    const ids = (meta.categories ?? []).flatMap((entry) => {
      const [, directive, ref] = /^\$(extends|group):(.+)$/.exec(entry) ?? [];
      if (directive === "extends") return resolve("icons", ref, seen) ?? [];
      if (directive === "group") return resolve("groups", ref, seen) ?? [];
      return known.has(entry) ? [entry] : [];
    });
    const unique = [...new Set(ids)].sort();
    resolved.set(key, unique);
    return unique;
  };

  const icons = {};
  const missing = [];
  for (const name of [...iconNames].sort()) {
    const ids = resolve("icons", name);
    if (ids === undefined) missing.push(name);
    else if (ids.length) icons[name] = ids;
  }
  if (Object.keys(icons).length === 0) {
    throw new Error("No icon categories found: the Lucide repo layout changed");
  }
  if (missing.length) console.warn(`No metadata for ${missing.length} icons: ${missing.join(", ")}`);

  const out = join(dirname(fileURLToPath(import.meta.url)), "../lib/catalog/categories.json");
  writeFileSync(out, JSON.stringify({ version, categories, icons }, null, 2) + "\n");
  console.log(`Wrote ${categories.length} categories for ${Object.keys(icons).length} icons to ${out}`);
} finally {
  rmSync(dir, { recursive: true, force: true });
}
