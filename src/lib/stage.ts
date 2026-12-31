import type { ShapeId } from "@/content/types";

export interface Band {
  top: number;
  bottom: number;
}

export interface Box {
  left: number;
  top: number;
  width: number;
  height: number;
}

/** What the particles draw: the hero atom, a service picture or the Co tile. */
export type Form = "atom" | ShapeId | "tile";

/** A form at a place on screen. `size` is the half-width it fills, in px. */
export interface Spot {
  x: number;
  y: number;
  size: number;
  form: Form;
}

/** Everything in viewport pixels, measured on each frame. */
export interface StageInput {
  width: number;
  height: number;
  /** Where the hero atom sits. */
  focus: Box;
  services: Band | null;
  /** The empty box beside the periodic table that the Co tile fills. */
  tile: Box | null;
  /** The service in view (or under the mouse). */
  shape: ShapeId;
}

/**
 * The particles go from one spot to the next as `mix` runs from 0 to 1. On
 * the way they scatter across the screen (`burst`), peaking halfway.
 */
export interface Pose {
  from: Spot;
  to: Spot;
  mix: number;
  burst: number;
}

export const WIDE_MIN_PX = 760;
export const FOLLOW_MIN_PX = 1100;
const ATOM_FILL = 0.47;

export function clamp(value: number, min = 0, max = 1): number {
  return Math.min(max, Math.max(min, value));
}

export function smoothstep(
  edge0: number,
  edge1: number,
  value: number,
): number {
  const t = clamp((value - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

export function atomSpot(focus: Box): Spot {
  return {
    x: focus.left + focus.width / 2,
    y: focus.top + focus.height / 2,
    size: Math.min(focus.width, focus.height) * ATOM_FILL,
    form: "atom",
  };
}

export function tileSpot(tile: Box): Spot {
  return {
    x: tile.left + tile.width / 2,
    y: tile.top + tile.height / 2,
    size: Math.min(tile.width, tile.height) / 2,
    form: "tile",
  };
}

/** Beside the services list, on the right, held on screen while it scrolls. */
export function parkedSpot(
  width: number,
  height: number,
  services: Band,
  shape: ShapeId,
): Spot {
  const size = Math.min(height * 0.22, width * 0.13, 190);
  return {
    x: width * 0.8,
    y: Math.min(height * 0.5, services.bottom - size - 32),
    size,
    form: shape,
  };
}

function travel(from: Spot, to: Spot, mix: number): Pose {
  return { from, to, mix, burst: Math.sin(mix * Math.PI) };
}

export function stagePose(input: StageInput): Pose {
  const { width, height, services, tile, shape } = input;
  const atom = atomSpot(input.focus);
  const end = tile && tileSpot(tile);
  const arrive = tile ? smoothstep(height * 0.95, height * 0.45, tile.top) : 0;

  // Narrow screens have no room beside the services: the atom scrolls away
  // with the hero and the particles come back for the tile.
  if (width < FOLLOW_MIN_PX || !services) {
    return end && arrive > 0
      ? travel(atom, end, arrive)
      : travel(atom, atom, 0);
  }

  const parked = parkedSpot(width, height, services, shape);
  if (end && arrive > 0) return travel(parked, end, arrive);
  const enter = smoothstep(height * 0.85, height * 0.35, services.top);
  return travel(atom, parked, enter);
}
