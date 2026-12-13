"use client";

import { useEffect, useRef } from "react";
import { WIDE_MIN_PX } from "@/lib/stage";

const IDLE_TIMEOUT_MS = 2000;
const IDLE_FALLBACK_MS = 300;
const PHONE_FALLBACK_MS = 9000;
const WAKE_EVENTS = ["pointerdown", "touchstart", "scroll", "keydown"];

export function CobaltStage() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const reduceMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    let stop: (() => void) | undefined;
    let cancelled = false;
    const begin = () =>
      import("@/lib/cobalt-scene").then(({ startCobaltScene }) => {
        if (cancelled) return;
        stop = startCobaltScene(canvas, reduceMotion) ?? undefined;
        if (stop) canvas.classList.add("is-ready");
      });
    const hasIdle = typeof window.requestIdleCallback === "function";
    let idle = 0;
    const schedule = () => {
      idle = hasIdle
        ? window.requestIdleCallback(begin, { timeout: IDLE_TIMEOUT_MS })
        : window.setTimeout(begin, IDLE_FALLBACK_MS);
    };

    // Phones show the CSS glow first and build the 3D scene once the visitor
    // touches or scrolls, so compiling it doesn't block the first load.
    let wake: number | undefined;
    const wakeUp = () => {
      window.clearTimeout(wake);
      WAKE_EVENTS.forEach((e) => window.removeEventListener(e, wakeUp));
      schedule();
    };
    if (window.innerWidth < WIDE_MIN_PX) {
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
      WAKE_EVENTS.forEach((e) => window.removeEventListener(e, wakeUp));
      if (hasIdle) window.cancelIdleCallback(idle);
      else window.clearTimeout(idle);
      stop?.();
    };
  }, []);

  return <canvas ref={canvasRef} className="stage" aria-hidden="true" />;
}
