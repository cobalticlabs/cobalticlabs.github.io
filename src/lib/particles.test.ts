import { describe, expect, it } from "vitest";
import {
  buildAtom,
  DUST,
  ELECTRON,
  NUCLEUS,
  ringPoint,
  samplePoints,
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
