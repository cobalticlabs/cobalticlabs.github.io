import { describe, expect, it } from "vitest";
import { hero } from "@/content/home";
import {
  INTRO_FROM,
  INTRO_STEPS,
  introScript,
  scrambleLength,
  scrambleText,
} from "./intro";

const TO = hero.word.toUpperCase();

describe("scrambleText", () => {
  it("starts on the brand and ends on the hero word", () => {
    expect(INTRO_FROM).toHaveLength(TO.length);
    expect(scrambleText(INTRO_FROM, TO, -1)).toBe(INTRO_FROM);
    expect(scrambleText(INTRO_FROM, TO, scrambleLength(TO.length))).toBe(TO);
  });

  it("settles one letter at a time, left to right", () => {
    const mid = scrambleText(INTRO_FROM, TO, 400);
    expect(mid[0]).toBe(TO[0]);
    expect(mid.slice(5)).toBe(INTRO_FROM.slice(5));
  });

  it("flickers the same way every time", () => {
    expect(scrambleText(INTRO_FROM, TO, 120)).toBe(
      scrambleText(INTRO_FROM, TO, 120),
    );
    expect(scrambleText(INTRO_FROM, TO, 120)).toHaveLength(TO.length);
  });

  it("finishes the scramble before the word moves into place", () => {
    expect(INTRO_STEPS.scramble + scrambleLength(TO.length)).toBeLessThan(
      INTRO_STEPS.move + 100,
    );
  });
});

describe("introScript", () => {
  function visit(pathname: string, { seen = false, hash = "" } = {}) {
    const classes = new Set<string>();
    const store = new Map<string, string>(seen ? [["cl-intro", "1"]] : []);
    const document = {
      documentElement: { classList: { add: (c: string) => classes.add(c) } },
    };
    const sessionStorage = {
      getItem: (key: string) => store.get(key) ?? null,
      setItem: (key: string, value: string) => store.set(key, value),
    };
    new Function("document", "sessionStorage", "location", introScript)(
      document,
      sessionStorage,
      { pathname, hash },
    );
    return {
      skipped: classes.has("intro-seen"),
      stored: store.has("cl-intro"),
    };
  }

  it("plays once, on a first visit to the home page", () => {
    expect(visit("/")).toEqual({ skipped: false, stored: true });
    expect(visit("/", { seen: true }).skipped).toBe(true);
  });

  it("skips on other pages and on links into the page", () => {
    expect(visit("/blog/")).toEqual({ skipped: true, stored: false });
    expect(visit("/", { hash: "#work" }).skipped).toBe(true);
  });
});
