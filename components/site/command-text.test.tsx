import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { CommandText } from "./command-text";

const command = `npx quiver-svg@latest add "https://quiver-svg.com/icons/bell?trigger=hover&loop=1"`;

describe("CommandText", () => {
  it("keeps the command's text exactly, so a copy of the frame matches it", () => {
    const { container } = render(<CommandText>{command}</CommandText>);
    expect(container.textContent).toBe(command);
  });

  it("never breaks a package name at its hyphen or @", () => {
    const { container } = render(<CommandText>{command}</CommandText>);
    const pkg = [...container.querySelectorAll("span")].find((s) => s.textContent === "quiver-svg@latest")!;
    expect(pkg.className).toContain("whitespace-nowrap");
    expect(pkg.querySelector("wbr")).toBeNull();
  });

  it("lets a share link break after each slash of its path, so it fits a phone", () => {
    const { container } = render(<CommandText>{command}</CommandText>);
    const url = [...container.querySelectorAll("span")].find((s) => s.textContent?.includes("://"))!;
    // A break opportunity after the host and after "icons/", none inside the scheme's slashes.
    const pieces = [...url.childNodes].map((n) => (n.nodeName === "WBR" ? "|" : n.textContent)).join("");
    expect(pieces).toBe(`"https://quiver-svg.com/|icons/|bell?trigger=hover&loop=1"`);
  });
});
