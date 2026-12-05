// Family consistency of the checked-in art: icons drawn inside a full ring
// (alert-circle, info, clock, globe, ban…) share one ring, r 8.75 about the centre.
import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const names = readdirSync("icons")
  .filter((file) => file.endsWith(".svg"))
  .map((file) => file.slice(0, -4));

describe("icon families", () => {
  it("every framing ring is the shared r 8.75 ring", () => {
    const off = names.flatMap((name) =>
      [...readFileSync(`icons/${name}.svg`, "utf8").matchAll(/<circle cx="12" cy="12" r="([\d.]+)"/g)]
        .map((match) => Number(match[1]))
        .filter((r) => r >= 8 && r !== 8.75)
        .map((r) => `${name} r${r}`),
    );
    expect(off).toEqual([]);
  });
});
