import { describe, expect, it } from "vitest";
import { clamp, smoothstep, stagePose, type StageInput } from "./stage";

const desktop = (overrides: Partial<StageInput> = {}): StageInput => ({
  width: 1440,
  height: 900,
  focus: { left: 220, top: 80, width: 1000, height: 340 },
  services: { top: 1700, bottom: 2600 },
  tile: { left: 1000, top: 3400, width: 200, height: 200 },
  shape: "browser",
  ...overrides,
});

const phone = (overrides: Partial<StageInput> = {}): StageInput =>
  desktop({
    width: 390,
    height: 844,
    focus: { left: 16, top: 60, width: 358, height: 300 },
    tile: { left: 125, top: 3000, width: 140, height: 140 },
    ...overrides,
  });

describe("smoothstep", () => {
  it("eases from 0 to 1 between its edges, in either direction", () => {
    expect(smoothstep(0, 10, -5)).toBe(0);
    expect(smoothstep(0, 10, 5)).toBe(0.5);
    expect(smoothstep(0, 10, 15)).toBe(1);
    expect(smoothstep(10, 0, 0)).toBe(1);
  });

  it("clamps to the range", () => {
    expect(clamp(2)).toBe(1);
    expect(clamp(-1)).toBe(0);
  });
});

describe("stagePose on wide screens", () => {
  it("holds the atom in the middle of the hero at the top of the page", () => {
    const pose = stagePose(desktop());
    expect(pose.from.form).toBe("atom");
    expect(pose.mix).toBe(0);
    expect(pose.burst).toBe(0);
    expect(pose.from.x).toBe(720);
    expect(pose.from.y).toBe(250);
  });

  it("bursts on the way to the services, then forms the service in view", () => {
    const halfway = stagePose(
      desktop({ services: { top: 540, bottom: 1440 } }),
    );
    expect(halfway.to.form).toBe("browser");
    expect(halfway.mix).toBe(0.5);
    expect(halfway.burst).toBe(1);

    const parked = stagePose(desktop({ services: { top: 100, bottom: 1000 } }));
    expect(parked.mix).toBe(1);
    expect(parked.burst).toBeCloseTo(0);
    expect(parked.to.x).toBeCloseTo(1152);
    expect(parked.to.y).toBe(450);
  });

  it("keeps the service shape on screen", () => {
    for (const width of [1100, 1280, 1440, 1920]) {
      const { to } = stagePose(
        desktop({ width, services: { top: 100, bottom: 1000 } }),
      );
      expect(to.x + to.size).toBeLessThanOrEqual(width - 16);
    }
  });

  it("turns into the Co tile as the periodic table arrives", () => {
    const services = { top: -1800, bottom: -900 };
    const halfway = stagePose(
      desktop({
        services,
        tile: { left: 1000, top: 630, width: 200, height: 200 },
      }),
    );
    expect(halfway.from.form).toBe("browser");
    expect(halfway.to.form).toBe("tile");
    expect(halfway.burst).toBe(1);

    const landed = stagePose(
      desktop({
        services,
        tile: { left: 1000, top: 100, width: 200, height: 200 },
      }),
    );
    expect(landed.mix).toBe(1);
    expect(landed.to).toEqual({ x: 1100, y: 200, size: 100, form: "tile" });
  });
});

describe("stagePose on phones and tablets", () => {
  it("keeps the atom with the hero while the services pass", () => {
    const pose = stagePose(
      phone({ focus: { left: 16, top: -900, width: 358, height: 300 } }),
    );
    expect(pose.to.form).toBe("atom");
    expect(pose.to.y).toBeLessThan(0);
    expect(pose.burst).toBe(0);

    const tablet = stagePose(
      desktop({ width: 1000, services: { top: 100, bottom: 1000 } }),
    );
    expect(tablet.to.form).toBe("atom");
  });

  it("comes back for the tile", () => {
    const pose = stagePose(
      phone({
        focus: { left: 16, top: -3000, width: 358, height: 300 },
        tile: { left: 125, top: 590.8, width: 140, height: 140 },
      }),
    );
    expect(pose.from.form).toBe("atom");
    expect(pose.to.form).toBe("tile");
    expect(pose.mix).toBeCloseTo(0.5);
  });
});
