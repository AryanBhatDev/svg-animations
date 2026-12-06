// @vitest-environment jsdom
import { fireEvent, render, screen } from "@testing-library/react";
import { useRef, useState } from "react";
import { describe, expect, it } from "vitest";
import { useRovingFocus } from "./use-roving-focus";

/** A virtual list of 100 items that draws five at a time, with test controls. */
function List() {
  const scope = useRef<HTMLUListElement>(null);
  const [start, setStart] = useState(0);
  const focusIndex = useRovingFocus(scope);
  const items = Array.from({ length: 5 }, (_, i) => start + i);
  return (
    <>
      <button type="button" onClick={() => focusIndex(1)}>Focus 1</button>
      <button type="button" onClick={() => focusIndex(3)}>Focus 3</button>
      <button type="button" onClick={() => focusIndex(42)}>Focus 42</button>
      <button type="button" onClick={() => setStart(40)}>Scroll to 40</button>
      <ul ref={scope}>
        {items.map((i) => (
          <li key={i}>
            <a href={`#${i}`} data-index={i}>
              Item {i}
            </a>
          </li>
        ))}
      </ul>
    </>
  );
}

const press = (label: string) => fireEvent.click(screen.getByText(label));

describe("useRovingFocus", () => {
  it("focuses a drawn item at once", () => {
    render(<List />);
    press("Focus 3");
    expect(document.activeElement).toBe(screen.getByText("Item 3"));
  });

  it("focuses an item outside the window once the window draws it", () => {
    render(<List />);
    press("Focus 42");
    expect(document.activeElement).toBe(document.body);
    press("Scroll to 40");
    expect(document.activeElement).toBe(screen.getByText("Item 42"));
  });

  it("forgets a deferred item once a drawn one is focused instead", () => {
    render(<List />);
    press("Focus 42");
    press("Focus 1");
    press("Scroll to 40");
    expect(document.activeElement).not.toBe(screen.getByText("Item 42"));
  });
});
