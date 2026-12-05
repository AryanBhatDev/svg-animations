import { describe, expect, it } from "vitest";
import { parseThemeColors } from "./parse-tokens";

const css = `
:root,
[data-theme="dark"] {
  color-scheme: dark;
  --bg: #0a0a0b;
  --line: #ffffff14;
  --elev-card: inset 0 1px 0 oklch(1 0 0 / 0.04);
}

[data-theme="light"] {
  color-scheme: light;
  --bg: #FFFFFF;
  --line: #0a0a0b24;
}
`;

describe("parseThemeColors", () => {
  it("reads each theme's hex colour tokens, lower-cased, keyed without the dashes", () => {
    const { dark, light } = parseThemeColors(css);
    expect(dark.bg).toBe("#0a0a0b");
    expect(light.bg).toBe("#ffffff");
  });

  it("writes translucent hex colours as rgba() for tools without 8-digit hex", () => {
    const { dark, light } = parseThemeColors(css);
    expect(dark.line).toBe("rgba(255, 255, 255, 0.078)");
    expect(light.line).toBe("rgba(10, 10, 11, 0.141)");
  });

  it("skips tokens that are not plain hex colours (shadows, color-scheme)", () => {
    const { dark } = parseThemeColors(css);
    expect(Object.keys(dark)).toEqual(["bg", "line"]);
  });

  it("fails loudly when a theme block is missing", () => {
    expect(() => parseThemeColors(css.slice(0, css.indexOf("[data-theme=\"light\"]")))).toThrow(/light/);
  });
});
