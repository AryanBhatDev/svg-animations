import { describe, expect, it } from "vitest";
import { typecheck } from "@/test/typecheck";
import { getAllIcons } from "@/lib/catalog";
import { docsComponent, docsExamples, iconRows } from ".";

describe("Docs icon list", () => {
  it("says what every icon's motion does", () => {
    const rows = iconRows();
    expect(rows.map((row) => row.name)).toEqual(getAllIcons().map((icon) => icon.name));
    for (const row of rows) expect(row.motion, row.name).toMatch(/^[A-Z].+\.$/);
  });
});

describe("Docs examples", () => {
  it("show the generated component's own config export", async () => {
    const { config } = await docsExamples();

    expect(config).toMatch(/^export const BellIconConfig: IconConfig = \{\n/);
    expect(config).toMatch(/\n\};$/);
    expect(config).toContain('trigger: "hover"');
    expect(await docsComponent()).toContain(config);
  });

  it("each type-check against the generated component", async () => {
    const component = await docsComponent();
    const { snippets } = await docsExamples();

    expect(Object.keys(snippets).length).toBeGreaterThanOrEqual(6);
    // Loop's three settings, as props.
    expect(snippets.loop).toContain('loop="infinite"');
    expect(snippets.loop).toContain("loop={false}");
    for (const [section, code] of Object.entries(snippets)) {
      expect(code, section).toContain('from "./BellIcon"');
      expect({ section, errors: typecheck(code, "Example.tsx", { "BellIcon.tsx": component }) }).toEqual({
        section,
        errors: [],
      });
    }
  }, 60_000);
});
