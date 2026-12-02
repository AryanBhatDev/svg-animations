import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { normalizeIcon } from "./normalize";
import { validateArt } from "./source";

const bell = readFileSync(join(process.cwd(), "icons/bell.svg"), "utf8");

const wrap = (body: string, root = 'viewBox="0 0 24 24"') =>
  `<svg xmlns="http://www.w3.org/2000/svg" ${root}>${body}</svg>`;

/** The art's body (everything inside the root), one element per line, trimmed. */
const body = (svg: string) => svg.split("\n").slice(1, -2).map((line) => line.trim());

describe("normalizeIcon", () => {
  it("leaves bell exactly as it is", () => {
    expect(normalizeIcon(bell).svg).toBe(bell);
  });

  it("writes the root in the format and keeps data-part groups", () => {
    const { svg } = normalizeIcon(
      wrap('<g data-part="ring" id="g1" class="x"><circle cx="12" cy="12" r="6" fill="none" stroke="#000" /></g>'),
    );
    expect(svg).toBe(
      [
        '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">',
        '  <g data-part="ring">',
        '    <circle cx="12" cy="12" r="6" />',
        "  </g>",
        "</svg>",
        "",
      ].join("\n"),
    );
    expect(validateArt(svg)).toEqual([]);
  });

  it("strips editor cruft: xml declaration, comments, metadata, ids, namespaced attributes", () => {
    const { svg } = normalizeIcon(
      `<?xml version="1.0" encoding="UTF-8"?>\n<!-- Made in an editor -->\n<svg xmlns="http://www.w3.org/2000/svg" xmlns:inkscape="http://www.inkscape.org" viewBox="0 0 24 24" id="svg5" inkscape:version="1.3"><title>Icon</title><defs id="d"/><metadata>x</metadata><path id="p1" inkscape:label="arm" style="fill:none" d="M4 4L20 20" data-name="Arm" /></svg>`,
    );
    expect(body(svg)).toEqual(['<path d="M4 4L20 20" />']);
  });

  it("snaps coordinates to the 0.05 grid and writes paths compactly", () => {
    const { svg } = normalizeIcon(wrap('<path d="M 6.4999 10.5013 C 6.02 7.97 , 8.4 -0.6 12 3.333 Z" />'));
    expect(body(svg)).toEqual(['<path d="M6.5 10.5C6 7.95 8.4-.6 12 3.35Z" />']);
    expect(body(normalizeIcon(wrap('<line x1="3.01" y1="4.98" x2="20.004" y2="19.5" />')).svg)).toEqual([
      '<line x1="3" y1="5" x2="20" y2="19.5" />',
    ]);
  });

  it("keeps a space between a repeated command's whole number and the next's leading dot", () => {
    // "3 .25" must not become "3.25": that merges two numbers into one.
    const d = "M0 0c.5 1.5 1.25 2.5 2.25 3 .25-3 1.5-5.5 3.25-7.75";
    expect(body(normalizeIcon(wrap(`<path d="${d}" />`)).svg)).toEqual([`<path d="${d}" />`]);
  });

  it("bakes translate and scale transforms into the coordinates, through groups", () => {
    const { svg } = normalizeIcon(
      wrap(
        '<g transform="translate(2 1)"><g data-part="arm" transform="scale(2)"><path d="M1 1h3l1 1v2a1 1 0 0 0 1 1" /></g><circle cx="5" cy="5" r="2" transform="translate(1,1)" /></g>',
      ),
    );
    expect(body(svg)).toEqual([
      '<g data-part="arm">',
      '<path d="M4 3h6l2 2v4a2 2 0 0 0 2 2" />',
      "</g>",
      '<circle cx="8" cy="7" r="2" />',
    ]);
  });

  it("bakes a viewBox other than 0 0 24 24 (square) into the coordinates", () => {
    const { svg } = normalizeIcon(wrap('<rect x="8" y="8" width="32" height="32" rx="4" />', 'viewBox="0 0 48 48"'));
    expect(body(svg)).toEqual(['<rect x="4" y="4" width="16" height="16" rx="2" />']);
  });

  it("flips an arc's sweep when a mirror is baked", () => {
    const { svg } = normalizeIcon(wrap('<path d="M4 12a8 8 0 0 1 16 0" transform="matrix(-1 0 0 1 24 0)" />'));
    expect(body(svg)).toEqual(['<path d="M20 12a8 8 0 0 0-16 0" />']);
  });

  it("rejects what can't be baked or isn't art", () => {
    expect(() => normalizeIcon(wrap('<path d="M4 4h4" transform="rotate(45)" />'))).toThrow(/rotate/);
    expect(() => normalizeIcon(wrap('<circle cx="4" cy="4" r="1" transform="scale(2 1)" />'))).toThrow(/scale/);
    expect(() => normalizeIcon(wrap('<text x="1">A</text>'))).toThrow(/text/);
    expect(() => normalizeIcon(wrap('<g data-part="a"><g data-part="b"><path d="M4 4h4" /></g></g>'))).toThrow(
      /nested/,
    );
    expect(() => normalizeIcon(wrap("<path />", 'viewBox="0 0 24 12"'))).toThrow(/square/);
  });

  it("lists what it changed", () => {
    expect(normalizeIcon(bell).changes).toEqual([]);
    const { changes } = normalizeIcon(wrap('<path id="a" d="M4.01 4h4" />'));
    expect(changes.join("\n")).toMatch(/id/);
    expect(changes.join("\n")).toMatch(/snapped/);
  });
});
