"use client";
import { useSyncExternalStore } from "react";
import { CONFIGURED_SITE_URL, SITE_URL } from "@/lib/site-url";

const noSubscription = () => () => {};

/**
 * The origin for commands shown in client components: NEXT_PUBLIC_SITE_URL,
 * or, when it is unset, the page's own origin (so a preview deploy never
 * shows localhost). The server render uses SITE_URL and the browser swaps in
 * its origin after hydration.
 */
export function useSiteUrl(): string {
  return useSyncExternalStore(
    noSubscription,
    () => CONFIGURED_SITE_URL ?? window.location.origin,
    () => SITE_URL,
  );
}
