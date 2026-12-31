import { describe, expect, it } from "vitest";
import {
  buildAtom,
  DUST,
  ELECTRON,
  NUCLEUS,
  MARK_SIZE,
  markArea,
  onMark,
  ringPoint,
  sampleMarks,
  samplePoints,
  SERVICE_MARKS,
  SHELL_ELECTRONS,
  SHELLS,
} from "./particles";

/** A repeatable stand-in for Math.random. */
function seeded(seed = 1) {
  return () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
}

describe("buildAtom", () => {
  const atom = buildAtom(2600, seeded());
  const count = (kind: number) => atom.kind.filter((k) => k === kind).length;

  it("gives cobalt its 27 electrons in shells of 2, 8, 15 and 2", () => {
    expect(count(ELECTRON)).toBe(27);
    const perShell = SHELLS.map(
      (_, s) =>
        atom.kind.filter((k, i) => k === ELECTRON && atom.shell[i] === s)
          .length,
    );
    expect(perShell).toEqual(SHELL_ELECTRONS);
  });

  it("uses every particle", () => {
    expect(atom.count).toBe(2600);
    expect(count(NUCLEUS)).toBe(390);
    expect(count(DUST)).toBe(208);
  });

  it("keeps the atom inside its outer shell", () => {
    for (let i = 0; i < atom.count; i++) {
      if (atom.kind[i] === ELECTRON) continue;
      expect(Math.hypot(atom.x[i], atom.y[i], atom.z[i])).toBeLessThan(1.3);
    }
  });
});

describe("ringPoint", () => {
  it("stays on the shell at any angle", () => {
    const out = [0, 0, 0];
    for (const s of SHELLS) {
      for (const angle of [0, 1, 2.5, 4]) {
        ringPoint(s, angle, out);
        expect(Math.hypot(out[0], out[1], out[2])).toBeCloseTo(s.radius);
      }
    }
  });
});

describe("samplePoints", () => {
  // A 40px square drawn in the middle of an 80px image.
  const size = 80;
  const rgba = new Uint8ClampedArray(size * size * 4);
  for (let y = 20; y < 60; y++)
    for (let x = 20; x < 60; x++) rgba[(y * size + x) * 4 + 3] = 255;

  it("puts every point on the drawing", () => {
    for (const count of [100, 5000]) {
      const points = samplePoints(rgba, size, count, seeded(3));
      expect(points).toHaveLength(count * 2);
      for (const value of points) {
        expect(value).toBeGreaterThanOrEqual(-0.52);
        expect(value).toBeLessThanOrEqual(0.52);
      }
    }
  });

  it("returns the centre for an empty drawing instead of failing", () => {
    const points = samplePoints(new Uint8ClampedArray(16), 2, 3);
    expect(Array.from(points)).toEqual([0, 0, 0, 0, 0, 0]);
  });
});

describe("service shapes", () => {
  it("tells inside from outside for each kind of mark", () => {
    const outline = {
      type: "box",
      x: 0,
      y: 0,
      w: 100,
      h: 50,
      r: 10,
      stroke: 4,
    } as const;
    expect(onMark(outline, 50, 1)).toBe(true);
    expect(onMark(outline, 50, 25)).toBe(false);
    expect(onMark({ ...outline, stroke: undefined }, 50, 25)).toBe(true);
    expect(onMark({ type: "dot", x: 10, y: 10, r: 5 }, 13, 13)).toBe(true);
    const line = { type: "line", x1: 0, y1: 0, x2: 100, y2: 0, w: 6 } as const;
    expect(onMark(line, 50, 2.9)).toBe(true);
    expect(onMark(line, 50, 3.5)).toBe(false);
  });

  it("measures area close to a pixel count", () => {
    const filled = { type: "box", x: 0, y: 0, w: 40, h: 20, r: 6 } as const;
    let lit = 0;
    for (let y = 0; y < 20; y += 0.25)
      for (let x = 0; x < 40; x += 0.25) if (onMark(filled, x, y)) lit++;
    expect(lit / 16).toBeCloseTo(markArea(filled), -1);
  });

  it("puts every particle on the browser, phone and network", () => {
    for (const [name, marks] of Object.entries(SERVICE_MARKS)) {
      const points = sampleMarks(marks, 1400, seeded(5));
      expect(points, name).toHaveLength(2800);
      for (let i = 0; i < points.length; i += 2) {
        const x = ((points[i] + 1) / 2) * MARK_SIZE;
        const y = ((points[i + 1] + 1) / 2) * MARK_SIZE;
        // Doubled-up points get a little jitter (up to 1% of the size).
        const near = marks.some(
          (m) =>
            onMark(m, x, y) ||
            onMark(m, x + 3.2, y) ||
            onMark(m, x - 3.2, y) ||
            onMark(m, x, y + 3.2) ||
            onMark(m, x, y - 3.2),
        );
        expect(near, name).toBe(true);
      }
    }
  });
});
