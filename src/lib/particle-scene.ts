import type { ShapeId } from "@/content/types";
import {
  buildAtom,
  DUST,
  ELECTRON,
  NUCLEUS,
  ringPoint,
  samplePoints,
  SHELLS,
} from "./particles";
import {
  clamp,
  stagePose,
  WIDE_MIN_PX,
  type Band,
  type Box,
  type Form,
  type Spot,
} from "./stage";

const COUNT_WIDE = 2600;
const COUNT_SMALL = 1400;
const SAMPLE_PX = 320;
const MAX_DPR = 2;
const PERSPECTIVE = 4;
const SPIN = 0.18;
const PITCH = 0.18;
const REPEL_PX = 110;
const REPEL_PUSH = 28;
const FADE_IN_S = 0.4;
const GATHER_AFTER_S = 0.5;
const GATHER_S = 1.5;
const GLOW_IN_S = 2.1;
const BURST_DIM = 0.55;
const FLAT_DOT = 1.9;
const EDGE = 10;

// Cobalt & Copper: copper electrons, a bone nucleus, cobalt rings by depth.
const INKS = [
  { color: "#c9773f", alpha: 1 },
  { color: "#ece8e1", alpha: 0.9 },
  { color: "#8a9ef5", alpha: 0.95 },
  { color: "#4a68ff", alpha: 0.85 },
  { color: "#2446e6", alpha: 0.8 },
  { color: "#a7abb4", alpha: 0.55 },
];
const COPPER = 0;
const BONE = 1;
const NEAR = 2;
const MIDDLE = 3;
const FAR = 4;
const STEEL = 5;
const GLOW_RGB = "36, 70, 230";

type Flat = Exclude<Form, "atom">;
type Pen = CanvasRenderingContext2D;

function box(g: Pen, x: number, y: number, w: number, h: number, r: number) {
  g.beginPath();
  if (g.roundRect) g.roundRect(x, y, w, h, r);
  else g.rect(x, y, w, h);
}

function dot(g: Pen, x: number, y: number, r: number) {
  g.beginPath();
  g.arc(x, y, r, 0, Math.PI * 2);
  g.fill();
}

