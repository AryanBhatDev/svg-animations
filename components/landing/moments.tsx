"use client";
import { useEffect } from "react";

type MomentsModule = {
  mountAll: (root?: Document) => Promise<Element[]>;
  unmountAll: (root?: Document) => void;
};

/**
 * Mounts the page's dealt moment (the taste kit's moments loader, served
 * unchanged from /assets/moments). Each [data-moment] reads as written
 * without it: the loader only adds motion, and none under reduced motion.
 */
export function Moments() {
  useEffect(() => {
    let mod: MomentsModule | undefined;
    let gone = false;
    // Set before the import so the module never mounts on its own: this
    // component owns mounting, also across client-side navigations.
    (window as { __momentsManual?: boolean }).__momentsManual = true;
    import(/* webpackIgnore: true */ /* turbopackIgnore: true */ "/assets/moments/moments.js" as string)
      .then((m: MomentsModule) => {
        mod = m;
        if (!gone) return m.mountAll(document);
      })
      .catch(() => {});
    return () => {
      gone = true;
      mod?.unmountAll(document);
    };
  }, []);
  return null;
}
