import { StaticIcon } from "@/components/site/static-icon";
import { getIcon } from "@/lib/catalog";

/**
 * The hero's visual slot: one fixed-size box (4:3, 564 x 423 px at most, the
 * column's full width below that) whose size comes from CSS alone, so it is
 * reserved before anything loads and never shifts the page (landing.css,
 * `.hero-visual`). It is decorative: the hero's copy says what it shows.
 *
 * Today it holds HeroPoster, a static, server-rendered frame. The Rive how-to
 * animation (#57) goes in here: keep the poster as its first frame and
 * reduced-motion fallback, and lay the canvas over it (`position: absolute;
 * inset: 0`) once the runtime has loaded on the client.
 */
export function HeroVisual() {
  return (
    <div className="hero-visual" data-hero-visual="" aria-hidden="true">
      <HeroPoster />
    </div>
  );
}

/** The loop's opening frame: the icon browser, searched for "bell". */
const POSTER_ICONS = [
  "bell",
  "bell-off",
  "alarm-clock",
  "megaphone",
  "message-circle",
  "mail",
  "inbox",
  "volume",
  "siren",
  "timer",
  "phone-call",
  "radio",
] as const;

function HeroPoster() {
  return (
    <div className="hero-poster">
      <div className="hero-poster__search">
        <StaticIcon art={getIcon("search")!.art} size={16} className="hero-poster__glyph" />
        <span>bell</span>
        <kbd>⌘K</kbd>
      </div>
      <ul className="hero-poster__grid">
        {POSTER_ICONS.map((name, i) => (
          <li key={name} data-current={i === 0 ? "" : undefined}>
            <StaticIcon art={getIcon(name)!.art} size={24} />
          </li>
        ))}
      </ul>
    </div>
  );
}
