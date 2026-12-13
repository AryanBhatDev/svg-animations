/**
 * Entry point: `quiver-svg add <icon...>` and `quiver-svg list`.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { DEFAULT_ORIGIN, UsageError, normalizeOrigin, parseArgs, parseIconSpec } from "./args.mjs";
import { fetchIcon, fetchIconList } from "./api.mjs";
import { findProjectRoot, readInstalledDeps, resolveIconDir } from "./project.mjs";
import {
  dependencyName,
  detectPackageManager,
  installCommand,
  isValidDependency,
  runInstall,
} from "./pm.mjs";

const VERSION = JSON.parse(
  readFileSync(fileURLToPath(new URL("../package.json", import.meta.url)), "utf8"),
).version;

export const HELP = `quiver-svg ${VERSION}
Add Quiver animated icons to your project as editable source files.

Usage
  npx quiver-svg@latest add <icon...> [options]
  npx quiver-svg@latest list

Each <icon> is a name (arrow-right) or an editor share link
("https://quiver-svg.com/icons/arrow-right?speed=1.4").

Options
  -d, --dir <path>    Write icons here (default: src/components/icons if the
                      project has src/, else components/icons)
  -c, --cwd <path>    Run as if started in <path> (default: current directory)
  -o, --overwrite     Replace icon files that already exist
  -y, --yes           Never ask questions (the CLI does not prompt today)
      --no-install    Print the install command instead of running it
  -h, --help          Show this help
  -v, --version       Show the version

Environment
  QUIVER_URL          API origin for icon names (default ${DEFAULT_ORIGIN})

Docs: https://quiver-svg.com/docs
`;

/**
 * @typedef {object} Io
 * @property {(s: string) => void} out
 * @property {(s: string) => void} err
 * @property {Record<string, string | undefined>} env
 * @property {string} cwd
 * @property {(cmd: { command: string, args: string[] }, cwd: string) => Promise<number>} install
 */

/** @returns {Io} */
function defaultIo() {
  return {
    out: (s) => process.stdout.write(s),
    err: (s) => process.stderr.write(s),
    env: process.env,
    cwd: process.cwd(),
    install: runInstall,
  };
}

/**
 * @param {string[]} argv
 * @param {Partial<Io>} [overrides]
 * @returns {Promise<number>} exit code
 */
export async function run(argv, overrides = {}) {
  const io = { ...defaultIo(), ...overrides };
  try {
    const parsed = parseArgs(argv);
    if (parsed.options.version) {
      io.out(`${VERSION}\n`);
      return 0;
    }
    if (parsed.options.help || parsed.command === null) {
      io.out(HELP);
      return parsed.options.help ? 0 : 1;
    }
    const origin = normalizeOrigin(io.env.QUIVER_URL || DEFAULT_ORIGIN);
    if (parsed.command === "list") return await list(origin, io);
    return await add(parsed, origin, io);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    io.err(`Error: ${message}\n`);
    if (error instanceof UsageError) io.err(`Run "quiver-svg --help" for usage.\n`);
    return 1;
  }
}

/**
 * @param {string} origin
 * @param {Io} io
 */
async function list(origin, io) {
  const icons = await fetchIconList(origin, VERSION);
  if (icons.length === 0) {
    io.out("No icons available.\n");
    return 0;
  }
  const width = Math.max(...icons.map((i) => i.name.length));
  for (const icon of icons) io.out(`${icon.name.padEnd(width)}  ${icon.title}\n`);
  io.out(`\n${icons.length} icons. Add one with: npx quiver-svg@latest add <name>\n`);
  return 0;
}

/**
 * @param {import("./args.mjs").ParsedArgs} parsed
 * @param {string} origin
 * @param {Io} io
 */
async function add(parsed, origin, io) {
  const { options } = parsed;
  if (parsed.positionals.length === 0) {
    throw new UsageError("Name at least one icon, e.g. quiver-svg add arrow-right");
  }

  // Parse every argument before touching the network, so typos fail fast.
  const specs = parsed.positionals.map((arg) => parseIconSpec(arg, origin));
  /** @type {Map<string, typeof specs[number]>} */
  const unique = new Map();
  for (const spec of specs) {
    if (unique.has(spec.name)) io.err(`Warning: ${spec.name} given twice; using the first.\n`);
    else unique.set(spec.name, spec);
  }

  const cwd = path.resolve(io.cwd, options.cwd ?? ".");
  if (!existsSync(cwd)) throw new Error(`--cwd does not exist: ${cwd}`);
  const root = findProjectRoot(cwd);
  if (!root) {
    io.err(`Warning: no package.json found above ${cwd}; dependencies will not be installed.\n`);
  }
  const dir = resolveIconDir({ cwd, root, dir: options.dir });

  const results = await Promise.allSettled(
    [...unique.values()].map((spec) => fetchIcon(spec, VERSION)),
  );

  let failed = 0;
  /** @type {Set<string>} */
  const wanted = new Set();
  /** @type {string[]} */
  const wantedOrder = [];
  const display = (/** @type {string} */ p) => path.relative(cwd, p) || p;

  for (const [index, spec] of [...unique.values()].entries()) {
    const result = results[index];
    if (result.status === "rejected") {
      failed++;
      const reason = result.reason instanceof Error ? result.reason.message : String(result.reason);
      io.err(`✗ ${spec.name}: ${reason}\n`);
      continue;
    }
    const icon = result.value;
    const target = path.join(dir, icon.fileName);
    if (existsSync(target) && !options.overwrite) {
      io.out(`- ${display(target)} exists, skipped (use --overwrite to replace)\n`);
    } else {
      try {
        mkdirSync(dir, { recursive: true });
        writeFileSync(target, icon.content.endsWith("\n") ? icon.content : `${icon.content}\n`);
        io.out(`✓ ${display(target)}\n`);
      } catch (error) {
        failed++;
        io.err(`✗ ${spec.name}: could not write ${target} (${/** @type {any} */ (error)?.code ?? error})\n`);
        continue;
      }
    }
    for (const dep of icon.dependencies) {
      if (!isValidDependency(dep)) {
        io.err(`Warning: ignoring invalid dependency from server: ${JSON.stringify(dep)}\n`);
        continue;
      }
      if (!wanted.has(dep)) {
        wanted.add(dep);
        wantedOrder.push(dep);
      }
    }
  }

  const installed = readInstalledDeps(root);
  const missing = wantedOrder.filter((dep) => !installed.has(dependencyName(dep)));

  if (missing.length > 0) {
    const pm = detectPackageManager(root, io.env.npm_config_user_agent);
    const cmd = installCommand(pm, missing);
    const printable = [cmd.command, ...cmd.args].join(" ");
    if (!options.install || !root) {
      io.out(`\nInstall the dependencies with:\n  ${printable}\n`);
    } else {
      io.out(`\nInstalling ${missing.join(", ")} with ${pm}...\n`);
      const code = await io.install(cmd, root);
      if (code !== 0) {
        io.err(`Error: "${printable}" failed (exit ${code}). Run it yourself to finish.\n`);
        failed++;
      }
    }
  }

  if (failed > 0) {
    io.err(`\n${failed} problem${failed === 1 ? "" : "s"}; see above.\n`);
    return 1;
  }
  return 0;
}
