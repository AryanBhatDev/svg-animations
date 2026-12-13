/**
 * Client for the quiver-svg.com icon API.
 */

const TIMEOUT_MS = 30_000;
const FILE_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*\.(?:tsx|jsx|ts|js)$/;

/**
 * @typedef {object} IconFile
 * @property {string} name
 * @property {string} fileName
 * @property {string[]} dependencies  raw, unvalidated
 * @property {string} content
 */

/**
 * @param {string} url
 * @param {string} version
 * @returns {Promise<{ status: number, body: any }>}
 */
async function getJson(url, version) {
  /** @type {Response} */
  let res;
  try {
    res = await fetch(url, {
      headers: { accept: "application/json", "user-agent": `quiver-svg/${version}` },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch (error) {
    const cause = /** @type {any} */ (error)?.cause;
    const detail = cause?.code ?? cause?.message ?? /** @type {any} */ (error)?.message;
    throw new Error(`Could not reach ${new URL(url).origin}${detail ? ` (${detail})` : ""}`);
  }
  const text = await res.text();
  /** @type {any} */
  let body = null;
  try {
    body = JSON.parse(text);
  } catch {
    // leave body null; callers report the status
  }
  return { status: res.status, body };
}

/**
 * @param {{ name: string, origin: string, search: string }} spec
 * @param {string} version
 * @returns {Promise<IconFile>}
 */
export async function fetchIcon(spec, version) {
  const url = `${spec.origin}/api/v1/icons/${encodeURIComponent(spec.name)}${spec.search}`;
  const { status, body } = await getJson(url, version);
  if (status === 404) {
    throw new Error(
      typeof body?.error === "string" ? body.error : `No icon named "${spec.name}"`,
    );
  }
  if (status !== 200) {
    const why = typeof body?.error === "string" ? `: ${body.error}` : "";
    throw new Error(`Server answered ${status}${why}`);
  }
  if (!body || typeof body.content !== "string" || body.content.length === 0) {
    throw new Error("Server sent an unexpected response");
  }
  const fileName =
    typeof body.fileName === "string" && FILE_RE.test(body.fileName)
      ? body.fileName
      : `${spec.name}.tsx`;
  const dependencies = Array.isArray(body.dependencies) ? body.dependencies : [];
  return { name: spec.name, fileName, dependencies, content: body.content };
}

/**
 * @param {string} origin
 * @param {string} version
 * @returns {Promise<{ name: string, title: string }[]>}
 */
export async function fetchIconList(origin, version) {
  const { status, body } = await getJson(`${origin}/api/v1/icons`, version);
  if (status !== 200 || !Array.isArray(body?.icons)) {
    const why = typeof body?.error === "string" ? `: ${body.error}` : "";
    throw new Error(`Could not load the icon list (server answered ${status}${why})`);
  }
  return body.icons
    .filter((/** @type {any} */ i) => i && typeof i.name === "string")
    .map((/** @type {any} */ i) => ({
      name: i.name,
      title: typeof i.title === "string" ? i.title : i.name,
    }));
}
