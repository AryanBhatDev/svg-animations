import { render, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ComponentType } from "react";
import * as prettier from "prettier";
import { describe, expect, it } from "vitest";
import { getIcon } from "@/lib/catalog";
import { defaultConfig } from "@/lib/config";
import { type AnimatedIconConfig, generateComponent } from "@/lib/engine";
import { compileComponent } from "@/test/compile-component";
import { typecheck } from "@/test/typecheck";

// Between them these icons use every SVG element type Lucide ships:
// path, circle, rect, line, ellipse, polyline and polygon.
const REPRESENTATIVE_ICONS = ["bell", "circle", "square", "badge-info", "database", "inbox", "navigation"];

function moduleSpecifiers(source: string): string[] {
  return [...source.matchAll(/^\s*import\s[^;]*?from\s+["']([^"']+)["']/gm)].map((m) => m[1]);
}

/** How much of a shape's stroke is drawn, 0..1, read from its dash pattern. */
function drawn(el: Element): number {
  const dash = el.getAttribute("stroke-dasharray");
  if (dash === null) return 0;
  return parseFloat(dash);
}

async function compileIcon(name: string, language: "ts" | "js" = "ts") {
  const icon = getIcon(name)!;
  const source = await generateComponent({ name, nodes: icon.nodes, config: defaultConfig, language });
  const { exports } = compileComponent(source, { language });
  return { icon, source, exports };
}

describe("Engine: generated component", () => {
  it.each(REPRESENTATIVE_ICONS)("renders %s's real Lucide shapes as SVG", async (name) => {
    const { icon, exports } = await compileIcon(name);
    const Component = Object.values(exports).find(
      (value) => typeof value === "function" || (typeof value === "object" && value && "$$typeof" in value),
    ) as ComponentType;

    const { container } = render(<Component />);
    const svg = container.querySelector("svg")!;

    expect(svg).toHaveAttribute("viewBox", "0 0 24 24");
    expect(svg).toHaveAttribute("width", "24");
    expect(svg).toHaveAttribute("height", "24");
    expect(svg).toHaveAttribute("fill", "none");
    expect(svg).toHaveAttribute("stroke", "currentColor");
    expect(svg).toHaveAttribute("stroke-width", "2");
    expect(svg).toHaveAttribute("stroke-linecap", "round");
    expect(svg).toHaveAttribute("stroke-linejoin", "round");

    const shapes = [...svg.querySelectorAll("path, circle, rect, line, ellipse, polyline, polygon")];
    expect(shapes.map((el) => el.tagName)).toEqual(icon.nodes.map(([tag]) => tag));
    shapes.forEach((el, i) => {
      for (const [attr, value] of Object.entries(icon.nodes[i][1])) {
        expect(el).toHaveAttribute(attr, String(value));
      }
    });
  });

  it("draws its parts on, one after another, when hovered", async () => {
    const { exports } = await compileIcon("database");
    const Database = exports.Database as ComponentType;
    const { container } = render(<Database />);
    const svg = container.querySelector("svg")!;
    const [first, second, third] = [...svg.querySelectorAll("ellipse, path")];

    // At rest the icon is fully visible: nothing is dashed out.
    expect(first).not.toHaveAttribute("stroke-dasharray");

    await userEvent.hover(svg);

    await waitFor(() => expect(drawn(first)).toBeGreaterThan(0));
    expect(drawn(first)).toBeGreaterThan(drawn(second));
    expect(drawn(second)).toBeGreaterThanOrEqual(drawn(third));
    await waitFor(() => expect(drawn(third)).toBe(1), { timeout: 2000 });
  });

  describe("applies the configured style", () => {
    async function renderStyled(style: Partial<AnimatedIconConfig["style"]>) {
      const icon = getIcon("bell")!;
      const config = { ...defaultConfig, style: { ...defaultConfig.style, ...style } };
      const { exports } = compileComponent(await generateComponent({ name: "bell", nodes: icon.nodes, config }));
      const Bell = exports.Bell as ComponentType;
      return render(<Bell />).container.querySelector("svg")!;
    }

    it("renders at the configured size", async () => {
      const svg = await renderStyled({ size: 48 });
      expect(svg).toHaveAttribute("width", "48");
      expect(svg).toHaveAttribute("height", "48");
    });

    it("uses the configured stroke width", async () => {
      expect(await renderStyled({ strokeWidth: 1.5 })).toHaveAttribute("stroke-width", "1.5");
    });

    it("keeps the stroke visually constant with absolute stroke width", async () => {
      // Lucide's rule: a 2px stroke on a 48px icon is drawn at 1 viewBox unit.
      expect(await renderStyled({ size: 48, strokeWidth: 2, absoluteStrokeWidth: true })).toHaveAttribute(
        "stroke-width",
        "1",
      );
      expect(await renderStyled({ size: 48, strokeWidth: 2, absoluteStrokeWidth: false })).toHaveAttribute(
        "stroke-width",
        "2",
      );
    });

    it("strokes with the configured colour, or currentColor", async () => {
      expect(await renderStyled({ color: "#ff3366" })).toHaveAttribute("stroke", "#ff3366");
      expect(await renderStyled({ color: "currentColor" })).toHaveAttribute("stroke", "currentColor");
    });

    it("exports the configured style as the component's defaults", async () => {
      const icon = getIcon("bell")!;
      const style = { size: 32, strokeWidth: 1, absoluteStrokeWidth: true, color: "#123456" };
      const { exports } = compileComponent(
        await generateComponent({ name: "bell", nodes: icon.nodes, config: { ...defaultConfig, style } }),
      );
      expect(exports.BellConfig).toHaveProperty("style", style);
    });
  });

  it("inlines real SVG markup and imports only motion (and React)", async () => {
    const { source } = await compileIcon("bell");

    expect(source).toContain('d="M10.268 21a2 2 0 0 0 3.464 0"');
    expect(new Set(moduleSpecifiers(source))).toEqual(new Set(["react", "motion/react"]));
    expect(source).not.toMatch(/dialkit|lucide-react/);
  });

  it("is valid, strictly typed TypeScript", async () => {
    const { source } = await compileIcon("badge-info");
    expect(typecheck(source)).toEqual([]);
  }, 30_000);

  it("names the component after the icon and credits Lucide", async () => {
    const { source, exports } = await compileIcon("alarm-clock-check");

    expect(exports).toHaveProperty("AlarmClockCheck");
    expect(exports).toHaveProperty("AlarmClockCheckConfig", defaultConfig);
    expect(source).toMatch(/Lucide/);
    expect(source).toMatch(/ISC/);
  });

  it("is formatted (Prettier-clean) TypeScript", async () => {
    const { source } = await compileIcon("bell");
    expect(await prettier.check(source, { parser: "typescript" })).toBe(true);
  });
});

