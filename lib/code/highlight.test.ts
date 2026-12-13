import { describe, expect, it } from "vitest";
import { highlight } from "@/lib/code";

/** What a reader sees (and selects) once the markup is rendered. */
function rendered(html: string) {
  const pre = document.createElement("pre");
  pre.innerHTML = html;
  return pre;
}

const component = `"use client";
import { forwardRef } from "react";

// Draws <path> & friends.
export const Bell = forwardRef(function Bell(props, ref) {
  return <svg width={24} className="a<b" />;
});
`;

describe("highlight", () => {
  it("renders exactly the source text, so what is shown is what is copied", () => {
    expect(rendered(highlight(component, "tsx")).textContent).toBe(component);
  });

  it("marks keywords and strings as syntax tokens", () => {
    const pre = rendered(highlight(`const a = "x";`, "tsx"));
    expect(pre.querySelector(".sh__token--keyword")?.textContent).toBe("const");
    expect(pre.querySelector(".sh__token--string")).not.toBeNull();
  });

  it("highlights shell commands, keeping a quoted URL whole", () => {
    const command = `npx quiver-svg@latest add "https://quiver.example/icons/bell?a=1&b=2"`;
    const pre = rendered(highlight(command, "shell"));
    expect(pre.textContent).toBe(command);
    expect(pre.querySelector(".sh__token--string")?.textContent).toBe(
      `"https://quiver.example/icons/bell?a=1&b=2"`,
    );
  });
});
