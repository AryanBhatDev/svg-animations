import type { Metadata } from "next";
import Link from "next/link";
import { CloseInstall } from "@/components/landing/close-install";
import { HeroVisual } from "@/components/landing/hero-visual";
import { IconWall } from "@/components/landing/icon-wall";
import { TuningShowcase } from "@/components/landing/tuning-showcase";
import { Walkthrough } from "@/components/landing/walkthrough";
import { ArrowLink } from "@/components/site/arrow-link";
import { getCategories, getIcon, getIconPreviews, type IconEntry } from "@/lib/catalog";
import { LANDING_ICON, type LandingIcon, PICK_ICONS, SHOWCASE_ICON, WALL_ICONS } from "@/lib/landing";
import { MOTION_LINES } from "@/lib/icons/motion-lines.generated";
import { editorHref } from "@/lib/url-state";
import { JsonLd } from "@/components/site/json-ld";
import { pageMetadata, websiteJsonLd } from "@/lib/seo";
import { site } from "@/lib/site";
import "./landing.css";

const landingTitle = `${site.name}: animated icons for React`;

export const metadata: Metadata = {
  ...pageMetadata({
    title: landingTitle,
    description:
      "Original animated icons, each with one motion of its own. Tune it with live dials, then add it with one shadcn command or copy a React file that depends only on motion.",
    path: "/",
  }),
  // The landing page's title stands alone, outside the "%s · Quiver" template.
  title: { absolute: landingTitle },
};

/** What a landing demo needs of an icon: no metadata beyond its name and title. */
function landingIcon({ name, title, art, motion, defaults, ranges, dials, overshoot, easing }: IconEntry): LandingIcon {
  return { name, title, art, motion, defaults, ranges, dials, overshoot, easing };
}

export default function Home() {
  // Client components get only the icons they show.
  const picks = PICK_ICONS.map((name) => landingIcon(getIcon(name)!));
  const count = getIconPreviews().length;
  // The wall gets a curated few, and only what a tile plays (no search terms,
  // no tuning) plus the line naming its motion.
  const wall = WALL_ICONS.map((name) => {
    const { title, art, motion, defaults } = getIcon(name)!;
    return { name, title, art, motion, ...(defaults && { defaults }), line: MOTION_LINES[name] ?? `${title}.` };
  });
  const main = landingIcon(getIcon(LANDING_ICON)!);
  const showcase = landingIcon(getIcon(SHOWCASE_ICON)!);

  return (
    <>
      <JsonLd data={websiteJsonLd()} />
      <section className="hero" data-enter aria-labelledby="hero-h">
        <div className="wrap hero-grid">
          <div className="hero-copy">
            <h1 id="hero-h" className="hero-title hero-enter">
              Animated icons that move <em>like they mean it</em>
            </h1>
            <p className="l-lead hero-enter">
              {count} original icons for React, each drawn with one motion designed for what it is. Tune it
              with dials, then add it to your app with one command.
            </p>
            <div className="l-btn-row hero-enter">
              <ArrowLink href="/icons" className="btn btn-primary">
                Browse icons
              </ArrowLink>
              <Link href="/docs" className="btn btn-secondary">
                Read the docs
              </Link>
            </div>
          </div>
          <div className="hero-enter hero-media">
            <HeroVisual />
          </div>
          <ul className="hero-specs hero-enter" aria-label="What you get">
            <li>
              <strong>{count}</strong> original animated icons
            </li>
            <li>
              <strong>One file</strong> per icon, yours to edit
            </li>
            <li>
              Depends on <strong>react</strong> and <strong>motion</strong>
            </li>
            <li>
              Installs with the <strong>shadcn</strong> CLI
            </li>
          </ul>
        </div>
      </section>

      <section className="l-sec" id="motion" aria-labelledby="motion-h">
        <div className="wrap">
          <div className="l-head l-head--row">
            <div>
              <h2 id="motion-h" className="l-title">
                Each icon moves <em>the way it is used</em>
              </h2>
              <p className="l-sub">
                {count} icons in {getCategories().length} categories, and each has one motion authored for it: a
                bell rings, a gear turns, an arrow travels. Hover a tile to play it, or open it in the editor.
              </p>
            </div>
            <ArrowLink href="/icons" className="link l-more">
              See all {count} icons
            </ArrowLink>
          </div>
          <IconWall icons={wall} />
        </div>
      </section>

      <section className="l-sec l-sec--band" id="how-it-works" aria-labelledby="how-h">
        <div className="wrap">
          <div className="l-head">
            <h2 id="how-h" className="l-title">
              From pick to install in <em>one command</em>
            </h2>
            <p className="l-sub">
              The same three steps as the editor: pick an icon, choose what starts its motion, and copy the
              command that puts it in your project.
            </p>
          </div>
          <Walkthrough icons={picks} />
        </div>
      </section>

      <section className="l-sec" id="motion-tuning" aria-labelledby="tuning-h">
        <div className="wrap">
          <TuningShowcase icon={showcase}>
            <div>
              <h2 id="tuning-h" className="l-title">
                The intensity dial tunes <em>one motion</em>
              </h2>
              <p className="l-sub">
                Turn it down and the {showcase.name} beats softer; turn it up and it beats harder. It is the same{" "}
                <span className="whitespace-nowrap">lub-dub</span> either way, and it always comes to rest on its
                static art.{" "}
                <Link href={editorHref(showcase.name)} className="link">
                  Open the {showcase.name} in the editor
                </Link>
              </p>
            </div>
          </TuningShowcase>
        </div>
      </section>

      <section className="l-sec l-close" id="get-started" aria-labelledby="close-h">
        <div className="wrap close-grid">
          <div className="close-copy">
            <h2 id="close-h" className="l-title">
              Add your first icon <em>in a minute</em>
            </h2>
            <p className="l-sub">
              No account and nothing to sign. Install from the shadcn registry, or copy the file from the editor.
            </p>
            <div className="l-btn-row">
              <ArrowLink href="/icons" className="btn btn-primary">
                Find an icon
              </ArrowLink>
              <Link href="/docs" className="btn btn-secondary">
                Read the props
              </Link>
            </div>
          </div>
          <div className="close-body">
            <CloseInstall name={main.name} label={`Install the ${main.name} with npm`} />
            <p className="close-credit">
              Every file takes trigger, loop, duration, easing, delay, intensity, size, colour and stroke width as
              props.
            </p>
          </div>
        </div>
      </section>
    </>
  );
}
