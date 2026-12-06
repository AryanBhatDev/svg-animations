import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

// Tailwind's `hover:` only applies on a mouse-like pointer (globals.css,
// @custom-variant hover), so on a phone a control styled with `hover:` alone
// gives no answer when tapped. Every colour or ground a control takes on hover
// must also be given on press, with an `active:` twin, the way the site's CSS
// components do it (`.chip:active`, `.link:active`).

const ROOTS = ["app", "components"];

function sources(dir: string): string[] {
  return readdirSync(dir).flatMap((entry) => {
    const path = join(dir, entry);
    if (statSync(path).isDirectory()) return sources(path);
    return /\.tsx$/.test(entry) && !/\.test\.tsx$/.test(entry) ? [path] : [];
  });
}

describe("touch press answers", () => {
  it("every hover: colour or background utility has an active: twin in the same class list", () => {
    const missing: string[] = [];
    for (const file of ROOTS.flatMap(sources)) {
      const text = readFileSync(file, "utf8");
      for (const [list] of text.matchAll(/[^"'`]*\bhover:[^"'`]*/g)) {
        const tokens = list.split(/\s+/);
        for (const token of tokens) {
          const match = /^hover:((?:text|bg)-.+)$/.exec(token);
          if (match && !tokens.includes(`active:${match[1]}`)) missing.push(`${file}: ${token}`);
        }
      }
    }
    expect(missing).toEqual([]);
  });
});
