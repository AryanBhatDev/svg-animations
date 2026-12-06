import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { CommandText } from "./command-text";

const command =
  "npx shadcn@latest add @quiver-svg/bell --registry @quiver-svg=https://quiver-svg.com/r/{name}.json";

describe("CommandText", () => {
  it("keeps the command's text exactly, so a copy of the frame matches it", () => {
    const { container } = render(<CommandText>{command}</CommandText>);
    expect(container.textContent).toBe(command);
  });

  it("never breaks a package name at its hyphen or slash", () => {
    const { container } = render(<CommandText>{command}</CommandText>);
    const pkg = [...container.querySelectorAll("span")].find((s) => s.textContent === "@quiver-svg/bell")!;
    expect(pkg.className).toContain("whitespace-nowrap");
    expect(pkg.querySelector("wbr")).toBeNull();
  });

  it("lets a URL break after its = and after each slash of its path, so it fits a phone", () => {
    const { container } = render(<CommandText>{command}</CommandText>);
    const url = [...container.querySelectorAll("span")].find((s) => s.textContent?.includes("://"))!;
    // A break opportunity after "=", after the host and after "r/".
    const pieces = [...url.childNodes].map((n) => (n.nodeName === "WBR" ? "|" : n.textContent)).join("");
    expect(pieces).toBe("@quiver-svg=|https://quiver-svg.com/|r/|{name}.json");
  });
});
