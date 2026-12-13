/**
 * Package manager detection and install command construction.
 */
import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import path from "node:path";

/** @typedef {"npm" | "pnpm" | "yarn" | "bun"} PackageManager */

const LOCKFILES = /** @type {const} */ ([
  ["pnpm-lock.yaml", "pnpm"],
  ["yarn.lock", "yarn"],
  ["bun.lock", "bun"],
  ["bun.lockb", "bun"],
  ["package-lock.json", "npm"],
  ["npm-shrinkwrap.json", "npm"],
]);

/**
 * A lockfile in the project root wins; otherwise the package manager that
 * launched us (npm_config_user_agent, e.g. "pnpm/9.0.0 npm/? node/v20"); else npm.
 * @param {string | null} root
 * @param {string | undefined} userAgent
 * @returns {PackageManager}
 */
export function detectPackageManager(root, userAgent) {
  if (root) {
    for (const [file, pm] of LOCKFILES) {
      if (existsSync(path.join(root, file))) return pm;
    }
  }
  const agent = (userAgent ?? "").split(" ")[0].split("/")[0];
  if (agent === "pnpm" || agent === "yarn" || agent === "bun") return agent;
  return "npm";
}

/**
 * @param {PackageManager} pm
 * @param {string[]} deps
 * @returns {{ command: string, args: string[] }}
 */
export function installCommand(pm, deps) {
  return pm === "npm"
    ? { command: "npm", args: ["install", ...deps] }
    : { command: pm, args: ["add", ...deps] };
}

// npm package name, optionally with a version or tag: motion, @scope/pkg, motion@^12
const DEP_RE = /^(?:@[a-z0-9][a-z0-9._~-]*\/)?[a-z0-9][a-z0-9._~-]*(?:@[a-zA-Z0-9.^~*+_-]+)?$/;

/**
 * Only accept plain package names from the server, never flags or paths.
 * @param {unknown} dep
 * @returns {dep is string}
 */
export function isValidDependency(dep) {
  return typeof dep === "string" && dep.length <= 214 && DEP_RE.test(dep);
}

/**
 * Strip a version suffix: "motion@^12" -> "motion", "@a/b@1" -> "@a/b".
 * @param {string} dep
 * @returns {string}
 */
export function dependencyName(dep) {
  const at = dep.indexOf("@", 1);
  return at === -1 ? dep : dep.slice(0, at);
}

/**
 * Run the install with an argument array. Dependencies are validated by
 * isValidDependency, so the Windows shell (needed for .cmd shims) only ever
 * sees safe characters.
 * @param {{ command: string, args: string[] }} cmd
 * @param {string} cwd
 * @returns {Promise<number>} exit code
 */
export function runInstall(cmd, cwd) {
  return new Promise((resolve) => {
    const child = spawn(cmd.command, cmd.args, {
      cwd,
      stdio: "inherit",
      shell: process.platform === "win32",
    });
    child.on("error", () => resolve(127));
    child.on("close", (code) => resolve(code ?? 1));
  });
}
