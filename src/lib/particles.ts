import type { ShapeId } from "@/content/types";

/** Cobalt has 27 electrons, in shells of 2, 8, 15 and 2. */
export const SHELL_ELECTRONS = [2, 8, 15, 2];

export interface Shell {
  radius: number;
  /** Angular speed, so the inner shells turn faster. */
  speed: number;
  cosTilt: number;
  sinTilt: number;
  cosTurn: number;
  sinTurn: number;
}

function shell(radius: number, tilt: number, turn: number): Shell {
  return {
    radius,
    speed: 0.9 / radius,
    cosTilt: Math.cos(tilt),
    sinTilt: Math.sin(tilt),
    cosTurn: Math.cos(turn),
    sinTurn: Math.sin(turn),
  };
}

export const SHELLS: Shell[] = [
  shell(0.34, 1.15, 0.3),
  shell(0.56, 0.42, 0),
  shell(0.78, 0.42, 1.05),
  shell(1, 0.42, 2.1),
];

/** A point on a shell's ring, in atom units (the outer shell has radius 1). */
export function ringPoint(s: Shell, angle: number, out: number[]): number[] {
  const x = s.radius * Math.cos(angle);
  const flat = s.radius * Math.sin(angle);
  const y = -flat * s.sinTilt;
  const z = flat * s.cosTilt;
  out[0] = x * s.cosTurn - y * s.sinTurn;
  out[1] = x * s.sinTurn + y * s.cosTurn;
  out[2] = z;
  return out;
}

export const NUCLEUS = 0;
export const RING = 1;
export const ELECTRON = 2;
export const DUST = 3;

const NUCLEUS_SHARE = 0.15;
const DUST_SHARE = 0.08;
const TAU = Math.PI * 2;

/** Every particle, as parallel arrays so a frame allocates nothing. */
export interface Atom {
  count: number;
  kind: Uint8Array;
  /** Electrons: which shell, and where on it they start. */
  shell: Uint8Array;
  angle: Float32Array;
  /** Everything else: a resting place in the atom. */
  x: Float32Array;
  y: Float32Array;
  z: Float32Array;
  /** A spot on screen (0 to 1) used before the atom forms and in a burst. */
  starX: Float32Array;
  starY: Float32Array;
  phase: Float32Array;
  /** How late this particle joins the atom, in seconds. */
  delay: Float32Array;
  bright: Uint8Array;
}

export function buildAtom(count: number, random = Math.random): Atom {
  const atom: Atom = {
    count,
    kind: new Uint8Array(count),
    shell: new Uint8Array(count),
    angle: new Float32Array(count),
    x: new Float32Array(count),
    y: new Float32Array(count),
    z: new Float32Array(count),
    starX: new Float32Array(count),
    starY: new Float32Array(count),
    phase: new Float32Array(count),
    delay: new Float32Array(count),
    bright: new Uint8Array(count),
  };
  const ball = (i: number, radius: number) => {
    const a = random() * TAU;
    const u = random() * 2 - 1;
    const q = Math.sqrt(1 - u * u);
    atom.x[i] = radius * q * Math.cos(a);
    atom.y[i] = radius * u;
    atom.z[i] = radius * q * Math.sin(a);
  };

  let i = 0;
  SHELL_ELECTRONS.forEach((electrons, s) => {
    for (let k = 0; k < electrons; k++, i++) {
      atom.kind[i] = ELECTRON;
      atom.shell[i] = s;
      atom.angle[i] = (k / electrons) * TAU + s;
    }
  });

  const nucleus = Math.round(count * NUCLEUS_SHARE);
  const dust = Math.round(count * DUST_SHARE);
  const rings = count - i - nucleus - dust;
  const total = SHELLS.reduce((sum, s) => sum + s.radius, 0);
  const point = [0, 0, 0];

  for (let k = 0; k < nucleus; k++, i++) {
    atom.kind[i] = NUCLEUS;
    ball(i, 0.17 * Math.cbrt(random()));
  }
  for (let k = 0; k < rings; k++, i++) {
    // Longer rings get more particles, so every ring looks as dense.
    let f = random() * total;
    let s = 0;
    while (s < SHELLS.length - 1 && f > SHELLS[s].radius) {
      f -= SHELLS[s].radius;
      s++;
    }
    ringPoint(SHELLS[s], random() * TAU, point);
    atom.kind[i] = RING;
    atom.x[i] = point[0] + (random() - 0.5) * 0.025;
    atom.y[i] = point[1] + (random() - 0.5) * 0.025;
    atom.z[i] = point[2] + (random() - 0.5) * 0.025;
  }
  for (; i < count; i++) {
    atom.kind[i] = DUST;
    ball(i, 0.3 + random() * 0.95);
  }

  for (let k = 0; k < count; k++) {
    atom.starX[k] = random();
    atom.starY[k] = random();
    atom.phase[k] = random() * TAU;
    atom.delay[k] = random() * 0.6;
    atom.bright[k] = random() < 0.3 ? 1 : 0;
  }
  return atom;
}

