"use client";

import { useEffect, useRef } from "react";

const GLYPHS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
const STEP_MS = 45;
const SCRAMBLES_PER_CHAR = 4;
const NO_ANIMATION_DELAY_MS = 200;

function scrambled(text: string, revealed: number) {
  return [...text]
    .map((ch, i) =>
      i < revealed || ch === " "
        ? ch
        : GLYPHS[Math.floor(Math.random() * GLYPHS.length)],
    )
    .join("");
}

/**
 * Shows `text`, then scrambles it and settles it letter by letter once the
 * surrounding `.rise` entrance has finished. The real text is rendered on
 * the server and kept as the screen-reader text, so search engines and screen
 * readers never see the scramble.
 */
export function Decrypt({ text }: { text: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const inner = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const show = (t: string) => {
      if (inner.current) inner.current.textContent = t;
    };
    let timer: number | undefined;
    let revealed = 0;
    let tick = 0;
    const run = () => {
      timer = window.setInterval(() => {
        tick += 1;
        if (tick % SCRAMBLES_PER_CHAR === 0) revealed += 1;
        if (revealed >= text.length) {
          window.clearInterval(timer);
          show(text);
          return;
        }
        show(scrambled(text, revealed));
      }, STEP_MS);
    };

    const host = el.closest<HTMLElement>(".rise");
    const animated =
      host && getComputedStyle(host).animationName !== "none" ? host : null;
    let delay: number | undefined;
    if (animated) {
      show(scrambled(text, 0));
      animated.addEventListener("animationend", run, { once: true });
    } else {
      delay = window.setTimeout(run, NO_ANIMATION_DELAY_MS);
    }

    return () => {
      animated?.removeEventListener("animationend", run);
      window.clearTimeout(delay);
      window.clearInterval(timer);
    };
  }, [text]);

  return (
    <span ref={ref} className="decrypt">
      <span className="sr-only">{text}</span>
      <span ref={inner} aria-hidden="true">
        {text}
      </span>
    </span>
  );
}
