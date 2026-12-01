const W = 1280;
const H = 720;
const TAU = Math.PI * 2;

type Rng = () => number;
type Pt = { x: number; y: number };
type Rgb = readonly [number, number, number];

type CliffConfig = {
  side: -1 | 1;
  profile: ReadonlyArray<readonly [number, number]>; // [y, insetFromEdge]
  strataTilt: number;
  depth: number; // 0 = far, 1 = foreground
  bodyStops: readonly [string, string, string];
  litFacet: string;
  shadowFacet: string;
  strataLight: string;
  strataDark: string;
  ledgeHighlight: string;
  mossColor: string;
  creviceColor: string;
  detail: number;
};

type KelpFrondConfig = {
  baseX: number;
  baseY: number;
  height: number;
  lean: number;
  swayAmp: number;
  swayFreq: number;
  swayPhase: number;
  scale: number;
  depth: number; // 0 = far haze, 1 = foreground hero
  blades: number;
  sunDir: -1 | 1;
  currentBias: number; // gentle underwater current drift on leaves
  hasHoldfast: boolean;
  alpha?: number;
};

function createRng(seed: number): Rng {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function clamp(v: number, min: number, max: number): number {
  return v < min ? min : v > max ? max : v;
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

function rgba(c: Rgb, a: number): string {
  return `rgba(${Math.round(c[0])}, ${Math.round(c[1])}, ${Math.round(c[2])}, ${clamp(a, 0, 1).toFixed(3)})`;
}

function mixRgb(a: Rgb, b: Rgb, t: number): Rgb {
  return [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
}

function sampleProfile(profile: ReadonlyArray<readonly [number, number]>, y: number): number {
  const first = profile[0];
  const last = profile[profile.length - 1];
  if (!first || !last) return 0;
  if (y <= first[0]) return first[1];
  if (y >= last[0]) return last[1];
  for (let i = 0; i < profile.length - 1; i++) {
    const a = profile[i];
    const b = profile[i + 1];
    if (!a || !b) continue;
    if (y >= a[0] && y <= b[0]) {
      const t = smoothstep(a[0], b[0], y);
      return lerp(a[1], b[1], t);
    }
  }
  return last[1];
}

/** Center x of the winding sunken sand canyon path for depth t in [0 = distant bend, 1 = bottom foreground]. */
function sandPathCenterX(t: number): number {
  // Curves gracefully from a slightly right-of-center canyon bend down toward center-left foreground
  return 674 - Math.pow(t, 0.88) * 68 + Math.sin(t * 3.1 + 0.4) * (36 * (0.35 + t * 0.65));
}

/** Half-width of the sunken sand path at depth t in [0, 1]. */
function sandPathHalfWidth(t: number): number {
  return 18 + Math.pow(t, 1.82) * 338;
}

/** Y coordinate along the sunken sand path for depth t in [0, 1]. */
function sandPathY(t: number): number {
  return lerp(466, H + 18, Math.pow(t, 0.94));
}

/**
 * Paints an original cinematic static background for Kelp Canyon on a fixed
 * 1280x720 normalized Canvas 2D context. Full-frame opaque, seeded procedural,
 * single-pass paint leaving mid-water calm and legible for animated swimmers.
 */
export function paintKelp(ctx: CanvasRenderingContext2D): void {
  const rng = createRng(0x4b454c50); // 'KELP'

  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, W, H);
  ctx.clip();

  // 1. Opaque emerald water column, surface shimmer & warm sunlit canyon opening
  paintWaterAtmosphere(ctx, rng);

  // 2. Distant staggered canyon walls & misty far kelp cathedral receding into the bend
  paintFarCanyon(ctx, rng);
  paintFarKelpForest(ctx, rng);

  // 3. Warm golden-emerald mist & volumetric sunbeams pouring down the canyon corridor
  paintWarmMistAndShafts(ctx, rng, 0.62);

  // 4. Mid-far stratified canyon cliff walls (asymmetric geology & sunlit ridges) + receding kelp
  paintMidFarCliffs(ctx, rng);
  paintMidFarKelp(ctx, rng);

  // 5. Soft atmospheric haze veil across the canyon throat to ensure mid-water legibility
  paintMidWaterHaze(ctx);

  // 6. Canyon seabed & winding sunken sand path melting naturally into distant warm mist
  paintSunkenSandFloor(ctx, rng);

  // 7. Midground sculpted canyon cliff buttresses, terraced ledges, boulders & micro flora
  paintMidgroundCliffsAndBoulders(ctx, rng);

  // 8. Towering giant kelp cathedral columns along canyon shoulders with detailed ruffled leaves
  paintMidgroundKelp(ctx, rng);

  // 9. Low warm mist hugging the sunken sand bend, secondary light kiss & delicate motes
  paintLowMistAndMotes(ctx, rng);

  // 10. Foreground framing basalt outcrops, hero giant kelp silhouettes & atmospheric vignette
  paintForegroundFraming(ctx, rng);

  ctx.restore();
}

function paintWaterAtmosphere(ctx: CanvasRenderingContext2D, rng: Rng): void {
  // Guaranteed 100% opaque base emerald water column
  const baseGrad = ctx.createLinearGradient(W * 0.46, 0, W * 0.54, H);
  baseGrad.addColorStop(0, '#216e5a');
  baseGrad.addColorStop(0.18, '#14544a');
  baseGrad.addColorStop(0.46, '#0b3939');
  baseGrad.addColorStop(0.76, '#062327');
  baseGrad.addColorStop(1, '#021015');
  ctx.fillStyle = baseGrad;
  ctx.fillRect(0, 0, W, H);

  // Lateral canyon shading so outer walls sit in richer viridian shadow
  const sideGrad = ctx.createLinearGradient(0, 0, W, 0);
  sideGrad.addColorStop(0, 'rgba(2, 15, 19, 0.56)');
  sideGrad.addColorStop(0.24, 'rgba(5, 28, 32, 0.16)');
  sideGrad.addColorStop(0.52, 'rgba(38, 126, 98, 0.14)');
  sideGrad.addColorStop(0.78, 'rgba(5, 28, 32, 0.18)');
  sideGrad.addColorStop(1, 'rgba(2, 13, 18, 0.60)');
  ctx.fillStyle = sideGrad;
  ctx.fillRect(0, 0, W, H);

  // Warm golden-emerald zenith bloom filtering through the surface canopy gap
  const zenith = ctx.createRadialGradient(W * 0.51, -28, 22, W * 0.51, 118, 560);
  zenith.addColorStop(0, 'rgba(232, 238, 162, 0.48)');
  zenith.addColorStop(0.24, 'rgba(148, 206, 138, 0.26)');
  zenith.addColorStop(0.55, 'rgba(46, 132, 104, 0.12)');
  zenith.addColorStop(1, 'rgba(10, 48, 48, 0)');
  ctx.fillStyle = zenith;
  ctx.fillRect(0, 0, W, H);

  // Distant warm amber-jade scatter in the deep canyon throat
  const throat = ctx.createRadialGradient(670, 405, 16, 665, 415, 320);
  throat.addColorStop(0, 'rgba(202, 222, 148, 0.28)');
  throat.addColorStop(0.42, 'rgba(92, 168, 126, 0.14)');
  throat.addColorStop(1, 'rgba(12, 50, 50, 0)');
  ctx.fillStyle = throat;
  ctx.fillRect(280, 110, 760, 520);

  // Gentle water surface shimmer arcs near top edge
  const surf = ctx.createLinearGradient(0, 0, 0, 88);
  surf.addColorStop(0, 'rgba(218, 240, 174, 0.28)');
  surf.addColorStop(0.38, 'rgba(104, 182, 138, 0.11)');
  surf.addColorStop(1, 'rgba(16, 72, 66, 0)');
  ctx.fillStyle = surf;
  ctx.fillRect(0, 0, W, 88);

  ctx.save();
  ctx.lineCap = 'round';
  for (let i = 0; i < 18; i++) {
    const y = 5 + i * 3.6 + rng() * 3.5;
    const span = 110 + rng() * 250;
    const cx = W * (0.26 + rng() * 0.48);
    const arch = 2.5 + rng() * 4.5;
    const fade = clamp(1 - y / 84, 0, 1);
    ctx.strokeStyle = `rgba(232, 244, 182, ${(0.035 + fade * 0.11).toFixed(3)})`;
    ctx.lineWidth = 1.0 + fade * 1.4;
    ctx.beginPath();
    ctx.moveTo(cx - span * 0.5, y);
    ctx.quadraticCurveTo(cx, y - arch, cx + span * 0.5, y + (rng() - 0.5) * 3);
    ctx.stroke();
  }
  ctx.restore();
}

function paintFarCanyon(ctx: CanvasRenderingContext2D, rng: Rng): void {
  // Asymmetric distant canyon promontories creating a winding perspective bend
  const drawHazySpur = (
    side: -1 | 1,
    profile: ReadonlyArray<readonly [number, number]>,
    topColor: string,
    botColor: string,
    litColor: string,
    strataAlpha: number,
  ) => {
    const edgeX = side === -1 ? -24 : W + 24;
    const steps = 30;
    const pts: Pt[] = [];
    for (let i = 0; i <= steps; i++) {
      const f = i / steps;
      const y = lerp(-12, 545, f);
      const base = sampleProfile(profile, y);
      const crag =
        Math.sin(f * 13.5 + side * 1.6) * 14 +
        Math.cos(f * 29.0 - side * 0.9) * 6 +
        (rng() - 0.5) * 8;
      pts.push({
        x: side === -1 ? base + crag : W - (base + crag),
        y,
      });
    }

    ctx.save();
    ctx.beginPath();
    ctx.moveTo(edgeX, -12);
    for (const p of pts) ctx.lineTo(p.x, p.y);
    ctx.lineTo(edgeX, 560);
    ctx.closePath();

    const grad = ctx.createLinearGradient(
      side === -1 ? 620 : 660,
      30,
      side === -1 ? 180 : 1100,
      540,
    );
    grad.addColorStop(0, topColor);
    grad.addColorStop(1, botColor);
    ctx.fillStyle = grad;
    ctx.fill();

    ctx.save();
    ctx.clip();

    // Soft sunlit inner slope plane (painterly rim, no wireframe outline)
    ctx.fillStyle = litColor;
    ctx.beginPath();
    for (let i = 0; i < pts.length; i++) {
      const p = pts[i];
      if (!p) continue;
      if (i === 0) ctx.moveTo(p.x, p.y);
      else ctx.lineTo(p.x, p.y);
    }
    for (let i = pts.length - 1; i >= 0; i--) {
      const p = pts[i];
      if (!p) continue;
      ctx.lineTo(p.x - side * (22 + Math.sin(i * 0.6) * 10), p.y);
    }
    ctx.closePath();
    ctx.fill();

    // Subtle undulating sedimentary ledges visible through the mist
    for (let s = 0; s < 7; s++) {
      const sy = 64 + s * 62 + (rng() - 0.5) * 18;
      const tilt = side * (22 + rng() * 18);
      const h = 5 + rng() * 9;
      const midX = side === -1 ? 420 : 860;
      const bend = (rng() - 0.5) * 18;
      const fade = 0.45 + 0.55 * (1 - Math.abs(s / 6 - 0.45));
      ctx.fillStyle = `rgba(176, 218, 164, ${(strataAlpha * fade * 0.72).toFixed(3)})`;
      ctx.beginPath();
      ctx.moveTo(edgeX, sy - tilt);
      ctx.quadraticCurveTo(midX, sy + bend, side === -1 ? 720 : 560, sy + tilt);
      ctx.lineTo(side === -1 ? 720 : 560, sy + tilt + h);
      ctx.quadraticCurveTo(midX, sy + bend + h * 1.15, edgeX, sy - tilt + h);
      ctx.closePath();
      ctx.fill();
    }

    ctx.restore();
    ctx.restore();
  };

  // Very far canyon bend wall peeking across the back gap
  drawHazySpur(
    -1,
    [
      [-12, 515],
      [140, 560],
      [290, 622],
      [410, 646],
      [545, 685],
    ],
    'rgba(48, 118, 96, 0.36)',
    'rgba(18, 68, 64, 0.50)',
    'rgba(188, 224, 158, 0.10)',
    0.055,
  );

  // Distant right canyon buttress staggered slightly closer
  drawHazySpur(
    1,
    [
      [-12, 435],
      [150, 488],
      [310, 535],
      [430, 558],
      [545, 590],
    ],
    'rgba(34, 96, 84, 0.54)',
    'rgba(12, 52, 52, 0.68)',
    'rgba(172, 214, 152, 0.11)',
    0.065,
  );

  // Distant left canyon promontory
  drawHazySpur(
    -1,
    [
      [-12, 420],
      [130, 472],
      [270, 520],
      [395, 552],
      [545, 578],
    ],
    'rgba(30, 88, 78, 0.58)',
    'rgba(10, 46, 48, 0.72)',
    'rgba(170, 212, 148, 0.12)',
    0.07,
  );

  // Soft distant seabed sill closing the horizon gap
  const sillGrad = ctx.createLinearGradient(0, 430, 0, 545);
  sillGrad.addColorStop(0, 'rgba(46, 112, 92, 0.48)');
  sillGrad.addColorStop(0.45, 'rgba(20, 66, 62, 0.76)');
  sillGrad.addColorStop(1, 'rgba(9, 38, 42, 0.94)');
  ctx.fillStyle = sillGrad;
  ctx.beginPath();
  ctx.moveTo(0, 555);
  ctx.lineTo(0, 462);
  ctx.bezierCurveTo(280, 444, 510, 470, 675, 462);
  ctx.bezierCurveTo(840, 454, 1020, 438, W, 464);
  ctx.lineTo(W, 555);
  ctx.closePath();
  ctx.fill();
}

function paintFarKelpForest(ctx: CanvasRenderingContext2D, rng: Rng): void {
  // Subtle distant kelp columns rising in the misty canyon corridor,
  // scaling naturally smaller toward the vanishing bend.
  const farPositions = [
    { x: 548, y: 482, h: 335, s: 0.24, a: 0.34 },
    { x: 582, y: 472, h: 295, s: 0.20, a: 0.28 },
    { x: 618, y: 468, h: 250, s: 0.16, a: 0.22 },
    { x: 702, y: 466, h: 275, s: 0.18, a: 0.25 },
    { x: 734, y: 474, h: 345, s: 0.23, a: 0.33 },
    { x: 768, y: 482, h: 390, s: 0.27, a: 0.38 },
    { x: 504, y: 492, h: 410, s: 0.29, a: 0.40 },
  ];

  for (const k of farPositions) {
    drawKelpFrond(
      ctx,
      {
        baseX: k.x + (rng() - 0.5) * 8,
        baseY: k.y,
        height: k.h * (0.92 + rng() * 0.16),
        lean: 16 + (rng() - 0.5) * 22,
        swayAmp: 8 + rng() * 7,
        swayFreq: 2.0 + rng() * 1.0,
        swayPhase: rng() * TAU,
        scale: k.s,
        depth: 0.08,
        blades: 11,
        sunDir: k.x < 650 ? 1 : -1,
        currentBias: 0.16,
        hasHoldfast: false,
        alpha: k.a,
      },
      rng,
    );
  }
}

function paintWarmMistAndShafts(
  ctx: CanvasRenderingContext2D,
  rng: Rng,
  intensity: number,
): void {
  ctx.save();

  // Warm sunlit amber-emerald mist plumes drifting through the canyon throat
  const mists = [
    { x: 660, y: 365, rx: 310, ry: 170, c0: [216, 230, 152] as Rgb, a: 0.19 * intensity },
    { x: 565, y: 430, rx: 260, ry: 125, c0: [198, 218, 146] as Rgb, a: 0.16 * intensity },
    { x: 760, y: 445, rx: 250, ry: 115, c0: [164, 210, 154] as Rgb, a: 0.14 * intensity },
    { x: 672, y: 472, rx: 220, ry: 72, c0: [232, 232, 162] as Rgb, a: 0.24 * intensity },
  ];

  for (const m of mists) {
    ctx.save();
    ctx.translate(m.x, m.y);
    ctx.scale(1, m.ry / m.rx);
    const g = ctx.createRadialGradient(0, 0, 8, 0, 0, m.rx);
    g.addColorStop(0, rgba(m.c0, m.a));
    g.addColorStop(0.5, rgba(m.c0, m.a * 0.44));
    g.addColorStop(1, rgba(m.c0, 0));
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, m.rx, 0, TAU);
    ctx.fill();
    ctx.restore();
  }

  // Diagonal sunlit god-rays slicing down from the upper-left-center canopy break
  const shafts = [
    { topX: 475, topW: 54, botX: 395, botW: 135, len: 590, alpha: 0.12 },
    { topX: 558, topW: 86, botX: 535, botW: 225, len: 685, alpha: 0.18 },
    { topX: 648, topW: 96, botX: 682, botW: 265, len: 710, alpha: 0.20 },
    { topX: 745, topW: 62, botX: 830, botW: 185, len: 635, alpha: 0.13 },
    { topX: 832, topW: 42, botX: 938, botW: 120, len: 530, alpha: 0.08 },
  ];

  ctx.globalCompositeOperation = 'screen';
  for (const s of shafts) {
    const jitter = (rng() - 0.5) * 12;
    const grad = ctx.createLinearGradient(s.topX, 0, s.botX, s.len);
    grad.addColorStop(0, `rgba(238, 242, 170, ${(s.alpha * intensity).toFixed(3)})`);
    grad.addColorStop(0.32, `rgba(182, 222, 148, ${(s.alpha * 0.66 * intensity).toFixed(3)})`);
    grad.addColorStop(0.72, `rgba(98, 178, 134, ${(s.alpha * 0.22 * intensity).toFixed(3)})`);
    grad.addColorStop(1, 'rgba(28, 104, 92, 0)');

    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(s.topX - s.topW * 0.5 + jitter, -12);
    ctx.lineTo(s.topX + s.topW * 0.5 + jitter, -12);
    ctx.lineTo(s.botX + s.botW * 0.5, s.len);
    ctx.lineTo(s.botX - s.botW * 0.5, s.len);
    ctx.closePath();
    ctx.fill();
  }

  // Fine shimmering sunlit filaments
  for (let i = 0; i < 6; i++) {
    const tx = 500 + i * 54 + (rng() - 0.5) * 16;
    const drift = (tx - 610) * 0.34;
    const len = 370 + rng() * 235;
    const wTop = 4 + rng() * 9;
    const wBot = 16 + rng() * 24;
    const g = ctx.createLinearGradient(tx, 0, tx + drift, len);
    g.addColorStop(0, `rgba(248, 250, 204, ${(0.11 * intensity).toFixed(3)})`);
    g.addColorStop(0.45, `rgba(186, 226, 152, ${(0.05 * intensity).toFixed(3)})`);
    g.addColorStop(1, 'rgba(68, 156, 124, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(tx - wTop * 0.5, -8);
    ctx.lineTo(tx + wTop * 0.5, -8);
    ctx.lineTo(tx + drift + wBot * 0.5, len);
    ctx.lineTo(tx + drift - wBot * 0.5, len);
    ctx.closePath();
    ctx.fill();
  }

  ctx.restore();
}

function paintMidFarCliffs(ctx: CanvasRenderingContext2D, rng: Rng): void {
  // Asymmetric mid-distance canyon cliffs with pronounced geological ledges & stepped ridges
  drawStratifiedCliff(
    ctx,
    {
      side: -1,
      profile: [
        [-12, 295],
        [95, 365],
        [185, 340],
        [275, 428],
        [365, 405],
        [455, 468],
        [560, 505],
      ],
      strataTilt: 0.16,
      depth: 0.38,
      bodyStops: ['#20594e', '#113c3d', '#072228'],
      litFacet: 'rgba(154, 196, 138, 0.22)',
      shadowFacet: 'rgba(3, 18, 22, 0.38)',
      strataLight: 'rgba(142, 188, 138, 0.16)',
      strataDark: 'rgba(3, 20, 24, 0.34)',
      ledgeHighlight: 'rgba(188, 220, 150, 0.34)',
      mossColor: 'rgba(84, 146, 88, 0.26)',
      creviceColor: 'rgba(3, 16, 20, 0.48)',
      detail: 0.72,
    },
    rng,
  );

  drawStratifiedCliff(
    ctx,
    {
      side: 1,
      profile: [
        [-12, 275],
        [115, 315],
        [220, 388],
        [315, 362],
        [415, 432],
        [495, 458],
        [565, 495],
      ],
      strataTilt: -0.14,
      depth: 0.38,
      bodyStops: ['#1d544b', '#0f383a', '#062026'],
      litFacet: 'rgba(146, 190, 134, 0.20)',
      shadowFacet: 'rgba(3, 17, 22, 0.40)',
      strataLight: 'rgba(136, 182, 134, 0.15)',
      strataDark: 'rgba(3, 18, 23, 0.36)',
      ledgeHighlight: 'rgba(180, 214, 146, 0.32)',
      mossColor: 'rgba(78, 140, 86, 0.25)',
      creviceColor: 'rgba(3, 15, 20, 0.48)',
      detail: 0.72,
    },
    rng,
  );
}

function paintMidFarKelp(ctx: CanvasRenderingContext2D, rng: Rng): void {
  // Staggered mid-far kelp spires scaling smoothly up from the distant forest
  // while leaving dramatic cliff geology windows exposed!
  const fronds: Array<{ x: number; y: number; h: number; lean: number; s: number; a: number }> = [
    { x: 405, y: 540, h: 520, lean: 36, s: 0.42, a: 0.68 },
    { x: 454, y: 518, h: 455, lean: 24, s: 0.35, a: 0.58 },
    { x: 832, y: 514, h: 435, lean: 20, s: 0.34, a: 0.56 },
    { x: 878, y: 534, h: 515, lean: -14, s: 0.41, a: 0.68 },
    { x: 922, y: 552, h: 565, lean: -28, s: 0.46, a: 0.74 },
  ];

  for (const f of fronds) {
    drawKelpFrond(
      ctx,
      {
        baseX: f.x,
        baseY: f.y,
        height: f.h,
        lean: f.lean,
        swayAmp: 14 + rng() * 9,
        swayFreq: 1.7 + rng() * 0.8,
        swayPhase: rng() * TAU,
        scale: f.s,
        depth: 0.36,
        blades: 15,
        sunDir: f.x < W * 0.5 ? 1 : -1,
        currentBias: 0.22,
        hasHoldfast: false,
        alpha: f.a,
      },
      rng,
    );
  }
}

function paintMidWaterHaze(ctx: CanvasRenderingContext2D): void {
  // Subtle luminous jade mist separating the distant canyon from foreground action
  const veil = ctx.createRadialGradient(W * 0.51, H * 0.43, 55, W * 0.51, H * 0.44, 510);
  veil.addColorStop(0, 'rgba(38, 114, 94, 0.17)');
  veil.addColorStop(0.55, 'rgba(18, 72, 68, 0.10)');
  veil.addColorStop(1, 'rgba(8, 36, 40, 0)');
  ctx.fillStyle = veil;
  ctx.fillRect(0, 0, W, H);
}

function paintSunkenSandFloor(ctx: CanvasRenderingContext2D, rng: Rng): void {
  // Continuous canyon seabed basin beneath cliffs and sunken sand path
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(-12, H + 12);
  ctx.lineTo(-12, 510);
  for (let i = 0; i <= 36; i++) {
    const f = i / 36;
    const x = lerp(-12, W + 12, f);
    const bank = Math.pow(Math.abs(f - 0.52) * 2, 1.5) * 62;
    const wave = Math.sin(f * 12 + 0.6) * 5 + Math.cos(f * 25 - 0.8) * 2.5;
    const y = 480 - bank + wave;
    ctx.lineTo(x, y);
  }
  ctx.lineTo(W + 12, H + 12);
  ctx.closePath();

  const bedGrad = ctx.createLinearGradient(0, 465, 0, H);
  bedGrad.addColorStop(0, '#1c4d46');
  bedGrad.addColorStop(0.32, '#123536');
  bedGrad.addColorStop(0.74, '#081f24');
  bedGrad.addColorStop(1, '#041216');
  ctx.fillStyle = bedGrad;
  ctx.fill();

  // Subtle rocky talus undulations & shadowed seabed shelves flanking the sunken path
  ctx.save();
  ctx.clip();
  const shelves = [
    { x: 468, y: 520, rx: 125, ry: 28, rot: 0.14, c: 'rgba(6, 28, 32, 0.42)' },
    { x: 525, y: 562, rx: 95, ry: 22, rot: 0.18, c: 'rgba(4, 22, 26, 0.46)' },
    { x: 432, y: 556, rx: 112, ry: 26, rot: 0.08, c: 'rgba(66, 118, 92, 0.16)' },
    { x: 822, y: 518, rx: 128, ry: 28, rot: -0.15, c: 'rgba(6, 28, 32, 0.42)' },
    { x: 786, y: 560, rx: 96, ry: 22, rot: -0.18, c: 'rgba(4, 22, 26, 0.46)' },
    { x: 868, y: 552, rx: 114, ry: 26, rot: -0.09, c: 'rgba(64, 114, 90, 0.16)' },
  ];
  for (const sh of shelves) {
    ctx.fillStyle = sh.c;
    ctx.beginPath();
    ctx.ellipse(sh.x, sh.y, sh.rx, sh.ry, sh.rot, 0, TAU);
    ctx.fill();
  }
  ctx.restore();
  ctx.restore();

  // Build winding sunken sand channel polygon with organic curved banks
  const samples = 32;
  const leftEdge: Pt[] = [];
  const rightEdge: Pt[] = [];
  for (let i = 0; i <= samples; i++) {
    const t = i / samples;
    const cy = sandPathY(t);
    const cx = sandPathCenterX(t);
    const hw = sandPathHalfWidth(t);
    const nL = Math.sin(t * 11 + 0.5) * hw * 0.11 + Math.cos(t * 21) * hw * 0.04;
    const nR = Math.cos(t * 10 - 0.7) * hw * 0.11 + Math.sin(t * 19) * hw * 0.04;
    leftEdge.push({ x: cx - hw + nL, y: cy });
    rightEdge.push({ x: cx + hw + nR, y: cy });
  }

  // Soft outer sand-bank feather (blends sand smoothly into surrounding talus seabed)
  ctx.save();
  ctx.beginPath();
  for (let i = 0; i < leftEdge.length; i++) {
    const p = leftEdge[i];
    if (!p) continue;
    const expand = 14 + (i / samples) * 34;
    if (i === 0) ctx.moveTo(p.x - expand, p.y);
    else ctx.lineTo(p.x - expand, p.y);
  }
  for (let i = rightEdge.length - 1; i >= 0; i--) {
    const p = rightEdge[i];
    if (!p) continue;
    const expand = 14 + (i / samples) * 34;
    ctx.lineTo(p.x + expand, p.y);
  }
  ctx.closePath();

  const bankGrad = ctx.createLinearGradient(0, 464, 0, H);
  bankGrad.addColorStop(0, 'rgba(66, 114, 92, 0.0)');
  bankGrad.addColorStop(0.18, 'rgba(68, 102, 82, 0.34)');
  bankGrad.addColorStop(0.65, 'rgba(34, 64, 58, 0.42)');
  bankGrad.addColorStop(1, 'rgba(14, 34, 38, 0.48)');
  ctx.fillStyle = bankGrad;
  ctx.fill();
  ctx.restore();

  // Main sunken sand channel (feathered seamlessly at the distant bend via alpha stop 0!)
  ctx.save();
  ctx.beginPath();
  for (let i = 0; i < leftEdge.length; i++) {
    const p = leftEdge[i];
    if (!p) continue;
    if (i === 0) ctx.moveTo(p.x, p.y);
    else ctx.lineTo(p.x, p.y);
  }
  for (let i = rightEdge.length - 1; i >= 0; i--) {
    const p = rightEdge[i];
    if (!p) continue;
    ctx.lineTo(p.x, p.y);
  }
  ctx.closePath();

  const sandGrad = ctx.createLinearGradient(W * 0.5, 464, W * 0.5, H);
  sandGrad.addColorStop(0, 'rgba(122, 162, 126, 0.0)');
  sandGrad.addColorStop(0.10, 'rgba(128, 156, 118, 0.78)');
  sandGrad.addColorStop(0.32, '#7b8e68');
  sandGrad.addColorStop(0.60, '#516a56');
  sandGrad.addColorStop(0.86, '#274340');
  sandGrad.addColorStop(1, '#10252a');
  ctx.fillStyle = sandGrad;
  ctx.fill();

  ctx.save();
  ctx.clip();

  // Soft cliff-cast shadows hugging the left and right edges of the sunken path
  const shL = ctx.createLinearGradient(230, 580, 565, 580);
  shL.addColorStop(0, 'rgba(3, 18, 22, 0.78)');
  shL.addColorStop(0.55, 'rgba(6, 26, 30, 0.26)');
  shL.addColorStop(1, 'rgba(6, 26, 30, 0)');
  ctx.fillStyle = shL;
  ctx.fillRect(160, 460, 430, 270);

  const shR = ctx.createLinearGradient(1040, 580, 730, 580);
  shR.addColorStop(0, 'rgba(3, 18, 22, 0.78)');
  shR.addColorStop(0.55, 'rgba(6, 26, 30, 0.26)');
  shR.addColorStop(1, 'rgba(6, 26, 30, 0)');
  ctx.fillStyle = shR;
  ctx.fillRect(700, 460, 430, 270);

  // Warm sunlit light pools dappling down the winding sand path
  const pools = [
    { x: 668, y: 506, rx: 72, ry: 18, a: 0.28 },
    { x: 668, y: 554, rx: 128, ry: 30, a: 0.29 },
    { x: 626, y: 616, rx: 175, ry: 40, a: 0.24 },
    { x: 586, y: 678, rx: 210, ry: 44, a: 0.14 },
  ];
  for (const p of pools) {
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.scale(1, p.ry / p.rx);
    const pg = ctx.createRadialGradient(0, 0, 4, 0, 0, p.rx);
    pg.addColorStop(0, `rgba(232, 236, 166, ${p.a.toFixed(3)})`);
    pg.addColorStop(0.52, `rgba(170, 202, 136, ${(p.a * 0.44).toFixed(3)})`);
    pg.addColorStop(1, 'rgba(84, 140, 114, 0)');
    ctx.fillStyle = pg;
    ctx.beginPath();
    ctx.arc(0, 0, p.rx, 0, TAU);
    ctx.fill();
    ctx.restore();
  }

  // Organic dappled caustic light patches (soft blurry light-mottles, not geometric outlines)
  for (let c = 0; c < 26; c++) {
    const t = 0.14 + Math.pow(rng(), 0.9) * 0.68;
    const cx = sandPathCenterX(t) + (rng() - 0.5) * sandPathHalfWidth(t) * 1.05;
    const cy = sandPathY(t);
    const rx = (10 + t * 34) * (0.65 + rng() * 0.8);
    const ry = rx * (0.16 + rng() * 0.12);
    const alpha = (0.06 + (1 - Math.abs(t - 0.42)) * 0.11) * (0.7 + rng() * 0.5);
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate((rng() - 0.5) * 0.24);
    ctx.scale(1, ry / rx);
    const cg = ctx.createRadialGradient(0, 0, 0, 0, 0, rx);
    cg.addColorStop(0, `rgba(238, 244, 182, ${alpha.toFixed(3)})`);
    cg.addColorStop(0.55, `rgba(196, 224, 152, ${(alpha * 0.45).toFixed(3)})`);
    cg.addColorStop(1, 'rgba(140, 190, 134, 0)');
    ctx.fillStyle = cg;
    ctx.beginPath();
    ctx.arc(0, 0, rx, 0, TAU);
    ctx.fill();
    ctx.restore();
  }

  // Natural perspective-foreshortened current sand ripples
  ctx.lineCap = 'round';
  const rippleCount = 26;
  for (let i = 2; i < rippleCount; i++) {
    const t = Math.pow(i / rippleCount, 1.38);
    const y = sandPathY(t);
    const cx = sandPathCenterX(t);
    const hw = sandPathHalfWidth(t) * 0.94;
    const x1 = cx - hw + (rng() - 0.5) * hw * 0.22;
    const x2 = cx + hw + (rng() - 0.5) * hw * 0.22;
    const mid1X = lerp(x1, x2, 0.34) + (rng() - 0.5) * hw * 0.14;
    const mid2X = lerp(x1, x2, 0.68) + (rng() - 0.5) * hw * 0.14;
    const s1 = (3 + t * 12) * (rng() > 0.45 ? 1 : -0.6);
    const s2 = (3 + t * 11) * (rng() > 0.55 ? -0.8 : 0.7);
    const fadeIn = smoothstep(0.06, 0.22, t);
    const strength = fadeIn * (0.09 + t * 0.18) * (1 - t * 0.22);

    // Sunlit sand-wave crest
    ctx.strokeStyle = `rgba(222, 230, 168, ${strength.toFixed(3)})`;
    ctx.lineWidth = 0.7 + t * 1.9;
    ctx.beginPath();
    ctx.moveTo(x1, y);
    ctx.bezierCurveTo(mid1X, y + s1, mid2X, y + s2, x2, y + (rng() - 0.5) * 4);
    ctx.stroke();

    // Soft shadowed ripple trough
    ctx.strokeStyle = `rgba(4, 20, 24, ${(strength * 1.15).toFixed(3)})`;
    ctx.lineWidth = 0.9 + t * 2.4;
    ctx.beginPath();
    ctx.moveTo(x1 + 2, y + 1.5 + t * 2.4);
    ctx.bezierCurveTo(
      mid1X + 2,
      y + s1 + 1.8 + t * 2.4,
      mid2X + 2,
      y + s2 + 1.8 + t * 2.4,
      x2,
      y + 1.5 + t * 2.4,
    );
    ctx.stroke();
  }

  // Seeded mineral sand grain & shell speckles
  for (let i = 0; i < 260; i++) {
    const t = 0.08 + Math.pow(rng(), 0.72) * 0.92;
    const y = sandPathY(t);
    const cx = sandPathCenterX(t);
    const hw = sandPathHalfWidth(t);
    const x = cx + (rng() - 0.5) * hw * 2.05;
    const r = (0.55 + t * 2.1) * (0.5 + rng() * 0.85);
    const fade = smoothstep(0.08, 0.24, t);
    ctx.fillStyle =
      rng() > 0.44
        ? `rgba(220, 228, 170, ${(fade * (0.07 + t * 0.15)).toFixed(3)})`
        : `rgba(5, 22, 26, ${(fade * (0.12 + t * 0.20)).toFixed(3)})`;
    ctx.beginPath();
    ctx.ellipse(x, y, r, r * 0.46, (rng() - 0.5) * 0.4, 0, TAU);
    ctx.fill();
  }

  ctx.restore();
  ctx.restore();

  // Warm mist pool softly concealing the vanishing bend of the sunken sand path
  ctx.save();
  ctx.translate(674, 474);
  ctx.scale(1, 0.34);
  const bendMist = ctx.createRadialGradient(0, 0, 8, 0, 0, 175);
  bendMist.addColorStop(0, 'rgba(174, 208, 146, 0.46)');
  bendMist.addColorStop(0.45, 'rgba(92, 152, 122, 0.24)');
  bendMist.addColorStop(1, 'rgba(22, 72, 68, 0)');
  ctx.fillStyle = bendMist;
  ctx.beginPath();
  ctx.arc(0, 0, 175, 0, TAU);
  ctx.fill();
  ctx.restore();

  // Smooth water-worn cobbles & pebbles naturally clustered along the sunken sand margins
  for (let i = 0; i < 42; i++) {
    const t = 0.18 + Math.pow(rng(), 0.84) * 0.80;
    const y = sandPathY(t);
    const cx = sandPathCenterX(t);
    const hw = sandPathHalfWidth(t);
    const side = rng() > 0.48 ? 1 : -1;
    const edgeBias = 0.56 + rng() * 0.58;
    const x = cx + side * hw * edgeBias;
    const rx = (3.2 + t * 13.5) * (0.68 + rng() * 0.72);
    const ry = rx * (0.36 + rng() * 0.24);
    const rot = (rng() - 0.5) * 0.3;
    drawPebble(ctx, x, y, rx, ry, rot, t);
  }
}

function drawPebble(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  rx: number,
  ry: number,
  rot: number,
  depth: number,
): void {
  ctx.save();
  ctx.fillStyle = `rgba(2, 12, 16, ${(0.32 + depth * 0.34).toFixed(3)})`;
  ctx.beginPath();
  ctx.ellipse(x + rx * 0.08, y + ry * 0.4, rx * 1.08, ry * 0.7, rot, 0, TAU);
  ctx.fill();

  const g = ctx.createLinearGradient(x - rx * 0.7, y - ry, x + rx * 0.7, y + ry);
  g.addColorStop(0, depth > 0.5 ? '#486858' : '#355c52');
  g.addColorStop(0.55, depth > 0.5 ? '#1f3e3d' : '#1a3b3b');
  g.addColorStop(1, '#071a1f');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, rot, 0, TAU);
  ctx.fill();

  ctx.strokeStyle = `rgba(186, 212, 150, ${(0.16 + depth * 0.18).toFixed(3)})`;
  ctx.lineWidth = Math.max(0.7, rx * 0.085);
  ctx.beginPath();
  ctx.ellipse(x, y, rx * 0.84, ry * 0.72, rot, Math.PI * 1.12, Math.PI * 1.85);
  ctx.stroke();
  ctx.restore();
}

function paintMidgroundCliffsAndBoulders(ctx: CanvasRenderingContext2D, rng: Rng): void {
  // Dramatic asymmetric midground stratified canyon walls with visible geology, overhangs & ridges
  drawStratifiedCliff(
    ctx,
    {
      side: -1,
      profile: [
        [-12, 170],
        [75, 224],
        [155, 196],
        [248, 286],
        [338, 256],
        [435, 338],
        [525, 368],
        [670, 418],
      ],
      strataTilt: 0.18,
      depth: 0.74,
      bodyStops: ['#214f45', '#102f32', '#05181e'],
      litFacet: 'rgba(146, 188, 126, 0.25)',
      shadowFacet: 'rgba(2, 12, 17, 0.52)',
      strataLight: 'rgba(136, 180, 126, 0.18)',
      strataDark: 'rgba(2, 14, 18, 0.46)',
      ledgeHighlight: 'rgba(196, 222, 148, 0.38)',
      mossColor: 'rgba(94, 150, 84, 0.32)',
      creviceColor: 'rgba(2, 11, 16, 0.64)',
      detail: 1.0,
    },
    rng,
  );

  drawStratifiedCliff(
    ctx,
    {
      side: 1,
      profile: [
        [-12, 152],
        [98, 198],
        [192, 266],
        [286, 232],
        [388, 316],
        [498, 344],
        [675, 405],
      ],
      strataTilt: -0.15,
      depth: 0.74,
      bodyStops: ['#1e4b43', '#0e2c30', '#05161c'],
      litFacet: 'rgba(138, 182, 124, 0.23)',
      shadowFacet: 'rgba(2, 11, 16, 0.54)',
      strataLight: 'rgba(128, 174, 122, 0.17)',
      strataDark: 'rgba(2, 13, 18, 0.48)',
      ledgeHighlight: 'rgba(186, 216, 144, 0.36)',
      mossColor: 'rgba(86, 142, 82, 0.30)',
      creviceColor: 'rgba(2, 10, 15, 0.64)',
      detail: 1.0,
    },
    rng,
  );

  // Asymmetric weathered talus boulders anchoring cliff toes into the sunken sand path
  const boulders = [
    { cx: 368, cy: 592, rx: 104, ry: 52, tilt: 0.14, d: 0.64 },
    { cx: 256, cy: 642, rx: 138, ry: 74, tilt: 0.08, d: 0.78 },
    { cx: 452, cy: 616, rx: 52, ry: 24, tilt: 0.09, d: 0.56 },
    { cx: 948, cy: 584, rx: 118, ry: 58, tilt: -0.15, d: 0.66 },
    { cx: 1052, cy: 638, rx: 142, ry: 76, tilt: -0.08, d: 0.80 },
    { cx: 862, cy: 626, rx: 62, ry: 28, tilt: -0.09, d: 0.58 },
    { cx: 816, cy: 562, rx: 44, ry: 20, tilt: -0.11, d: 0.45 },
  ];

  for (const b of boulders) {
    drawSculptedBoulder(ctx, b.cx, b.cy, b.rx, b.ry, b.tilt, b.d, rng);
  }

  paintFloorMicroDetails(ctx, rng);
}

function drawStratifiedCliff(
  ctx: CanvasRenderingContext2D,
  cfg: CliffConfig,
  rng: Rng,
): void {
  const { side, profile, strataTilt } = cfg;
  const edgeX = side === -1 ? -24 : W + 24;
  const topY = profile[0]?.[0] ?? -12;
  const floorY = profile[profile.length - 1]?.[0] ?? H;
  const maxInset = profile.reduce((m, p) => Math.max(m, p[1]), 0);

  const steps = 42;
  const pts: Pt[] = [];
  for (let i = 0; i <= steps; i++) {
    const f = i / steps;
    const y = lerp(topY, floorY, f);
    const base = sampleProfile(profile, y);
    const crag =
      Math.sin(f * 18 + side * 1.4) * 14 * (0.6 + cfg.detail * 0.4) +
      Math.cos(f * 37 - side * 2.3) * 6.5 +
      (rng() - 0.5) * 9;
    pts.push({
      x: side === -1 ? base + crag : W - (base + crag),
      y,
    });
  }

  ctx.save();
  ctx.beginPath();
  ctx.moveTo(edgeX, topY);
  for (const p of pts) ctx.lineTo(p.x, p.y);
  ctx.lineTo(side === -1 ? maxInset + 55 : W - (maxInset + 55), floorY + 70);
  ctx.lineTo(edgeX, floorY + 80);
  ctx.closePath();

  // Primary rock body gradient lit from the sunlit canyon corridor
  const grad = ctx.createLinearGradient(
    side === -1 ? maxInset : W - maxInset,
    topY + 25,
    side === -1 ? -10 : W + 10,
    floorY,
  );
  grad.addColorStop(0, cfg.bodyStops[0]);
  grad.addColorStop(0.45, cfg.bodyStops[1]);
  grad.addColorStop(1, cfg.bodyStops[2]);
  ctx.fillStyle = grad;
  ctx.fill();

  ctx.save();
  ctx.clip();

  // 1. Diagonal sculpted rock facets & ridge planes (geological mass, not vertical stripes)
  const facetCount = Math.round(7 + cfg.detail * 5);
  for (let f = 0; f < facetCount; f++) {
    const fy = lerp(topY + 25, floorY - 30, f / facetCount) + (rng() - 0.5) * 35;
    const inset = sampleProfile(profile, fy);
    const ridgeX = side === -1 ? inset * (0.32 + rng() * 0.58) : W - inset * (0.32 + rng() * 0.58);
    const fw = 55 + rng() * 95;
    const fh = 65 + rng() * 115;

    // Sunlit upper-inner facet plane
    ctx.fillStyle = cfg.litFacet;
    ctx.beginPath();
    ctx.moveTo(ridgeX, fy);
    ctx.lineTo(ridgeX + side * fw, fy + fh * 0.28);
    ctx.lineTo(ridgeX + side * fw * 0.72, fy + fh * 0.78);
    ctx.lineTo(ridgeX - side * fw * 0.14, fy + fh * 0.52);
    ctx.closePath();
    ctx.fill();

    // Shadowed undercut facet directly below the ridge ledge
    ctx.fillStyle = cfg.shadowFacet;
    ctx.beginPath();
    ctx.moveTo(ridgeX - side * fw * 0.14, fy + fh * 0.52);
    ctx.lineTo(ridgeX + side * fw * 0.72, fy + fh * 0.78);
    ctx.lineTo(ridgeX + side * fw * 0.45, fy + fh * 1.24);
    ctx.lineTo(ridgeX - side * fw * 0.75, fy + fh * 1.05);
    ctx.closePath();
    ctx.fill();
  }

  // 2. Tilted sedimentary strata beds running coherently across the cliff face
  const bandCount = Math.round(13 + cfg.detail * 7);
  for (let s = 0; s < bandCount; s++) {
    const sy = lerp(topY + 12, floorY + 18, s / bandCount) + (rng() - 0.5) * 14;
    const bandH = 7 + rng() * 17;
    const span = maxInset + 95;
    const dx = side * span;
    const dy = span * strataTilt;
    const midBend = (rng() - 0.5) * 18;

    ctx.fillStyle = s % 2 === 0 ? cfg.strataLight : cfg.strataDark;
    ctx.beginPath();
    ctx.moveTo(edgeX, sy);
    ctx.quadraticCurveTo(edgeX + dx * 0.5, sy + dy * 0.48 + midBend, edgeX + dx, sy + dy);
    ctx.lineTo(edgeX + dx, sy + dy + bandH);
    ctx.quadraticCurveTo(edgeX + dx * 0.5, sy + dy * 0.48 + midBend + bandH, edgeX, sy + bandH);
    ctx.closePath();
    ctx.fill();

    // Shadowed bedding-plane fissure
    ctx.strokeStyle = cfg.creviceColor;
    ctx.lineWidth = 0.9 + cfg.detail * 0.9;
    ctx.beginPath();
    ctx.moveTo(edgeX, sy + bandH * 0.94);
    ctx.quadraticCurveTo(
      edgeX + dx * 0.5,
      sy + dy * 0.48 + midBend + bandH * 0.94,
      edgeX + dx,
      sy + dy + bandH * 0.94,
    );
    ctx.stroke();

    // Sunlit upper lip catch-light on prominent rock shelves
    if (s % 2 === 0) {
      ctx.strokeStyle = cfg.ledgeHighlight;
      ctx.globalAlpha = 0.42;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(edgeX + dx * 0.35, sy + dy * 0.35 + midBend * 0.4);
      ctx.quadraticCurveTo(edgeX + dx * 0.68, sy + dy * 0.66 + midBend * 0.3, edgeX + dx * 0.98, sy + dy * 0.96);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
  }

  // 3. Soft sunlit inner-edge bevel along the canyon profile
  ctx.fillStyle = cfg.litFacet;
  ctx.beginPath();
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i];
    if (!p) continue;
    if (i === 0) ctx.moveTo(p.x, p.y);
    else ctx.lineTo(p.x, p.y);
  }
  for (let i = pts.length - 1; i >= 0; i--) {
    const p = pts[i];
    if (!p) continue;
    const bevelW = 18 + Math.sin(i * 0.55) * 10 + cfg.detail * 10;
    ctx.lineTo(p.x - side * bevelW, p.y + 4);
  }
  ctx.closePath();
  ctx.fill();

  // 4. Jagged tectonic fracture fissures
  ctx.lineCap = 'round';
  const cracks = Math.round(5 + cfg.detail * 5);
  for (let c = 0; c < cracks; c++) {
    const cy1 = topY + 45 + rng() * (floorY * 0.62);
    const maxW = sampleProfile(profile, cy1);
    const cx = side === -1 ? 24 + rng() * (maxW * 0.82) : W - (24 + rng() * (maxW * 0.82));
    const len = 55 + rng() * 120;
    ctx.strokeStyle = cfg.creviceColor;
    ctx.lineWidth = 1.1 + rng() * 1.5 * cfg.detail;
    ctx.beginPath();
    ctx.moveTo(cx, cy1);
    ctx.quadraticCurveTo(cx + (rng() - 0.5) * 24, cy1 + len * 0.48, cx + (rng() - 0.5) * 28, cy1 + len);
    ctx.stroke();
  }

  // 5. Emerald-olive moss & turf patches resting on sunlit ledges
  const mossCount = Math.round(8 + cfg.detail * 7);
  for (let m = 0; m < mossCount; m++) {
    const idx = Math.floor(lerp(4, pts.length - 5, rng()));
    const pt = pts[idx];
    if (!pt) continue;
    const mx = pt.x - side * (14 + rng() * 72);
    const my = pt.y + (rng() - 0.5) * 20;
    const rx = 20 + rng() * 44;
    const ry = 5 + rng() * 11;
    ctx.fillStyle = cfg.mossColor;
    ctx.beginPath();
    ctx.ellipse(mx, my, rx, ry, strataTilt * 0.7 + (rng() - 0.5) * 0.2, 0, TAU);
    ctx.fill();
  }

  // 6. Pitted rock mineral grain speckles
  const grains = Math.round(85 * cfg.detail);
  for (let g = 0; g < grains; g++) {
    const gy = topY + rng() * (floorY - topY);
    const maxW = sampleProfile(profile, gy);
    const gx = side === -1 ? rng() * maxW : W - rng() * maxW;
    const gr = 0.9 + rng() * 2.3;
    ctx.fillStyle = rng() > 0.52 ? cfg.ledgeHighlight : cfg.creviceColor;
    ctx.globalAlpha = 0.14 + rng() * 0.22;
    ctx.beginPath();
    ctx.ellipse(gx, gy, gr, gr * 0.6, rng() * Math.PI, 0, TAU);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.restore();

  // Subtle sunlit canyon-rim catch-light only on upward-facing / sun-facing segments
  ctx.strokeStyle = cfg.ledgeHighlight;
  ctx.lineWidth = 1.2 + cfg.depth * 1.1;
  ctx.lineCap = 'round';
  for (let i = 2; i < pts.length - 3; i++) {
    const a = pts[i];
    const b = pts[i + 1];
    if (!a || !b) continue;
    // Highlight sunlit jutting shelves where contour steps inward toward the canyon light
    const jut = (b.x - a.x) * side;
    if (jut > -2) {
      ctx.globalAlpha = clamp(0.18 + jut * 0.03, 0.15, 0.65);
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
    }
  }
  ctx.globalAlpha = 1;
  ctx.restore();
}

function drawSculptedBoulder(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  tilt: number,
  depth: number,
  rng: Rng,
): void {
  const verts = 24;
  const pts: Pt[] = [];
  const pA = rng() * TAU;
  const pB = rng() * TAU;
  const ct = Math.cos(tilt);
  const st = Math.sin(tilt);

  for (let i = 0; i < verts; i++) {
    const a = (i / verts) * TAU;
    const cos = Math.cos(a);
    const sin = Math.sin(a);
    const bottomFlat = sin > 0 ? 1 - sin * 0.32 : 1;
    const rough = 1 + Math.sin(a * 3 + pA) * 0.11 + Math.cos(a * 5 + pB) * 0.065 + (rng() - 0.5) * 0.07;
    const lx = cos * rx * rough;
    const ly = sin * ry * rough * bottomFlat;
    pts.push({
      x: cx + lx * ct - ly * st,
      y: cy + lx * st + ly * ct,
    });
  }

  ctx.save();
  ctx.fillStyle = `rgba(2, 12, 16, ${(0.42 + depth * 0.28).toFixed(3)})`;
  ctx.beginPath();
  ctx.ellipse(cx, cy + ry * 0.62, rx * 1.08, ry * 0.34, tilt * 0.5, 0, TAU);
  ctx.fill();

  ctx.beginPath();
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i];
    if (!p) continue;
    if (i === 0) ctx.moveTo(p.x, p.y);
    else ctx.lineTo(p.x, p.y);
  }
  ctx.closePath();

  const lightSide = cx < W * 0.5 ? 1 : -1;
  const g = ctx.createLinearGradient(
    cx + lightSide * rx * 0.65,
    cy - ry,
    cx - lightSide * rx * 0.75,
    cy + ry * 0.9,
  );
  g.addColorStop(0, depth > 0.7 ? '#2c5b4d' : '#2e5f52');
  g.addColorStop(0.45, '#143538');
  g.addColorStop(1, '#051419');
  ctx.fillStyle = g;
  ctx.fill();

  ctx.save();
  ctx.clip();

  // Sunlit upper plane
  ctx.fillStyle = 'rgba(158, 196, 134, 0.22)';
  ctx.beginPath();
  ctx.ellipse(cx + lightSide * rx * 0.14, cy - ry * 0.42, rx * 0.68, ry * 0.32, tilt - lightSide * 0.14, 0, TAU);
  ctx.fill();

  // Velvet emerald-olive algae cap
  ctx.fillStyle = 'rgba(90, 146, 80, 0.32)';
  ctx.beginPath();
  ctx.ellipse(cx + lightSide * rx * 0.06, cy - ry * 0.58, rx * 0.52, ry * 0.18, tilt, 0, TAU);
  ctx.fill();

  // Natural strata fracture seams
  ctx.strokeStyle = 'rgba(2, 11, 16, 0.56)';
  ctx.lineWidth = 1.4;
  for (let k = 0; k < 3; k++) {
    const x1 = cx - rx * 0.62 + k * rx * 0.14;
    const y1 = cy - ry * (0.28 - k * 0.24);
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.quadraticCurveTo(cx, y1 + ry * 0.12, x1 + rx * 0.78, y1 + ry * 0.22);
    ctx.stroke();
  }

  // Soft sunlit caustic dapple across top shoulder
  ctx.fillStyle = 'rgba(222, 232, 162, 0.16)';
  ctx.beginPath();
  ctx.ellipse(cx + lightSide * rx * 0.1, cy - ry * 0.52, rx * 0.42, ry * 0.12, tilt, 0, TAU);
  ctx.fill();

  ctx.restore();

  // Soft top-edge sunlit rim
  ctx.strokeStyle = 'rgba(186, 214, 146, 0.28)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  for (let i = 13; i <= 20; i++) {
    const p = pts[i % pts.length];
    if (!p) continue;
    if (i === 13) ctx.moveTo(p.x, p.y);
    else ctx.lineTo(p.x, p.y);
  }
  ctx.stroke();
  ctx.restore();
}

