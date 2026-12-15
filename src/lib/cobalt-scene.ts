import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  Color,
  Euler,
  IcosahedronGeometry,
  Group,
  LineBasicMaterial,
  LineLoop,
  LineSegments,
  Quaternion,
  Mesh,
  PerspectiveCamera,
  Points,
  PointsMaterial,
  Scene,
  ShaderMaterial,
  Vector2,
  Vector3,
  WebGLRenderer,
} from "three";
import type { ShapeId } from "@/content/types";
import { fragmentShader, vertexShader } from "./cobalt-shaders";
import { stagePose, WIDE_MIN_PX, type Band, type Pose } from "./stage";

const BLOB_RADIUS = 1.15;
const DETAIL_SMALL = 28;
const DETAIL_LARGE = 72;
const DUST_COUNT = 900;
const DUST_OPACITY = 0.7;
const MAX_STEP_S = 0.05;
const FOLLOW = 0.09;
const MORPH = 0.06;
const MOUSE_EASE = 0.04;
const AIM_EASE = 0.08;
const ENERGY_DECAY = 0.985;
const START_TIME_S = 4.2;
const DEVICE_ANGLE = -0.42;
const NET_NODES = 46;
const NET_LINKS = 3;
const NET_RADIUS = 1.55;
const NET_CORE_SCALE = 0.55;

const ATOM_RADIUS = 1.5;
const ATOM_RINGS = [7, 7, 7, 6]; // cobalt's 27 electrons

/** The hero shows a cobalt atom; the services rows morph it into devices. */
type SceneShape = ShapeId | "atom";

interface Spec {
  box: Vector3;
  boxMix: number;
  spikes: number;
  kind: number;
  net: number;
  atom: number;
  sheen: number;
}

const ROUND = new Vector3(1, 1, 1);
function spec(o: Partial<Spec>): Spec {
  return {
    box: ROUND,
    boxMix: 0,
    spikes: 0,
    kind: 0,
    net: 0,
    atom: 0,
    sheen: 0.3,
    ...o,
  };
}

const SHAPES: Record<SceneShape, Spec> = {
  blob: spec({}),
  atom: spec({ atom: 1, sheen: 0.8 }),
  browser: spec({ box: new Vector3(1.3, 0.85, 0.12), boxMix: 1 }),
  phone: spec({ box: new Vector3(0.58, 1.15, 0.1), boxMix: 1, kind: 1 }),
  network: spec({ net: 1 }),
};

/** Four tilted orbits with cobalt's 27 electrons spread across them. */
function buildAtom() {
  const group = new Group();
  const ringMaterial = new LineBasicMaterial({
    color: 0x8fa4ff,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    blending: AdditiveBlending,
  });
  const circle = new Float32Array(129 * 3);
  for (let i = 0; i <= 128; i++) {
    const a = (i / 128) * Math.PI * 2;
    circle.set(
      [Math.cos(a) * ATOM_RADIUS, Math.sin(a) * ATOM_RADIUS, 0],
      i * 3,
    );
  }
  const ringGeometry = new BufferGeometry();
  ringGeometry.setAttribute("position", new BufferAttribute(circle, 3));
  const tilts = ATOM_RINGS.map((_, k) =>
    new Quaternion().setFromEuler(
      new Euler(
        Math.PI / 2.3,
        (k - 1.5) * 0.25,
        (k * Math.PI) / ATOM_RINGS.length,
      ),
    ),
  );
  for (const tilt of tilts) {
    const ring = new LineLoop(ringGeometry, ringMaterial);
    ring.quaternion.copy(tilt);
    group.add(ring);
  }
  const total = ATOM_RINGS.reduce((a, b) => a + b, 0);
  const electrons = new Float32Array(total * 3);
  const electronGeometry = new BufferGeometry();
  electronGeometry.setAttribute("position", new BufferAttribute(electrons, 3));
  const electronMaterial = new PointsMaterial({
    color: 0xe3e9ff,
    size: 0.1,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    blending: AdditiveBlending,
  });
  group.add(new Points(electronGeometry, electronMaterial));
  group.visible = false;

  const at = new Vector3();
  const update = (time: number) => {
    let index = 0;
    ATOM_RINGS.forEach((count, ring) => {
      const speed = 0.3 + ring * 0.08;
      for (let e = 0; e < count; e++) {
        const a = time * speed + (e / count) * Math.PI * 2 + ring;
        at.set(Math.cos(a) * ATOM_RADIUS, Math.sin(a) * ATOM_RADIUS, 0);
        at.applyQuaternion(tilts[ring]);
        electrons.set([at.x, at.y, at.z], index * 3);
        index += 1;
      }
    });
    electronGeometry.attributes.position.needsUpdate = true;
  };
  const dispose = () => {
    ringGeometry.dispose();
    ringMaterial.dispose();
    electronGeometry.dispose();
    electronMaterial.dispose();
  };
  return { group, ringMaterial, electronMaterial, update, dispose };
}

