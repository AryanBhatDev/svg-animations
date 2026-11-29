import type { Metadata, Viewport } from "next";
import Link from "next/link";
import { Fragment } from "react";
import { ArrowRight } from "lucide-react";
import { HeroEditor } from "@/components/landing/hero-editor";
import { IconWall } from "@/components/landing/icon-wall";
import { Moments } from "@/components/landing/moments";
import { StackShowcase } from "@/components/landing/stack-showcase";
import { StatementIcon } from "@/components/landing/statement-icon";
import { Walkthrough } from "@/components/landing/walkthrough";
import { CopyButton } from "@/components/site/copy-button";
import { getIcon } from "@/lib/catalog";
import { generateComponent, type IconNode } from "@/lib/engine";
import {
  HERO_ICONS,
  STACK_CONFIG,
  STACK_ICON,
  STATEMENT_ICON,
  WALKTHROUGH,
  walkthroughConfig,
  WALL,
} from "@/lib/landing";
import { installCommand } from "@/lib/registry";
import { editorHref } from "@/lib/url-state";
import { site } from "@/lib/site";
import "./landing.css";

export const metadata: Metadata = {
  title: { absolute: `${site.name}: animated Lucide icons for React` },
  description:
    "Animate any of the 2,151 Lucide icons with live dials, then add it with one shadcn command or copy a React file that depends only on motion.",
  openGraph: {
    title: `${site.name}: animated Lucide icons for React`,
    description: "Tune any Lucide icon's motion with dials and add it to a React app with one command.",
    type: "website",
  },
  twitter: { card: "summary_large_image" },
  other: { "page-type": "software", "site-kind": "software" },
};

export const viewport: Viewport = { themeColor: "#0c0d0f" };

function nodes(name: string): IconNode {
  const icon = getIcon(name);
  if (!icon) throw new Error(`Unknown icon on the landing page: ${name}`);
  return icon.nodes;
}

function nodesOf<T extends string>(names: readonly T[]) {
  return Object.fromEntries(names.map((name) => [name, nodes(name)])) as Record<T, IconNode>;
}

