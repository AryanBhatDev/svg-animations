import type { Metadata, Viewport } from "next";
import Link from "next/link";
import { Fragment } from "react";
import { ArrowRight } from "lucide-react";
import { HeroEditor } from "@/components/landing/hero-editor";
import { IconWall } from "@/components/landing/icon-wall";
import { Moments } from "@/components/landing/moments";
import { StackShowcase } from "@/components/landing/stack-showcase";
import { CopyCode } from "@/components/landing/copy-code";
import { GitHubMark } from "@/components/site/github-mark";
import { getIcon } from "@/lib/catalog";
import { componentName, generateComponent } from "@/lib/engine";
import { HERO_DIALS, HERO_ICON, heroConfig, STACK_CONFIG, STACK_ICON, WALL } from "@/lib/landing";
import { editorHref } from "@/lib/url-state";
import { site } from "@/lib/site";
import "./landing.css";

export const metadata: Metadata = {
  title: { absolute: `${site.name}: animated Lucide icons for React` },
  description:
    "Animate any of the 2,151 Lucide icons with live dials and copy a React component that depends only on motion.",
  openGraph: {
    title: `${site.name}: animated Lucide icons for React`,
    description: "Tune any Lucide icon's motion with dials and copy a React file that depends only on motion.",
    type: "website",
  },
  twitter: { card: "summary_large_image" },
  other: { "page-type": "software", "site-kind": "software" },
};

export const viewport: Viewport = { themeColor: "#0c0d0f" };

function nodes(name: string) {
  const icon = getIcon(name);
  if (!icon) throw new Error(`Unknown icon on the landing page: ${name}`);
  return icon.nodes;
}

