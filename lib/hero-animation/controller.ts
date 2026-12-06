/**
 * The landing hero's animation lifecycle, kept free of the DOM and of Rive so
 * every decision is testable: when to load the runtime, when to play or pause
 * it, which theme it shows, and when the canvas may cover the poster.
 *
 * The poster is the default. The runtime loads only after the first paint and
 * never under reduced motion; turning reduced motion on later tears it down.
 * Playback runs only while the hero is on screen and the tab is visible.
 */

/** A yes/no fact about the page the controller reads now and hears change. */
export interface Condition {
  matches(): boolean;
  subscribe(onChange: () => void): () => void;
}

/** What the controller needs from a loaded animation. */
export interface HeroRuntime {
  play(): void;
  pause(): void;
  setDark(dark: boolean): void;
  /** Calls `fn` once, after the animation has drawn its first frame. */
  onFirstFrame(fn: () => void): void;
  cleanup(): void;
}

/**
 * `loading`: the runtime is on its way, the poster shows. `playing`: the first
 * frame is drawn, the canvas may cover the poster. `poster`: back to the poster
 * (reduced motion turned on, or the runtime failed to load).
 */
export type HeroStatus = "loading" | "playing" | "poster";

export interface HeroAnimationEnv {
  reducedMotion: Condition;
  tabHidden: Condition;
  onScreen: Condition;
  dark: Condition;
  /** Schedules `fn` once the page has painted; returns a cancel. */
  afterFirstPaint(fn: () => void): () => void;
  load(): Promise<HeroRuntime>;
  onStatus(status: HeroStatus): void;
}

/** Starts the lifecycle; the returned function stops it and frees everything. */
export function startHeroAnimation(env: HeroAnimationEnv): () => void {
  let runtime: HeroRuntime | null = null;
  let cancelPaint: (() => void) | null = null;
  /** Bumped on every teardown, so a load that arrives late knows it's stale. */
  let generation = 0;

  const syncPlayback = () => {
    if (!runtime) return;
    if (env.onScreen.matches() && !env.tabHidden.matches()) runtime.play();
    else runtime.pause();
  };
  const syncTheme = () => runtime?.setDark(env.dark.matches());

  const begin = () => {
    const mine = generation;
    cancelPaint = env.afterFirstPaint(() => {
      cancelPaint = null;
      env.onStatus("loading");
      env.load().then(
        (loaded) => {
          if (mine !== generation) {
            loaded.cleanup();
            return;
          }
          runtime = loaded;
          syncTheme();
          loaded.onFirstFrame(() => {
            if (runtime === loaded) env.onStatus("playing");
          });
          syncPlayback();
        },
        () => {
          if (mine === generation) env.onStatus("poster");
        },
      );
    });
  };

  const teardown = () => {
    generation++;
    cancelPaint?.();
    cancelPaint = null;
    runtime?.cleanup();
    runtime = null;
  };

  const syncMotion = () => {
    if (env.reducedMotion.matches()) {
      teardown();
      env.onStatus("poster");
    } else if (!runtime && !cancelPaint) {
      begin();
    }
  };

  const unsubscribe = [
    env.onScreen.subscribe(syncPlayback),
    env.tabHidden.subscribe(syncPlayback),
    env.dark.subscribe(syncTheme),
    env.reducedMotion.subscribe(syncMotion),
  ];

  if (!env.reducedMotion.matches()) begin();

  return () => {
    unsubscribe.forEach((off) => off());
    teardown();
  };
}