/** Nodes spread evenly on a sphere, each linked to its nearest neighbours. */
function buildNetwork() {
  const nodes: Vector3[] = [];
  const golden = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < NET_NODES; i++) {
    const y = 1 - (i / (NET_NODES - 1)) * 2;
    const r = Math.sqrt(1 - y * y);
    const a = golden * i;
    const jitter = 0.85 + ((i * 7919) % 100) / 330;
    nodes.push(
      new Vector3(Math.cos(a) * r, y, Math.sin(a) * r).multiplyScalar(
        NET_RADIUS * jitter,
      ),
    );
  }
  const seen = new Set<string>();
  const lines: number[] = [];
  nodes.forEach((node, i) => {
    nodes
      .map((other, j) => ({ j, d: node.distanceTo(other) }))
      .filter(({ j }) => j !== i)
      .sort((a, b) => a.d - b.d)
      .slice(0, NET_LINKS)
      .forEach(({ j }) => {
        const key = i < j ? `${i}-${j}` : `${j}-${i}`;
        if (seen.has(key)) return;
        seen.add(key);
        lines.push(...node.toArray(), ...nodes[j].toArray());
      });
    // a spoke to the core from every third node
    if (i % 3 === 0)
      lines.push(
        ...node.toArray(),
        ...node.clone().multiplyScalar(0.35).toArray(),
      );
  });
  const points = new Float32Array(nodes.flatMap((n) => n.toArray()));
  return { points, lines: new Float32Array(lines) };
}

function isShape(value: string | undefined): value is ShapeId {
  return (
    value === "blob" ||
    value === "browser" ||
    value === "phone" ||
    value === "network"
  );
}

interface Layout {
  hero: Band | null;
  services: Band | null;
  rows: { shape: ShapeId; center: number }[];
}

function pageBand(el: Element | null): Band | null {
  if (!el) return null;
  const rect = el.getBoundingClientRect();
  return {
    top: rect.top + window.scrollY,
    bottom: rect.bottom + window.scrollY,
  };
}

function shift(band: Band | null, scroll: number): Band | null {
  return band && { top: band.top - scroll, bottom: band.bottom - scroll };
}

function ease(rate: number, dt: number): number {
  return 1 - Math.pow(1 - rate, dt * 60);
}

function nearestAngle(current: number, target: number): number {
  const turn = Math.PI * 2;
  return target + Math.round((current - target) / turn) * turn;
}

