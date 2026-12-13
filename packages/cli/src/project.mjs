/**
 * Project inspection: root, output directory, existing dependencies.
 */
import { existsSync, readFileSync, statSync } from "node:fs";
import path from "node:path";

/**
 * Walk up from `start` to the nearest directory holding a package.json.
 * @param {string} start
 * @returns {string | null}
 */
export function findProjectRoot(start) {
  let dir = path.resolve(start);
  for (;;) {
    if (existsSync(path.join(dir, "package.json"))) return dir;
    const parent = path.dirname(dir);
    if (parent === dir) return null;
    dir = parent;
  }
}

/**
 * @param {string} p
 * @returns {boolean}
 */
function isDirectory(p) {
  try {
    return statSync(p).isDirectory();
  } catch {
    return false;
  }
}

/**
 * Where icons go: --dir (relative to cwd) when given, otherwise
 * `<root>/src/components/icons` when the project has src/, else
 * `<root>/components/icons`.
 * @param {{ cwd: string, root: string | null, dir: string | null }} input
 * @returns {string}
 */
export function resolveIconDir({ cwd, root, dir }) {
  if (dir) return path.resolve(cwd, dir);
  const base = root ?? path.resolve(cwd);
  return isDirectory(path.join(base, "src"))
    ? path.join(base, "src", "components", "icons")
    : path.join(base, "components", "icons");
}

/**
 * Names in dependencies, devDependencies and peerDependencies.
 * @param {string | null} root
 * @returns {Set<string>}
 */
export function readInstalledDeps(root) {
  /** @type {Set<string>} */
  const names = new Set();
  if (!root) return names;
  /** @type {any} */
  let pkg;
  try {
    pkg = JSON.parse(readFileSync(path.join(root, "package.json"), "utf8"));
  } catch {
    return names;
  }
  for (const field of ["dependencies", "devDependencies", "peerDependencies"]) {
    const deps = pkg?.[field];
    if (deps && typeof deps === "object") {
      for (const name of Object.keys(deps)) names.add(name);
    }
  }
  return names;
}
