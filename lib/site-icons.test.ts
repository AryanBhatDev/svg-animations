import { describe, expect, it } from "vitest";
import { getIcon } from "@/lib/catalog";
import { SITE_ICON_NODES, type SiteIconName } from "./site-icons";

describe("site icons", () => {
  it.each(Object.keys(SITE_ICON_NODES) as SiteIconName[])("%s is the Lucide icon's exact shapes", (name) => {
    expect(SITE_ICON_NODES[name]).toEqual(getIcon(name)?.nodes);
  });
});
