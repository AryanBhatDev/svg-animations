// A FLIP for the DialKit panel's rows. DialKit's DOM isn't made of Motion
// components, so when the controls change between icons (Intensity, Loop,
// Count, Repeat delay or Curve come and go) the rows would jump. Armed just
// before DialKit applies a change, this records where each row sits, then on
// the panel's next DOM mutations moves the rows that shifted from their old
// place to the new one and fades new rows in. Removed rows simply go.

/** Rows: the panel's direct controls and each folder's. */
export const ROW_SELECTOR = ".dialkit-panel-inner > *, .dialkit-folder-inner > *";

/** How long after arming a mutation still counts as the change (ms). */
const WINDOW = 160;
const DURATION = 200;
/** A row that enters (DESIGN.md, --ease-out). */
const EASE_OUT = "cubic-bezier(0.23, 1, 0.32, 1)";
/** A row already on screen moving to a new place (DESIGN.md, --ease-in-out). */
const EASE_IN_OUT = "cubic-bezier(0.77, 0, 0.175, 1)";
/** New rows rise this far as they fade in (px). */
const RISE = 4;

type Step = { kind: "move"; from: number } | { kind: "enter" };

/** What to animate, given each row's old and new top (null: a new row). */
export function flipPlan(rows: { old: number | null; now: number }[], reduced: boolean): (Step | null)[] {
  return rows.map(({ old, now }) => {
    if (old === null) return { kind: "enter" };
    const from = old - now;
    return !reduced && Math.abs(from) >= 0.5 ? { kind: "move", from } : null;
  });
}

/** The keyframes and timing for one step of the plan. */
export function flipAnimation(step: Step, reduced: boolean): [Keyframe[], KeyframeAnimationOptions] {
  if (step.kind === "move") {
    return [[{ transform: `translateY(${step.from}px)` }, { transform: "none" }], { duration: DURATION, easing: EASE_IN_OUT }];
  }
  const keyframes = reduced
    ? [{ opacity: 0 }, { opacity: 1 }]
    : [
        { opacity: 0, transform: `translateY(${RISE}px)` },
        { opacity: 1, transform: "none" },
      ];
  return [keyframes, { duration: DURATION, easing: EASE_OUT }];
}

/** A row's layout top within the panel: offsets, so a running transform doesn't count. */
function layoutTop(el: HTMLElement, root: HTMLElement) {
  let top = 0;
  for (let node: HTMLElement | null = el; node && node !== root; node = node.offsetParent as HTMLElement | null) {
    top += node.offsetTop;
    if (node.offsetParent && !root.contains(node.offsetParent)) return top - root.offsetTop;
  }
  return top;
}

const tops = (root: HTMLElement) => {
  const map = new Map<HTMLElement, number>();
  for (const row of root.querySelectorAll<HTMLElement>(ROW_SELECTOR)) {
    // Within its own folder: a folder that moves carries its rows, which must
    // not move a second time.
    const folder = row.parentElement!;
    map.set(row, layoutTop(row, root) - layoutTop(folder, root));
  }
  return map;
};

/** Arms a FLIP on `root`; returns the disarm (a layout effect's cleanup). */
export function armPanelFlip(root: HTMLElement): () => void {
  const before = tops(root);
  if (before.size === 0) return () => {};
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const done = new WeakSet<Element>();

  const apply = () => {
    const now = tops(root);
    const rows = [...now.keys()];
    const plan = flipPlan(
      rows.map((row) => ({ old: before.get(row) ?? null, now: now.get(row)! })),
      reduced,
    );
    plan.forEach((step, i) => {
      const row = rows[i];
      if (!step) return;
      if (step.kind === "enter") {
        if (done.has(row)) return;
        done.add(row);
      } else {
        for (const animation of row.getAnimations()) animation.cancel();
      }
      row.animate(...flipAnimation(step, reduced));
    });
    // Later mutations in the window compare with the rows as they are now.
    for (const [row, top] of now) before.set(row, top);
  };

  const observer = new MutationObserver(apply);
  observer.observe(root, { childList: true, subtree: true });
  const timer = window.setTimeout(() => observer.disconnect(), WINDOW);
  return () => {
    window.clearTimeout(timer);
    observer.disconnect();
  };
}
