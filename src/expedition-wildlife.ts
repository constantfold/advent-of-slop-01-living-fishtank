/**
 * Ambient fauna for the expedition dive sites.
 *
 * Each site has one signature animal, built from native Canvas paths: a sea
 * turtle on the reef, a broad ray in the kelp canyon, an octopus on the wreck
 * and an anglerfish in the trench. Everything is a pure function of `time`, so
 * a moment always draws the same picture. None of this is a sonar contact.
 */
export type ExpeditionSite = 'reef' | 'kelp' | 'wreck' | 'trench';

type Ctx = CanvasRenderingContext2D;
type Pt = { x: number; y: number };
type Node = Pt & { w: number };
type Speck = Pt & { r: number; tone: number };
type Rng = () => number;
type Stops = ReadonlyArray<readonly [number, string]>;
type Ink = readonly [string, string, string];

const TAU = Math.PI * 2;
const fraction = (value: number) => value - Math.floor(value);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const rgba = (r: number, g: number, b: number, a: number) =>
  `rgba(${r},${g},${b},${Math.min(1, Math.max(0, a)).toFixed(3)})`;

function createRng(seed: number): Rng {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A fixed speckle table in local animal units, so no frame ever rolls dice. */
function speckles(
  seed: number,
  count: number,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  r0: number,
  r1: number,
  inside?: (x: number, y: number) => boolean,
): Speck[] {
  const rng = createRng(seed);
  const list: Speck[] = [];
  while (list.length < count) {
    const x = lerp(x0, x1, rng());
    const y = lerp(y0, y1, rng());
    if (inside && !inside(x, y)) continue;
    list.push({ x, y, r: lerp(r0, r1, rng()), tone: rng() });
  }
  return list;
}

function paintSpeckles(ctx: Ctx, list: readonly Speck[], dark: string, light: string): void {
  for (const speck of list) {
    ctx.fillStyle = speck.tone < 0.5 ? dark : light;
    ctx.beginPath();
    ctx.arc(speck.x, speck.y, speck.r, 0, TAU);
    ctx.fill();
  }
}

/** A soft radial wash; the last stop should be fully transparent. */
function glow(ctx: Ctx, x: number, y: number, radius: number, stops: Stops): void {
  const grad = ctx.createRadialGradient(x, y, 0, x, y, radius);
  for (const [offset, color] of stops) grad.addColorStop(offset, color);
  ctx.fillStyle = grad;
  ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
}

/** Trace a polyline as a curve through the midpoints between its points. */
function traceTo(ctx: Ctx, pts: readonly Pt[], move: boolean): void {
  const first = pts[0];
  if (!first) return;
  if (move) ctx.moveTo(first.x, first.y);
  else ctx.lineTo(first.x, first.y);
  for (let i = 1; i < pts.length - 1; i++) {
    const p = pts[i];
    const q = pts[i + 1];
    if (!p || !q) continue;
    ctx.quadraticCurveTo(p.x, p.y, (p.x + q.x) / 2, (p.y + q.y) / 2);
  }
  const end = pts[pts.length - 1];
  if (end) ctx.lineTo(end.x, end.y);
}

/** Closed outline around a spine whose half-width tapers to a point. */
function ribbon(ctx: Ctx, nodes: readonly Node[]): void {
  const left: Pt[] = [];
  const right: Pt[] = [];
  for (let i = 0; i < nodes.length; i++) {
    const node = nodes[i];
    const prev = nodes[Math.max(0, i - 1)];
    const next = nodes[Math.min(nodes.length - 1, i + 1)];
    if (!node || !prev || !next) continue;
    const dx = next.x - prev.x;
    const dy = next.y - prev.y;
    const len = Math.hypot(dx, dy) || 1;
    const nx = (-dy / len) * node.w;
    const ny = (dx / len) * node.w;
    left.push({ x: node.x + nx, y: node.y + ny });
    right.push({ x: node.x - nx, y: node.y - ny });
  }
  right.reverse();
  ctx.beginPath();
  traceTo(ctx, left, true);
  traceTo(ctx, right, false);
  ctx.closePath();
}

function cubic(a: Pt, b: Pt, c: Pt, d: Pt, u: number): Pt {
  const v = 1 - u;
  return {
    x: v * v * v * a.x + 3 * v * v * u * b.x + 3 * v * u * u * c.x + u * u * u * d.x,
    y: v * v * v * a.y + 3 * v * v * u * b.y + 3 * v * u * u * c.y + u * u * u * d.y,
  };
}

// ----------------------------------------------------------------- reef: sea turtle

const TURTLE_SCUTES: ReadonlyArray<readonly [number, number, number, number]> = [
  [-0.3, -0.2, -0.24, 0.07],
  [-0.07, -0.275, 0, 0.105],
  [0.17, -0.235, 0.23, 0.1],
  [0.37, -0.14, 0.41, 0.07],
];
const TURTLE_RINGS: ReadonlyArray<readonly [number, number]> = [[-0.14, -0.07], [0.1, -0.085], [0.3, -0.07]];
const turtleSpeckles = speckles(0x7a11, 64, 0.36, -0.25, 0.81, 0.08, 0.004, 0.01);

function turtleShell(ctx: Ctx): void {
  ctx.beginPath();
  ctx.moveTo(-0.5, -0.02);
  ctx.bezierCurveTo(-0.44, -0.23, -0.14, -0.3, 0.12, -0.26);
  ctx.bezierCurveTo(0.33, -0.22, 0.47, -0.15, 0.5, -0.04);
  ctx.bezierCurveTo(0.51, 0.03, 0.5, 0.09, 0.46, 0.12);
  ctx.bezierCurveTo(0.18, 0.16, -0.2, 0.16, -0.46, 0.09);
  ctx.bezierCurveTo(-0.49, 0.07, -0.5, 0.03, -0.5, -0.02);
  ctx.closePath();
}

function turtleNeck(ctx: Ctx): void {
  ctx.moveTo(0.36, -0.17);
  ctx.bezierCurveTo(0.5, -0.2, 0.6, -0.23, 0.66, -0.2);
  ctx.lineTo(0.65, -0.03);
  ctx.bezierCurveTo(0.56, -0.01, 0.46, 0.03, 0.36, 0.07);
  ctx.closePath();
}

function turtleHead(ctx: Ctx): void {
  ctx.moveTo(0.6, -0.21);
  ctx.bezierCurveTo(0.68, -0.25, 0.77, -0.21, 0.8, -0.13);
  ctx.bezierCurveTo(0.81, -0.1, 0.79, -0.07, 0.75, -0.06);
  ctx.bezierCurveTo(0.7, -0.03, 0.64, -0.03, 0.6, -0.06);
  ctx.closePath();
}

function flipperPath(ctx: Ctx, close: boolean): void {
  ctx.beginPath();
  ctx.moveTo(-0.1, -0.05);
  ctx.bezierCurveTo(-0.2, 0.18, -0.2, 0.6, -0.11, 0.85);
  ctx.bezierCurveTo(-0.05, 0.99, 0.1, 1.0, 0.15, 0.9);
  ctx.bezierCurveTo(0.22, 0.68, 0.21, 0.3, 0.16, 0.1);
  ctx.bezierCurveTo(0.14, 0.0, 0.12, -0.06, 0.07, -0.07);
  if (close) ctx.closePath();
}

/** A paddle turning on its shoulder; `twist` narrows it as it rolls edge-on. */
function drawFlipper(
  ctx: Ctx,
  x: number,
  y: number,
  angle: number,
  length: number,
  width: number,
  twist: number,
  ink: Ink,
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-angle);
  ctx.scale(width * twist, length);
  flipperPath(ctx, true);
  const grad = ctx.createLinearGradient(0, 0, 0, 1);
  grad.addColorStop(0, ink[0]);
  grad.addColorStop(0.55, ink[1]);
  grad.addColorStop(1, ink[2]);
  ctx.fillStyle = grad;
  ctx.fill();
  flipperPath(ctx, false);
  ctx.strokeStyle = 'rgba(232,240,212,0.26)';
  ctx.lineWidth = 0.05;
  ctx.stroke();
  ctx.restore();
}

