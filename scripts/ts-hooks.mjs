// Lets Node import the project's TypeScript as it is (type stripping): this
// hook resolves the `@/` alias and extensionless imports the way the bundler
// does. Import it before any dynamic import of a .ts module.
import { existsSync } from "node:fs";
import { registerHooks } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

export const root = join(dirname(fileURLToPath(import.meta.url)), "..");

registerHooks({
  resolve(specifier, context, nextResolve) {
    const base = specifier.startsWith("@/")
      ? join(root, specifier.slice(2))
      : specifier.startsWith(".") && context.parentURL?.startsWith("file:")
        ? join(dirname(fileURLToPath(context.parentURL)), specifier)
        : undefined;
    const file =
      base &&
      [base, `${base}.ts`, join(base, "index.ts")].find((path) => /\.(?:ts|json|mjs|js)$/.test(path) && existsSync(path));
    return nextResolve(file ? pathToFileURL(file).href : specifier, context);
  },
});
