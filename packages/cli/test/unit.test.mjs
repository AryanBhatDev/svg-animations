import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { after, describe, test } from "node:test";
import { UsageError, parseArgs, parseIconSpec } from "../src/args.mjs";
import { findProjectRoot, readInstalledDeps, resolveIconDir } from "../src/project.mjs";
import {
  dependencyName,
  detectPackageManager,
  installCommand,
  isValidDependency,
} from "../src/pm.mjs";

const tmp = mkdtempSync(path.join(tmpdir(), "quiver-unit-"));
after(() => rmSync(tmp, { recursive: true, force: true }));

/** @param {string} name */
function project(name, files = {}) {
  const dir = path.join(tmp, name);
  mkdirSync(dir, { recursive: true });
  for (const [file, content] of Object.entries(files)) {
    const full = path.join(dir, file);
    mkdirSync(path.dirname(full), { recursive: true });
    writeFileSync(full, content);
  }
  return dir;
}

describe("parseArgs", () => {
  test("add with names and flags", () => {
    const r = parseArgs(["add", "arrow-right", "bell", "-o", "--dir", "icons", "--no-install", "-y"]);
    assert.equal(r.command, "add");
    assert.deepEqual(r.positionals, ["arrow-right", "bell"]);
    assert.equal(r.options.overwrite, true);
    assert.equal(r.options.yes, true);
    assert.equal(r.options.install, false);
    assert.equal(r.options.dir, "icons");
  });
  test("--flag=value form and --cwd", () => {
    const r = parseArgs(["add", "--dir=a/b", "--cwd=/x", "bell"]);
    assert.equal(r.options.dir, "a/b");
    assert.equal(r.options.cwd, "/x");
  });
  test("list, help, version, no command", () => {
    assert.equal(parseArgs(["list"]).command, "list");
    assert.equal(parseArgs(["--help"]).options.help, true);
    assert.equal(parseArgs(["-v"]).options.version, true);
    assert.equal(parseArgs([]).command, null);
  });
  test("bad input", () => {
    assert.throws(() => parseArgs(["remove", "x"]), UsageError);
    assert.throws(() => parseArgs(["add", "--bogus"]), /Unknown option/);
    assert.throws(() => parseArgs(["add", "--dir"]), /needs a value/);
    assert.throws(() => parseArgs(["add", "--dir", "--overwrite"]), /needs a value/);
    assert.throws(() => parseArgs(["add", "--overwrite=yes"]), /does not take a value/);
    assert.throws(() => parseArgs(["list", "x"]), UsageError);
  });
});

describe("parseIconSpec", () => {
  test("plain name uses the default origin", () => {
    assert.deepEqual(parseIconSpec("arrow-right", "http://localhost:3000/"), {
      name: "arrow-right",
      origin: "http://localhost:3000",
      search: "",
      input: "arrow-right",
    });
  });
  test("share link: origin, name and query", () => {
    const s = parseIconSpec("https://quiver-svg.com/icons/arrow-right?speed=1.4&loop=1");
    assert.equal(s.name, "arrow-right");
    assert.equal(s.origin, "https://quiver-svg.com");
    assert.equal(s.search, "?speed=1.4&loop=1");
  });
  test("share link strips .json/.tsx and trailing slash", () => {
    assert.equal(parseIconSpec("http://localhost:3000/r/bell.json").name, "bell");
    assert.equal(parseIconSpec("http://localhost:3000/r/bell.tsx").name, "bell");
    assert.equal(parseIconSpec("https://quiver-svg.com/icons/bell/").name, "bell");
  });
  test("rejects bad names and links", () => {
    for (const bad of ["ArrowRight", "arrow_right", "-x", "a--b", "../etc", "", "a b"]) {
      assert.throws(() => parseIconSpec(bad), UsageError, bad);
    }
    assert.throws(() => parseIconSpec("ftp://quiver-svg.com/icons/bell"), /http and https/);
    assert.throws(() => parseIconSpec("file:///icons/bell"), /http and https/);
    assert.throws(() => parseIconSpec("https://quiver-svg.com/"), /icon name/);
    assert.throws(() => parseIconSpec("https://quiver-svg.com/icons/Bell"), /icon name/);
  });
});