type Inside = (x: number, y: number) => boolean;

/**
 * Lays a grid over a square drawing `size` px wide and keeps the cells that
 * fall on it, as -1 to 1 on both axes. The step adapts to the lit area so a
 * small drawing still gets every point; extra points double up with jitter.
 */
function gridSample(
  inside: Inside,
  size: number,
  lit: number,
  count: number,
  random: () => number,
): Float32Array {
  const out = new Float32Array(count * 2);
  if (lit <= 0) return out;
  const step = Math.max(1.5, Math.sqrt(lit / count));
  const points: number[] = [];
  for (let y = 0; y < size; y += step) {
    for (let x = 0; x < size; x += step) {
      if (inside(x, y)) points.push((x / size) * 2 - 1, (y / size) * 2 - 1);
    }
  }
  const n = points.length / 2;
  if (n === 0) return out;
  for (let k = n - 1; k > 0; k--) {
    const j = (random() * (k + 1)) | 0;
    [points[k * 2], points[j * 2]] = [points[j * 2], points[k * 2]];
    [points[k * 2 + 1], points[j * 2 + 1]] = [
      points[j * 2 + 1],
      points[k * 2 + 1],
    ];
  }
  for (let k = 0; k < count; k++) {
    const q = k % n;
    const jitter = k >= n ? 0.02 : 0;
    out[k * 2] = points[q * 2] + (random() - 0.5) * jitter;
    out[k * 2 + 1] = points[q * 2 + 1] + (random() - 0.5) * jitter;
  }
  return out;
}

/** Points on the drawn pixels of a square RGBA image (used for text). */
export function samplePoints(
  rgba: Uint8ClampedArray,
  size: number,
  count: number,
  random = Math.random,
): Float32Array {
  const on = (x: number, y: number) =>
    rgba[((y | 0) * size + (x | 0)) * 4 + 3] > 128;
  let lit = 0;
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) if (on(x, y)) lit++;
  return gridSample(on, size, lit, count, random);
}

/**
 * A shape made of simple marks, in a 320px square: rounded boxes (filled,
 * or outlined when `stroke` is set), dots and lines with round ends. Points
 * are worked out with maths, no canvas, so they cost almost nothing.
 */
export type Mark =
  | {
      type: "box";
      x: number;
      y: number;
      w: number;
      h: number;
      r: number;
      stroke?: number;
    }
  | { type: "dot"; x: number; y: number; r: number }
  | { type: "line"; x1: number; y1: number; x2: number; y2: number; w: number };

export const MARK_SIZE = 320;

const box = (x: number, y: number, w: number, h: number, r = 0): Mark => ({
  type: "box",
  x,
  y,
  w,
  h,
  r,
});
const frame = (
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
  stroke: number,
): Mark => ({ type: "box", x, y, w, h, r, stroke });
const dot = (x: number, y: number, r: number): Mark => ({
  type: "dot",
  x,
  y,
  r,
});
const line = (x1: number, y1: number, x2: number, y2: number, w: number) =>
  ({ type: "line", x1, y1, x2, y2, w }) as Mark;