function drawTurtle(ctx: Ctx, w: number, h: number, t: number): void {
  const unit = Math.min(h, w * 1.15);
  const s = unit * 0.2;
  const stroke = (t * TAU) / 3.8;
  const far: Ink = ['#5a7452', '#3d5539', '#243529'];
  const near: Ink = ['#a3b98d', '#6f8c64', '#3a5140'];

  ctx.save();
  ctx.translate(
    w * (0.56 + 0.02 * Math.sin(t * 0.15)),
    h * (0.45 + 0.022 * Math.sin(t * 0.11 + 1.7)) + Math.sin(stroke - 1.3) * s * 0.035,
  );
  ctx.rotate(-0.08 + 0.05 * Math.sin(stroke - 0.9));
  ctx.scale(-s, s); // faces left; one unit is the shell length

  drawFlipper(ctx, -0.42, 0.08, 0.35 + 0.3 * Math.sin(stroke + 2.6), 0.3, 0.12, 1, far);
  drawFlipper(ctx, 0.24, 0.09, -0.15 + 0.62 * Math.sin(stroke - 0.5), 0.58, 0.19, 0.92, far);

  // Neck, then the head turning slowly on it.
  ctx.beginPath();
  turtleNeck(ctx);
  ctx.translate(0.62, -0.13);
  ctx.rotate(0.12 * Math.sin(t * 0.37 + 0.5));
  ctx.translate(-0.62, 0.13);
  turtleHead(ctx);
  const skin = ctx.createLinearGradient(0.36, -0.25, 0.8, 0.1);
  skin.addColorStop(0, '#a9bd93');
  skin.addColorStop(0.5, '#74906a');
  skin.addColorStop(1, '#415840');
  ctx.fillStyle = skin;
  ctx.fill();
  ctx.save();
  ctx.clip();
  paintSpeckles(ctx, turtleSpeckles, 'rgba(36,54,40,0.5)', 'rgba(238,242,222,0.55)');
  ctx.restore();
  // Eye, brow, beak and the line of the mouth.
  ctx.fillStyle = 'rgba(214,182,112,0.8)';
  ctx.beginPath();
  ctx.arc(0.73, -0.15, 0.03, 0, TAU);
  ctx.fill();
  ctx.fillStyle = '#121a14';
  ctx.beginPath();
  ctx.arc(0.73, -0.15, 0.021, 0, TAU);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.beginPath();
  ctx.arc(0.737, -0.158, 0.006, 0, TAU);
  ctx.fill();
  ctx.strokeStyle = 'rgba(30,44,30,0.7)';
  ctx.lineWidth = 0.009;
  ctx.beginPath();
  ctx.arc(0.73, -0.15, 0.034, Math.PI * 1.15, Math.PI * 1.85);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(0.795, -0.085);
  ctx.quadraticCurveTo(0.72, -0.045, 0.64, -0.058);
  ctx.stroke();
  ctx.fillStyle = 'rgba(30,44,30,0.8)';
  ctx.beginPath();
  ctx.arc(0.777, -0.118, 0.006, 0, TAU);
  ctx.fill();
  ctx.restore();

  // Shell: lit dome, a slow band of water light, scute grooves and growth rings.
  turtleShell(ctx);
  const shell = ctx.createLinearGradient(0, -0.3, 0, 0.16);
  shell.addColorStop(0, '#b9a96a');
  shell.addColorStop(0.42, '#7f8045');
  shell.addColorStop(0.8, '#4b5c31');
  shell.addColorStop(1, '#2a3923');
  ctx.fillStyle = shell;
  ctx.fill();
  ctx.save();
  turtleShell(ctx);
  ctx.clip();
  const bandX = 0.55 * Math.sin(t * 0.21);
  const band = ctx.createLinearGradient(bandX - 0.35, -0.3, bandX + 0.35, 0.14);
  band.addColorStop(0, 'rgba(255,238,190,0)');
  band.addColorStop(0.5, 'rgba(255,238,190,0.24)');
  band.addColorStop(1, 'rgba(255,238,190,0)');
  ctx.fillStyle = band;
  ctx.fillRect(-0.6, -0.4, 1.2, 0.6);
  ctx.fillStyle = 'rgba(28,40,24,0.42)';
  ctx.beginPath();
  ctx.moveTo(-0.5, 0.04);
  ctx.bezierCurveTo(-0.2, 0.12, 0.18, 0.12, 0.48, 0.07);
  ctx.lineTo(0.46, 0.12);
  ctx.bezierCurveTo(0.18, 0.16, -0.2, 0.16, -0.46, 0.09);
  ctx.closePath();
  ctx.fill();
  for (const [tx, ty, bx, by] of TURTLE_SCUTES) {
    for (const [dy, color, width] of [
      [0, 'rgba(26,34,18,0.62)', 0.012],
      [-0.012, 'rgba(226,216,160,0.32)', 0.007],
    ] as const) {
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.beginPath();
      ctx.moveTo(tx, ty + dy);
      ctx.quadraticCurveTo(tx - 0.05, (ty + by) / 2 + dy, bx, by + dy);
      ctx.stroke();
    }
  }
  ctx.strokeStyle = 'rgba(26,34,18,0.5)';
  ctx.lineWidth = 0.01;
  ctx.beginPath();
  ctx.moveTo(-0.42, -0.07);
  ctx.bezierCurveTo(-0.2, -0.2, 0.12, -0.18, 0.42, -0.06);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(232,222,170,0.22)';
  ctx.lineWidth = 0.007;
  for (const [cx, cy] of TURTLE_RINGS) {
    for (const r of [0.045, 0.08]) {
      ctx.beginPath();
      ctx.ellipse(cx, cy, r, r * 0.55, -0.1, 0, TAU);
      ctx.stroke();
    }
  }
  ctx.restore();
  turtleShell(ctx);
  ctx.strokeStyle = 'rgba(255,242,205,0.45)';
  ctx.lineWidth = 0.014;
  ctx.stroke();
  ctx.strokeStyle = 'rgba(226,214,166,0.5)';
  ctx.lineWidth = 0.02;
  ctx.beginPath();
  ctx.moveTo(-0.44, 0.1);
  ctx.bezierCurveTo(-0.2, 0.17, 0.18, 0.17, 0.46, 0.125);
  ctx.stroke();

  drawFlipper(ctx, -0.4, 0.1, 0.35 + 0.3 * Math.sin(stroke + 2.6), 0.3, 0.12, 1, near);
  drawFlipper(ctx, 0.3, 0.1, -0.15 + 0.62 * Math.sin(stroke), 0.62, 0.2, 0.78 + 0.22 * Math.cos(stroke), near);
  ctx.restore();
}

