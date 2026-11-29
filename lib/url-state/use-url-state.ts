// The editor's URL binding, a client hook beside the URL state it reads and
// writes. Kept out of ./index.ts, which server components import too.
import { useEffect, useRef } from "react";
import type { AnimatedIconConfig } from "@/lib/config";
import { configFromSearchParams, configToSearchParams } from "./index";

/**
 * Hydrates from the URL once on mount (only when it carries params, so an
 * icon switch without params keeps the current settings), then mirrors every
 * config change into the URL with `replaceState`: no navigation, no history
 * entry per change.
 */
export function useUrlState(config: AnimatedIconConfig, hydrate: (config: AnimatedIconConfig) => void) {
  const hydrated = useRef(false);
  const hydrateRef = useRef(hydrate);
  useEffect(() => {
    hydrateRef.current = hydrate;
  });

  useEffect(() => {
    const { pathname, search, hash } = window.location;
    if (!hydrated.current) {
      hydrated.current = true;
      const params = new URLSearchParams(search);
      // The re-render with the hydrated config writes it back (normalised).
      if (params.size > 0) return hydrateRef.current(configFromSearchParams(params));
    }
    const query = configToSearchParams(config);
    const url = `${pathname}${query && `?${query}`}${hash}`;
    if (url !== `${pathname}${search}${hash}`) {
      window.history.replaceState(window.history.state, "", url);
    }
  }, [config]);
}
