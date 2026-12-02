// The landing page's demo data. Every demo plays an icon's own authored
// motion through the Engine with a real IconConfig, and links into the editor
// with the same config, so a visitor who opens it gets exactly what they saw.
import { clampToRange, type IconConfig, type IconTuning, type Trigger } from "@/lib/config";
import type { ArtNode, IconMotion } from "@/lib/engine";
import { configToSearchParams, editorHref } from "@/lib/url-state";

/** What a landing demo needs of an icon (passed down from the server page). */
export type LandingIcon = IconTuning & { name: string; title: string; art: ArtNode[]; motion: IconMotion };

/** The icon the closing install features (and the hero and walkthrough open on). */
export const LANDING_ICON = "bell";

/** The icons the hero and the walkthrough let you pick, in order (the first is picked). */
export const PICK_ICONS = ["bell", "settings", "heart", "download", "mail", "rocket"] as const;

/** The icon the motion-tuning section plays at three intensities. */
export const SHOWCASE_ICON = "heart";

/**
 * One sentence per icon on what its authored motion does, shown on the
 * landing and in the docs. Every catalog icon needs one (the landing's wall
 * and the docs list them all).
 */
export const MOTION_LINES: Record<string, string> = {
  activity: "The pulse spike jumps higher once and settles.",
  "alert-circle": "The exclamation mark jolts up and settles, demanding attention.",
  "alert-triangle": "The sign jolts side to side, a warning that wants attention.",
  archive: "The lid lifts and drops back on the box.",
  "arrow-down": "The arrow lifts, darts down and settles.",
  "arrow-left": "Draws back, then darts back along its own line and settles.",
  "arrow-right": "Draws back, then darts ahead along its own line and settles.",
  "arrow-up": "The arrow dips, darts up and settles.",
  "arrow-up-down": "The two arrows slide past each other and return.",
  "arrow-up-right": "Darts out along its diagonal, off to somewhere else, and settles.",
  "at-sign": "The tail of the @ spins one full turn around the centre.",
  award: "The medal swings on its ribbon and settles.",
  banknote: "The note tips side to side, as if flicked while being counted.",
  "bar-chart": "The bars sink, grow up past their values and settle.",
  battery: "The battery gives one small wiggle, low on charge.",
  bell: "Rings from its crown, the clapper trailing each swing.",
  "bell-off": "The bell starts one swing and is stopped short, muffled.",
  "book-open": "A page turns once from right to left and settles.",
  bookmark: "The ribbon tucks a little lower into the page and settles.",
  braces: "The braces squeeze in toward each other and spring back.",
  briefcase: "The case lifts by its handle and sets down.",
  bug: "The bug scurries a short way on wiggling legs and backs up.",
  building: "The building stretches up a little and settles.",
  calculator: "The keys press down together and spring back.",
  calendar: "The days fold up against the binding and the next page drops in, a day turning.",
  camera: "The shutter fires: the button presses and the aperture snaps shut and open.",
  check: "Runs back into the pen, then is written out again in one stroke.",
  "check-circle": "The check is written in one stroke inside the ring.",
  "chevron-down": "Dips the way it points, where the content opens, and returns.",
  "chevron-left": "Nudges the way it points, a step back, and returns.",
  "chevron-right": "Nudges the way it points, on to the next item, and returns.",
  "chevron-up": "Lifts the way it points, folding the content away, and returns.",
  "chevrons-up-down": "The chevrons part and close back, a list about to open.",
  clipboard: "The clip snaps down on the board and settles.",
  clock: "The minute hand sweeps a full turn, an hour gone by.",
  cloud: "Drifts sideways on the wind and back.",
  "cloud-off": "The cloud sags out of reach and settles back.",
  code: "The brackets spread apart and close back.",
  compass: "The needle swings past north and back, finding its bearing.",
  copy: "The front sheet slides off the back one and back on, a copy being made.",
  cpu: "The pins pulse outward from the chip and settle.",
  "credit-card": "Swipes sideways as if through a reader and slides back.",
  crop: "The two corner brackets slide inward and back out.",
  database: "The top disc lifts off the stack and drops back onto it.",
  download: "The arrow drops into the tray, and the tray gives as it lands.",
  eye: "Blinks: the lid shuts over the pupil and lifts open again.",
  "external-link": "The arrow lifts out of the box's corner and drops back in.",
  "eye-off": "The slash strikes through the eye in one stroke.",
  file: "The dog-ear lifts off the page and folds back down, a page being turned.",
  "file-code": "The brackets spread apart and close back, code opening.",
  "file-text": "The lines of text slide in from the left and settle.",
  filter: "The funnel tips as if pouring through and rights itself.",
  flag: "The flag waves in the wind.",
  "floppy-disk": "The disk presses down a little, pushed in, and pops back.",
  folder: "The front of the folder tilts open on its hinge and claps shut.",
  "folder-open": "The open front tips further open and swings back.",
  gift: "The lid hops up off the box and lands back.",
  "git-branch": "The branch springs out from the trunk and sways back.",
  "git-commit": "The commit node pops up on its line and settles.",
  "git-merge": "The side branch is drawn in toward the main line and let go.",
  "git-pull-request": "The arrow travels toward the target branch and returns.",
  globe: "The globe rolls half a turn and lands as it started.",
  "grip-vertical": "The dots lift as if picked up and are set back down.",
  hand: "The fingers curl in as if grabbing and open again.",
  "hard-drive": "The drive hums with a small, steady tremor.",
  headphones: "The headphones bob gently on the beat.",
  heart: "Beats twice, lub then dub.",
  "help-circle": "The question mark tilts its head, puzzled, and straightens.",
  home: "The roof lifts off the walls and settles back on, coming home.",
  image: "The sun rises above the mountains and sets back down.",
  inbox: "The tray dips as something drops in and rises back.",
  info: "The dot bounces once on the stem, pointing out a detail.",
  key: "The key turns in the lock, its bow tipping round, and turns back.",
  keyboard: "A few keys tap down in a typing run, then the space bar.",
  laptop: "The lid tilts back a little on its hinge and returns.",
  layers: "The sheets spread apart and stack back down.",
  "layout-dashboard": "The tall and short panels trade heights and trade back.",
  "layout-grid": "The four tiles pull apart from the centre and close back up.",
  lightbulb: "The bulb lights up, its rays flaring out as the idea lands.",
  "line-chart": "The line plots across the axes in one stroke.",
  link: "The two links pull apart and click back together.",
  list: "The top two rows trade places and trade back, a list reordered.",
  loader: "The spokes tick round one step, working on it.",
  lock: "The shackle springs up and drops shut into the body with a click.",
  "log-in": "The arrow slides in through the door and comes back.",
  "log-out": "The arrow slides out through the door and comes back.",
  mail: "The flap folds open on the envelope's top edge, then closes.",
  map: "The folded panels unfold a little and fold back.",
  "map-pin": "The pin hops up and lands on its point.",
  maximize: "The corners push outward and settle, the view growing.",
  menu: "The outer bars press in on the middle one and spread back apart.",
  "message-circle": "The bubble pops out from its tail and settles, a message arriving.",
  "message-forward": "The arrow draws back, then flicks forward from the foot of its curve.",
  "message-square": "The square bubble pops up from its tail and settles.",
  mic: "The capsule bobs a little on its stand, picking up a voice.",
  "mic-off": "The capsule tries a small dip and stops, held.",
  minimize: "The corners pull inward and settle, the view shrinking.",
  minus: "The bar squeezes in from both ends and springs back to length.",
  monitor: "The screen rises a little on its stand and settles.",
  moon: "The crescent rocks like a cradle and settles, good night.",
  "more-horizontal": "The three dots hop up together and land, more waiting.",
  "more-vertical": "The outer dots spread along the column and settle back, more waiting.",
  "mouse-pointer": "The pointer clicks forward along its tip and back.",
  move: "The four arrows push outward together and settle.",
  music: "The note sways side to side to a beat.",
  navigation: "The arrowhead pushes forward along its heading and settles.",
  package: "Hops and lands with a small squash.",
  paperclip: "Swings on its top bend and settles hanging straight.",
  pause: "The two bars draw in, hold a breath, and spring back apart.",
  pencil: "Scribbles a short stroke back and forth on its tip.",
  percent: "The sign turns a half turn, the two circles swapping ends.",
  phone: "The handset rattles in a short ring.",
  "phone-call": "The waves push out from the handset, a call coming in.",
  "pie-chart": "The slice pulls out from the pie and slides back.",
  play: "Nudges forward the way it points and settles, setting off.",
  plus: "Winds a quarter turn, as one more is added.",
  power: "The stem presses down into the ring and springs back.",
  printer: "The paper slides out of the printer and back.",
  receipt: "The receipt feeds out a little and returns, being printed.",
  redo: "The hooked arrow swings forward and comes back.",
  "refresh-cw": "The arrows turn half a revolution, round again.",
  repeat: "The two arrows chase each other half a turn around the loop.",
  reply: "The arrow swings back along its curve and returns.",
  rocket: "The engine fires: it squats, lifts off on its flames and lands.",
  "rotate-ccw": "Winds back a quarter turn and eases home, a reset.",
  scissors: "The blades snip closed and spring open again.",
  search: "The glass lifts and scans left, then right, then sets down.",
  "search-x": "The glass shakes its head, nothing found.",
  send: "The paper plane flies off along its heading and glides back home.",
  server: "The status lights blink off and on together.",
  share: "The outer nodes push out from the hub and settle, passing it on.",
  shield: "The shield braces back as if taking a hit and returns.",
  "shield-check": "The check is written in one stroke inside the shield.",
  "shopping-bag": "The handle pulls taut and the bag lifts, then sets back down.",
  "shopping-cart": "Rolls forward on its wheels and back.",
  settings: "Turns a quarter, gathering speed and braking to a stop.",
  shuffle: "The crossing arrows slide past each other along their paths.",
  sidebar: "The divider slides the panel open a little and back.",
  "skip-back": "The triangle jumps back to the bar and returns.",
  "skip-forward": "The triangle jumps forward to the bar and comes back.",
  sliders: "The knobs glide along their tracks in opposite directions and back.",
  smartphone: "The phone buzzes side to side, vibrating.",
  sparkles: "The big sparkle twinkles, dipping smaller as it turns a quarter.",
  star: "The star pops up with a small twist and settles, earned.",
  stop: "The square presses in and springs back, brought to a stop.",
  store: "The awning flutters down and back.",
  sun: "The rays turn one ray round the disc, shining on.",
  tag: "Swings on its hole and settles hanging straight.",
  target: "The rings pulse inward toward the bullseye and settle.",
  terminal: "The cursor blinks off and on, waiting for input.",
  "thumbs-up": "The hand pumps up with a small twist and settles.",
  trash: "The lid tilts open on its hinge and swings shut, ready for more.",
  "trending-down": "The line pushes down along its slope and settles.",
  "trending-up": "The line pushes up along its slope and settles.",
  truck: "Rolls forward, rocks to a stop on its springs and rolls back.",
  undo: "The hooked arrow swings back along its curve and returns.",
  unlock: "The shackle springs up and swings open on its leg, then settles.",
  upload: "The arrow dips, rises out of the tray and comes home; the tray lifts as it leaves.",
  user: "The head dips in a small nod, someone acknowledging you.",
  "user-check": "The check is written beside the person in one stroke.",
  "user-minus": "The minus slides out to the side and back.",
  "user-plus": "The plus pops up beside the person and settles.",
  users: "The figure behind steps out to the side and back, someone joining.",
  video: "The lens housing pushes forward a little and back, recording.",
  "video-off": "The camera gives one short shake and is held still.",
  volume: "The sound waves push outward from the speaker and settle.",
  "volume-x": "The cross shakes once beside the speaker.",
  wallet: "The flap lifts open a little and closes.",
  wifi: "The arcs swell outward from the dot and settle, a signal.",
  x: "Flicks a quarter turn away, a dismissal.",
  "x-circle": "The ring shakes once around the cross, a refusal.",
  zap: "The bolt strikes down with a jolt and settles.",
  "zoom-in": "The glass grows a touch about its lens and settles back.",
  "zoom-out": "The glass shrinks a touch about its lens and settles back.",
};