// ------------------------------------------------------------------- kelp: broad ray

const raySpots = speckles(
  0x4b3d,
  36,
  -0.42,
  -0.42,
  0.36,
  0.42,
  0.012,
  0.03,
  (x, y) => (x / 0.46) ** 2 + (y / 0.4) ** 2 < 1,
);

function rayDisc(ctx: Ctx, tx: number, kN: number, kF: number, rx: number, ry: number): void {
  const cx = 0.18 + 0.5 * (tx + 0.04);
  const tyN = 0.47 * kN;
  const tyF = 0.47 * kF;
  ctx.beginPath();
  ctx.moveTo(0.5, 0);
  ctx.bezierCurveTo(0.42, 0.19 * kN, cx, 0.4 * kN, tx, tyN);
  ctx.bezierCurveTo(tx - 0.1, tyN * 0.72, rx + 0.06, ry + 0.09, rx, ry);
  ctx.quadraticCurveTo(-0.34, 0.05, -0.42, 0);
  ctx.quadraticCurveTo(-0.34, -0.05, rx, -ry);
  ctx.bezierCurveTo(rx + 0.06, -(ry + 0.09), tx - 0.1, -tyF * 0.72, tx, -tyF);
  ctx.bezierCurveTo(cx, -0.4 * kF, 0.42, -0.19 * kF, 0.5, 0);
  ctx.closePath();
}

