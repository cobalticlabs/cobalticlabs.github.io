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

/**
 * Spreads `count` points over the drawn pixels of a square RGBA image, in
 * -1 to 1 on both axes. The grid step adapts so a small drawing still gets
 * every point; any extra points double up with a little jitter.
 */
export function samplePoints(
  rgba: Uint8ClampedArray,
  size: number,
  count: number,
  random = Math.random,
): Float32Array {
  const out = new Float32Array(count * 2);
  const on = (x: number, y: number) => rgba[(y * size + x) * 4 + 3] > 128;
  let lit = 0;
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) if (on(x, y)) lit++;
  if (lit === 0) return out;

  const step = Math.max(1.5, Math.sqrt(lit / count));
  const points: number[] = [];
  for (let y = 0; y < size; y += step) {
    for (let x = 0; x < size; x += step) {
      if (on(x | 0, y | 0)) points.push((x / size) * 2 - 1, (y / size) * 2 - 1);
    }
  }
  const n = points.length / 2;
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