/** The editor link for an icon at a config (the query leaves out its defaults). */
export function landingEditorHref(icon: LandingIcon, config: IconConfig): string {
  return editorHref(icon.name, configToSearchParams(config, icon));
}

/** The hero's dials, tuned as the editor tunes them (clamped into the icon's ranges). */
export function heroConfig(
  icon: LandingIcon,
  { speed, intensity, loop }: { speed: number; intensity: number; loop: IconConfig["loop"] },
): IconConfig {
  return {
    ...icon.defaults,
    speed: clampToRange(speed, icon.ranges.speed),
    intensity: icon.dials.intensity ? clampToRange(intensity, icon.ranges.intensity) : icon.defaults.intensity,
    loop: icon.dials.loop ? loop : icon.defaults.loop,
  };
}

/** The triggers the walkthrough offers. */
export const WALKTHROUGH_TRIGGERS = ["hover", "click", "mount"] as const satisfies readonly Trigger[];

/** The showcase's three intensities: one authored motion, three ways it can be tuned. */
export const SHOWCASE_STEPS = [
  { title: "Softer", detail: "Intensity 0.5", intensity: 0.5 },
  { title: "As drawn", detail: "Intensity 1", intensity: 1 },
  { title: "Stronger", detail: "Intensity 1.5", intensity: 1.5 },
] as const;
