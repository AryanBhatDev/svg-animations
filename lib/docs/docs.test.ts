import { describe, expect, it } from "vitest";
import { typecheck } from "@/test/typecheck";
import { docsComponent, docsExamples } from ".";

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

    expect(Object.keys(snippets).length).toBeGreaterThanOrEqual(5);
    for (const [section, code] of Object.entries(snippets)) {
      expect(code, section).toContain('from "./BellIcon"');
      expect({ section, errors: typecheck(code, "Example.tsx", { "BellIcon.tsx": component }) }).toEqual({
        section,
        errors: [],
      });
    }
  }, 60_000);
});