/** Signed distance to a rounded box: negative inside, positive outside. */
function boxDistance(m: Extract<Mark, { type: "box" }>, x: number, y: number) {
  const hw = m.w / 2;
  const hh = m.h / 2;
  const qx = Math.abs(x - (m.x + hw)) - hw + m.r;
  const qy = Math.abs(y - (m.y + hh)) - hh + m.r;
  return (
    Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) +
    Math.min(Math.max(qx, qy), 0) -
    m.r
  );
}

export function onMark(m: Mark, x: number, y: number): boolean {
  if (m.type === "dot") return Math.hypot(x - m.x, y - m.y) <= m.r;
  if (m.type === "box") {
    const d = boxDistance(m, x, y);
    return m.stroke ? Math.abs(d) <= m.stroke / 2 : d <= 0;
  }
  const dx = m.x2 - m.x1;
  const dy = m.y2 - m.y1;
  const t = Math.max(
    0,
    Math.min(1, ((x - m.x1) * dx + (y - m.y1) * dy) / (dx * dx + dy * dy)),
  );
  return Math.hypot(x - (m.x1 + t * dx), y - (m.y1 + t * dy)) <= m.w / 2;
}

export function markArea(m: Mark): number {
  if (m.type === "dot") return Math.PI * m.r * m.r;
  if (m.type === "line")
    return (
      Math.hypot(m.x2 - m.x1, m.y2 - m.y1) * m.w + (Math.PI * m.w * m.w) / 4
    );
  if (m.stroke)
    return (2 * (m.w + m.h) - 8 * m.r + 2 * Math.PI * m.r) * m.stroke;
  return m.w * m.h - (4 - Math.PI) * m.r * m.r;
}

export function sampleMarks(
  marks: Mark[],
  count: number,
  random = Math.random,
): Float32Array {
  const lit = marks.reduce((sum, m) => sum + markArea(m), 0);
  const inside = (x: number, y: number) => marks.some((m) => onMark(m, x, y));
  return gridSample(inside, MARK_SIZE, lit, count, random);
}

const NET_NODES: [number, number, number][] = [
  [160, 160, 24],
  [70, 82, 12],
  [252, 70, 12],
  [276, 200, 12],
  [92, 252, 12],
  [186, 284, 10],
  [36, 172, 9],
  [196, 34, 9],
];
const NET_LINKS = [
  [0, 1],
  [0, 2],
  [0, 3],
  [0, 4],
  [0, 5],
  [1, 6],
  [1, 7],
  [7, 2],
  [2, 3],
  [3, 5],
  [5, 4],
  [4, 6],
];

/** The picture for each service: a browser window, a phone and a network. */
export const SERVICE_MARKS: Record<ShapeId, Mark[]> = {
  browser: [
    frame(16, 52, 288, 216, 18, 8),
    line(16, 98, 304, 98, 8),
    dot(44, 75, 7),
    dot(66, 75, 7),
    dot(88, 75, 7),
    box(116, 67, 160, 16, 8),
    box(44, 122, 150, 18),
    box(44, 154, 232, 8),
    box(44, 172, 196, 8),
    frame(44, 198, 108, 46, 8, 5),
    frame(168, 198, 108, 46, 8, 5),
  ],
  phone: [
    frame(98, 16, 124, 288, 26, 8),
    box(140, 32, 40, 10, 5),
    box(118, 60, 84, 40, 8),
    box(118, 114, 84, 7),
    box(118, 130, 60, 7),
    box(118, 154, 38, 38, 8),
    box(164, 154, 38, 38, 8),
    box(118, 200, 38, 38, 8),
    box(164, 200, 38, 38, 8),
    box(136, 280, 48, 6, 3),
  ],
  network: [
    ...NET_LINKS.map(([a, b]) =>
      line(
        NET_NODES[a][0],
        NET_NODES[a][1],
        NET_NODES[b][0],
        NET_NODES[b][1],
        5,
      ),
    ),
    ...NET_NODES.map(([x, y, r]) => dot(x, y, r)),
  ],
};
