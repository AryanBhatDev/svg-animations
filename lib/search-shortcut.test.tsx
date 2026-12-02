// @vitest-environment jsdom
import { fireEvent, render, screen } from "@testing-library/react";
import { useRef } from "react";
import { describe, expect, it } from "vitest";
import { useSearchShortcut } from "./search-shortcut";

function Page() {
  const search = useRef<HTMLInputElement>(null);
  useSearchShortcut(search);
  return (
    <>
      <input aria-label="Search" ref={search} />
      <textarea aria-label="Notes" />
      <button type="button">Other</button>
    </>
  );
}

describe("useSearchShortcut", () => {
  it("focuses the search on /", () => {
    render(<Page />);
    screen.getByRole("button").focus();
    fireEvent.keyDown(screen.getByRole("button"), { key: "/" });
    expect(document.activeElement).toBe(screen.getByLabelText("Search"));
  });

  it("focuses the search on Cmd+K and Ctrl+K, even from another field", () => {
    render(<Page />);
    const notes = screen.getByLabelText("Notes");
    notes.focus();
    const meta = fireEvent.keyDown(notes, { key: "k", metaKey: true });
    expect(document.activeElement).toBe(screen.getByLabelText("Search"));
    expect(meta).toBe(false); // the browser's own Cmd+K is prevented
    notes.focus();
    fireEvent.keyDown(notes, { key: "K", ctrlKey: true });
    expect(document.activeElement).toBe(screen.getByLabelText("Search"));
  });

  it("leaves / alone while the visitor types in a field", () => {
    render(<Page />);
    const notes = screen.getByLabelText("Notes");
    notes.focus();
    expect(fireEvent.keyDown(notes, { key: "/" })).toBe(true);
    expect(document.activeElement).toBe(notes);
  });
});
