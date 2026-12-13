import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { after, before, describe, test } from "node:test";
import { run } from "../src/cli.mjs";

const ICONS = {
  "arrow-right": { title: "Arrow right", dependencies: ["motion"] },
  bell: { title: "Bell", dependencies: ["motion", "clsx"] },
};

/** @type {{ url: string }[]} */
const requests = [];
const server = createServer((req, res) => {
  requests.push({ url: req.url ?? "" });
  const url = new URL(req.url ?? "/", "http://x");
  const send = (/** @type {number} */ status, /** @type {any} */ body) => {
    res.writeHead(status, { "content-type": "application/json" });
    res.end(JSON.stringify(body));
  };
  if (url.pathname === "/api/v1/icons") {
    return send(200, {
      icons: Object.entries(ICONS).map(([name, i]) => ({ name, title: i.title })),
    });
  }
  const m = url.pathname.match(/^\/api\/v1\/icons\/([^/]+)$/);
  const icon = m && ICONS[/** @type {keyof typeof ICONS} */ (m[1])];
  if (!m || !icon) return send(404, { error: `Icon "${m?.[1]}" not found` });
  const name = m[1];
  const componentName = name.replace(/(^|-)(\w)/g, (_, __, c) => c.toUpperCase()) + "Icon";
  send(200, {
    name,
    componentName,
    fileName: `${name}.tsx`,
    dependencies: icon.dependencies,
    content: `// ${name} ${url.search}\nexport function ${componentName}() { return null; }\n`,
  });
});

let origin = "";
const tmp = mkdtempSync(path.join(tmpdir(), "quiver-e2e-"));
before(async () => {
  await new Promise((resolve) => server.listen(0, "127.0.0.1", () => resolve(undefined)));
  const addr = /** @type {import("node:net").AddressInfo} */ (server.address());
  origin = `http://127.0.0.1:${addr.port}`;
});
after(() => {
  server.close();
  rmSync(tmp, { recursive: true, force: true });
});

/** @param {string} name @param {object} pkg */
function makeProject(name, pkg = {}, withSrc = true) {
  const dir = path.join(tmp, name);
  mkdirSync(withSrc ? path.join(dir, "src") : dir, { recursive: true });
  writeFileSync(path.join(dir, "package.json"), JSON.stringify(pkg));
  return dir;
}

/**
 * @param {string[]} argv
 * @param {string} cwd
 */
async function cli(argv, cwd) {
  let out = "";
  let err = "";
  /** @type {{ command: string, args: string[] }[]} */
  const installs = [];
  const code = await run(argv, {
    cwd,
    env: { QUIVER_URL: origin },
    out: (s) => (out += s),
    err: (s) => (err += s),
    install: async (cmd) => {
      installs.push(cmd);
      return 0;
    },
  });
  return { code, out, err, installs };
}

