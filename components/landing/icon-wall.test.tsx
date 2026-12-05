import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { getIcon } from "@/lib/catalog";
import { IconWall, type WallIcon } from "./icon-wall";

const prefetch = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ prefetch }) }));

const bell = getIcon("bell")!;
const tile = (name: string, title: string): WallIcon => ({ ...bell, name, title });

describe("IconWall", () => {
  it("names a tile with no motion line by its title, as its own sentence", () => {
    render(<IconWall icons={[tile("not-in-catalog", "Bell")]}>Wall</IconWall>);
    expect(screen.getByRole("link", { name: "not-in-catalog: Bell. Open in the editor" })).toBeTruthy();
  });

  it("prefetches a tile's editor page when the pointer or focus reaches it", () => {
    render(<IconWall icons={[tile("bell", "Bell")]}>Wall</IconWall>);
    const link = screen.getByRole("link", { name: /^bell:/ });
    fireEvent.pointerEnter(link);
    expect(prefetch).toHaveBeenCalledWith("/icons/bell");
    prefetch.mockClear();
    fireEvent.focus(link);
    expect(prefetch).toHaveBeenCalledWith("/icons/bell");
  });
});
