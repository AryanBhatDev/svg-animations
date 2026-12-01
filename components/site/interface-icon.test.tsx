import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { InterfaceIcon } from "./interface-icon";

describe("InterfaceIcon", () => {
  it("draws the named icon as a decorative inline SVG in the library style", () => {
    const { container } = render(<InterfaceIcon name="search" className="size-4" />);
    const svg = container.querySelector("svg")!;
    expect(svg.getAttribute("aria-hidden")).toBe("true");
    expect(svg.getAttribute("viewBox")).toBe("0 0 24 24");
    expect(svg.getAttribute("stroke")).toBe("currentColor");
    expect(svg.getAttribute("stroke-width")).toBe("1.5");
    expect(svg.getAttribute("stroke-linecap")).toBe("round");
    expect(svg.getAttribute("stroke-linejoin")).toBe("round");
    expect(svg.getAttribute("class")).toBe("size-4");
    expect(svg.querySelector("circle")).not.toBeNull();
    expect(svg.querySelectorAll("path")).toHaveLength(1);
  });

  it("defaults to 24 px and takes a size", () => {
    const { container, rerender } = render(<InterfaceIcon name="x" />);
    expect(container.querySelector("svg")!.getAttribute("width")).toBe("24");
    rerender(<InterfaceIcon name="x" size={14} />);
    expect(container.querySelector("svg")!.getAttribute("width")).toBe("14");
  });
});
