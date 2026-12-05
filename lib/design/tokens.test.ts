import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { parseThemeColors, renderTokensModule } from "./parse-tokens";
import { THEME } from "./tokens.generated";

const read = (path: string) => readFileSync(join(process.cwd(), path), "utf8");
const css = read("app/tokens.css");

describe("token mirrors stay in step with app/tokens.css", () => {
  it("lib/design/tokens.generated.ts is current (run node scripts/build-tokens.mjs)", () => {
    expect(read("lib/design/tokens.generated.ts")).toBe(renderTokensModule(css));
  });

  it("exposes both themes' grounds and accent", () => {
    expect(THEME.dark.bg).toMatch(/^#[0-9a-f]{6}$/);
    expect(THEME.light.accent).toMatch(/^#[0-9a-f]{6}$/);
  });

  // DESIGN.md's frontmatter names each colour <token> (dark) and
  // <token>-light; the Rive hero (#57) copies them from there.
  it.each(["dark", "light"] as const)("DESIGN.md lists every solid %s colour with its value", (theme) => {
    const design = read("DESIGN.md");
    const front = design.slice(0, design.indexOf("\n---", 4));
    const colors = parseThemeColors(css)[theme];
    for (const [name, value] of Object.entries(colors)) {
      if (!value.startsWith("#") || name.startsWith("code-") || name.startsWith("checker-")) continue;
      const key = theme === "dark" ? name : `${name}-light`;
      expect(front, `${key} in DESIGN.md`).toMatch(new RegExp(`\\n\\s+${key}: "${value}"`, "i"));
    }
  });
});
