import posterDark from "@/assets/rive/quiver-hero-poster-dark.webp";
import posterLight from "@/assets/rive/quiver-hero-poster-light.webp";
import { HeroAnimation } from "./hero-animation";

/**
 * The hero's visual slot: one fixed-size box (4:3, 564 x 423 px at most, the
 * column's full width below that) whose size comes from CSS alone, so it is
 * reserved before anything loads and never shifts the page (landing.css,
 * `.hero-visual`). It is decorative: the hero's copy says what it shows.
 *
 * The poster, the loop's rest frame in the site's theme, is a CSS background,
 * so only the current theme's image downloads and it is there from the first
 * paint. It is the page's largest paint, and a background is found only once
 * the CSS is in, so <head> preloads the one the system's theme will show (with
 * nothing saved the site follows the system, lib/theme.ts). It is also the
 * whole visual under reduced motion. The Rive animation (#57) fades in over it
 * once it has drawn.
 */
export function HeroVisual() {
  return (
    <>
      <link rel="preload" as="image" type="image/webp" href={posterDark.src} media="not all and (prefers-color-scheme: light)" fetchPriority="high" />
      <link rel="preload" as="image" type="image/webp" href={posterLight.src} media="(prefers-color-scheme: light)" fetchPriority="high" />
      <div className="hero-visual" data-hero-visual="" aria-hidden="true">
        <div className="hero-poster" data-hero-poster="" />
        <HeroAnimation />
      </div>
    </>
  );
}
