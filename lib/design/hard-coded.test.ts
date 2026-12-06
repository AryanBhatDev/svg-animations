// app/tokens.css: "Never hard-code a colour or a duration." Durations, the
// older easing name and font sizes in the site's own styles go through the
// tokens, so a retune of the scale reaches every surface.
import { readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";
import { describe, expect, it } from "vitest";

const root = join(__dirname, "../..");

function sources(dir: string): string[] {
  return readdirSync(join(root, dir), { withFileTypes: true, recursive: true })
    .filter((entry) => entry.isFile() && /\.(tsx|css)$/.test(entry.name) && !/\.test\./.test(entry.name))
    .map((entry) => join(entry.parentPath, entry.name))
    .filter((path) => !path.endsWith("app/tokens.css"));
}

const files = [...sources("app"), ...sources("components")];

/** Every match of `pattern` across the site's styles, as "file: match". */
function offenders(pattern: RegExp): string[] {
  return files.flatMap((path) =>
    [...readFileSync(path, "utf8").matchAll(pattern)].map((match) => `${relative(root, path)}: ${match[0]}`),
  );
}

describe("the site's styles use the tokens", () => {
  it("types no duration as a number", () => {
    expect(offenders(/\bduration-\d+\b|animation-delay:\s*\d+m?s|transition-duration:\s*\d+m?s/g)).toEqual([]);
  });

  it("uses ease-out, not its older name", () => {
    expect(offenders(/ease-out-quint/g)).toEqual([]);
  });

  it("types no font size as a number", () => {
    expect(offenders(/text-\[\d*\.?\d+rem\]|font-size:\s*\d*\.?\d+rem/g)).toEqual([]);
  });
});
