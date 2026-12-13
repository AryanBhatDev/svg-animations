import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    // Untracked worktrees and skill scripts.
    ".claude/**",
    ".agents/**",
    // The taste skill's local state (Chrome profiles, shots) and its
    // vendored moment loader, served unchanged from public/.
    ".taste-skill/**",
    "public/assets/**",
    // The quiver-svg CLI is a standalone npm package with its own tests.
    "packages/**",
  ]),
]);

export default eslintConfig;
