"use client";

import { useEffect, useRef } from "react";
import { INTRO_OUT_EVENT, introCanPlay } from "@/lib/intro";

const IDLE_TIMEOUT_MS = 2000;
const IDLE_FALLBACK_MS = 300;
const INTRO_FALLBACK_MS = 7500;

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

    let fallback: number | undefined;
    if (introCanPlay()) {
      // The particles gather as the intro word moves into place.
      load();
      window.addEventListener(INTRO_OUT_EVENT, begin, { once: true });
      fallback = window.setTimeout(begin, INTRO_FALLBACK_MS);
    } else {
      // No intro (phones, return visits): start once the page is idle.
      schedule();
    }

    return () => {
      cancelled = true;
      window.clearTimeout(fallback);
      window.removeEventListener(INTRO_OUT_EVENT, begin);
      if (hasIdle) window.cancelIdleCallback(idle);
      else window.clearTimeout(idle);
      stop?.();
    };
  }, []);

  return <canvas ref={canvasRef} className="stage" aria-hidden="true" />;
}