export function startCobaltScene(
  canvas: HTMLCanvasElement,
  reduceMotion: boolean,
): (() => void) | null {
  let renderer: WebGLRenderer;
  try {
    renderer = new WebGLRenderer({
      canvas,
      // Retina pixels already smooth the edges; MSAA on top costs frames.
      antialias: (window.devicePixelRatio || 1) < 1.5,
      alpha: true,
      powerPreference: "high-performance",
    });
  } catch {
    return null;
  }

  const small = window.innerWidth < WIDE_MIN_PX;
  renderer.setPixelRatio(
    Math.min(window.devicePixelRatio || 1, small ? 1.25 : 1.5),
  );

  const scene = new Scene();
  const camera = new PerspectiveCamera(35, 1, 0.1, 100);
  camera.position.set(0, 0, 6.2);

  const uniforms = {
    uTime: { value: START_TIME_S },
    uAmp: { value: 1 },
    uMouse: { value: new Vector2(0, 0) },
    uBox: { value: new Vector3(1, 1, 1) },
    uBoxMix: { value: 0 },
    uSpikes: { value: 0 },
    uKind: { value: 0 },
    uSheen: { value: 0.3 },
    uDeep: { value: new Color("#0a1f8f") },
    uCobalt: { value: new Color("#2b50ff") },
    uGlow: { value: new Color("#9fb4ff") },
  };

  const blobGeometry = new IcosahedronGeometry(
    BLOB_RADIUS,
    small ? DETAIL_SMALL : DETAIL_LARGE,
  );
  const blobMaterial = new ShaderMaterial({
    uniforms,
    vertexShader,
    fragmentShader,
  });
  const blob = new Mesh(blobGeometry, blobMaterial);
  scene.add(blob);

  const positions = new Float32Array(DUST_COUNT * 3);
  for (let i = 0; i < DUST_COUNT; i++) {
    const r = 1.9 + Math.random() * 2.6;
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(2 * Math.random() - 1);
    positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    positions[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta) * 0.7;
    positions[i * 3 + 2] = r * Math.cos(phi);
  }
  const dustGeometry = new BufferGeometry();
  dustGeometry.setAttribute("position", new BufferAttribute(positions, 3));
  const dustMaterial = new PointsMaterial({
    color: 0x8fa4ff,
    size: 0.022,
    transparent: true,
    opacity: DUST_OPACITY,
    depthWrite: false,
    blending: AdditiveBlending,
  });
  const dust = new Points(dustGeometry, dustMaterial);
  scene.add(dust);

  const net = buildNetwork();
  const netGroup = new Group();
  const netNodeGeometry = new BufferGeometry();
  netNodeGeometry.setAttribute("position", new BufferAttribute(net.points, 3));
  const netNodeMaterial = new PointsMaterial({
    color: 0xc7d2ff,
    size: 0.085,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    blending: AdditiveBlending,
  });
  const netLineGeometry = new BufferGeometry();
  netLineGeometry.setAttribute("position", new BufferAttribute(net.lines, 3));
  const netLineMaterial = new LineBasicMaterial({
    color: 0x6f8cff,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    blending: AdditiveBlending,
  });
  netGroup.add(new LineSegments(netLineGeometry, netLineMaterial));
  netGroup.add(new Points(netNodeGeometry, netNodeMaterial));
  netGroup.visible = false;
  scene.add(netGroup);
  let netMix = 0;

  const atom = buildAtom();
  scene.add(atom.group);
  let atomMix = 0;

  const hero = document.querySelector("[data-stage='hero']");
  const services = document.querySelector("[data-stage='services']");
  const rows = Array.from(
    document.querySelectorAll<HTMLElement>("[data-shape]"),
  );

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

  const measure = (): Layout => ({
    hero: pageBand(hero),
    services: pageBand(services),
    rows: rows.flatMap((row) => {
      const shape = row.dataset.shape;
      const band = pageBand(row);
      return isShape(shape) && band
        ? [{ shape, center: (band.top + band.bottom) / 2 }]
        : [];
    }),
  });
  let layout = measure();
  const relayout = () => {
    layout = measure();
  };
  const layoutObserver = new ResizeObserver(relayout);
  layoutObserver.observe(document.body);

  const centeredShape = (scroll: number): ShapeId => {
    if (hovered) return hovered;
    const middle = scroll + window.innerHeight / 2;
    let best: ShapeId = "blob";
    let bestDistance = Infinity;
    for (const row of layout.rows) {
      const distance = Math.abs(row.center - middle);
      if (distance < bestDistance) {
        best = row.shape;
        bestDistance = distance;
      }
    }
    return best;
  };

  const resize = () => {
    renderer.setSize(window.innerWidth, window.innerHeight, false);
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
  };
  resize();

  const target = { x: 0, y: 0 };
  const mouse = { x: 0, y: 0 };
  // Cursor in page pixels, and where it sits relative to the shape (in radii).
  const cursor = { x: -1e4, y: -1e4 };
  const aim = { x: 0, y: 0 };
  let energy = 0;
  const onPointerMove = (e: PointerEvent) => {
    const x = (e.clientX / window.innerWidth) * 2 - 1;
    const y = -(e.clientY / window.innerHeight) * 2 + 1;
    energy = Math.min(1, energy + Math.hypot(x - target.x, y - target.y) * 1.2);
    cursor.x = e.clientX;
    cursor.y = e.clientY;
    target.x = x;
    target.y = y;
  };

  let pose: Pose | null = null;
  let spin = 0;
  let atomClock = 0;

  const step = (dt: number, instant: boolean) => {
    const width = window.innerWidth;
    const height = window.innerHeight;
    const scroll = window.scrollY;
    const goal = stagePose({
      width,
      height,
      hero: shift(layout.hero, scroll) ?? { top: 0, bottom: height },
      services: shift(layout.services, scroll),
      shape: centeredShape(scroll),
    });

    const follow = instant ? 1 : ease(FOLLOW, dt);
    const morph = instant ? 1 : ease(MORPH, dt);
    const current: Pose = pose ?? {
      ...goal,
      opacity: instant ? goal.opacity : 0,
    };
    pose = {
      x: current.x + (goal.x - current.x) * follow,
      y: current.y + (goal.y - current.y) * follow,
      radius: current.radius + (goal.radius - current.radius) * follow,
      opacity: current.opacity + (goal.opacity - current.opacity) * follow,
      shape: goal.shape,
    };

    const shapeId: SceneShape = goal.shape === "blob" ? "atom" : goal.shape;
    const shape = SHAPES[shapeId];
    uniforms.uBox.value.lerp(shape.box, morph);
    uniforms.uBoxMix.value += (shape.boxMix - uniforms.uBoxMix.value) * morph;
    uniforms.uSpikes.value += (shape.spikes - uniforms.uSpikes.value) * morph;
    netMix += (shape.net - netMix) * morph;
    atomMix += (shape.atom - atomMix) * morph;
    uniforms.uSheen.value += (shape.sheen - uniforms.uSheen.value) * morph;
    if (shape.boxMix > 0)
      uniforms.uKind.value += (shape.kind - uniforms.uKind.value) * morph;

    const mEase = instant ? 1 : ease(MOUSE_EASE, dt);
    const aEase = instant ? 1 : ease(AIM_EASE, dt);
    mouse.x += (target.x - mouse.x) * mEase;
    mouse.y += (target.y - mouse.y) * mEase;
    energy *= 1 - ease(1 - ENERGY_DECAY, dt);
    uniforms.uTime.value += dt;
    atomClock += dt * (1 + energy * 0.5);
    const core = Math.max(netMix, atomMix);
    uniforms.uAmp.value = (1 + energy * 0.25) * (1 - 0.7 * core);
    const r = Math.max(pose.radius, 1);
    const seen = cursor.x > -1e3;
    const aimX = seen ? (cursor.x - pose.x) / r : 0;
    const aimY = seen ? (pose.y - cursor.y) / r : 0;
    aim.x += (aimX - aim.x) * aEase;
    aim.y += (aimY - aim.y) * aEase;
    uniforms.uMouse.value.set(aim.x, aim.y);

    const device = uniforms.uBoxMix.value;
    spin += dt * 0.12 * (1 - device);
    const facing = nearestAngle(spin, DEVICE_ANGLE);
    blob.rotation.y = spin + (facing - spin) * device + mouse.x * 0.12 * device;
    blob.rotation.x =
      mouse.y * 0.12 * (1 - device) + (0.12 + mouse.y * 0.1) * device;
    blob.rotation.z = -mouse.x * 0.05 * (1 - device);
    dust.rotation.y -= dt * 0.03;
    dust.rotation.x = mouse.y * 0.05;
    dustMaterial.opacity = DUST_OPACITY * (1 - 0.6 * device);

    const unitsPerPx =
      (2 * Math.tan((camera.fov * Math.PI) / 360) * camera.position.z) / height;
    blob.position.set(
      (pose.x - width / 2) * unitsPerPx,
      (height / 2 - pose.y) * unitsPerPx,
      0,
    );
    const size = (pose.radius * unitsPerPx) / BLOB_RADIUS;
    blob.scale.setScalar(size * (1 - (1 - NET_CORE_SCALE) * core));

    atom.group.visible = atomMix > 0.01;
    if (atom.group.visible) {
      const t = uniforms.uTime.value;
      atom.update(atomClock);
      atom.group.position.copy(blob.position);
      atom.group.scale.setScalar(size * (0.75 + 0.25 * atomMix));
      atom.group.rotation.y = mouse.x * 0.2 + t * 0.05;
      atom.group.rotation.x = -mouse.y * 0.15;
      atom.ringMaterial.opacity = 0.4 * atomMix * pose.opacity;
      atom.electronMaterial.opacity = atomMix * pose.opacity;
    }

    netGroup.visible = netMix > 0.01;
    if (netGroup.visible) {
      const t = uniforms.uTime.value;
      netGroup.position.copy(blob.position);
      netGroup.scale.setScalar(size * (0.8 + 0.2 * netMix));
      netGroup.rotation.y += dt * 0.18;
      netGroup.rotation.x = 0.25 + mouse.y * 0.12;
      netGroup.rotation.z = -mouse.x * 0.06;
      const pulse = 0.75 + 0.25 * Math.sin(t * 2.2);
      netLineMaterial.opacity = 0.55 * netMix * pulse * pose.opacity;
      netNodeMaterial.opacity = netMix * pose.opacity;
    }

    camera.position.x = mouse.x * 0.08;
    camera.position.y = mouse.y * 0.06;
    camera.lookAt(camera.position.x * 0.6, camera.position.y * 0.6, 0);

    canvas.style.opacity = pose.opacity.toFixed(3);
    if (pose.opacity > 0.005) renderer.render(scene, camera);
  };

  let frame = 0;
  let last = 0;
  const tick = (now: number) => {
    frame = 0;
    if (document.hidden) return;
    step(Math.min((now - last) / 1000, MAX_STEP_S), false);
    last = now;
    frame = requestAnimationFrame(tick);
  };
  const play = () => {
    if (reduceMotion || frame || document.hidden) return;
    last = performance.now();
    frame = requestAnimationFrame(tick);
  };

  let still = 0;
  const redraw = () => {
    if (still) return;
    still = requestAnimationFrame(() => {
      still = 0;
      step(0, true);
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
    step(0, true);
  } else {
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    step(0, false);
    play();
  }

  return () => {
    cancelAnimationFrame(frame);
    cancelAnimationFrame(still);
    layoutObserver.disconnect();
    window.removeEventListener("resize", onResize);
    window.removeEventListener("scroll", redraw);
    window.removeEventListener("pointermove", onPointerMove);
    document.removeEventListener("visibilitychange", play);
    for (const row of rows) {
      row.removeEventListener("pointerenter", onRowEnter);
      row.removeEventListener("pointerleave", onRowLeave);
    }
    blobGeometry.dispose();
    blobMaterial.dispose();
    dustGeometry.dispose();
    atom.dispose();
    netNodeGeometry.dispose();
    netNodeMaterial.dispose();
    netLineGeometry.dispose();
    netLineMaterial.dispose();
    dustMaterial.dispose();
    renderer.dispose();
  };
}