/*
  Landing page, built with tasteskill 2.5 (design-taste-frontend).
  Kind: software (developer tool). Deal: hero split (window right), moment line-carries-colour
  (walkthrough section, the one surface band), close-type, buttons tonal. The site's own header,
  footer, tokens (neutral greys, one green accent) and Geist stay: the spec fixes them.
*/
export default async function Home() {
  const heroNodes = nodes(HERO_ICON);
  const stackNodes = nodes(STACK_ICON);
  const wall = WALL.map((entry) => ({ ...entry, nodes: nodes(entry.name) }));
  // The real generated file for the hero's bell at its starting values.
  const fileName = `${componentName(HERO_ICON)}.tsx`;
  const code = await generateComponent({
    name: HERO_ICON,
    nodes: heroNodes,
    config: heroConfig(HERO_DIALS),
    language: "ts",
  });

  return (
    <>
      <section className="l-sec hero" data-enter aria-labelledby="hero-h">
        <div className="wrap">
          <div className="hero-text hero-grid">
          <div className="hero__text">
            <h1 id="hero-h" className="l-h1">
              <Words text="Animated Lucide icons for React" />
            </h1>
            <p className="l-lead hero-rise">
              Pick any of the 2,151 Lucide icons, tune its motion with dials, and copy one React file that
              imports only motion.
            </p>
            <div className="l-btn-row hero-rise">
              <Link href="/icons" className="l-btn l-btn--primary">
                Browse icons
                <ArrowRight aria-hidden="true" className="l-arrow size-4" />
              </Link>
              <a href={site.githubUrl} className="l-btn l-btn--secondary">
                <GitHubMark className="size-4" />
                Read the source
              </a>
            </div>
          </div>
          <div className="hero__media">
            <HeroEditor nodes={heroNodes} />
          </div>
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
              Draw, fade, rotate, pop, pulse, bounce, float, shake and wiggle. Each tile runs the same code as
              the file you copy; open one to tune it.
            </p>
          </IconWall>
        </div>
      </section>

      <section
        className="l-sec l-sec--surface"
        id="how-it-works"
        aria-labelledby="how-h"
        data-moment="line-carries-colour"
        data-moment-opts='{"from": "base"}'
      >
        <div className="wrap">
          <h2 id="how-h" className="l-h2">
            Pick an icon, tune it, copy the file
          </h2>
          <div className="fill split">
            <ol className="steps">
              <li>
                <h3 className="l-h3">
                  <span className="text-muted tabular-nums">1</span> Find an icon
                </h3>
                <p>Search by name, tag or alias, or filter by Lucide category.</p>
              </li>
              <li>
                <h3 className="l-h3">
                  <span className="text-muted tabular-nums">2</span> Tune it with dials
                </h3>
                <p>Stack up to three layers, pick a spring or an easing curve, and choose what starts it.</p>
              </li>
              <li>
                <h3 className="l-h3">
                  <span className="text-muted tabular-nums">3</span> Copy one file
                </h3>
                <p>Real SVG markup and a config object with every value. Its one dependency is motion.</p>
              </li>
            </ol>
            <div data-ui className="code-window flex min-h-0 flex-col overflow-hidden rounded-2xl border border-line-strong bg-bg">
              <div className="flex h-14 shrink-0 items-center gap-3 border-b border-line pr-2 pl-4">
                <span className="font-mono text-sm">{fileName}</span>
                <span className="font-mono text-sm text-muted">npm i motion</span>
                <span className="ml-auto">
                  <CopyCode text={code} label={fileName} />
                </span>
              </div>
              <pre
                tabIndex={0}
                aria-label={`${fileName}, generated for the hero bell`}
                className="min-h-0 flex-1 overflow-y-auto p-4 font-mono text-[13px] leading-relaxed break-words whitespace-pre-wrap"
              >
                {/* A window onto the whole file: it scrolls inside its frame. */}
                <code data-ui>{code}</code>
              </pre>
            </div>
          </div>
        </div>
      </section>

      <section className="l-sec" id="layers" aria-labelledby="layers-h">
        <div className="wrap">
          <div className="l-head flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
            <div>
              <h2 id="layers-h" className="l-h2">
                Three animation layers per icon
              </h2>
              <p className="l-sub">
                Each layer starts with the one before it or after it. This rocket draws on, then pops, then
                wiggles, from one trigger.
              </p>
            </div>
            <Link href={editorHref(STACK_ICON, STACK_CONFIG)} prefetch={false} className="l-link inline-flex h-11 items-center">
              Open in editor
            </Link>
          </div>
          <StackShowcase nodes={stackNodes} name={STACK_ICON} />
        </div>
      </section>

      <section className="l-sec l-close" id="open-source" aria-labelledby="close-h">
        <div className="wrap">
          <h2 id="close-h" className="l-h2">
            Quiver is open source under MIT
          </h2>
          <p className="l-sub">Ship the files in commercial work, change them, or send a fix upstream.</p>
          <div className="fill close-actions">
            <ul className="close-facts">
              <li>
                <h3 className="l-h3">Quiver, MIT</h3>
                <p>The editor and every file it writes. No sign-up and no account.</p>
                <a href={site.licenseUrl} className="l-link inline-flex h-11 items-center">
                  Read the MIT license
                </a>
              </li>
              <li>
                <h3 className="l-h3">Icons by Lucide, ISC</h3>
                <p>Each exported file keeps the Lucide credit comment, so attribution travels with it.</p>
                <a href={site.lucideLicenseUrl} className="l-link inline-flex h-11 items-center">
                  Read the Lucide license
                </a>
              </li>
              <li>
                <h3 className="l-h3">Source on GitHub</h3>
                <p>Next.js, Motion and DialKit. Issues and pull requests are open.</p>
                <a href={site.githubUrl} className="l-link inline-flex h-11 items-center gap-2">
                  <GitHubMark className="size-4" />
                  See the code on GitHub
                </a>
              </li>
            </ul>
            <Link href="/icons" className="l-btn l-btn--primary l-btn--xl">
              Browse icons
              <ArrowRight aria-hidden="true" className="l-arrow size-6" />
            </Link>
          </div>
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
