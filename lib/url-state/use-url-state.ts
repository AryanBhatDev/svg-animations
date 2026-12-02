// The editor's URL binding, a client hook beside the URL state it reads and
// writes. Kept out of ./index.ts, which server components import too.
import { useEffect, useLayoutEffect, useRef } from "react";
import type { IconConfig, IconTuning } from "@/lib/config";
import { configToSearchParams } from "./index";

/**
 * Hydrates from the URL at the start of every visit (only when it carries
 * params; without them the editor starts from its own defaults), then
 * mirrors every config change into the URL with `replaceState`: no
 * navigation, no history entry per change.
 *
 * `hydrate` runs in a layout effect, after Next has written the new URL (an
 * insertion effect) and before the browser paints, so a shared link's config
 * appears in the visit's first frame.
 */
export function useUrlState(
  /** Changes on every visit (another icon, a push, Back/Forward). */
  visit: string,
  config: IconConfig,
  /** True while a config is still loading into the editor: nothing to write yet. */
  loading: boolean,
  hydrate: (params: URLSearchParams) => void,
  /** The icon's defaults, ranges and dials, which the link tunes. */
  tuning: IconTuning,
) {
  const load = useRef(hydrate);
  useLayoutEffect(() => {
    load.current = hydrate;
  });

  useLayoutEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.size > 0) load.current(params);
  }, [visit]);

  useEffect(() => {
    if (loading) return;
    // The first render after loading writes the config back (normalised).
    const { pathname, search, hash } = window.location;
    const query = configToSearchParams(config, tuning);
    const url = `${pathname}${query && `?${query}`}${hash}`;
    if (url !== `${pathname}${search}${hash}`) {
      window.history.replaceState(window.history.state, "", url);
    }
  }, [config, loading, tuning]);
}
