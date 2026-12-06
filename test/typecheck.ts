import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import ts from "typescript";

/**
 * Type-checks a generated component the way a developer's strict TS project
 * would (a .js/.jsx file with checkJs), resolving `react` and `motion` from this repo's node_modules.
 * Returns the diagnostics as readable strings (empty when the code is valid).
 * `files` are written beside it (by file name), so it can import them.
 */
export function typecheck(
  source: string,
  fileName = "Component.tsx",
  files: Record<string, string> = {},
): string[] {
  // Inside the repo so module resolution finds node_modules.
  const dir = mkdtempSync(join(process.cwd(), "node_modules/.typecheck-"));
  const file = join(dir, fileName);
  try {
    writeFileSync(file, source);
    for (const [name, contents] of Object.entries(files)) writeFileSync(join(dir, name), contents);
    const program = ts.createProgram([file], {
      strict: true,
      // A .js/.jsx file is checked too (checkJs), as in a JavaScript project
      // with type checking on: strict, except that JavaScript has no
      // annotations, so an unannotated parameter is not an error.
      allowJs: true,
      checkJs: true,
      noImplicitAny: !/\.jsx?$/.test(fileName),
      noEmit: true,
      jsx: ts.JsxEmit.ReactJSX,
      target: ts.ScriptTarget.ES2020,
      module: ts.ModuleKind.ESNext,
      moduleResolution: ts.ModuleResolutionKind.Bundler,
      skipLibCheck: true,
      lib: ["lib.dom.d.ts", "lib.es2020.d.ts"],
      types: [],
    });
    return ts
      .getPreEmitDiagnostics(program)
      .map((d) => ts.flattenDiagnosticMessageText(d.messageText, "\n"));
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}
