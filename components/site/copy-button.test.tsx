import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { CopyButton } from "./copy-button";

function mockClipboard(writeText: (text: string) => Promise<void>) {
  Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true });
}

afterEach(() => {
  vi.useRealTimers();
});

describe("CopyButton", () => {
  it("copies the text and says so", async () => {
    const writeText = vi.fn(() => Promise.resolve());
    mockClipboard(writeText);
    render(<CopyButton text="npx shadcn add bell" label="install command" />);
    await act(async () => fireEvent.click(screen.getByRole("button")));
    expect(writeText).toHaveBeenCalledWith("npx shadcn add bell");
    expect(screen.getByRole("button").textContent).toContain("Copied");
  });

  it("says the copy failed when the clipboard refuses, then returns to Copy", async () => {
    vi.useFakeTimers();
    mockClipboard(() => Promise.reject(new Error("denied")));
    render(<CopyButton text="npx shadcn add bell" label="install command" />);
    await act(async () => fireEvent.click(screen.getByRole("button")));
    expect(screen.getByRole("button").textContent).toContain("Copy failed");
    expect(screen.getByRole("button").textContent).not.toContain("Copied");
    await act(async () => vi.advanceTimersByTime(2000));
    expect(screen.getByRole("button").textContent).toMatch(/^Copy install command/);
  });
});
