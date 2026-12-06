"use client";

import { useEffect, useRef, useState } from "react";
import { browserEnv } from "@/lib/hero-animation/browser-env";
import { startHeroAnimation, type HeroStatus } from "@/lib/hero-animation/controller";

/**
 * The Rive how-to loop, laid over the hero's poster. The canvas is in the
 * server HTML but blank and transparent; the runtime and the .riv load only
 * after the first paint (never under reduced motion), and the canvas fades in
 * once its first frame has drawn (landing.css, `.hero-canvas`). All the
 * decisions live in lib/hero-animation/controller.ts.
 */
export function HeroAnimation() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [status, setStatus] = useState<HeroStatus>("poster");

  useEffect(() => startHeroAnimation(browserEnv(canvas.current!, setStatus)), []);

  return <canvas ref={canvas} className="hero-canvas" data-status={status} width={564} height={423} />;
}
