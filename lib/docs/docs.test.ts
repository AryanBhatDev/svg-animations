import { describe, expect, it } from "vitest";
import { getIcon } from "@/lib/catalog";
import { defaultConfig } from "@/lib/config";
import { generateComponent } from "@/lib/engine";
import { typecheck } from "@/test/typecheck";
import { DOCS_ICON, docsExamples } from ".";

// The docs page shows its examples against this generated file.
function generatedComponent() {
  return generateComponent({ name: DOCS_ICON, nodes: getIcon(DOCS_ICON)!.nodes, config: defaultConfig });
}

describe("Docs examples", () => {
  it("show the generated component's own config export", async () => {
    const { config } = await docsExamples();

    expect(config).toMatch(/^export const BellConfig: AnimatedIconConfig = \{\n/);
    expect(config).toMatch(/\n\};$/);
    expect(config).toContain('trigger: "hover"');
    expect(await generatedComponent()).toContain(config);
  });

  it("each type-check against the generated component", async () => {
    const component = await generatedComponent();
    const { snippets } = await docsExamples();

    expect(Object.keys(snippets).length).toBeGreaterThanOrEqual(5);
    for (const [section, code] of Object.entries(snippets)) {
      expect(code, section).toContain('from "./Bell"');
      expect({ section, errors: typecheck(code, "Example.tsx", { "Bell.tsx": component }) }).toEqual({
        section,
        errors: [],
      });
    }
  }, 60_000);
});
