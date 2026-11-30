import type { Metadata, Viewport } from "next";
import Link from "next/link";
import { Fragment } from "react";
import { CloseInstall } from "@/components/landing/close-install";
import { HeroEditor } from "@/components/landing/hero-editor";
import { IconWall } from "@/components/landing/icon-wall";
import { StackShowcase } from "@/components/landing/stack-showcase";
import { Walkthrough } from "@/components/landing/walkthrough";
import { ArrowLink } from "@/components/site/arrow-link";
import { getIcon } from "@/lib/catalog";
import { catalogEntry } from "@/lib/custom/catalog";
import type { IconNode } from "@/lib/engine";
import { HERO_ICONS, STACK_CONFIG, STACK_ICON, WALKTHROUGH, WALL } from "@/lib/landing";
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

export const viewport: Viewport = { themeColor: "#0b0c0e" };

function nodes(name: string): IconNode {
  const icon = getIcon(name);
  if (!icon) throw new Error(`Unknown icon on the landing page: ${name}`);
  return icon.nodes;
}

function nodesOf<T extends string>(names: readonly T[]) {
  return Object.fromEntries(names.map((name) => [name, nodes(name)])) as Record<T, IconNode>;
}

/** Each icon's one-line Custom motion, from the catalog (server side, so the catalog stays off the client). */
function motionsOf<T extends string>(names: readonly T[]) {
  return Object.fromEntries(names.map((name) => [name, catalogEntry(name)?.motion ?? ""])) as Record<T, string>;
}

export default function Home() {
  // Client components get only the icons' shapes and motion lines; their
  // configs live in lib/landing on the client side.
  const wallNames = WALL.map((tile) => tile.name);
  const heroNames = HERO_ICONS.map((icon) => icon.name);
  const [firstIcon] = WALKTHROUGH.icons;

  return (
    <>
      <section className="hero" data-enter aria-labelledby="hero-h">
        <div className="wrap">
          <div className="hero-intro">
            <h1 id="hero-h" className="l-display">
              <Words text="Lucide icons that move" /> <Words text="like they mean it" serif />
            </h1>
            <div className="hero-side">
              <p className="l-lead hero-rise">
                Every one of the 2,151 Lucide icons opens on one motion designed for what it is. Tune it with dials,
                then add it to your React app with one command.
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
            <HeroEditor nodes={nodesOf(heroNames)} motions={motionsOf(heroNames)} />
          </div>
          <ul className="hero-specs hero-rise" aria-label="What you get">
            <li>
              <strong>2,151</strong> Lucide icons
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
          <IconWall nodes={nodesOf(wallNames)} motions={motionsOf(wallNames)}>
            <h2 id="motion-h" className="l-title">
              A bell rings. A gear turns. <em className="l-serif">An arrow travels.</em>
            </h2>
            <p className="l-sub">
              Each icon moves the way it is used: hand-made for the icons you reach for most, a family rule for
              arrows, bells, gears and the rest. Hover a tile, or open it in the editor.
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
          <Walkthrough nodes={nodesOf(WALKTHROUGH.icons)} />
        </div>
      </section>

      <section className="l-sec" id="layers" aria-labelledby="layers-h">
        <div className="wrap">
          <StackShowcase nodes={nodes(STACK_ICON)} name={STACK_ICON}>
            <div>
              <h2 id="layers-h" className="l-title">
                Want more? Stack three layers.
              </h2>
              <p className="l-sub">
                Normal mode in the editor gives any icon up to three preset layers, each starting with or after the
                one before. This rocket fades in, then pops, then wiggles, from one trigger.{" "}
                <Link href={editorHref(STACK_ICON, STACK_CONFIG)} prefetch={false} className="link">
                  Open the rocket in the editor
                </Link>
              </p>
            </div>
          </StackShowcase>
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
            <CloseInstall name={firstIcon} label="Install the bell ring with npm" />
            <p className="close-credit">
              Every file takes size, colour, stroke width and a config override, and keeps Lucide&apos;s credit
              comment.{" "}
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