describe("Engine: JavaScript output", () => {
  it.each(REPRESENTATIVE_ICONS)("compiles as plain JavaScript and renders %s exactly like the TypeScript", async (name) => {
    const ts = await compileIcon(name, "ts");
    const js = await compileIcon(name, "js");
    const Name = Object.keys(ts.exports).find((key) => key !== "default" && !key.endsWith("Config"))!;
    const TsIcon = ts.exports[Name] as ComponentType;
    const JsIcon = js.exports[Name] as ComponentType;

    expect(js.exports[`${Name}Config`]).toEqual(defaultConfig);
    const tsMarkup = render(<TsIcon />).container.innerHTML;
    const jsMarkup = render(<JsIcon />).container.innerHTML;
    expect(jsMarkup).toBe(tsMarkup);
    expect(jsMarkup).toContain("<svg");
  });

  it("is formatted, credits Lucide and imports only motion (and React)", async () => {
    const { source } = await compileIcon("bell", "js");

    expect(await prettier.check(source, { parser: "babel" })).toBe(true);
    expect(source).toMatch(/Lucide/);
    expect(source).toMatch(/ISC/);
    expect(new Set(moduleSpecifiers(source))).toEqual(new Set(["react", "motion/react"]));
    // No type declarations left behind, nor the doc comments that described them.
    expect(source).not.toMatch(/^\s*(export\s+)?(type|interface)\s/m);
    expect(source).not.toMatch(/AnimatedIconConfigOverride/);
  });
});

describe("Engine: config prop and standard props", () => {
  // A tuned config, so merges are observable against non-default values.
  const tuned: AnimatedIconConfig = {
    ...defaultConfig,
    style: { size: 40, strokeWidth: 1.5, absoluteStrokeWidth: false, color: "#ff0000" },
  };

  async function compileTuned() {
    const icon = getIcon("database")!;
    const source = await generateComponent({ name: "database", nodes: icon.nodes, config: tuned });
    return compileComponent(source).exports;
  }

  async function tunedDatabase() {
    return (await compileTuned()).Database as ComponentType<Record<string, unknown>>;
  }

  it("exports every tuned value as <Name>Config", async () => {
    expect((await compileTuned()).DatabaseConfig).toEqual(tuned);
  });

  it("deep-merges a style override over the exported style", async () => {
    const Database = await tunedDatabase();
    const svg = render(<Database config={{ style: { color: "blue" } }} />).container.querySelector("svg")!;

    expect(svg).toHaveAttribute("stroke", "blue");
    expect(svg).toHaveAttribute("stroke-width", "1.5");
    expect(svg).toHaveAttribute("width", "40");
  });

  it("replaces the layers wholesale when the override gives them", async () => {
    const Database = await tunedDatabase();
    const svg = render(<Database config={{ layers: [] }} />).container.querySelector("svg")!;

    await userEvent.hover(svg);
    await new Promise((resolve) => setTimeout(resolve, 100));
    svg
      .querySelectorAll("ellipse, path")
      .forEach((shape) => expect(shape).not.toHaveAttribute("stroke-dasharray"));
  });

  it("lets size, color and strokeWidth props win over config.style", async () => {
    const Database = await tunedDatabase();
    const svg = render(
      <Database
        size={32}
        color="green"
        strokeWidth={3}
        config={{ style: { size: 48, color: "blue", strokeWidth: 1 } }}
      />,
    ).container.querySelector("svg")!;

    expect(svg).toHaveAttribute("width", "32");
    expect(svg).toHaveAttribute("height", "32");
    expect(svg).toHaveAttribute("stroke", "green");
    expect(svg).toHaveAttribute("stroke-width", "3");
  });

  it("scales the stroke for absoluteStrokeWidth", async () => {
    const Database = await tunedDatabase();
    const svg = render(<Database size={48} strokeWidth={2} absoluteStrokeWidth />).container.querySelector("svg")!;
    expect(svg).toHaveAttribute("stroke-width", "1");
  });

  it("passes className and native SVG props to the <svg>", async () => {
    const Database = await tunedDatabase();
    const svg = render(
      <Database className="h-6 text-red-500" aria-label="Database" role="img" data-testid="db" />,
    ).container.querySelector("svg")!;

    expect(svg).toHaveClass("h-6", "text-red-500");
    expect(svg).toHaveAttribute("aria-label", "Database");
    expect(svg).toHaveAttribute("role", "img");
    expect(svg).toHaveAttribute("data-testid", "db");
  });
});