describe("project detection", () => {
  test("finds the nearest package.json walking up", () => {
    const root = project("walk", { "package.json": "{}", "a/b/.keep": "" });
    assert.equal(findProjectRoot(path.join(root, "a", "b")), root);
  });
  test("src/ present -> src/components/icons", () => {
    const root = project("with-src", { "package.json": "{}", "src/index.ts": "" });
    assert.equal(
      resolveIconDir({ cwd: root, root, dir: null }),
      path.join(root, "src", "components", "icons"),
    );
  });
  test("no src/ -> components/icons", () => {
    const root = project("no-src", { "package.json": "{}" });
    assert.equal(
      resolveIconDir({ cwd: root, root, dir: null }),
      path.join(root, "components", "icons"),
    );
  });
  test("--dir resolves against cwd", () => {
    const root = project("dir-flag", { "package.json": "{}", "src/x": "" });
    assert.equal(resolveIconDir({ cwd: root, root, dir: "ui/icons" }), path.join(root, "ui", "icons"));
  });
  test("reads deps, devDeps and peerDeps", () => {
    const root = project("deps", {
      "package.json": JSON.stringify({
        dependencies: { react: "19" },
        devDependencies: { motion: "12" },
        peerDependencies: { "react-dom": "19" },
      }),
    });
    assert.deepEqual([...readInstalledDeps(root)].sort(), ["motion", "react", "react-dom"]);
    assert.equal(readInstalledDeps(null).size, 0);
  });
});

describe("package manager", () => {
  test("lockfiles", () => {
    assert.equal(detectPackageManager(project("pnpm", { "pnpm-lock.yaml": "" }), undefined), "pnpm");
    assert.equal(detectPackageManager(project("yarn", { "yarn.lock": "" }), undefined), "yarn");
    assert.equal(detectPackageManager(project("bun", { "bun.lock": "" }), undefined), "bun");
    assert.equal(detectPackageManager(project("bunb", { "bun.lockb": "" }), undefined), "bun");
    assert.equal(detectPackageManager(project("npm", { "package-lock.json": "" }), "pnpm/9"), "npm");
  });
  test("user agent when there is no lockfile, else npm", () => {
    const bare = project("bare", {});
    assert.equal(detectPackageManager(bare, "pnpm/9.1.0 npm/? node/v20.0.0 darwin arm64"), "pnpm");
    assert.equal(detectPackageManager(bare, "yarn/1.22.0 npm/? node/v20"), "yarn");
    assert.equal(detectPackageManager(bare, "bun/1.1.0"), "bun");
    assert.equal(detectPackageManager(bare, undefined), "npm");
    assert.equal(detectPackageManager(null, "npm/10.0.0"), "npm");
  });
  test("install commands", () => {
    assert.deepEqual(installCommand("npm", ["motion"]), { command: "npm", args: ["install", "motion"] });
    assert.deepEqual(installCommand("pnpm", ["a", "b"]), { command: "pnpm", args: ["add", "a", "b"] });
    assert.deepEqual(installCommand("yarn", ["a"]), { command: "yarn", args: ["add", "a"] });
    assert.deepEqual(installCommand("bun", ["a"]), { command: "bun", args: ["add", "a"] });
  });
  test("dependency validation and names", () => {
    for (const ok of ["motion", "@scope/pkg", "motion@^12.0.0", "@a/b@latest"]) {
      assert.ok(isValidDependency(ok), ok);
    }
    for (const bad of ["--save", "../x", "a b", "a;rm -rf", "x>y", "", 5, null, "Motion"]) {
      assert.ok(!isValidDependency(bad), String(bad));
    }
    assert.equal(dependencyName("motion@^12"), "motion");
    assert.equal(dependencyName("@a/b@1"), "@a/b");
    assert.equal(dependencyName("@a/b"), "@a/b");
  });
});