function rayLeadingEdges(ctx: Ctx, tx: number, kN: number, kF: number): void {
  const cx = 0.18 + 0.5 * (tx + 0.04);
  ctx.beginPath();
  ctx.moveTo(0.5, 0);
  ctx.bezierCurveTo(0.42, 0.19 * kN, cx, 0.4 * kN, tx, 0.47 * kN);
  ctx.moveTo(0.5, 0);
  ctx.bezierCurveTo(0.42, -0.19 * kF, cx, -0.4 * kF, tx, -0.47 * kF);
}

function drawRay(ctx: Ctx, w: number, h: number, t: number): void {
  const unit = Math.min(h, w * 1.15);
  const s = unit * 0.36; // wing span at full stretch
  const f = Math.sin((t * TAU) / 5.4); // +1: wings up, -1: wings down
  const bank = 0.1 * Math.sin(t * 0.21);
  const tx = -0.04 + 0.1 * f;
  const kN = 0.9 + 0.1 * f + bank;
  const kF = 0.9 + 0.1 * f - bank;
  const rx = -0.26 - 0.03 * f;
  const ry = 0.11 - 0.015 * f;

  ctx.save();
  ctx.translate(
    w * (0.56 + 0.03 * Math.sin(t * 0.17 + 0.4)),
    h * (0.47 + 0.022 * Math.sin(t * 0.23 + 2)) - f * s * 0.03,
  );
  ctx.scale(1, 0.64); // seen from above and a little ahead
  ctx.rotate(-2.75 + 0.2 * Math.sin(t * 0.13 + 1));
  ctx.scale(s, s);

  // Whip tail trailing a wave behind.
  const tail: Node[] = [];
  for (let i = 0; i <= 14; i++) {
    const u = i / 14;
    tail.push({
      x: -0.42 - u,
      y: (0.07 * Math.sin(t * 0.9 - u * 3.2) + 0.025 * Math.sin(t * 0.37 + 1)) * u,
      w: 0.022 * (1 - u) + 0.003,
    });
  }
  ribbon(ctx, tail);
  ctx.fillStyle = '#17322f';
  ctx.fill();

  rayDisc(ctx, tx, kN, kF, rx, ry);
  const skin = ctx.createLinearGradient(0, -0.47 * kF, 0, 0.47 * kN);
  skin.addColorStop(0, '#0f2323');
  skin.addColorStop(0.3, '#1d4640');
  skin.addColorStop(0.5, '#3f7a5c');
  skin.addColorStop(0.72, '#1f4740');
  skin.addColorStop(1, '#0e2020');
  ctx.fillStyle = skin;
  ctx.fill();
  ctx.save();
  rayDisc(ctx, tx, kN, kF, rx, ry);
  ctx.clip();
  glow(ctx, 0.1, 0, 0.5, [[0, 'rgba(200,236,164,0.3)'], [1, 'rgba(200,236,164,0)']]);
  // The backs of the wings tip toward the light on the downstroke.
  ctx.fillStyle = rgba(214, 244, 190, 0.1 * (1 - f));
  ctx.fillRect(-0.6, -0.6, 1.2, 1.2);
  for (const spot of raySpots) {
    ctx.fillStyle = spot.tone < 0.7 ? 'rgba(246,242,216,0.72)' : 'rgba(214,236,190,0.5)';
    ctx.beginPath();
    ctx.arc(spot.x, spot.y, spot.r, 0, TAU);
    ctx.fill();
  }
  ctx.strokeStyle = 'rgba(178,220,156,0.3)';
  ctx.lineWidth = 0.014;
  ctx.beginPath();
  ctx.moveTo(0.44, 0);
  ctx.quadraticCurveTo(0, 0.012, -0.4, 0);
  ctx.stroke();
  ctx.restore();
  rayDisc(ctx, tx, kN, kF, rx, ry);
  ctx.strokeStyle = 'rgba(6,18,18,0.5)';
  ctx.lineWidth = 0.012;
  ctx.stroke();
  rayLeadingEdges(ctx, tx, kN, kF);
  ctx.strokeStyle = 'rgba(216,244,198,0.42)';
  ctx.lineWidth = 0.014;
  ctx.stroke();

  for (const side of [-1, 1]) {
    const k = side < 0 ? kF : kN;
    const ey = side * 0.1 * k;
    ctx.fillStyle = '#2c5e4f';
    ctx.beginPath();
    ctx.arc(0.31, ey, 0.034, 0, TAU);
    ctx.fill();
    ctx.fillStyle = '#0a1212';
    ctx.beginPath();
    ctx.arc(0.31, ey, 0.022, 0, TAU);
    ctx.fill();
    ctx.fillStyle = 'rgba(230,255,240,0.8)';
    ctx.beginPath();
    ctx.arc(0.318, ey - 0.008, 0.006, 0, TAU);
    ctx.fill();
    ctx.fillStyle = 'rgba(4,14,14,0.75)';
    ctx.beginPath();
    ctx.ellipse(0.2, side * 0.065 * k, 0.02, 0.008, 0, 0, TAU);
    ctx.fill();
  }
  ctx.restore();
}

// ------------------------------------------------------------------ wreck: octopus

