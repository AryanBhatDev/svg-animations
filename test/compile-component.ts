import * as React from "react";
import * as Motion from "motion/react";
import * as JsxRuntime from "react/jsx-runtime";
import { transform } from "sucrase";

/**
 * Compiles generated component source (TS or JS, with JSX) and evaluates it as a
 * CommonJS module, exactly as a developer's bundler would.
 *
 * Only `react` (plus its JSX runtime) and `motion/react` can be resolved;
 * importing anything else throws, so a successful compile also proves the
 * file has no other dependencies. `imports` lists every module specifier the code required.
 */
export function compileComponent(
  source: string,
  { language = "ts" }: { language?: "ts" | "js" } = {},
): {
  exports: Record<string, unknown>;
  imports: string[];
} {
  const { code } = transform(source, {
    // Plain JS is parsed without TypeScript support, so any leftover type
    // syntax in JavaScript output is a syntax error.
    transforms: language === "ts" ? ["typescript", "jsx", "imports"] : ["jsx", "imports"],
    jsxRuntime: "automatic",
    production: true,
  });

  const available: Record<string, unknown> = {
    react: React,
    "react/jsx-runtime": JsxRuntime,
    "motion/react": Motion,
  };
  const imports: string[] = [];
  const require = (specifier: string) => {
    imports.push(specifier);
    if (!(specifier in available)) {
      throw new Error(`Generated code imports unavailable module "${specifier}"`);
    }
    return available[specifier];
  };

  const cjsModule = { exports: {} as Record<string, unknown> };
  new Function("require", "module", "exports", code)(require, cjsModule, cjsModule.exports);
  return { exports: cjsModule.exports, imports };
}
