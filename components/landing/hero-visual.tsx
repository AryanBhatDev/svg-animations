import { HeroAnimation } from "./hero-animation";

/**
 * The hero's visual slot: one fixed-size box (4:3, 564 x 423 px at most, the
 * column's full width below that) whose size comes from CSS alone, so it is
 * reserved before anything loads and never shifts the page (landing.css,
 * `.hero-visual`). It is decorative: the hero's copy says what it shows.
 *
 * The poster, the loop's rest frame in the site's theme, is a CSS background,
 * so only the current theme's image downloads and it is there from the first
 * paint. It is also the whole visual under reduced motion. The Rive animation
 * (#57) fades in over it once it has drawn.
 */
export function HeroVisual() {
  return (
    <div className="hero-visual" data-hero-visual="" aria-hidden="true">
      <div className="hero-poster" data-hero-poster="" />
      <HeroAnimation />
    </div>
  );
}
