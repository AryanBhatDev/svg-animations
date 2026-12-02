import {
  RUNTIME_BODY,
  RUNTIME_BODY_JS,
  RUNTIME_IMPORTS,
  RUNTIME_IMPORTS_JS,
} from "./runtime-source.generated";
import type { IconConfig, IconMotion } from "./runtime";

/**
 * One node of an icon's art: a shape `[tag, attrs]`, or a moving part
 * `["g", { "data-part": name }, shapes]`.
 */
export type ArtNode = [tag: string, attrs: Record<string, string | number>, children?: ArtNode[]];

export type CodeLanguage = "ts" | "js";

export type GenerateComponentOptions = {
  /** The icon's kebab-case name; the component is `<PascalName>Icon`. */
  name: string;
  art: ArtNode[];
  motion: IconMotion;
  config: IconConfig;
  /** TypeScript (the default) or plain JavaScript. */
  language?: CodeLanguage;
};

/** The one dependency of every generated component. */
export const INSTALL_COMMAND = "npm i motion";

/** Names imported by the component wrapper itself (on top of the runtime's). */
const WRAPPER_IMPORTS: Record<string, string[]> = {
  react: ["forwardRef"],
  "motion/react": ["motion"],
};

const pascal = (name: string) =>
  name
    .split(/[^a-zA-Z0-9]+/)
    .filter(Boolean)
    .map((word) => word[0].toUpperCase() + word.slice(1))
    .join("");

/** The component's name: `bell` → `BellIcon`. */
export function componentName(iconName: string): string {
  return `${pascal(iconName).replace(/^(?=\d)/, "Icon")}Icon`;
}

/** The motion definition's name in the generated file: `bell` → `bellMotion`. */
function motionName(iconName: string) {
  const name = pascal(iconName);
  return /^\d/.test(name) ? `icon${name}Motion` : `${name[0].toLowerCase()}${name.slice(1)}Motion`;
}

function importLines(language: CodeLanguage): string {
  const modules = new Map<string, Set<string>>();
  const runtimeImports = language === "ts" ? RUNTIME_IMPORTS : RUNTIME_IMPORTS_JS;
  for (const source of [runtimeImports, WRAPPER_IMPORTS]) {
    for (const [from, names] of Object.entries(source)) {
      const set = modules.get(from) ?? new Set<string>();
      names.forEach((name) => set.add(name));
      modules.set(from, set);
    }
  }
  const bare = (name: string) => name.replace(/^type\s+/, "");
  return [...modules]
    .map(([from, names]) => {
      const sorted = [...names].sort((a, b) => bare(a).localeCompare(bare(b)));
      return `import { ${sorted.join(", ")} } from "${from}";`;
    })
    .join("\n");
}

function escapeAttr(value: string | number): string {
  return String(value).replace(/&/g, "&amp;").replace(/"/g, "&quot;");
}

/** The art as JSX: each part a <Part> of the motion, the static remainder as plain shapes. */
function artMarkup(art: ArtNode[], motion: string): string {
  return art
    .map(([tag, attrs, children]) => {
      if (tag === "g" && children) {
        return `<Part of={${motion}} name="${escapeAttr(attrs["data-part"])}">\n${artMarkup(children, motion)}\n</Part>`;
      }
      const attributes = Object.entries(attrs)
        .map(([key, value]) => `${key}="${escapeAttr(value)}"`)
        .join(" ");
      return `<${tag} ${attributes} />`;
    })
    .join("\n");
}

/** Prints a value as a literal; objects multi-line, so the formatter keeps them expanded. */
function literal(value: unknown): string {
  if (Array.isArray(value)) {
    if (value.every((item) => typeof item !== "object")) return `[${value.map(literal).join(", ")}]`;
    return `[\n${value.map(literal).join(",\n")},\n]`;
  }
  if (value && typeof value === "object") {
    const entries = Object.entries(value).filter(([, item]) => item !== undefined);
    if (entries.length === 0) return "{}";
    const lines = entries.map(
      ([key, item]) => `${/^[a-zA-Z_$][\w$]*$/.test(key) ? key : JSON.stringify(key)}: ${literal(item)}`,
    );
    return `{\n${lines.join(",\n")},\n}`;
  }
  return JSON.stringify(value);
}

/**
 * Generates the source of a self-contained React component, in TypeScript or
 * JavaScript, formatted with Prettier's defaults. It renders the icon's art,
 * plays its motion as tuned by `config`, and imports only `react` and
 * `motion/react`.
 */
export async function generateComponent(options: GenerateComponentOptions): Promise<string> {
  const language = options.language ?? "ts";
  return format(source({ ...options, language }), language === "ts" ? "babel-ts" : "babel");
}

/** A short snippet showing how to drop the generated component into an app. */
export function usageSnippet(iconName: string, importPath = `./${componentName(iconName)}`): string {
  const Name = componentName(iconName);
  return `import { ${Name} } from "${importPath}";

export function Example() {
  return <${Name} size={32} />;
}`;
}

/** Formats code with Prettier's defaults, loaded on first use (only pages that show code pay for it). */
async function format(code: string, parser: "babel" | "babel-ts"): Promise<string> {
  const [prettier, babel, estree] = await Promise.all([
    import("prettier/standalone"),
    import("prettier/plugins/babel"),
    import("prettier/plugins/estree"),
  ]);
  return prettier.format(code, { parser, plugins: [babel, estree] });
}

function source({ name, art, motion, config, language }: Required<GenerateComponentOptions>): string {
  const Name = componentName(name);
  const Motion = motionName(name);
  const typed = language === "ts";
  return `/**
 * ${Name}: an animated icon from Quiver (https://quiver-svg.com).
 *
 * Requires: ${INSTALL_COMMAND}
 *
 * Usage:
 *   <${Name} />
 *   <${Name} size={32} color="tomato" strokeWidth={2} className="..." />
 *   <${Name} trigger="mount" loop duration={0.6} intensity={0.8} />
 *   <${Name} easing={[0.4, 0, 0.2, 1]} delay={0.2} />  // or { type: "spring", bounce: 0.3 }
 *   <${Name} trigger="hover" loop="infinite" />  // keeps going until stop() or reset()
 *   <${Name} ref={ref} trigger="manual" />  // ref.current.play(), .stop(), .reset()
 *
 * ${Name}Config holds the tuned values. A prop of the same name overrides
 * each one (trigger, loop, duration, easing, delay, repeatDelay, intensity,
 * size, strokeWidth, absoluteStrokeWidth, color), and
 * any other SVG prop is passed to the <svg>.
 */
"use client";

${importLines(language)}

export const ${Name}Config${typed ? ": IconConfig" : ""} = ${literal(config)};

export const ${Name} = forwardRef${typed ? "<IconHandle, IconProps>" : ""}(function ${Name}(props, ref) {
  const svgProps = useIcon(${Motion}, ${Name}Config, props, ref);
  return (
    <motion.svg {...svgProps}>
${artMarkup(art, Motion)}
    </motion.svg>
  );
});

export default ${Name};

const ${Motion}${typed ? ": IconMotion" : ""} = ${literal(motion)};

${typed ? RUNTIME_BODY : RUNTIME_BODY_JS}`;
}