type Arm = { side: -1 | 1; x: number; angle: number; length: number; phase: number; front: boolean };

// Angles are measured from forward, with down at π/2; the back row sits behind the head.
const OCTOPUS_ARMS: readonly Arm[] = [
  { side: -1, x: -0.3, angle: 2.05, length: 0.86, phase: 0.0, front: false },
  { side: -1, x: -0.1, angle: 1.62, length: 0.8, phase: 1.3, front: false },
  { side: 1, x: 0.1, angle: 1.52, length: 0.82, phase: 2.6, front: false },
  { side: 1, x: 0.3, angle: 1.09, length: 0.88, phase: 3.9, front: false },
  { side: -1, x: -0.22, angle: 1.86, length: 0.92, phase: 0.7, front: true },
  { side: -1, x: -0.07, angle: 1.55, length: 0.84, phase: 2.0, front: true },
  { side: 1, x: 0.07, angle: 1.59, length: 0.86, phase: 3.2, front: true },
  { side: 1, x: 0.22, angle: 1.28, length: 0.94, phase: 4.6, front: true },
];

const octopusFreckles = speckles(0x0c70, 60, -0.44, -0.66, 0.44, 0.02, 0.01, 0.032);

function octopusMantle(ctx: Ctx): void {
  ctx.beginPath();
  ctx.moveTo(-0.42, -0.16);
  ctx.bezierCurveTo(-0.5, -0.5, -0.24, -0.7, 0.02, -0.68);
  ctx.bezierCurveTo(0.3, -0.66, 0.48, -0.46, 0.42, -0.14);
  ctx.bezierCurveTo(0.36, 0.02, -0.36, 0.04, -0.42, -0.16);
  ctx.closePath();
}

/** 1 except for a brief close-and-reopen once per period. */
function blink(t: number, period: number, offset: number): number {
  const p = fraction(t / period + offset);
  return p >= 0.08 ? 1 : 0.06 + 0.94 * (1 - Math.sin((Math.PI * p) / 0.08));
}

function drawArm(ctx: Ctx, arm: Arm, t: number): void {
  const steps = 16;
  const ds = arm.length / steps;
  const curl = 0.85 + 0.5 * Math.sin(t * 0.5 + arm.phase);
  const nodes: Node[] = [];
  let x = arm.x;
  let y = 0.16;
  for (let i = 0; i <= steps; i++) {
    const u = i / steps;
    nodes.push({ x, y, w: i === steps ? 0 : 0.07 * (1 - u) ** 0.75 + 0.008 });
    // The tip curls outward and carries a slow wave travelling down the arm.
    const a = arm.angle - arm.side * curl * u * u + 0.38 * u * Math.sin(t * 1.25 + arm.phase - u * 2.4);
    x += Math.cos(a) * ds;
    y += Math.sin(a) * ds;
  }
  ribbon(ctx, nodes);
  const tip = nodes[nodes.length - 1];
  const grad = ctx.createLinearGradient(arm.x, 0.16, tip?.x ?? arm.x, tip?.y ?? 0.9);
  if (arm.front) {
    grad.addColorStop(0, '#d4664a');
    grad.addColorStop(0.5, '#a63a2e');
    grad.addColorStop(1, '#6a2220');
  } else {
    grad.addColorStop(0, '#8a3229');
    grad.addColorStop(1, '#4e1a1c');
  }
  ctx.fillStyle = grad;
  ctx.fill();
  // Suckers face the viewer on the front row.
  for (let i = 2; i < nodes.length - 1; i += 2) {
    const node = nodes[i];
    if (!node) continue;
    const r = 0.021 * (1 - (i / (nodes.length - 1)) * 0.55);
    ctx.beginPath();
    ctx.arc(node.x, node.y, r, 0, TAU);
    ctx.fillStyle = arm.front ? 'rgba(250,222,198,0.9)' : 'rgba(236,190,170,0.4)';
    ctx.fill();
    if (arm.front) {
      ctx.strokeStyle = 'rgba(110,40,35,0.55)';
      ctx.lineWidth = 0.005;
      ctx.stroke();
    }
  }
}

