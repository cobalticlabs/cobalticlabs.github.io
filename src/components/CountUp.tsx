"use client";

import { useEffect, useRef } from "react";

const DURATION_MS = 1400;
const MIN_TO_ANIMATE = 10;

/**
 * Counts a stat like "40%" up from zero when it scrolls into view. Values
 * that don't start with a number, or are too small to be worth counting,
 * are shown as they are.
 */
export function CountUp({ value }: { value: string }) {
  const ref = useRef<HTMLElement>(null);
  const inner = useRef<HTMLSpanElement>(null);
  const match = /^(\d+)(.*)$/.exec(value);
  const target = match ? Number(match[1]) : 0;
  const suffix = match ? match[2] : "";

  useEffect(() => {
    const el = ref.current;
    if (!el || target < MIN_TO_ANIMATE) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const show = (t: string) => {
      if (inner.current) inner.current.textContent = t;
    };
    show(`0${suffix}`);
    let frame = 0;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        observer.disconnect();
        const start = performance.now();
        const step = (now: number) => {
          const t = Math.min((now - start) / DURATION_MS, 1);
          const eased = 1 - Math.pow(1 - t, 3);
          show(`${Math.round(target * eased)}${suffix}`);
          if (t < 1) frame = requestAnimationFrame(step);
        };
        frame = requestAnimationFrame(step);
      },
      { threshold: 0.6 },
    );
    observer.observe(el);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [target, suffix]);

  return (
    <b ref={ref}>
      <span className="sr-only">{value}</span>
      <span ref={inner} aria-hidden="true">
        {value}
      </span>
    </b>
  );
}
