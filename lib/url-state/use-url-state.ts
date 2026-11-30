// The editor's URL binding, a client hook beside the URL state it reads and
// writes. Kept out of ./index.ts, which server components import too.
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { AnimatedIconConfig } from "@/lib/config";
import { configFromSearchParams, configToSearchParams } from "./index";

/**
 * Hydrates from the URL once on mount (only when it carries params; without
 * them the editor starts from its own defaults), then mirrors every
 * config change into the URL with `replaceState`: no navigation, no history
 * entry per change.
 *
 * `hydrate` runs in a layout effect, so the state updates it makes are
 * rendered synchronously, like a click's, before the browser paints: the
 * shared config appears in one render without the caller reaching for
 * flushSync (which React rejects inside an effect).
 */
export function useUrlState(
  config: AnimatedIconConfig,
  hydrate: (config: AnimatedIconConfig) => void,
  /** The icon's Custom default, which a link without Normal's params tunes. */
  customDefault?: AnimatedIconConfig,
) {
  // The config rendered before hydration, which must not overwrite the link.
  const [mountConfig] = useState(config);
  const hydrated = useRef(false);

  useLayoutEffect(() => {
    if (hydrated.current) return;
    const params = new URLSearchParams(window.location.search);
    if (params.size === 0) return;
    hydrated.current = true;
    hydrate(configFromSearchParams(params, customDefault));
    // Mount only: a later `hydrate` is a new closure of the same loader.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (hydrated.current && config === mountConfig) return;
    // The render with the hydrated config writes it back (normalised).
    const { pathname, search, hash } = window.location;
    const query = configToSearchParams(config);
    const url = `${pathname}${query && `?${query}`}${hash}`;
    if (url !== `${pathname}${search}${hash}`) {
      window.history.replaceState(window.history.state, "", url);
    }
  }, [config, mountConfig]);
}