describe("add (end to end against a mock server)", () => {
  test("writes icons into src/components/icons and installs missing deps", async () => {
    const dir = makeProject("write", { dependencies: { clsx: "2" } });
    const r = await cli(["add", "arrow-right", "bell"], dir);
    assert.equal(r.code, 0, r.err);
    const file = path.join(dir, "src/components/icons/arrow-right.tsx");
    assert.match(readFileSync(file, "utf8"), /ArrowRightIcon/);
    assert.ok(existsSync(path.join(dir, "src/components/icons/bell.tsx")));
    assert.deepEqual(r.installs, [{ command: "npm", args: ["install", "motion"] }]);
  });

  test("components/icons without src/, and pnpm from lockfile", async () => {
    const dir = makeProject("nosrc", {}, false);
    writeFileSync(path.join(dir, "pnpm-lock.yaml"), "");
    const r = await cli(["add", "bell"], dir);
    assert.equal(r.code, 0, r.err);
    assert.ok(existsSync(path.join(dir, "components/icons/bell.tsx")));
    assert.deepEqual(r.installs, [{ command: "pnpm", args: ["add", "motion", "clsx"] }]);
  });

  test("skips existing files unless --overwrite", async () => {
    const dir = makeProject("skip", { dependencies: { motion: "12" } });
    const file = path.join(dir, "src/components/icons/bell.tsx");
    mkdirSync(path.dirname(file), { recursive: true });
    writeFileSync(file, "mine");

    const skipped = await cli(["add", "bell", "--no-install"], dir);
    assert.equal(skipped.code, 0);
    assert.match(skipped.out, /exists, skipped/);
    assert.equal(readFileSync(file, "utf8"), "mine");

    const replaced = await cli(["add", "bell", "-o", "--no-install"], dir);
    assert.equal(replaced.code, 0);
    assert.match(readFileSync(file, "utf8"), /BellIcon/);
  });

  test("404 reports but other icons still write; exit 1", async () => {
    const dir = makeProject("404", { dependencies: { motion: "12" } });
    const r = await cli(["add", "nope", "arrow-right"], dir);
    assert.equal(r.code, 1);
    assert.match(r.err, /nope: Icon "nope" not found/);
    assert.ok(existsSync(path.join(dir, "src/components/icons/arrow-right.tsx")));
    assert.deepEqual(r.installs, []);
  });

  test("--no-install prints only the missing dependencies", async () => {
    const dir = makeProject("noinstall", { devDependencies: { motion: "12" } });
    const r = await cli(["add", "bell", "arrow-right", "--no-install"], dir);
    assert.equal(r.code, 0, r.err);
    assert.match(r.out, /npm install clsx\n/);
    assert.deepEqual(r.installs, []);
  });

  test("share link forwards the query and uses its origin; --dir and --cwd", async () => {
    const dir = makeProject("link", { dependencies: { motion: "12", clsx: "2" } });
    requests.length = 0;
    const link = `${origin}/icons/arrow-right?speed=1.4&ease=out`;
    const r = await cli(["add", link, "--cwd", dir, "--dir", "ui/icons"], tmp);
    assert.equal(r.code, 0, r.err);
    assert.deepEqual(requests.map((q) => q.url), ["/api/v1/icons/arrow-right?speed=1.4&ease=out"]);
    const content = readFileSync(path.join(dir, "ui/icons/arrow-right.tsx"), "utf8");
    assert.match(content, /\?speed=1\.4&ease=out/);
  });

  test("invalid name fails before any request", async () => {
    const dir = makeProject("invalid");
    requests.length = 0;
    const r = await cli(["add", "bell", "Not_Valid"], dir);
    assert.equal(r.code, 1);
    assert.match(r.err, /Invalid icon name/);
    assert.equal(requests.length, 0);
  });

  test("unreachable server is a clear error", async () => {
    const dir = makeProject("down");
    const r = await run(["add", "bell"], {
      cwd: dir,
      env: { QUIVER_URL: "http://127.0.0.1:9" },
      out: () => {},
      err: (s) => assert.match(s, /Could not reach|problem/),
      install: async () => 0,
    });
    assert.equal(r, 1);
  });
});

describe("list, help and version via the real binary", () => {
  const bin = fileURLToPath(new URL("../bin/quiver-svg.mjs", import.meta.url));
  /** @param {string[]} args */
  const exec = (args) =>
    new Promise((resolve) => {
      // spawnSync would block the event loop that serves the mock server
      import("node:child_process").then(({ execFile }) => {
        execFile(process.execPath, [bin, ...args], { env: { ...process.env, QUIVER_URL: origin } }, (error, stdout, stderr) =>
          resolve({ code: error ? error.code : 0, stdout, stderr }),
        );
      });
    });

  test("list prints names and titles", async () => {
    const r = /** @type {any} */ (await exec(["list"]));
    assert.equal(r.code, 0, r.stderr);
    assert.match(r.stdout, /arrow-right\s+Arrow right/);
    assert.match(r.stdout, /2 icons/);
  });

  test("--version and --help", () => {
    const v = spawnSync(process.execPath, [bin, "--version"], { encoding: "utf8" });
    assert.equal(v.status, 0);
    assert.equal(v.stdout.trim(), JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8")).version);
    const h = spawnSync(process.execPath, [bin, "--help"], { encoding: "utf8" });
    assert.equal(h.status, 0);
    assert.match(h.stdout, /add <icon\.\.\.>/);
  });

  test("unknown command exits 1", () => {
    const r = spawnSync(process.execPath, [bin, "frobnicate"], { encoding: "utf8" });
    assert.equal(r.status, 1);
    assert.match(r.stderr, /Unknown command/);
  });
});
