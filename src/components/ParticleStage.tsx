"use client";

import { useEffect, useRef } from "react";
import { INTRO_OUT_EVENT, introCanPlay } from "@/lib/intro";
import { WIDE_MIN_PX } from "@/lib/stage";

const IDLE_TIMEOUT_MS = 2000;
const IDLE_FALLBACK_MS = 300;
const INTRO_FALLBACK_MS = 7500;
const PHONE_FALLBACK_MS = 9000;
const WAKE_EVENTS = ["pointerdown", "touchstart", "scroll", "keydown"];

export function ParticleStage() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const reduceMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    const load = () => import("@/lib/particle-scene");
    let stop: (() => void) | undefined;
    let cancelled = false;
    let started = false;
    const begin = () => {
      if (started) return;
      started = true;
      load().then(({ startParticleScene }) => {
        if (cancelled) return;
        stop = startParticleScene(canvas, reduceMotion);
        canvas.classList.add("is-ready");
      });
    };

    const hasIdle = typeof window.requestIdleCallback === "function";
    let idle = 0;
    const schedule = () => {
      idle = hasIdle
        ? window.requestIdleCallback(begin, { timeout: IDLE_TIMEOUT_MS })
        : window.setTimeout(begin, IDLE_FALLBACK_MS);
    };

    // Phones draw the particles once the visitor touches or scrolls, so the
    // first load stays light.
    let wake: number | undefined;
    const wakeUp = () => {
      window.clearTimeout(wake);
      WAKE_EVENTS.forEach((e) => window.removeEventListener(e, wakeUp));
      schedule();
    };

    if (introCanPlay()) {
      // The particles gather as the intro word moves into place.
      load();
      window.addEventListener(INTRO_OUT_EVENT, begin, { once: true });
      wake = window.setTimeout(begin, INTRO_FALLBACK_MS);
    } else if (window.innerWidth < WIDE_MIN_PX) {
      WAKE_EVENTS.forEach((e) =>
        window.addEventListener(e, wakeUp, { once: true, passive: true }),
      );
      wake = window.setTimeout(wakeUp, PHONE_FALLBACK_MS);
    } else {
      schedule();
    }

    return () => {
      cancelled = true;
      window.clearTimeout(wake);
      window.removeEventListener(INTRO_OUT_EVENT, begin);
      WAKE_EVENTS.forEach((e) => window.removeEventListener(e, wakeUp));
      if (hasIdle) window.cancelIdleCallback(idle);
      else window.clearTimeout(idle);
      stop?.();
    };
  }, []);

  return <canvas ref={canvasRef} className="stage" aria-hidden="true" />;
}