function paintFloorMicroDetails(ctx: CanvasRenderingContext2D, rng: Rng): void {
  // Asymmetric ribbon seagrass tufts swaying gently with the canyon current
  const grassClusters = [
    { x: 392, y: 582, count: 9, h: 42, d: 0.58 },
    { x: 458, y: 618, count: 6, h: 30, d: 0.60 },
    { x: 305, y: 636, count: 11, h: 52, d: 0.78 },
    { x: 854, y: 626, count: 7, h: 34, d: 0.62 },
    { x: 928, y: 576, count: 10, h: 46, d: 0.64 },
    { x: 1006, y: 632, count: 11, h: 50, d: 0.78 },
  ];

  ctx.save();
  ctx.lineCap = 'round';
  for (const cluster of grassClusters) {
    for (let i = 0; i < cluster.count; i++) {
      const f = i / Math.max(1, cluster.count - 1) - 0.5;
      const bx = cluster.x + f * 30 + (rng() - 0.5) * 6;
      const by = cluster.y + Math.abs(f) * 7;
      const h = cluster.h * (0.68 + rng() * 0.52);
      // Slight rightward canyon current drift
      const lean = f * 20 + 12 + (rng() - 0.5) * 12;
      const g = ctx.createLinearGradient(bx, by, bx + lean, by - h);
      g.addColorStop(0, '#0e3430');
      g.addColorStop(0.55, '#377654');
      g.addColorStop(1, '#8fb870');
      ctx.strokeStyle = g;
      ctx.lineWidth = 1.2 + cluster.d * 1.3;
      ctx.beginPath();
      ctx.moveTo(bx, by);
      ctx.quadraticCurveTo(bx + lean * 0.35, by - h * 0.58, bx + lean, by - h);
      ctx.stroke();
    }
  }

  // Subtle cold-water kelp-forest anemones tucked asymmetrically on sunlit rock shoulders
  const anemones = [
    { x: 348, y: 566, r: 10, hue: 'gold' as const },
    { x: 368, y: 573, r: 7.5, hue: 'amber' as const },
    { x: 274, y: 602, r: 12, hue: 'gold' as const },
    { x: 954, y: 562, r: 10.5, hue: 'amber' as const },
    { x: 974, y: 570, r: 8, hue: 'gold' as const },
    { x: 874, y: 615, r: 7.5, hue: 'gold' as const },
  ];

  for (const a of anemones) {
    drawAnemone(ctx, a.x, a.y, a.r, a.hue, rng);
  }

  // Subtle purple sea-urchin silhouettes & barnacle clusters on boulder faces
  const urchins = [
    { x: 318, y: 612, r: 7.5 },
    { x: 912, y: 598, r: 7 },
    { x: 1022, y: 618, r: 8.5 },
  ];
  for (const u of urchins) {
    ctx.save();
    ctx.strokeStyle = 'rgba(42, 32, 62, 0.72)';
    ctx.lineWidth = 1.1;
    for (let s = 0; s < 13; s++) {
      const ang = -Math.PI + (s / 12) * Math.PI + (rng() - 0.5) * 0.08;
      const len = u.r * (0.9 + rng() * 0.45);
      ctx.beginPath();
      ctx.moveTo(u.x, u.y);
      ctx.lineTo(u.x + Math.cos(ang) * len, u.y + Math.sin(ang) * len);
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(26, 20, 44, 0.85)';
    ctx.beginPath();
    ctx.arc(u.x, u.y, u.r * 0.45, Math.PI, 0);
    ctx.fill();
    ctx.restore();
  }

  const rockSpots = [
    { x: 332, y: 596 },
    { x: 242, y: 626 },
    { x: 966, y: 594 },
    { x: 1044, y: 626 },
  ];
  for (const spot of rockSpots) {
    for (let k = 0; k < 6; k++) {
      const bx = spot.x + (rng() - 0.5) * 46;
      const by = spot.y + (rng() - 0.5) * 18;
      const br = 1.5 + rng() * 2.1;
      ctx.fillStyle = 'rgba(176, 194, 152, 0.24)';
      ctx.beginPath();
      ctx.ellipse(bx, by, br, br * 0.6, 0, 0, TAU);
      ctx.fill();
      ctx.fillStyle = 'rgba(5, 20, 23, 0.52)';
      ctx.beginPath();
      ctx.ellipse(bx, by, br * 0.42, br * 0.25, 0, 0, TAU);
      ctx.fill();
    }
  }
  ctx.restore();
}

function drawAnemone(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  hue: 'gold' | 'amber',
  rng: Rng,
): void {
  const base = hue === 'gold' ? '#58431b' : '#5c2c22';
  const mid = hue === 'gold' ? '#b08c42' : '#b25e3c';
  const tip = hue === 'gold' ? '#e6d394' : '#e4ab7e';

  ctx.save();
  const halo = ctx.createRadialGradient(x, y - r * 0.3, 1, x, y - r * 0.3, r * 1.8);
  halo.addColorStop(0, hue === 'gold' ? 'rgba(220, 194, 114, 0.16)' : 'rgba(214, 126, 86, 0.15)');
  halo.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(x, y - r * 0.3, r * 1.8, 0, TAU);
  ctx.fill();

  ctx.fillStyle = base;
  ctx.beginPath();
  ctx.ellipse(x, y, r * 0.65, r * 0.32, 0, 0, TAU);
  ctx.fill();

  const tentacles = 10;
  ctx.lineCap = 'round';
  for (let i = 0; i < tentacles; i++) {
    const f = i / (tentacles - 1) - 0.5;
    const angle = -Math.PI / 2 + f * 1.6 + (rng() - 0.5) * 0.14;
    const len = r * (0.82 + (1 - Math.abs(f)) * 0.44) * (0.85 + rng() * 0.25);
    const tx = x + Math.cos(angle) * len;
    const ty = y + Math.sin(angle) * len;
    const cx = x + Math.cos(angle + f * 0.22) * len * 0.55;
    const cy = y + Math.sin(angle) * len * 0.55;

    ctx.strokeStyle = mid;
    ctx.lineWidth = Math.max(1.0, r * 0.14);
    ctx.beginPath();
    ctx.moveTo(x + f * r * 0.48, y);
    ctx.quadraticCurveTo(cx, cy, tx, ty);
    ctx.stroke();

    ctx.fillStyle = tip;
    ctx.beginPath();
    ctx.arc(tx, ty, Math.max(0.85, r * 0.095), 0, TAU);
    ctx.fill();
  }
  ctx.restore();
}

function paintMidgroundKelp(ctx: CanvasRenderingContext2D, rng: Rng): void {
  // Asymmetric, gracefully sweeping giant kelp cathedral columns anchored on rocky shelves.
  // Spaced so textured geological canyon walls shine clearly behind & between the stalks,
  // while leaving the central corridor (x ~ 360..920) open and crisp for animated swimmers.
  const fronds: KelpFrondConfig[] = [
    // Left canyon cluster (tall cathedral stand sweeping gently right with canyon current)
    {
      baseX: 306,
      baseY: 616,
      height: 615,
      lean: 62,
      swayAmp: 26,
      swayFreq: 1.65,
      swayPhase: 0.4,
      scale: 0.68,
      depth: 0.66,
      blades: 17,
      sunDir: 1,
      currentBias: 0.26,
      hasHoldfast: true,
    },
    {
      baseX: 196,
      baseY: 668,
      height: 730,
      lean: 88,
      swayAmp: 28,
      swayFreq: 1.45,
      swayPhase: 2.1,
      scale: 0.84,
      depth: 0.78,
      blades: 19,
      sunDir: 1,
      currentBias: 0.28,
      hasHoldfast: true,
    },
    {
      baseX: 256,
      baseY: 650,
      height: 360,
      lean: 74,
      swayAmp: 18,
      swayFreq: 1.95,
      swayPhase: 1.1,
      scale: 0.62,
      depth: 0.72,
      blades: 11,
      sunDir: 1,
      currentBias: 0.30,
      hasHoldfast: false,
    },
    // Right canyon cluster (staggered slightly different heights & graceful inward arch)
    {
      baseX: 976,
      baseY: 604,
      height: 575,
      lean: -36,
      swayAmp: 24,
      swayFreq: 1.75,
      swayPhase: 2.8,
      scale: 0.65,
      depth: 0.64,
      blades: 16,
      sunDir: -1,
      currentBias: 0.14,
      hasHoldfast: true,
    },
    {
      baseX: 1066,
      baseY: 654,
      height: 720,
      lean: -72,
      swayAmp: 26,
      swayFreq: 1.5,
      swayPhase: 0.9,
      scale: 0.83,
      depth: 0.77,
      blades: 19,
      sunDir: -1,
      currentBias: 0.10,
      hasHoldfast: true,
    },
    {
      baseX: 1018,
      baseY: 642,
      height: 310,
      lean: -52,
      swayAmp: 15,
      swayFreq: 2.1,
      swayPhase: 3.5,
      scale: 0.56,
      depth: 0.70,
      blades: 10,
      sunDir: -1,
      currentBias: 0.12,
      hasHoldfast: false,
    },
  ];

  for (const cfg of fronds) drawKelpFrond(ctx, cfg, rng);
}

/**
 * Draws a botanical giant kelp frond (Macrocystis) scaled and atmospherically graded by depth:
 * tangled holdfast, flexible tapering stipe, pear-shaped pneumatocysts (gas bladders),
 * and organic ruffled lanceolate blades with translucent sunlit margins & midribs.
 */
function drawKelpFrond(
  ctx: CanvasRenderingContext2D,
  cfg: KelpFrondConfig,
  rng: Rng,
): void {
  const {
    baseX,
    baseY,
    height,
    lean,
    swayAmp,
    swayFreq,
    swayPhase,
    scale,
    depth,
    blades,
    sunDir,
    currentBias,
    hasHoldfast,
  } = cfg;

  const samples = 24;
  const spine: Pt[] = [];
  for (let i = 0; i <= samples; i++) {
    const t = i / samples;
    const arch = Math.pow(t, 1.38) * lean;
    const sway = Math.sin(t * swayFreq * Math.PI + swayPhase) * swayAmp * Math.pow(t, 0.85);
    spine.push({
      x: baseX + arch + sway,
      y: baseY - t * height,
    });
  }

  const sampleSpine = (t: number): { x: number; y: number; tx: number; ty: number } => {
    const f = clamp(t, 0, 1) * samples;
    const i0 = Math.min(samples - 1, Math.floor(f));
    const i1 = Math.min(samples, i0 + 1);
    const local = f - i0;
    const p0 = spine[i0] ?? { x: baseX, y: baseY };
    const p1 = spine[i1] ?? p0;
    const dx = p1.x - p0.x;
    const dy = p1.y - p0.y;
    const len = Math.hypot(dx, dy) || 1;
    return {
      x: lerp(p0.x, p1.x, local),
      y: lerp(p0.y, p1.y, local),
      tx: dx / len,
      ty: dy / len,
    };
  };

  // Depth-graded emerald/olive/golden-backlit kelp palette
  const fogRgb: Rgb = [32, 98, 86];
  const stipeDark = mixRgb(fogRgb, [9, 38, 32], 0.22 + depth * 0.78);
  const stipeLit = mixRgb(fogRgb, [122, 166, 86], 0.20 + depth * 0.80);
  const bladeShadow = mixRgb(fogRgb, [10, 46, 38], 0.24 + depth * 0.76);
  const bladeMid = mixRgb(fogRgb, [44, 102, 62], 0.24 + depth * 0.76);
  const bladeLit = mixRgb(fogRgb, [130, 174, 84], 0.20 + depth * 0.80);
  const bladeGlow = mixRgb(fogRgb, [202, 218, 118], 0.16 + depth * 0.84);
  const bladderColor = mixRgb(fogRgb, [160, 188, 94], 0.22 + depth * 0.78);

  ctx.save();
  if (cfg.alpha !== undefined) ctx.globalAlpha = cfg.alpha;

  // 1. Holdfast tangle gripping rocky shelf
  if (hasHoldfast && depth > 0.45) {
    ctx.save();
    ctx.strokeStyle = rgba(stipeDark, 0.92);
    ctx.lineCap = 'round';
    for (let r = 0; r < 9; r++) {
      const f = r / 8 - 0.5;
      const spread = f * 36 * scale + (rng() - 0.5) * 6;
      const drop = (8 + Math.abs(f) * 14 + rng() * 6) * scale;
      ctx.lineWidth = (2.6 + (1 - Math.abs(f)) * 2.0) * scale;
      ctx.beginPath();
      ctx.moveTo(baseX, baseY - 6 * scale);
      ctx.quadraticCurveTo(baseX + spread * 0.58, baseY + drop * 0.18, baseX + spread, baseY + drop);
      ctx.stroke();
    }
    ctx.restore();
  }

  type BladeSpec = {
    t: number;
    side: -1 | 1;
    back: boolean;
    len: number;
    width: number;
    curl: number;
    angleOffset: number;
    seed: number;
  };
  const bladeSpecs: BladeSpec[] = [];

  for (let i = 0; i < blades; i++) {
    // Slightly irregular botanical spacing so leaves cluster organically instead of looking like ladder rungs
    const baseT = lerp(0.09, 0.95, i / Math.max(1, blades - 1));
    const t = clamp(baseT + (rng() - 0.5) * 0.032, 0.06, 0.97);
    const envelope = Math.sin(Math.pow(t, 0.72) * Math.PI * 0.92 + 0.16);
    const side: -1 | 1 = i % 2 === 0 ? sunDir : (-sunDir as -1 | 1);
    const len = (46 + envelope * 84) * scale * (0.76 + rng() * 0.46);
    const width = (10.5 + envelope * 15.5) * scale * (0.80 + rng() * 0.36);
    // Varied organic droop/lift so leaves billow gracefully in the current
    const curl = (0.18 + rng() * 0.58) * (1 - t * 0.32);
    const angleOffset = (0.42 + rng() * 0.54) * side;
    bladeSpecs.push({
      t,
      side,
      back: i % 3 === 0,
      len,
      width,
      curl,
      angleOffset,
      seed: rng() * TAU,
    });
  }

  const paintSingleBlade = (b: BladeSpec) => {
    const sp = sampleSpine(b.t);
    const facingSun = b.side === sunDir;
    const lightFactor = clamp((facingSun ? 0.68 : 0.24) + b.t * 0.44, 0, 1);

    const stemAngle = Math.atan2(sp.ty, sp.tx);
    // Leaves flow gently with the canyon current rather than sticking rigidly sideways
    const baseAngle = stemAngle + b.angleOffset + currentBias * (0.5 + b.t * 0.5) + b.side * b.curl * 0.24;
    const tipAngle = baseAngle + b.side * (0.34 + b.curl * 0.62) + currentBias * 0.28;

    const bladderLen = (5.2 + b.width * 0.22) * (depth > 0.3 ? 1 : 0.55);
    const bx = sp.x + Math.cos(baseAngle) * bladderLen * 0.55;
    const by = sp.y + Math.sin(baseAngle) * bladderLen * 0.55;
    const startX = sp.x + Math.cos(baseAngle) * bladderLen;
    const startY = sp.y + Math.sin(baseAngle) * bladderLen;

    const segs = depth > 0.48 ? 10 : 6;
    const upperPts: Pt[] = [];
    const lowerPts: Pt[] = [];
    const midPts: Pt[] = [];

    for (let s = 0; s <= segs; s++) {
      const sf = s / segs;
      const curAngle = lerp(baseAngle, tipAngle, Math.pow(sf, 1.18));
      const dist = b.len * sf;
      const waveOffset = Math.sin(sf * 4.8 + b.seed) * b.width * 0.28 * sf;
      const nx = -Math.sin(curAngle);
      const ny = Math.cos(curAngle);
      const mx = startX + Math.cos(curAngle) * dist + nx * waveOffset;
      const my = startY + Math.sin(curAngle) * dist + ny * waveOffset;
      midPts.push({ x: mx, y: my });

      const profile = Math.pow(Math.sin(Math.pow(sf, 0.7) * Math.PI), 0.86);
      const ruffleA = 1 + Math.sin(sf * 17 + b.seed) * (depth > 0.45 ? 0.26 : 0.1);
      const ruffleB = 1 + Math.cos(sf * 15 - b.seed * 1.2) * (depth > 0.45 ? 0.26 : 0.1);
      const hwTop = b.width * 0.52 * profile * ruffleA;
      const hwBot = b.width * 0.48 * profile * ruffleB;

      upperPts.push({ x: mx + nx * hwTop, y: my + ny * hwTop });
      lowerPts.push({ x: mx - nx * hwBot, y: my - ny * hwBot });
    }

    const tipPt = midPts[midPts.length - 1] ?? { x: startX, y: startY };

    ctx.beginPath();
    ctx.moveTo(startX, startY);
    for (let s = 1; s < upperPts.length; s++) {
      const p = upperPts[s];
      if (p) ctx.lineTo(p.x, p.y);
    }
    ctx.lineTo(tipPt.x, tipPt.y);
    for (let s = lowerPts.length - 2; s >= 0; s--) {
      const p = lowerPts[s];
      if (p) ctx.lineTo(p.x, p.y);
    }
    ctx.closePath();

    // Foreground blades have rich deep olive-emerald interiors with luminous translucent sunlit tips
    const foregroundShadowBoost = depth > 0.88 ? 0.68 : 1.0;
    const baseCol = depth > 0.88 ? mixRgb(bladeShadow, [4, 24, 22], 0.42) : bladeShadow;
    const midCol = mixRgb(bladeMid, bladeLit, lightFactor * 0.52 * foregroundShadowBoost);
    const tipCol = mixRgb(bladeMid, bladeGlow, lightFactor * 0.84);

    const bg = ctx.createLinearGradient(startX, startY, tipPt.x, tipPt.y);
    bg.addColorStop(0, rgba(baseCol, 0.94));
    bg.addColorStop(0.38, rgba(midCol, 0.91));
    bg.addColorStop(0.78, rgba(tipCol, 0.85));
    bg.addColorStop(1, rgba(mixRgb(bladeLit, bladeGlow, lightFactor), 0.76));
    ctx.fillStyle = bg;
    ctx.fill();

    // Delicate midrib vein & backlit edge gleam
    if (depth > 0.38) {
      ctx.strokeStyle = rgba(bladeGlow, 0.12 + lightFactor * 0.22);
      ctx.lineWidth = Math.max(0.65, b.width * 0.08);
      ctx.beginPath();
      for (let s = 0; s < midPts.length - 1; s++) {
        const p = midPts[s];
        if (!p) continue;
        if (s === 0) ctx.moveTo(p.x, p.y);
        else ctx.lineTo(p.x, p.y);
      }
      ctx.stroke();

      if (depth > 0.6 && lightFactor > 0.42) {
        ctx.strokeStyle = rgba(bladeGlow, 0.24 + lightFactor * 0.24);
        ctx.lineWidth = Math.max(0.65, b.width * 0.055);
        ctx.beginPath();
        for (let s = 1; s < upperPts.length - 1; s++) {
          const p = upperPts[s];
          if (!p) continue;
          if (s === 1) ctx.moveTo(p.x, p.y);
          else ctx.lineTo(p.x, p.y);
        }
        ctx.stroke();
      }
    }

    // Pneumatocyst (pear-shaped gas bladder) with specular dot
    if (depth > 0.26) {
      const brX = Math.max(1.3, bladderLen * 0.46);
      const brY = Math.max(1.0, brX * 0.62);
      ctx.fillStyle = rgba(mixRgb(baseCol, bladderColor, 0.42 + lightFactor * 0.52), 0.95);
      ctx.beginPath();
      ctx.ellipse(bx, by, brX, brY, baseAngle, 0, TAU);
      ctx.fill();

      if (depth > 0.55) {
        ctx.fillStyle = rgba(bladeGlow, 0.5);
        ctx.beginPath();
        ctx.arc(
          bx - Math.sin(baseAngle) * brY * 0.28,
          by - Math.cos(baseAngle) * brY * 0.28,
          Math.max(0.65, brY * 0.32),
          0,
          TAU,
        );
        ctx.fill();
      }
    }
  };

  for (const b of bladeSpecs) {
    if (b.back) paintSingleBlade(b);
  }

  // 2. Flexible tapering stipe
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (let i = 0; i < samples; i++) {
    const p0 = spine[i];
    const p1 = spine[i + 1];
    if (!p0 || !p1) continue;
    const t = i / samples;
    const w = Math.max(1.0, (5.2 - t * 3.2) * scale);

    ctx.strokeStyle = rgba(stipeDark, 0.96);
    ctx.lineWidth = w;
    ctx.beginPath();
    ctx.moveTo(p0.x, p0.y);
    ctx.lineTo(p1.x, p1.y);
    ctx.stroke();

    if (depth > 0.35) {
      ctx.strokeStyle = rgba(stipeLit, 0.32 + t * 0.34);
      ctx.lineWidth = Math.max(0.6, w * 0.32);
      ctx.beginPath();
      ctx.moveTo(p0.x + sunDir * w * 0.24, p0.y);
      ctx.lineTo(p1.x + sunDir * w * 0.24, p1.y);
      ctx.stroke();
    }
  }

  // 3. Front blades overlapping stipe
  for (const b of bladeSpecs) {
    if (!b.back) paintSingleBlade(b);
  }

  // 4. Apical unfurling crown leaves at stipe tip
  const top = sampleSpine(1);
  const crownCount = depth > 0.5 ? 4 : 2;
  for (let c = 0; c < crownCount; c++) {
    const spread = (c / Math.max(1, crownCount - 1) - 0.5) * 0.72 + sunDir * 0.22 + currentBias * 0.3;
    const len = (22 + c * 6.5) * scale;
    const ang = -Math.PI / 2 + spread;
    const ex = top.x + Math.cos(ang) * len;
    const ey = top.y + Math.sin(ang) * len;
    const cx = top.x + Math.cos(ang + spread * 0.4) * len * 0.55;
    const cy = top.y + Math.sin(ang) * len * 0.55;
    ctx.fillStyle = rgba(bladeGlow, 0.62);
    ctx.beginPath();
    ctx.moveTo(top.x, top.y);
    ctx.quadraticCurveTo(cx - 3.8 * scale, cy, ex, ey);
    ctx.quadraticCurveTo(cx + 3.8 * scale, cy + 2 * scale, top.x, top.y);
    ctx.closePath();
    ctx.fill();
  }

  ctx.restore();
}

function paintLowMistAndMotes(ctx: CanvasRenderingContext2D, rng: Rng): void {
  ctx.save();

  // Warm golden-emerald mist drifting softly above the sunken sand trail & distant bend
  ctx.save();
  ctx.translate(658, 502);
  ctx.scale(1, 0.38);
  const lowMist = ctx.createRadialGradient(0, 0, 20, 0, 0, 390);
  lowMist.addColorStop(0, 'rgba(202, 224, 152, 0.18)');
  lowMist.addColorStop(0.48, 'rgba(92, 158, 120, 0.10)');
  lowMist.addColorStop(1, 'rgba(12, 46, 46, 0)');
  ctx.fillStyle = lowMist;
  ctx.beginPath();
  ctx.arc(0, 0, 390, 0, TAU);
  ctx.fill();
  ctx.restore();

  // Gentle secondary sunlit shafts kissing the midground foliage and sand
  paintWarmMistAndShafts(ctx, rng, 0.22);

  // Subtle sunlit marine-snow motes suspended inside the sunbeam cone
  for (let i = 0; i < 58; i++) {
    const x = 260 + rng() * 760;
    const y = 42 + rng() * 580;
    const centerDist = Math.abs(x - 645) / 400;
    const fade = clamp(1 - centerDist * 0.74, 0.14, 1) * (1 - y / 980);
    const r = 0.65 + rng() * 1.8;
    ctx.fillStyle =
      rng() > 0.35
        ? `rgba(230, 242, 180, ${(0.06 + fade * 0.18).toFixed(3)})`
        : `rgba(146, 226, 186, ${(0.05 + fade * 0.15).toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, TAU);
    ctx.fill();
  }
  ctx.restore();
}

function paintForegroundFraming(ctx: CanvasRenderingContext2D, rng: Rng): void {
  // Hero foreground giant kelp fronds pushed tightly to the extreme left/right borders
  // so they give deep widescreen framing while leaving the canyon geology & mid-water unobstructed
  const heroFronds: KelpFrondConfig[] = [
    {
      baseX: 68,
      baseY: 742,
      height: 810,
      lean: 76,
      swayAmp: 22,
      swayFreq: 1.4,
      swayPhase: 1.2,
      scale: 1.08,
      depth: 0.96,
      blades: 18,
      sunDir: 1,
      currentBias: 0.30,
      hasHoldfast: false,
    },
    {
      baseX: -8,
      baseY: 750,
      height: 825,
      lean: 88,
      swayAmp: 18,
      swayFreq: 1.3,
      swayPhase: 2.8,
      scale: 1.18,
      depth: 1.0,
      blades: 16,
      sunDir: 1,
      currentBias: 0.32,
      hasHoldfast: false,
    },
    {
      baseX: 1206,
      baseY: 744,
      height: 810,
      lean: -82,
      swayAmp: 22,
      swayFreq: 1.4,
      swayPhase: 0.6,
      scale: 1.08,
      depth: 0.96,
      blades: 18,
      sunDir: -1,
      currentBias: 0.08,
      hasHoldfast: false,
    },
    {
      baseX: 1286,
      baseY: 752,
      height: 825,
      lean: -94,
      swayAmp: 18,
      swayFreq: 1.3,
      swayPhase: 3.7,
      scale: 1.18,
      depth: 1.0,
      blades: 16,
      sunDir: -1,
      currentBias: 0.06,
      hasHoldfast: false,
    },
  ];

  for (const cfg of heroFronds) drawKelpFrond(ctx, cfg, rng);

  // Floating kelp canopy fronds draping across the upper corners
  paintCanopyOverhang(ctx, -1, rng);
  paintCanopyOverhang(ctx, 1, rng);

  // Sculpted dark foreground canyon corner outcrops framing the bottom edges
  drawForegroundCornerCliff(ctx, -1, rng);
  drawForegroundCornerCliff(ctx, 1, rng);

  // Subtle cinematic edge vignette (keeps center completely crisp & clear for swimmers)
  const vig = ctx.createRadialGradient(W * 0.5, H * 0.45, 240, W * 0.5, H * 0.48, 795);
  vig.addColorStop(0, 'rgba(2, 12, 16, 0)');
  vig.addColorStop(0.7, 'rgba(2, 12, 16, 0.13)');
  vig.addColorStop(1, 'rgba(1, 8, 12, 0.58)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, W, H);

  // Soft grounding bottom rim
  const botRim = ctx.createLinearGradient(0, H - 52, 0, H);
  botRim.addColorStop(0, 'rgba(1, 9, 13, 0)');
  botRim.addColorStop(1, 'rgba(1, 8, 12, 0.60)');
  ctx.fillStyle = botRim;
  ctx.fillRect(0, H - 52, W, 52);
}

function paintCanopyOverhang(
  ctx: CanvasRenderingContext2D,
  side: -1 | 1,
  rng: Rng,
): void {
  ctx.save();
  const count = 6;
  for (let i = 0; i < count; i++) {
    const startX = side === -1 ? -16 + i * 48 : W + 16 - i * 48;
    const startY = -10 + (i % 2) * 7;
    const len = 110 + (count - i) * 22 + rng() * 28;
    const angle = side === -1 ? 0.20 + i * 0.075 : Math.PI - (0.20 + i * 0.075);
    const width = 14 + rng() * 10;

    const ex = startX + Math.cos(angle) * len;
    const ey = startY + Math.sin(angle) * len + 18;
    const cx = (startX + ex) * 0.5;
    const cy = (startY + ey) * 0.5 + 14;

    const g = ctx.createLinearGradient(startX, startY, ex, ey);
    g.addColorStop(0, 'rgba(8, 34, 29, 0.88)');
    g.addColorStop(0.55, 'rgba(38, 88, 54, 0.72)');
    g.addColorStop(1, 'rgba(156, 196, 104, 0.52)');

    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(startX, startY);
    ctx.quadraticCurveTo(cx - side * 8, cy - width * 0.68, ex, ey);
    ctx.quadraticCurveTo(cx + side * 6, cy + width * 0.68, startX, startY + width * 0.45);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

function drawForegroundCornerCliff(
  ctx: CanvasRenderingContext2D,
  side: -1 | 1,
  rng: Rng,
): void {
  // Asymmetric sculpted basalt corner masses with faceted planes (no harsh cartoon outlines)
  const spanX = side === -1 ? 264 : 292;
  const spanY = side === -1 ? 168 : 182;
  const steps = 18;
  const pts: Pt[] = [];

  for (let i = 0; i <= steps; i++) {
    const f = i / steps;
    const angle = lerp(Math.PI * 0.5, 0, f);
    const crag = 1 + Math.sin(f * 14 + side * 1.4) * 0.075 + (rng() - 0.5) * 0.095;
    const rx = Math.cos(angle) * spanX * crag;
    const ry = Math.sin(angle) * spanY * crag;
    pts.push({
      x: side === -1 ? -16 + rx : W + 16 - rx,
      y: H + 16 - ry,
    });
  }

  ctx.save();
  ctx.beginPath();
  ctx.moveTo(side === -1 ? -16 : W + 16, H + 16);
  for (const p of pts) ctx.lineTo(p.x, p.y);
  ctx.closePath();

  const grad = ctx.createLinearGradient(
    side === -1 ? spanX * 0.72 : W - spanX * 0.72,
    H - spanY,
    side === -1 ? 0 : W,
    H,
  );
  grad.addColorStop(0, '#143432');
  grad.addColorStop(0.45, '#071a1e');
  grad.addColorStop(1, '#020a0d');
  ctx.fillStyle = grad;
  ctx.fill();

  ctx.save();
  ctx.clip();

  // Layered dark rock facets instead of bare diagonal lines
  ctx.fillStyle = 'rgba(26, 62, 56, 0.34)';
  ctx.beginPath();
  ctx.moveTo(side === -1 ? -10 : W + 10, H - spanY * 0.78);
  ctx.lineTo(side === -1 ? spanX * 0.74 : W - spanX * 0.74, H - spanY * 0.42);
  ctx.lineTo(side === -1 ? spanX * 0.42 : W - spanX * 0.42, H - spanY * 0.14);
  ctx.lineTo(side === -1 ? -10 : W + 10, H - spanY * 0.25);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = 'rgba(1, 7, 10, 0.62)';
  ctx.beginPath();
  ctx.moveTo(side === -1 ? spanX * 0.18 : W - spanX * 0.18, H - spanY * 0.36);
  ctx.lineTo(side === -1 ? spanX * 0.88 : W - spanX * 0.88, H - spanY * 0.12);
  ctx.lineTo(side === -1 ? spanX * 0.96 : W - spanX * 0.96, H + 10);
  ctx.lineTo(side === -1 ? -10 : W + 10, H + 10);
  ctx.closePath();
  ctx.fill();

  // Soft emerald-olive rim light grazing the upper ridge
  ctx.strokeStyle = 'rgba(142, 182, 128, 0.32)';
  ctx.lineWidth = 2.0;
  ctx.beginPath();
  for (let i = 2; i < pts.length - 2; i++) {
    const p = pts[i];
    if (!p) continue;
    if (i === 2) ctx.moveTo(p.x, p.y + 1.5);
    else ctx.lineTo(p.x, p.y + 1.5);
  }
  ctx.stroke();

  ctx.restore();
  ctx.restore();
}