function drawOctopus(ctx: Ctx, w: number, h: number, t: number): void {
  const unit = Math.min(h, w * 1.15);
  const s = unit * 0.17;
  const breathe = Math.sin(t * 1.1);

  ctx.save();
  ctx.translate(w * (0.56 + 0.012 * Math.sin(t * 0.33)), h * (0.47 + 0.022 * Math.sin(t * 0.5 + 1)));
  ctx.rotate(0.03 * Math.sin(t * 0.27));
  ctx.scale(s, s); // one unit is a little more than the mantle width

  for (const arm of OCTOPUS_ARMS) drawArm(ctx, arm, t);

  // The head bulge the eyes sit on.
  const head = ctx.createLinearGradient(0, -0.1, 0, 0.24);
  head.addColorStop(0, '#c85e42');
  head.addColorStop(1, '#8c3028');
  ctx.fillStyle = head;
  ctx.beginPath();
  ctx.ellipse(0, 0.06, 0.36, 0.17, 0, 0, TAU);
  ctx.fill();

  // Mantle, breathing around its own centre.
  ctx.save();
  ctx.translate(0, -0.3);
  ctx.scale(1 + 0.025 * breathe, 1 - 0.018 * breathe);
  ctx.translate(0, 0.3);
  octopusMantle(ctx);
  const skin = ctx.createLinearGradient(-0.3, -0.66, 0.36, 0.04);
  skin.addColorStop(0, '#e07c50');
  skin.addColorStop(0.5, '#c04f37');
  skin.addColorStop(1, '#7a2622');
  ctx.fillStyle = skin;
  ctx.fill();
  ctx.save();
  octopusMantle(ctx);
  ctx.clip();
  glow(ctx, -0.14, -0.5, 0.5, [[0, 'rgba(255,196,150,0.5)'], [1, 'rgba(255,196,150,0)']]);
  paintSpeckles(ctx, octopusFreckles, 'rgba(92,26,26,0.42)', 'rgba(255,206,176,0.4)');
  ctx.restore();
  octopusMantle(ctx);
  ctx.strokeStyle = 'rgba(255,196,160,0.3)';
  ctx.lineWidth = 0.012;
  ctx.stroke();
  ctx.restore();

  // Eyes: amber iris, horizontal pupil, a glance that wanders, the odd blink.
  for (const side of [-1, 1]) {
    ctx.save();
    ctx.translate(side * 0.23, -0.01);
    ctx.scale(1, blink(t, 6.3, side < 0 ? 0 : 0.012));
    ctx.fillStyle = '#a8442f';
    ctx.beginPath();
    ctx.arc(0, 0, 0.064, 0, TAU);
    ctx.fill();
    const iris = ctx.createRadialGradient(0, 0, 0.01, 0, 0, 0.044);
    iris.addColorStop(0, '#f0d08a');
    iris.addColorStop(1, '#8a5e24');
    ctx.fillStyle = iris;
    ctx.beginPath();
    ctx.arc(0, 0, 0.044, 0, TAU);
    ctx.fill();
    ctx.fillStyle = '#120c0c';
    ctx.beginPath();
    ctx.ellipse(0.012 * Math.sin(t * 0.45), 0.005 * Math.sin(t * 0.31), 0.03, 0.011, 0, 0, TAU);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.beginPath();
    ctx.arc(-0.012, -0.014, 0.007, 0, TAU);
    ctx.fill();
    ctx.restore();
  }

  // Siphon.
  ctx.save();
  ctx.translate(-0.38, 0);
  ctx.rotate(2.45);
  const siphon = ctx.createLinearGradient(0, 0, 0, 0.14);
  siphon.addColorStop(0, '#c85e42');
  siphon.addColorStop(1, '#8a2e26');
  ctx.fillStyle = siphon;
  ctx.beginPath();
  ctx.ellipse(0, 0.07, 0.028, 0.075, 0, 0, TAU);
  ctx.fill();
  ctx.fillStyle = '#3a1212';
  ctx.beginPath();
  ctx.ellipse(0, 0.135, 0.02, 0.012, 0, 0, TAU);
  ctx.fill();
  ctx.restore();
  ctx.restore();
}

// ---------------------------------------------------------------- trench: anglerfish

const ANGLER_PHOTOPHORES: ReadonlyArray<readonly [number, number]> = [
  [0.02, 0.14],
  [-0.1, 0.165],
  [-0.22, 0.155],
  [-0.34, 0.125],
  [-0.06, 0.03],
  [-0.2, 0.01],
  [-0.34, -0.02],
];
const anglerSpeckles = speckles(0x4e6e, 40, -0.5, -0.32, 0.48, 0.14, 0.004, 0.009);

function anglerBody(ctx: Ctx): void {
  ctx.beginPath();
  ctx.moveTo(-0.52, 0);
  ctx.bezierCurveTo(-0.42, -0.12, -0.2, -0.34, 0.1, -0.34);
  ctx.bezierCurveTo(0.34, -0.34, 0.48, -0.2, 0.49, -0.08);
  ctx.bezierCurveTo(0.5, -0.02, 0.48, 0.04, 0.44, 0.06);
  ctx.bezierCurveTo(0.36, 0.08, 0.26, 0.06, 0.14, 0.06);
  ctx.bezierCurveTo(0, 0.12, -0.2, 0.16, -0.36, 0.12);
  ctx.bezierCurveTo(-0.44, 0.1, -0.5, 0.06, -0.52, 0);
  ctx.closePath();
}

/** Lower jaw in its own frame: hinged at the origin, reaching forward along +x. */
function anglerJaw(ctx: Ctx): void {
  ctx.beginPath();
  ctx.moveTo(0, -0.03);
  ctx.bezierCurveTo(0.1, -0.06, 0.24, -0.06, 0.33, -0.02);
  ctx.bezierCurveTo(0.37, 0.01, 0.36, 0.05, 0.31, 0.07);
  ctx.bezierCurveTo(0.2, 0.12, 0.06, 0.11, -0.02, 0.07);
  ctx.closePath();
}

