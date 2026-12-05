import { renderHook } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { useCurrentIcon } from "./sidebar";

let pathname = "/icons";
vi.mock("next/navigation", () => ({ usePathname: () => pathname, useRouter: () => ({ prefetch: () => {} }) }));

describe("useCurrentIcon", () => {
  it("reads the open icon's name from /icons/<name>, decoded", () => {
    pathname = "/icons/arrow%2Dright";
    expect(renderHook(() => useCurrentIcon()).result.current).toBe("arrow-right");
  });

  it("is empty when no icon is open", () => {
    pathname = "/icons";
    expect(renderHook(() => useCurrentIcon()).result.current).toBe("");
  });
});
