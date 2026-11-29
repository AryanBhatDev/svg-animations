// @vitest-environment-options {"url": "https://preview.quiver.test/icons/bell"}
import { renderHook } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { useSiteUrl } from "@/lib/registry/use-site-url";

describe("site URL for install commands", () => {
  it("falls back to the page's origin in the browser when NEXT_PUBLIC_SITE_URL is unset", () => {
    expect(process.env.NEXT_PUBLIC_SITE_URL).toBeUndefined();
    const { result } = renderHook(() => useSiteUrl());
    expect(result.current).toBe("https://preview.quiver.test");
  });

  it("renders the build-time fallback on the server, so hydration matches", () => {
    function Probe() {
      return <span>{useSiteUrl()}</span>;
    }
    expect(renderToString(<Probe />)).toContain("http://localhost:3000");
  });
});