function drawAngler(ctx: Ctx, w: number, h: number, t: number): void {
  const unit = Math.min(h, w * 1.15);
  const s = unit * 0.24;
  const pulse = 0.82 + 0.18 * Math.sin(t * 2.3) + 0.05 * Math.sin(t * 7.1);
  const gape = 0.17 + 0.11 * Math.sin(t * 0.4);
  const sway = 0.03 * Math.sin(t * 0.9);
  const lure = { x: 0.66, y: -0.46 + sway };
  const hinge = { x: 0.14, y: 0.07 };
  const cos = Math.cos(gape);
  const sin = Math.sin(gape);
  const turned = (x: number, y: number): Pt => ({
    x: hinge.x + x * cos - y * sin,
    y: hinge.y + x * sin + y * cos,
  });
  const fin = 'rgba(44,66,104,0.78)';
  const finRim = 'rgba(140,190,235,0.3)';
  const finStroke = () => {
    ctx.fillStyle = fin;
    ctx.fill();
    ctx.strokeStyle = finRim;
    ctx.lineWidth = 0.01;
    ctx.stroke();
  };

  ctx.save();
  ctx.translate(w * (0.53 + 0.015 * Math.sin(t * 0.21 + 0.7)), h * (0.43 + 0.014 * Math.sin(t * 0.6)));
  ctx.rotate(0.05 * Math.sin(t * 0.45));
  ctx.scale(s, s); // faces right; the lure hangs ahead of the jaw

  // The lure's reach into the dark water.
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  glow(ctx, lure.x, lure.y, 1.0, [
    [0, rgba(90, 190, 200, 0.16 * pulse)],
    [0.5, rgba(90, 160, 220, 0.05 * pulse)],
    [1, rgba(90, 160, 220, 0)],
  ]);
  ctx.restore();

  // Fins behind the body.
  const tailSway = 0.04 * Math.sin(t * 1.4);
  ctx.beginPath();
  ctx.moveTo(-0.5, -0.06);
  ctx.bezierCurveTo(-0.6 + tailSway, -0.16, -0.74 + tailSway, -0.12, -0.76 + tailSway, 0);
  ctx.bezierCurveTo(-0.74 + tailSway, 0.12, -0.6 + tailSway, 0.16, -0.5, 0.06);
  ctx.closePath();
  finStroke();
  ctx.beginPath();
  ctx.moveTo(-0.1, -0.33);
  ctx.quadraticCurveTo(-0.16, -0.5 + 0.02 * Math.sin(t * 1.1), -0.32, -0.42);
  ctx.quadraticCurveTo(-0.27, -0.35, -0.27, -0.29);
  ctx.closePath();
  finStroke();
  ctx.beginPath();
  ctx.moveTo(-0.28, 0.15);
  ctx.quadraticCurveTo(-0.36, 0.27 + 0.02 * Math.sin(t * 1.1 + 1), -0.45, 0.2);
  ctx.quadraticCurveTo(-0.4, 0.13, -0.4, 0.1);
  ctx.closePath();
  finStroke();

  // Mouth: the dark gape shows between the upper lip and the swung lower jaw.
  const jawRoot = turned(0, -0.03);
  const jawTip = turned(0.33, -0.02);
  ctx.beginPath();
  ctx.moveTo(hinge.x - 0.02, hinge.y - 0.02);
  ctx.lineTo(0.485, 0.02);
  ctx.lineTo(jawTip.x, jawTip.y);
  ctx.bezierCurveTo(turned(0.24, -0.06).x, turned(0.24, -0.06).y, turned(0.1, -0.06).x, turned(0.1, -0.06).y, jawRoot.x, jawRoot.y);
  ctx.closePath();
  ctx.fillStyle = '#040810';
  ctx.fill();

  ctx.save();
  ctx.translate(hinge.x, hinge.y);
  ctx.rotate(gape);
  anglerJaw(ctx);
  const jaw = ctx.createLinearGradient(0, -0.06, 0, 0.12);
  jaw.addColorStop(0, '#1c2c48');
  jaw.addColorStop(1, '#0b1322');
  ctx.fillStyle = jaw;
  ctx.fill();
  ctx.restore();

  // Body.
  anglerBody(ctx);
  const skin = ctx.createLinearGradient(0, -0.34, 0, 0.16);
  skin.addColorStop(0, '#22334f');
  skin.addColorStop(0.5, '#101a30');
  skin.addColorStop(1, '#070b14');
  ctx.fillStyle = skin;
  ctx.fill();
  ctx.save();
  anglerBody(ctx);
  ctx.clip();
  paintSpeckles(ctx, anglerSpeckles, 'rgba(150,190,230,0.14)', 'rgba(150,190,230,0.2)');
  ctx.restore();
  ctx.beginPath();
  ctx.moveTo(-0.3, -0.27);
  ctx.bezierCurveTo(-0.24, -0.31, -0.08, -0.34, 0.1, -0.34);
  ctx.bezierCurveTo(0.34, -0.34, 0.48, -0.2, 0.49, -0.08);
  ctx.strokeStyle = 'rgba(150,210,255,0.3)';
  ctx.lineWidth = 0.012;
  ctx.stroke();

  // Teeth: long needles along the upper lip, shorter ones on the lower jaw.
  const lip: Pt[] = [{ x: 0.44, y: 0.06 }, { x: 0.36, y: 0.08 }, { x: 0.26, y: 0.06 }, { x: 0.14, y: 0.06 }];
  ctx.fillStyle = 'rgba(236,246,250,0.92)';
  for (const u of [0.1, 0.3, 0.5, 0.7, 0.88]) {
    const [a, b, c, d] = lip as [Pt, Pt, Pt, Pt];
    const p = cubic(a, b, c, d, u);
    const height = 0.075 - 0.03 * u;
    ctx.beginPath();
    ctx.moveTo(p.x - 0.011, p.y - 0.004);
    ctx.lineTo(p.x - 0.012, p.y + height);
    ctx.lineTo(p.x + 0.011, p.y - 0.004);
    ctx.closePath();
    ctx.fill();
  }
  ctx.save();
  ctx.translate(hinge.x, hinge.y);
  ctx.rotate(gape);
  for (const u of [0.22, 0.45, 0.68, 0.88]) {
    const p = cubic({ x: 0, y: -0.03 }, { x: 0.1, y: -0.06 }, { x: 0.24, y: -0.06 }, { x: 0.33, y: -0.02 }, u);
    const height = 0.045 + 0.02 * u;
    ctx.beginPath();
    ctx.moveTo(p.x - 0.011, p.y + 0.004);
    ctx.lineTo(p.x + 0.008, p.y - height);
    ctx.lineTo(p.x + 0.011, p.y + 0.004);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // Pectoral fin, sculling.
  ctx.save();
  ctx.translate(0, 0.02);
  ctx.rotate(0.35 + 0.25 * Math.sin(t * 2.1));
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.bezierCurveTo(-0.04, 0.12, -0.16, 0.24, -0.26, 0.22);
  ctx.bezierCurveTo(-0.22, 0.12, -0.1, 0.03, 0, 0);
  ctx.closePath();
  ctx.fillStyle = 'rgba(60,85,130,0.6)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(150,200,240,0.3)';
  ctx.lineWidth = 0.008;
  ctx.stroke();
  ctx.restore();

  // Eye, catching the lure's light.
  const iris = ctx.createRadialGradient(0.28, -0.19, 0.005, 0.27, -0.18, 0.045);
  iris.addColorStop(0, '#c8f4ee');
  iris.addColorStop(1, '#2f6f7a');
  ctx.fillStyle = iris;
  ctx.beginPath();
  ctx.arc(0.27, -0.18, 0.045, 0, TAU);
  ctx.fill();
  ctx.strokeStyle = 'rgba(12,20,36,0.85)';
  ctx.lineWidth = 0.008;
  ctx.stroke();
  ctx.fillStyle = '#05080e';
  ctx.beginPath();
  ctx.arc(0.278, -0.18, 0.022, 0, TAU);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.beginPath();
  ctx.arc(0.284, -0.192, 0.007, 0, TAU);
  ctx.fill();

  // The lure lights the face and jaw from in front.
  ctx.save();
  ctx.beginPath();
  anglerBody(ctx);
  ctx.translate(hinge.x, hinge.y);
  ctx.rotate(gape);
  anglerJaw(ctx);
  ctx.restore();
  ctx.clip();
  ctx.globalCompositeOperation = 'lighter';
  glow(ctx, lure.x, lure.y, 0.75, [
    [0, rgba(150, 255, 230, 0.34 * pulse)],
    [0.5, rgba(120, 200, 255, 0.1 * pulse)],
    [1, rgba(120, 200, 255, 0)],
  ]);
  ctx.restore();

  // Illicium: the rod springing from the brow to the glowing esca.
  ctx.strokeStyle = 'rgba(190,232,226,0.7)';
  ctx.lineWidth = 0.012;
  ctx.beginPath();
  ctx.moveTo(0.2, -0.33);
  ctx.bezierCurveTo(0.22, -0.56, 0.44 + sway, -0.72, lure.x, lure.y);
  ctx.stroke();
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  glow(ctx, lure.x, lure.y, 0.34, [
    [0, rgba(160, 255, 235, 0.3 * pulse)],
    [0.4, rgba(120, 220, 255, 0.1 * pulse)],
    [1, rgba(120, 220, 255, 0)],
  ]);
  glow(ctx, lure.x, lure.y, 0.13, [
    [0, rgba(220, 255, 250, 0.85 * pulse)],
    [0.5, rgba(140, 250, 235, 0.45 * pulse)],
    [1, rgba(140, 250, 235, 0)],
  ]);
  ctx.fillStyle = 'rgba(245,255,252,0.95)';
  ctx.beginPath();
  ctx.arc(lure.x, lure.y, 0.045, 0, TAU);
  ctx.fill();
  // Photophores along the flank and belly, each on its own clock.
  for (const [i, [px, py]] of ANGLER_PHOTOPHORES.entries()) {
    const a = 0.4 + 0.35 * Math.sin(t * 1.7 + i * 1.9);
    glow(ctx, px, py, 0.03, [[0, rgba(170, 255, 250, a)], [1, rgba(170, 255, 250, 0)]]);
    ctx.fillStyle = rgba(235, 255, 252, a);
    ctx.beginPath();
    ctx.arc(px, py, 0.008, 0, TAU);
    ctx.fill();
  }
  ctx.restore();
  ctx.restore();
}

// ------------------------------------------------------------------------ entry

/** Draw the site's signature ambient fauna. Safe to call every frame. */
export function drawExpeditionWildlife(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  time: number,
  site: ExpeditionSite,
): void {
  ctx.save();
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = 'source-over';
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  if (width > 0 && height > 0) {
    const t = Number.isFinite(time) ? time : 0;
    switch (site) {
      case 'kelp':
        drawRay(ctx, width, height, t);
        break;
      case 'wreck':
        drawOctopus(ctx, width, height, t);
        break;
      case 'trench':
        drawAngler(ctx, width, height, t);
        break;
      default:
        drawTurtle(ctx, width, height, t);
    }
  }
  ctx.restore();
}
