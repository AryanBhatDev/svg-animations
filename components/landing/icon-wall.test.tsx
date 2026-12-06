import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { getIcon } from "@/lib/catalog";
import { IconWall, type WallIcon } from "./icon-wall";

const prefetch = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ prefetch }) }));

const bell = getIcon("bell")!;
const tile = (name: string, line: string): WallIcon => ({ ...bell, name, line });

describe("IconWall", () => {
  it("names each tile by its icon and the motion line the server sent", () => {
    render(<IconWall icons={[tile("bell", "It rings.")]} />);
    expect(screen.getByRole("link", { name: "bell: It rings. Open in the editor" })).toBeTruthy();
  });

  it("shows every tile's name, so the grid reads without hovering", () => {
    render(<IconWall icons={[tile("bell", "It rings."), tile("mail", "It is sent.")]} />);
    expect(screen.getByText("mail")).toBeTruthy();
  });

  it("prefetches a tile's editor page when the pointer or focus reaches it", () => {
    render(<IconWall icons={[tile("bell", "It rings.")]} />);
    const link = screen.getByRole("link", { name: /^bell:/ });
    fireEvent.pointerEnter(link);
    expect(prefetch).toHaveBeenCalledWith("/icons/bell");
    prefetch.mockClear();
    fireEvent.focus(link);
    expect(prefetch).toHaveBeenCalledWith("/icons/bell");
  });
});
