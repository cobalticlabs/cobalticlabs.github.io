/** The home page plays a short intro once per visit, on wide screens only. */
export const INTRO_MEDIA =
  "(min-width: 760px) and (prefers-reduced-motion: no-preference)";

/** Fired when the intro word starts moving into place (or is skipped). */
export const INTRO_OUT_EVENT = "cl:intro-out";

export const INTRO_FROM = "COBALTIC";

/** When each step starts, in ms after the page first paints. */
export const INTRO_STEPS = {
  scramble: 2300,
  move: 3250,
  done: 4500,
  /** After the hero copy has finished rising in. */
  seen: 5400,
  /** If the page is still not running by now, skip straight to the end. */
  late: 1800,
};

const SCRAMBLE_GAP_MS = 85;
const SCRAMBLE_SPIN_MS = 400;
const SCRAMBLE_TICK_MS = 45;
const GLYPHS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";

export function scrambleLength(letters: number): number {
  return (letters - 1) * SCRAMBLE_GAP_MS + SCRAMBLE_SPIN_MS;
}

/**
 * The word `ms` into the scramble: each letter in turn flickers through
 * random glyphs, then settles on its letter in `to`.
 */
export function scrambleText(from: string, to: string, ms: number): string {
  let text = "";
  for (let i = 0; i < to.length; i++) {
    const local = ms - i * SCRAMBLE_GAP_MS;
    if (local < 0) text += from[i] ?? to[i];
    else if (local >= SCRAMBLE_SPIN_MS) text += to[i];
    else {
      const tick = Math.floor(local / SCRAMBLE_TICK_MS);
      // A cheap hash, so the flicker looks random but tests can predict it.
      const pick = Math.imul(i + 1, 2654435761) ^ Math.imul(tick + 1, 40503);
      text += GLYPHS[(pick >>> 0) % GLYPHS.length];
    }
  }
  return text;
}

const HOME = `${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/`;

/**
 * Runs in <head> before the page paints. The intro only plays on a first
 * visit that lands on the home page at the top; anything else marks it seen.
 */
export const introScript = `try{var h=document.documentElement,s=sessionStorage,p=location.pathname,k="cl-intro";if(s.getItem(k)||(p!==${JSON.stringify(HOME)}&&p!==${JSON.stringify(`${HOME}index.html`)})||location.hash)h.classList.add("intro-seen");else s.setItem(k,"1")}catch(e){}`;

export function introCanPlay(): boolean {
  return (
    !document.documentElement.classList.contains("intro-seen") &&
    window.matchMedia(INTRO_MEDIA).matches &&
    window.scrollY < 4
  );
}
