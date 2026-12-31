"use client";

import { useEffect, useRef } from "react";
import { hero } from "@/content/home";
import {
  INTRO_FROM,
  INTRO_OUT_EVENT,
  INTRO_STEPS,
  introCanPlay,
  scrambleLength,
  scrambleText,
} from "@/lib/intro";

const TO = hero.word.toUpperCase();
const SCROLL_KEYS = new Set([
  " ",
  "PageDown",
  "PageUp",
  "ArrowDown",
  "ArrowUp",
  "Home",
  "End",
]);

/**
 * The first-visit intro on the home page: a cobalt dot stretches into a bar,
 * COBALTIC tumbles out of it and scrambles into the hero word, which then
 * flies into its place in the hero. CSS runs the first part from the first
 * paint; this runs the scramble and the move, and lets visitors skip.
 */
export function Intro() {
  const dotRef = useRef<HTMLSpanElement>(null);
  const wordRef = useRef<HTMLSpanElement>(null);
  const skipRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const html = document.documentElement;
    const dot = dotRef.current;
    const word = wordRef.current;
    const skip = skipRef.current;
    if (!dot || !word || !skip) return;
    const letters = Array.from(word.children);
    const timers: number[] = [];
    let frame = 0;
    let over = false;
    let cancelled = false;

    const write = (text: string) =>
      letters.forEach((el, i) => {
        if (el.textContent !== text[i]) el.textContent = text[i];
      });
    const stopScroll = (e: Event) => e.preventDefault();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") finish();
      else if (
        SCROLL_KEYS.has(e.key) &&
        !(e.target instanceof HTMLButtonElement)
      )
        e.preventDefault();
    };
    const unlock = () => {
      window.removeEventListener("wheel", stopScroll);
      window.removeEventListener("touchmove", stopScroll);
      window.removeEventListener("keydown", onKey);
    };
    const clear = () => {
      timers.forEach((t) => window.clearTimeout(t));
      timers.length = 0;
      cancelAnimationFrame(frame);
      unlock();
    };
    const goOut = () => {
      if (html.classList.contains("intro-out")) return;
      html.classList.add("intro-out");
      window.dispatchEvent(new Event(INTRO_OUT_EVENT));
    };
    // Skipped, or not playing at all: jump straight to the end.
    function finish() {
      if (over) return;
      over = true;
      clear();
      write(TO);
      goOut();
      html.classList.add("intro-done", "intro-seen");
    }

    if (!introCanPlay()) {
      finish();
      return;
    }

    window.addEventListener("wheel", stopScroll, { passive: false });
    window.addEventListener("touchmove", stopScroll, { passive: false });
    window.addEventListener("keydown", onKey);
    skip.addEventListener("click", finish);

    const scramble = () => {
      const begin = performance.now();
      const length = scrambleLength(TO.length);
      const tick = (now: number) => {
        const ms = now - begin;
        write(scrambleText(INTRO_FROM, TO, ms));
        frame = ms < length ? requestAnimationFrame(tick) : 0;
      };
      frame = requestAnimationFrame(tick);
    };

    const move = () => {
      const target = document.querySelector(".hero__word");
      if (target) {
        const from = word.getBoundingClientRect();
        const to = target.getBoundingClientRect();
        const dx = to.left + to.width / 2 - (from.left + from.width / 2);
        const dy = to.top + to.height / 2 - (from.top + from.height / 2);
        const scale = from.height ? to.height / from.height : 1;
        word.style.transform = `translate(${dx}px, ${dy}px) scale(${scale})`;
      }
      goOut();
    };

    const done = () => {
      over = true;
      unlock();
      write(TO);
      html.classList.add("intro-done");
    };

    // Time the steps from when the CSS part started, not from when this ran.
    const animation = dot.getAnimations()[0];
    (animation ? animation.ready : Promise.resolve()).then(() => {
      if (cancelled || over) return;
      const start =
        typeof animation?.startTime === "number"
          ? animation.startTime
          : performance.now();
      if (performance.now() - start > INTRO_STEPS.late) {
        finish();
        return;
      }
      const at = (ms: number, step: () => void) =>
        timers.push(
          window.setTimeout(step, Math.max(0, start + ms - performance.now())),
        );
      at(INTRO_STEPS.scramble, scramble);
      at(INTRO_STEPS.move, move);
      at(INTRO_STEPS.done, done);
      at(INTRO_STEPS.seen, () => html.classList.add("intro-seen"));
    });

    return () => {
      cancelled = true;
      clear();
      if (over) html.classList.add("intro-seen");
      skip.removeEventListener("click", finish);
    };
  }, []);

  return (
    <div className="intro">
      <div className="intro__stage" aria-hidden="true">
        <span ref={dotRef} className="intro__dot" />
        <span ref={wordRef} className="intro__word bigword">
          {[...INTRO_FROM].map((letter, i) => (
            <span
              key={i}
              className="bigword__l"
              style={{ "--i": i } as React.CSSProperties}
            >
              {letter}
            </span>
          ))}
        </span>
      </div>
      <button ref={skipRef} type="button" className="intro__skip">
        Skip intro
      </button>
    </div>
  );
}