/*
  Landing page, built with tasteskill 2.5 (design-taste-frontend).
  Kind: software (developer tool). Deal: hero split (the mini-editor on the right), moment
  letters-assemble (the statement after the hero), rhythm surface-pairs (walkthrough + layers),
  close-word, buttons solid. The site's own header, footer, tokens (warm graphite, one lime
  accent) and Geist stay: the spec fixes them, so the nav, footer, mark and type deals do not apply.
*/
export default async function Home() {
  const wall = WALL.map((tile) => ({ ...tile, nodes: nodes(tile.name) }));
  const [firstIcon] = WALKTHROUGH.icons;
  const firstConfig = walkthroughConfig(WALKTHROUGH.presets[0], WALKTHROUGH.triggers[0]);
  // The real generated file for the walkthrough's first picks.
  const code = await generateComponent({ name: firstIcon, nodes: nodes(firstIcon), config: firstConfig, language: "ts" });
  const closeCommand = installCommand({ name: firstIcon, config: firstConfig });

  return (
    <>
      <section className="l-sec hero" data-enter aria-labelledby="hero-h">
        <div className="wrap">
          <div className="hero-grid">
            <div className="hero__text">
              <h1 id="hero-h" className="l-h1">
                <Words text="Animated Lucide icons for React" />
              </h1>
              <p className="l-lead hero-rise">
                Pick any of the 2,151 Lucide icons, tune its motion with dials, and add it to your app with one
                command.
              </p>
              <div className="l-btn-row hero-rise">
                <Link href="/icons" className="btn btn-primary l-btn">
                  Browse icons
                  <ArrowRight aria-hidden="true" className="l-arrow size-4" />
                </Link>
                <Link href="/docs" className="btn btn-secondary l-btn">
                  Read the docs
                </Link>
              </div>
              <dl className="hero-facts hero-rise">
                <div>
                  <dt>Motion presets</dt>
                  <dd>9</dd>
                </div>
                <div>
                  <dt>Layers per icon</dt>
                  <dd>3</dd>
                </div>
                <div>
                  <dt>Dependency</dt>
                  <dd>motion</dd>
                </div>
              </dl>
            </div>
            <div className="hero__media">
              <HeroEditor nodes={nodesOf(HERO_ICONS.map((icon) => icon.name))} />
            </div>
          </div>
        </div>
      </section>

      <section className="l-sec l-statement" id="every-icon" aria-labelledby="statement-h" data-moment="letters-assemble">
        <div className="wrap statement-grid">
          <div>
            <h2 id="statement-h" className="mo-la__type">
              Every icon can move
            </h2>
            <p className="mo-la__sub">
              Draw it on, pop it, spin it or shake it, and start it on hover, on click, on a loop or when it
              scrolls into view.
            </p>
          </div>
          <div className="statement-art">
            <StatementIcon nodes={nodes(STATEMENT_ICON)} />
          </div>
        </div>
      </section>

      <section className="l-sec" id="presets" aria-labelledby="presets-h">
        <div className="wrap">
          <IconWall icons={wall}>
            <h2 id="presets-h" className="l-h2">
              Nine motion presets for any icon
            </h2>
            <p className="l-sub">
              Choose a preset and the whole wall plays it. Each tile runs the code you copy; open one to tune it.
            </p>
          </IconWall>
        </div>
      </section>

      <section className="l-sec l-sec--surface" id="how-it-works" aria-labelledby="how-h">
        <div className="wrap">
          <h2 id="how-h" className="l-h2">
            Pick an icon, tune it, install it
          </h2>
          <Walkthrough nodes={nodesOf(WALKTHROUGH.icons)} initialCode={code} />
        </div>
      </section>

      <section className="l-sec l-sec--surface" id="layers" aria-labelledby="layers-h">
        <div className="wrap">
          <StackShowcase nodes={nodes(STACK_ICON)} name={STACK_ICON}>
            <div>
              <h2 id="layers-h" className="l-h2">
                Three animation layers per icon
              </h2>
              <p className="l-sub">
                Each layer starts with the one before it or after it. This rocket draws on, then pops, then
                wiggles, from one trigger.{" "}
                <Link href={editorHref(STACK_ICON, STACK_CONFIG)} prefetch={false} className="link">
                  Open the rocket in the editor
                </Link>
              </p>
            </div>
          </StackShowcase>
        </div>
      </section>

      <section className="l-sec l-close" id="get-started" aria-labelledby="close-h">
        <div className="wrap">
          <div className="close-head">
            <div>
              <h2 id="close-h" className="l-h2">
                Add an animated icon to your app
              </h2>
              <p className="l-sub">
                No account and nothing to sign. Every file keeps the Lucide credit comment, so attribution travels
                with it.
              </p>
            </div>
            <Link href="/icons" className="btn btn-primary l-btn">
              Browse icons
              <ArrowRight aria-hidden="true" className="l-arrow size-4" />
            </Link>
          </div>
          <div className="close-body">
            <div data-ui className="code-block close-install">
              <div className="code-block__bar">
                <span>Install the bell ring with npm</span>
                <CopyButton text={closeCommand} label="install command" />
              </div>
              <pre tabIndex={0} aria-label="Install command">
                <code>{closeCommand}</code>
              </pre>
            </div>
            <ul className="close-facts">
              <li>
                <h3 className="l-h3">Icons by Lucide, ISC</h3>
                <p>
                  The shapes are Lucide&apos;s, used under the{" "}
                  <a href={site.lucideLicenseUrl} className="link">
                    ISC License
                  </a>
                  .
                </p>
              </li>
              <li>
                <h3 className="l-h3">Props every file accepts</h3>
                <p>
                  Size, colour, stroke width and a config override.{" "}
                  <Link href="/docs" className="link">
                    Read the props
                  </Link>
                  .
                </p>
              </li>
            </ul>
          </div>
          <p className="close-word" aria-hidden="true">
            {site.name}
          </p>
        </div>
      </section>
      <Moments />
    </>
  );
}

/** The h1's words, each in a mask it rises out of on load (landing.css). */
function Words({ text }: { text: string }) {
  return text.split(" ").map((word, i, all) => (
    <Fragment key={i}>
      <span className="l-word">
        <span>{word}</span>
      </span>
      {i < all.length - 1 && " "}
    </Fragment>
  ));
}
