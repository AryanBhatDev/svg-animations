/**
 * Command-line parsing and icon spec resolution. Pure functions, no I/O.
 */

export const DEFAULT_ORIGIN = "https://quiver-svg.com";

const NAME_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export class UsageError extends Error {
  /** @param {string} message */
  constructor(message) {
    super(message);
    this.name = "UsageError";
  }
}

/**
 * @typedef {object} ParsedArgs
 * @property {string | null} command  "add" | "list" | null
 * @property {string[]} positionals
 * @property {{ dir: string | null, cwd: string | null, overwrite: boolean, yes: boolean,
 *   install: boolean, help: boolean, version: boolean }} options
 */

/**
 * @param {string[]} argv  process.argv.slice(2)
 * @returns {ParsedArgs}
 */
export function parseArgs(argv) {
  const options = {
    dir: null,
    cwd: null,
    overwrite: false,
    yes: false,
    install: true,
    help: false,
    version: false,
  };
  /** @type {string[]} */
  const positionals = [];
  let onlyPositionals = false;

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (onlyPositionals || !arg.startsWith("-") || arg === "-") {
      positionals.push(arg);
      continue;
    }
    if (arg === "--") {
      onlyPositionals = true;
      continue;
    }
    const eq = arg.indexOf("=");
    const flag = eq === -1 ? arg : arg.slice(0, eq);
    const inline = eq === -1 ? null : arg.slice(eq + 1);

    /** @param {string} name */
    const takeValue = (name) => {
      if (inline !== null) {
        if (inline === "") throw new UsageError(`${name} needs a value`);
        return inline;
      }
      const next = argv[i + 1];
      if (next === undefined || (next.startsWith("-") && next !== "-")) {
        throw new UsageError(`${name} needs a value`);
      }
      i++;
      return next;
    };
    /** @param {string} name */
    const noValue = (name) => {
      if (inline !== null) throw new UsageError(`${name} does not take a value`);
    };

    switch (flag) {
      case "--dir":
      case "-d":
        options.dir = takeValue(flag);
        break;
      case "--cwd":
      case "-c":
        options.cwd = takeValue(flag);
        break;
      case "--overwrite":
      case "-o":
        noValue(flag);
        options.overwrite = true;
        break;
      case "--yes":
      case "-y":
        noValue(flag);
        options.yes = true;
        break;
      case "--no-install":
        noValue(flag);
        options.install = false;
        break;
      case "--help":
      case "-h":
        noValue(flag);
        options.help = true;
        break;
      case "--version":
      case "-v":
        noValue(flag);
        options.version = true;
        break;
      default:
        throw new UsageError(`Unknown option: ${flag}`);
    }
  }

  const command = positionals.length > 0 ? positionals.shift() ?? null : null;
  if (command !== null && command !== "add" && command !== "list") {
    throw new UsageError(`Unknown command: ${command}`);
  }
  if (command === "list" && positionals.length > 0) {
    throw new UsageError(`"list" takes no arguments`);
  }
  return { command, positionals, options };
}

/**
 * @typedef {object} IconSpec
 * @property {string} name     kebab-case icon name
 * @property {string} origin   API origin, e.g. https://quiver-svg.com
 * @property {string} search   query string including "?", or ""
 * @property {string} input    the original argument
 */

/**
 * Turn one `add` argument (a name or an editor share link) into an IconSpec.
 * @param {string} input
 * @param {string} [defaultOrigin]
 * @returns {IconSpec}
 */
export function parseIconSpec(input, defaultOrigin = DEFAULT_ORIGIN) {
  const raw = input.trim();
  if (raw === "") throw new UsageError("Empty icon name");

  if (/^[a-z][a-z0-9+.-]*:\/\//i.test(raw)) {
    /** @type {URL} */
    let url;
    try {
      url = new URL(raw);
    } catch {
      throw new UsageError(`Not a valid URL: ${raw}`);
    }
    if (url.protocol !== "http:" && url.protocol !== "https:") {
      throw new UsageError(`Only http and https links are supported: ${raw}`);
    }
    const segments = url.pathname.split("/").filter(Boolean);
    let last = segments.at(-1) ?? "";
    try {
      last = decodeURIComponent(last);
    } catch {
      throw new UsageError(`Not a valid icon link: ${raw}`);
    }
    const name = last.replace(/\.(json|tsx)$/i, "");
    if (!NAME_RE.test(name)) {
      throw new UsageError(`Could not find an icon name in the link: ${raw}`);
    }
    return { name, origin: url.origin, search: url.search, input };
  }

  if (!NAME_RE.test(raw)) {
    throw new UsageError(
      `Invalid icon name "${raw}". Names are kebab-case, like arrow-right.`,
    );
  }
  return { name: raw, origin: normalizeOrigin(defaultOrigin), search: "", input };
}

/**
 * @param {string} value  QUIVER_URL or the default
 * @returns {string}
 */
export function normalizeOrigin(value) {
  /** @type {URL} */
  let url;
  try {
    url = new URL(value);
  } catch {
    throw new UsageError(`QUIVER_URL is not a valid URL: ${value}`);
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") {
    throw new UsageError(`QUIVER_URL must be http or https: ${value}`);
  }
  return url.origin;
}
