import type { Metadata, Viewport } from "next";
import Link from "next/link";
import { Fragment } from "react";
import { CloseInstall } from "@/components/landing/close-install";
import { HeroEditor } from "@/components/landing/hero-editor";
import { IconWall } from "@/components/landing/icon-wall";
import { TuningShowcase } from "@/components/landing/tuning-showcase";
import { Walkthrough } from "@/components/landing/walkthrough";
import { ArrowLink } from "@/components/site/arrow-link";
import { getCategories, getIcon, getIconPreviews, type IconEntry } from "@/lib/catalog";
import { LANDING_ICON, type LandingIcon, PICK_ICONS, SHOWCASE_ICON } from "@/lib/landing";
import { editorHref } from "@/lib/url-state";
import { site } from "@/lib/site";
import "./landing.css";

export const metadata: Metadata = {
  title: { absolute: `${site.name}: animated icons for React` },
  description:
    "Original animated icons, each with one motion of its own. Tune it with live dials, then add it with one shadcn command or copy a React file that depends only on motion.",
  openGraph: {
    title: `${site.name}: animated icons for React`,
    description: "Tune an icon's motion with dials and add it to a React app with one command.",
    type: "website",
  },
  twitter: { card: "summary_large_image" },
  other: { "page-type": "software", "site-kind": "software" },
};

export const viewport: Viewport = { themeColor: "#0b0c0e" };

/** What a landing demo needs of an icon: no metadata beyond its name and title. */
function landingIcon({ name, title, art, motion, defaults, ranges, dials, overshoot, easing }: IconEntry): LandingIcon {
  return { name, title, art, motion, defaults, ranges, dials, overshoot, easing };
}

export default function Home() {
  // Client components get only the icons they show.
  const picks = PICK_ICONS.map((name) => landingIcon(getIcon(name)!));
  // The wall gets only what a tile plays (no search terms, no tuning).
  const wall = getIconPreviews().map(({ name, title, art, motion, defaults }) => ({
    name,
    title,
    art,
    motion,
    ...(defaults && { defaults }),
  }));
  const main = landingIcon(getIcon(LANDING_ICON)!);
  const showcase = landingIcon(getIcon(SHOWCASE_ICON)!);

  return (
    <>
      <section className="hero" data-enter aria-labelledby="hero-h">
        <div className="wrap">
          <div className="hero-intro">
            <h1 id="hero-h" className="l-display">
              <Words text="Icons that move" /> <Words text="like they mean it" serif />
            </h1>
            <div className="hero-side">
              <p className="l-lead hero-rise">
                Every icon is drawn with one motion designed for what it is. Tune it with dials, then add it to
                your React app with one command.
              </p>
              <div className="l-btn-row hero-rise">
                <ArrowLink href="/icons" className="btn btn-primary">
                  Browse icons
                </ArrowLink>
                <Link href="/docs" className="btn btn-secondary">
                  Read the docs
                </Link>
              </div>
            </div>
          </div>
          <div className="hero-media" id="try-it">
            <HeroEditor icons={picks} />
          </div>
          <ul className="hero-specs hero-rise" aria-label="What you get">
            <li>
              <strong>{wall.length}</strong> original animated icons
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
          <IconWall icons={wall}>
            <h2 id="motion-h" className="l-title">
              A bell rings. A gear turns. <em className="l-serif">An arrow travels.</em>
            </h2>
            <p className="l-sub">
              {wall.length} icons in {getCategories().length} categories, each moving the way it is used, with one
              motion authored for it. Hover a tile, or open it in
              the editor.
            </p>
          </IconWall>
        </div>
      </section>

      <section className="l-sec l-sec--band" id="how-it-works" aria-labelledby="how-h">
        <div className="wrap">
          <div className="l-head">
            <h2 id="how-h" className="l-title">
              From pick to install in <em className="l-serif">one command</em>
            </h2>
            <p className="l-sub">
              The shadcn CLI writes the component into your project and adds motion, its one dependency. Or copy
              the file.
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
                One motion, tuned to taste.
              </h2>
              <p className="l-sub">
                Each motion is authored once, for its icon, and the dials only tune it. The {showcase.name} beats
                the same lub-dub at every intensity, softer or stronger, and always comes to rest on its static
                art.{" "}
                <Link href={editorHref(showcase.name)} prefetch={false} className="link">
                  Open the {showcase.name} in the editor
                </Link>
              </p>
            </div>
          </TuningShowcase>
        </div>
      </section>

      <section className="l-sec l-close" id="get-started" aria-labelledby="close-h">
        <div className="wrap close-grid">
          <div>
            <h2 id="close-h" className="l-title">
              Add an animated icon <em className="l-serif">to your app</em>
            </h2>
            <p className="l-sub">
              No account and nothing to sign. Install from the shadcn registry, or copy the file from the editor.
            </p>
          </div>
          <div className="close-body">
            <CloseInstall name={main.name} label={`Install the ${main.name} with npm`} />
            <p className="close-credit">
              Every file takes trigger, loop, duration, easing, delay, intensity, size, colour and stroke width as props.{" "}
              <Link href="/docs" className="link">
                Read the props
              </Link>
            </p>
          </div>
        </div>
      </section>
    </>
  );
}

/** The h1's words, each in a mask it rises out of on load (landing.css); `serif` sets them in the accent voice. */
function Words({ text, serif = false }: { text: string; serif?: boolean }) {
  return text.split(" ").map((word, i, all) => (
    <Fragment key={i}>
      <span className="l-word">{serif ? <em className="l-serif">{word}</em> : <span>{word}</span>}</span>
      {i < all.length - 1 && " "}
    </Fragment>
  ));
}