/** Each flat form, drawn in white on a 320px square and then sampled. */
const DRAWINGS: Record<Flat, (g: Pen, font: string) => void> = {
  tile(g, font) {
    g.lineWidth = 9;
    box(g, 14, 14, 292, 292, 30);
    g.stroke();
    if ("fontStretch" in g) g.fontStretch = "expanded";
    g.font = `800 52px ${font}`;
    g.fillText("27", 44, 92);
    g.textAlign = "center";
    g.font = `800 150px ${font}`;
    g.fillText("Co", 160, 221);
    g.font = `700 38px ${font}`;
    g.fillText("Cobalt", 160, 276);
  },
  browser(g) {
    g.lineWidth = 8;
    box(g, 16, 52, 288, 216, 18);
    g.stroke();
    g.beginPath();
    g.moveTo(16, 98);
    g.lineTo(304, 98);
    g.stroke();
    for (const x of [44, 66, 88]) dot(g, x, 75, 7);
    box(g, 116, 67, 160, 16, 8);
    g.fill();
    g.fillRect(44, 122, 150, 18);
    g.fillRect(44, 154, 232, 8);
    g.fillRect(44, 172, 196, 8);
    g.lineWidth = 5;
    box(g, 44, 198, 108, 46, 8);
    g.stroke();
    box(g, 168, 198, 108, 46, 8);
    g.stroke();
  },
  phone(g) {
    g.lineWidth = 8;
    box(g, 98, 16, 124, 288, 26);
    g.stroke();
    box(g, 140, 32, 40, 10, 5);
    g.fill();
    box(g, 118, 60, 84, 40, 8);
    g.fill();
    g.fillRect(118, 114, 84, 7);
    g.fillRect(118, 130, 60, 7);
    for (const [x, y] of [
      [118, 154],
      [164, 154],
      [118, 200],
      [164, 200],
    ]) {
      box(g, x, y, 38, 38, 8);
      g.fill();
    }
    box(g, 136, 280, 48, 6, 3);
    g.fill();
  },
  network(g) {
    const nodes = [
      [160, 160, 24],
      [70, 82, 12],
      [252, 70, 12],
      [276, 200, 12],
      [92, 252, 12],
      [186, 284, 10],
      [36, 172, 9],
      [196, 34, 9],
    ];
    const links = [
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
    g.lineWidth = 5;
    for (const [a, b] of links) {
      g.beginPath();
      g.moveTo(nodes[a][0], nodes[a][1]);
      g.lineTo(nodes[b][0], nodes[b][1]);
      g.stroke();
    }
    for (const [x, y, r] of nodes) dot(g, x, y, r);
  },
};

function isShape(value: string | undefined): value is ShapeId {
  return value === "browser" || value === "phone" || value === "network";
}

/** A box in page pixels, so scrolling needs no layout reads. */
function pageBox(el: Element | null): Box | null {
  if (!el) return null;
  const r = el.getBoundingClientRect();
  return {
    left: r.left + window.scrollX,
    top: r.top + window.scrollY,
    width: r.width,
    height: r.height,
  };
}

function inView(b: Box, scroll: number): Box {
  return { ...b, top: b.top - scroll, left: b.left - window.scrollX };
}

function band(b: Box | null, scroll: number): Band | null {
  return b && { top: b.top - scroll, bottom: b.top + b.height - scroll };
}

function easeInOut(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2;
}

export function startParticleScene(
  canvas: HTMLCanvasElement,
  reduceMotion: boolean,
): () => void {
  const ctx = canvas.getContext("2d");
  if (!ctx) return () => {};

  const count = window.innerWidth < WIDE_MIN_PX ? COUNT_SMALL : COUNT_WIDE;
  const atom = buildAtom(count);
  const font =
    getComputedStyle(document.documentElement)
      .getPropertyValue("--font-archivo")
      .trim() || "sans-serif";

  const sample = (form: Flat) => {
    const paper = document.createElement("canvas");
    paper.width = paper.height = SAMPLE_PX;
    const g = paper.getContext("2d", { willReadFrequently: true });
    if (!g) return new Float32Array(count * 2);
    g.fillStyle = g.strokeStyle = "#fff";
    g.lineCap = "round";
    DRAWINGS[form](g, font);
    return samplePoints(
      g.getImageData(0, 0, SAMPLE_PX, SAMPLE_PX).data,
      SAMPLE_PX,
      count,
    );
  };
  const targets = {} as Record<Flat, Float32Array>;
  for (const form of Object.keys(DRAWINGS) as Flat[])
    targets[form] = sample(form);

  // The tile has text: draw it again once the brand font is ready.
  let alive = true;
  document.fonts
    ?.load(`800 150px ${font}`)
    .then(() => {
      if (alive) targets.tile = sample("tile");
    })
    .catch(() => {});

  // Layout, measured once and again whenever the page changes size.
  const focusEl = document.querySelector("[data-stage-focus]");
  const servicesEl = document.querySelector("[data-stage='services']");
  const tileEl = document.querySelector("[data-stage='tile']");
  const rows = Array.from(
    document.querySelectorAll<HTMLElement>("[data-shape]"),
  );
  let layout = {
    focus: pageBox(focusEl),
    services: pageBox(servicesEl),
    tile: pageBox(tileEl),
    rows: [] as { shape: ShapeId; middle: number }[],
  };
  const relayout = () => {
    layout = {
      focus: pageBox(focusEl),
      services: pageBox(servicesEl),
      tile: pageBox(tileEl),
      rows: rows.flatMap((row) => {
        const shape = row.dataset.shape;
        const b = pageBox(row);
        return isShape(shape) && b
          ? [{ shape, middle: b.top + b.height / 2 }]
          : [];
      }),
    };
  };
  relayout();
  const observer = new ResizeObserver(relayout);
  observer.observe(document.body);

  let hovered: ShapeId | null = null;
  const onRowEnter = (e: PointerEvent) => {
    const shape = (e.currentTarget as HTMLElement).dataset.shape;
    if (isShape(shape)) hovered = shape;
  };
  const onRowLeave = () => {
    hovered = null;
  };
  for (const row of rows) {
    row.addEventListener("pointerenter", onRowEnter);
    row.addEventListener("pointerleave", onRowLeave);
  }
  const shapeInView = (scroll: number): ShapeId => {
    if (hovered) return hovered;
    const middle = scroll + window.innerHeight / 2;
    let best: ShapeId = "browser";
    let distance = Infinity;
    for (const row of layout.rows) {
      const d = Math.abs(row.middle - middle);
      if (d < distance) {
        best = row.shape;
        distance = d;
      }
    }
    return best;
  };

  let width = 0;
  let height = 0;
  const resize = () => {
    width = window.innerWidth;
    height = window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, MAX_DPR);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };
  resize();

  const mouse = { x: -1e4, y: -1e4, yaw: 0, pitch: 0 };
  const onPointerMove = (e: PointerEvent) => {
    if (e.pointerType !== "mouse") return;
    mouse.x = e.clientX;
    mouse.y = e.clientY;
  };
  const onMouseLeave = () => {
    mouse.x = mouse.y = -1e4;
  };

  // Per-colour batches of x, y, size, filled each frame without allocating.
  const batches = INKS.map(() => new Float32Array(count * 3));
  const filled = new Int32Array(INKS.length);
  const point = [0, 0, 0];
  const a = [0, 0, 0, 0];
  const b = [0, 0, 0, 0];
  const startedAt = performance.now() / 1000;

  const glow = (x: number, y: number, r: number, alpha: number) => {
    if (alpha < 0.01 || r < 1) return;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, `rgba(${GLOW_RGB}, ${alpha})`);
    g.addColorStop(1, `rgba(${GLOW_RGB}, 0)`);
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  };

  const draw = (now: number) => {
    const t = now / 1000;
    const age = reduceMotion ? 99 : t - startedAt;
    const scroll = window.scrollY;
    const focus = layout.focus
      ? inView(layout.focus, scroll)
      : { left: 0, top: 0, width, height: height * 0.5 };
    const pose = stagePose({
      width,
      height,
      focus,
      services: band(layout.services, scroll),
      tile: layout.tile && inView(layout.tile, scroll),
      shape: shapeInView(scroll),
    });
    const mix = reduceMotion ? Math.round(pose.mix) : pose.mix;
    const burst = reduceMotion ? 0 : pose.burst;

    const hasMouse = mouse.x > -1e3 && !reduceMotion;
    mouse.yaw +=
      ((hasMouse ? (mouse.x / width - 0.5) * 0.8 : 0) - mouse.yaw) * 0.05;
    mouse.pitch +=
      ((hasMouse ? (mouse.y / height - 0.5) * 0.5 : 0) - mouse.pitch) * 0.05;
    const yaw = (reduceMotion ? 0.4 : t * SPIN) + mouse.yaw;
    const pitch = PITCH + mouse.pitch;
    const cosY = Math.cos(yaw);
    const sinY = Math.sin(yaw);
    const cosP = Math.cos(pitch);
    const sinP = Math.sin(pitch);
    const clock = reduceMotion ? 0 : t;

    // Where particle i sits in a spot: x, y, dot size and colour into `out`.
    const place = (spot: Spot, i: number, out: number[]) => {
      const kind = atom.kind[i];
      if (spot.form !== "atom") {
        const to = targets[spot.form];
        out[0] = spot.x + to[i * 2] * spot.size;
        out[1] = spot.y + to[i * 2 + 1] * spot.size;
        out[2] = FLAT_DOT;
        out[3] =
          kind === ELECTRON
            ? COPPER
            : kind === NUCLEUS
              ? BONE
              : kind === DUST
                ? STEEL
                : NEAR;
        return;
      }
      let x: number, y: number, z: number;
      if (kind === ELECTRON) {
        const s = SHELLS[atom.shell[i]];
        ringPoint(s, atom.angle[i] + clock * s.speed, point);
        [x, y, z] = point;
      } else {
        x = atom.x[i];
        y = atom.y[i];
        z = atom.z[i];
      }
      const x1 = x * cosY + z * sinY;
      const z1 = -x * sinY + z * cosY;
      const y1 = y * cosP - z1 * sinP;
      const depth = y * sinP + z1 * cosP;
      const scale = PERSPECTIVE / (PERSPECTIVE - depth);
      out[0] = spot.x + x1 * spot.size * scale;
      out[1] = spot.y + y1 * spot.size * scale;
      if (kind === ELECTRON) {
        out[2] = 3.2 * scale;
        out[3] = COPPER;
      } else if (kind === NUCLEUS) {
        out[2] = 1.9 * scale;
        out[3] = BONE;
      } else if (kind === DUST) {
        out[2] = 1;
        out[3] = STEEL;
      } else {
        out[2] = 1.45 * scale;
        out[3] = depth > 0.3 ? NEAR : depth > -0.3 ? MIDDLE : FAR;
      }
    };

    ctx.clearRect(0, 0, width, height);
    const warm = reduceMotion ? 1 : clamp((age - GATHER_AFTER_S) / GLOW_IN_S);
    const calm = (1 - burst) * warm;
    const glowOf = (s: Spot) => (s.form === "atom" ? 0.28 : 0.18);
    glow(
      pose.from.x,
      pose.from.y,
      pose.from.size * 1.3,
      glowOf(pose.from) * (1 - mix) * calm,
    );
    glow(
      pose.to.x,
      pose.to.y,
      pose.to.size * 1.3,
      glowOf(pose.to) * mix * calm,
    );

    filled.fill(0);
    const moving = mix > 0 && mix < 1;
    for (let i = 0; i < count; i++) {
      place(mix < 1 ? pose.from : pose.to, i, a);
      let x = a[0];
      let y = a[1];
      let size = a[2];
      let ink = a[3];
      if (moving) {
        place(pose.to, i, b);
        x += (b[0] - x) * mix;
        y += (b[1] - y) * mix;
        size += (b[2] - size) * mix;
        if (mix > 0.5) ink = b[3];
      }
      const starX =
        atom.starX[i] * width + Math.sin(t * 0.3 + atom.phase[i]) * 6;
      const starY =
        atom.starY[i] * height + Math.cos(t * 0.25 + atom.phase[i]) * 6;
      if (burst > 0) {
        x += (starX - x) * burst;
        y += (starY - y) * burst;
      }
      const gather = reduceMotion
        ? 1
        : easeInOut(clamp((age - GATHER_AFTER_S - atom.delay[i]) / GATHER_S));
      if (gather < 1) {
        x = starX + (x - starX) * gather;
        y = starY + (y - starY) * gather;
        if (gather < 0.55) {
          ink =
            atom.kind[i] === ELECTRON ? COPPER : atom.bright[i] ? BONE : STEEL;
          size = atom.kind[i] === DUST ? 0.9 : 1.3;
        }
      } else if (hasMouse) {
        const dx = x - mouse.x;
        const dy = y - mouse.y;
        const d2 = dx * dx + dy * dy;
        if (d2 < REPEL_PX * REPEL_PX && d2 > 0.01) {
          const d = Math.sqrt(d2);
          const push = ((REPEL_PX - d) / REPEL_PX) * REPEL_PUSH;
          x += (dx / d) * push;
          y += (dy / d) * push;
        }
      }
      if (x < -EDGE || x > width + EDGE || y < -EDGE || y > height + EDGE)
        continue;
      const batch = batches[ink];
      const o = filled[ink]++ * 3;
      batch[o] = x;
      batch[o + 1] = y;
      batch[o + 2] = size;
    }

    const fade = clamp(age / FADE_IN_S) * (1 - BURST_DIM * burst);
    for (let k = 0; k < INKS.length; k++) {
      ctx.fillStyle = INKS[k].color;
      ctx.globalAlpha = INKS[k].alpha * fade;
      const batch = batches[k];
      for (let j = 0; j < filled[k]; j++) {
        const o = j * 3;
        const s = batch[o + 2];
        ctx.fillRect(batch[o] - s / 2, batch[o + 1] - s / 2, s, s);
      }
    }
    ctx.globalAlpha = 1;
  };

  let frame = 0;
  const tick = (now: number) => {
    frame = 0;
    if (document.hidden) return;
    draw(now);
    frame = requestAnimationFrame(tick);
  };
  const play = () => {
    if (reduceMotion || frame || document.hidden) return;
    frame = requestAnimationFrame(tick);
  };

  let still = 0;
  const redraw = () => {
    if (still) return;
    still = requestAnimationFrame((now) => {
      still = 0;
      draw(now);
    });
  };
  const onResize = () => {
    resize();
    relayout();
    if (reduceMotion) redraw();
  };

  window.addEventListener("resize", onResize);
  document.addEventListener("visibilitychange", play);
  if (reduceMotion) {
    window.addEventListener("scroll", redraw, { passive: true });
    redraw();
  } else {
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    document.addEventListener("mouseleave", onMouseLeave);
    play();
  }

  return () => {
    alive = false;
    cancelAnimationFrame(frame);
    cancelAnimationFrame(still);
    observer.disconnect();
    window.removeEventListener("resize", onResize);
    window.removeEventListener("scroll", redraw);
    window.removeEventListener("pointermove", onPointerMove);
    document.removeEventListener("mouseleave", onMouseLeave);
    document.removeEventListener("visibilitychange", play);
    for (const row of rows) {
      row.removeEventListener("pointerenter", onRowEnter);
      row.removeEventListener("pointerleave", onRowLeave);
    }
  };
}
