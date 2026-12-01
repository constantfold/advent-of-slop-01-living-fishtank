const W = 1280;
const H = 720;
const TAU = Math.PI * 2;

type Rng = () => number;

type Pt = { x: number; y: number };

type Rgb = readonly [number, number, number];

type CliffConfig = {
  side: -1 | 1;
  topInset: number;
  midInset: number;
  baseInset: number;
  topY: number;
  floorY: number;
  ridgeAmp: number;
  strataTilt: number;
  depth: number; // 0 = far, 1 = foreground
  bodyStops: readonly [string, string, string];
  litFacet: string;
  shadowFacet: string;
  strataLight: string;
  strataDark: string;
  rimColor: string;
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
  depth: number; // 0 = distant mist, 1 = foreground hero
  blades: number;
  sunDir: -1 | 1; // which side faces the sunlit canyon center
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

/** Center x of the winding sunken sand canyon path for normalized depth t in [0 = far throat, 1 = foreground bottom]. */
function sandPathCenterX(t: number): number {
  return 642 + Math.sin(t * 2.55 - 0.55) * 46 - Math.pow(t, 1.45) * 26;
}

/** Half-width of the sunken sand path at normalized depth t in [0, 1]. */
function sandPathHalfWidth(t: number): number {
  return 34 + Math.pow(t, 1.72) * 320;
}

/** Y coordinate along the sunken sand path for normalized depth t in [0, 1]. */
function sandPathY(t: number): number {
  return lerp(458, H + 12, Math.pow(t, 0.92));
}

/**
 * Paints an original cinematic static background for Kelp Canyon onto a fixed
 * 1280x720 normalized Canvas 2D context. Full-frame opaque, seeded procedural,
 * single-pass paint designed to leave mid-water legible for live animation.
 */
export function paintKelp(ctx: CanvasRenderingContext2D): void {
  const rng = createRng(0x4b454c50); // 'KELP'

  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, W, H);
  ctx.clip();

  // 1. Opaque emerald water column, surface sheen & warm canyon zenith bloom
  paintWaterAtmosphere(ctx, rng);

  // 2. Distant canyon walls & hazy far kelp cathedral receding into the glowing throat
  paintFarCanyon(ctx, rng);
  paintFarKelpForest(ctx, rng);

  // 3. Warm sunlit canyon mist & volumetric shafts slicing into the corridor
  paintWarmMistAndShafts(ctx, rng, 0.55);

  // 4. Mid-distance layered stratified canyon cliffs & mid-far kelp spires
  paintMidFarCliffs(ctx, rng);
  paintMidFarKelp(ctx, rng);

  // 5. Mid-canyon atmospheric haze veil to keep mid-water clean & legible
  paintMidWaterLegibilityVeil(ctx);

  // 6. Sunken winding sand path, perspective ripples, caustics & floor geology
  paintSunkenSandFloor(ctx, rng);

  // 7. Midground sculpted canyon buttresses, ledges, boulders & micro flora
  paintMidgroundCliffsAndBoulders(ctx, rng);

  // 8. Towering midground giant kelp fronds with detailed leaves & pneumatocysts
  paintMidgroundKelp(ctx, rng);

  // 9. Soft foreground mist pools, secondary light kiss & suspended micro-motes
  paintLowMistAndMotes(ctx, rng);

  // 10. Foreground framing canyon outcrops, hero giant kelp curtains & vignette
  paintForegroundFraming(ctx, rng);

  ctx.restore();
}

function paintWaterAtmosphere(ctx: CanvasRenderingContext2D, rng: Rng): void {
  // Fully opaque deep emerald canyon water gradient
  const baseGrad = ctx.createLinearGradient(W * 0.44, 0, W * 0.56, H);
  baseGrad.addColorStop(0, '#1f6a58');
  baseGrad.addColorStop(0.16, '#145349');
  baseGrad.addColorStop(0.42, '#0b3939');
  baseGrad.addColorStop(0.72, '#062428');
  baseGrad.addColorStop(1, '#021216');
  ctx.fillStyle = baseGrad;
  ctx.fillRect(0, 0, W, H);

  // Lateral depth darkening so the central canyon corridor glows softly
  const sideGrad = ctx.createLinearGradient(0, 0, W, 0);
  sideGrad.addColorStop(0, 'rgba(2, 16, 20, 0.52)');
  sideGrad.addColorStop(0.26, 'rgba(5, 29, 32, 0.14)');
  sideGrad.addColorStop(0.5, 'rgba(34, 118, 92, 0.14)');
  sideGrad.addColorStop(0.74, 'rgba(5, 29, 32, 0.16)');
  sideGrad.addColorStop(1, 'rgba(2, 14, 18, 0.58)');
  ctx.fillStyle = sideGrad;
  ctx.fillRect(0, 0, W, H);

  // Warm emerald-gold zenith bloom pouring down the canyon opening
  const zenith = ctx.createRadialGradient(W * 0.49, -35, 18, W * 0.5, 110, 560);
  zenith.addColorStop(0, 'rgba(218, 232, 152, 0.44)');
  zenith.addColorStop(0.24, 'rgba(136, 198, 134, 0.25)');
  zenith.addColorStop(0.55, 'rgba(42, 126, 102, 0.11)');
  zenith.addColorStop(1, 'rgba(10, 48, 48, 0)');
  ctx.fillStyle = zenith;
  ctx.fillRect(0, 0, W, H);

  // Secondary warm glow deeper in the canyon throat (atmospheric perspective focal point)
  const throatGlow = ctx.createRadialGradient(W * 0.5, 360, 12, W * 0.5, 365, 340);
  throatGlow.addColorStop(0, 'rgba(166, 208, 138, 0.24)');
  throatGlow.addColorStop(0.45, 'rgba(72, 152, 120, 0.11)');
  throatGlow.addColorStop(1, 'rgba(10, 48, 48, 0)');
  ctx.fillStyle = throatGlow;
  ctx.fillRect(W * 0.15, 60, W * 0.7, 560);

  // Subtle rippled water surface band along the very top
  const surfaceGrad = ctx.createLinearGradient(0, 0, 0, 96);
  surfaceGrad.addColorStop(0, 'rgba(202, 234, 168, 0.26)');
  surfaceGrad.addColorStop(0.32, 'rgba(98, 178, 138, 0.12)');
  surfaceGrad.addColorStop(1, 'rgba(18, 76, 70, 0)');
  ctx.fillStyle = surfaceGrad;
  ctx.fillRect(0, 0, W, 96);

  ctx.save();
  ctx.lineCap = 'round';
  for (let i = 0; i < 16; i++) {
    const y = 6 + i * 3.8 + rng() * 4;
    const span = 120 + rng() * 240;
    const cx = W * (0.24 + rng() * 0.52);
    const arch = 3 + rng() * 5;
    const fade = 1 - y / 88;
    ctx.strokeStyle = `rgba(222, 240, 176, ${(0.04 + fade * 0.11).toFixed(3)})`;
    ctx.lineWidth = 1.2 + fade * 1.4;
    ctx.beginPath();
    ctx.moveTo(cx - span * 0.5, y);
    ctx.quadraticCurveTo(cx, y - arch, cx + span * 0.5, y + (rng() - 0.5) * 3);
    ctx.stroke();
  }
  ctx.restore();
}

function paintFarCanyon(ctx: CanvasRenderingContext2D, rng: Rng): void {
  // Distant misty canyon spires framing the narrow glowing central gap
  const drawFarWall = (
    side: -1 | 1,
    reachTop: number,
    reachMid: number,
    reachBot: number,
    colorTop: string,
    colorBot: string,
    rimAlpha: number,
  ) => {
    const startX = side === -1 ? -20 : W + 20;
    const steps = 26;
    const pts: Pt[] = [];

    for (let i = 0; i <= steps; i++) {
      const f = i / steps;
      const y = lerp(-10, 560, f);
      const profile =
        f < 0.5
          ? lerp(reachTop, reachMid, smoothstep(0, 0.5, f))
          : lerp(reachMid, reachBot, smoothstep(0.5, 1, f));
      const crag =
        Math.sin(f * 15 + side * 1.9) * 18 +
        Math.cos(f * 31 - side * 0.7) * 9 +
        (rng() - 0.5) * 14;
      const x = side === -1 ? profile + crag : W - (profile + crag);
      pts.push({ x, y });
    }

    ctx.save();
    ctx.beginPath();
    ctx.moveTo(startX, -10);
    for (const pt of pts) ctx.lineTo(pt.x, pt.y);
    ctx.lineTo(startX, 580);
    ctx.closePath();

    const grad = ctx.createLinearGradient(
      side === -1 ? reachMid : W - reachMid,
      40,
      side === -1 ? 40 : W - 40,
      540,
    );
    grad.addColorStop(0, colorTop);
    grad.addColorStop(1, colorBot);
    ctx.fillStyle = grad;
    ctx.fill();

    // Faint misty geological strata shelves on distant canyon wall
    ctx.save();
    ctx.clip();
    ctx.strokeStyle = 'rgba(164, 212, 166, 0.08)';
    ctx.lineWidth = 2;
    for (let s = 0; s < 9; s++) {
      const sy = 55 + s * 54 + (rng() - 0.5) * 14;
      const tilt = side * 18;
      ctx.beginPath();
      ctx.moveTo(startX, sy - tilt);
      ctx.quadraticCurveTo(
        side === -1 ? reachMid * 0.55 : W - reachMid * 0.55,
        sy + 6,
        side === -1 ? reachMid + 50 : W - reachMid - 50,
        sy + tilt,
      );
      ctx.stroke();
    }
    ctx.restore();

    // Soft backlit atmospheric edge glow
    ctx.strokeStyle = `rgba(182, 224, 164, ${rimAlpha.toFixed(3)})`;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    for (let i = 0; i < pts.length; i++) {
      const pt = pts[i];
      if (!pt) continue;
      if (i === 0) ctx.moveTo(pt.x, pt.y);
      else ctx.lineTo(pt.x, pt.y);
    }
    ctx.stroke();
    ctx.restore();
  };

  // Very far silhouette canyon walls framing the distant passage
  drawFarWall(-1, 460, 565, 598, 'rgba(34, 98, 84, 0.52)', 'rgba(12, 54, 54, 0.62)', 0.14);
  drawFarWall(1, 455, 558, 592, 'rgba(32, 95, 82, 0.52)', 'rgba(11, 51, 52, 0.62)', 0.14);

  // Far submerged canyon sill / distant sand saddle closing the horizon gap
  const sillGrad = ctx.createLinearGradient(0, 420, 0, 545);
  sillGrad.addColorStop(0, 'rgba(42, 108, 92, 0.55)');
  sillGrad.addColorStop(0.5, 'rgba(20, 68, 64, 0.72)');
  sillGrad.addColorStop(1, 'rgba(9, 39, 42, 0.92)');
  ctx.fillStyle = sillGrad;
  ctx.beginPath();
  ctx.moveTo(0, 550);
  ctx.lineTo(0, 472);
  ctx.bezierCurveTo(320, 442, 480, 465, 640, 458);
  ctx.bezierCurveTo(800, 452, 960, 440, W, 468);
  ctx.lineTo(W, 550);
  ctx.closePath();
  ctx.fill();
}

function paintFarKelpForest(ctx: CanvasRenderingContext2D, rng: Rng): void {
  // Tiny distant giant kelp columns receding down the glowing canyon corridor
  const farPositions = [
    { x: 540, y: 472, h: 310, s: 0.25 },
    { x: 566, y: 468, h: 350, s: 0.22 },
    { x: 598, y: 463, h: 270, s: 0.18 },
    { x: 678, y: 462, h: 295, s: 0.19 },
    { x: 708, y: 468, h: 365, s: 0.23 },
    { x: 736, y: 474, h: 325, s: 0.26 },
    { x: 492, y: 482, h: 420, s: 0.30 },
    { x: 786, y: 484, h: 430, s: 0.31 },
  ];

  for (const k of farPositions) {
    const sunDir: -1 | 1 = k.x < W * 0.5 ? 1 : -1;
    drawKelpFrond(
      ctx,
      {
        baseX: k.x + (rng() - 0.5) * 10,
        baseY: k.y,
        height: k.h * (0.92 + rng() * 0.18),
        lean: (rng() - 0.5) * 26 + (k.x < W * 0.5 ? 12 : -12),
        swayAmp: 7 + rng() * 8,
        swayFreq: 2.2 + rng() * 1.1,
        swayPhase: rng() * TAU,
        scale: k.s,
        depth: 0.08,
        blades: 11,
        sunDir,
        hasHoldfast: false,
        alpha: 0.42,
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

  // Warm sunlit canyon mist clouds drifting between the distant walls
  const mists = [
    { x: 640, y: 315, rx: 320, ry: 175, c0: [198, 224, 152] as Rgb, a: 0.16 * intensity },
    { x: 540, y: 405, rx: 280, ry: 135, c0: [182, 214, 144] as Rgb, a: 0.15 * intensity },
    { x: 750, y: 425, rx: 270, ry: 125, c0: [152, 206, 154] as Rgb, a: 0.13 * intensity },
    { x: 635, y: 485, rx: 340, ry: 105, c0: [212, 224, 156] as Rgb, a: 0.18 * intensity },
  ];

  for (const m of mists) {
    ctx.save();
    ctx.translate(m.x, m.y);
    ctx.scale(1, m.ry / m.rx);
    const g = ctx.createRadialGradient(0, 0, 8, 0, 0, m.rx);
    g.addColorStop(0, rgba(m.c0, m.a));
    g.addColorStop(0.52, rgba(m.c0, m.a * 0.42));
    g.addColorStop(1, rgba(m.c0, 0));
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, m.rx, 0, TAU);
    ctx.fill();
    ctx.restore();
  }

  // Volumetric angled emerald-gold sunbeams descending through the kelp canopy
  const shafts = [
    { topX: 460, topW: 52, botX: 375, botW: 135, len: 590, alpha: 0.13 },
    { topX: 545, topW: 78, botX: 520, botW: 215, len: 675, alpha: 0.18 },
    { topX: 635, topW: 92, botX: 660, botW: 255, len: 700, alpha: 0.20 },
    { topX: 735, topW: 64, botX: 815, botW: 185, len: 640, alpha: 0.14 },
    { topX: 825, topW: 44, botX: 930, botW: 125, len: 540, alpha: 0.09 },
  ];

  ctx.globalCompositeOperation = 'screen';
  for (const s of shafts) {
    const jitter = (rng() - 0.5) * 14;
    const grad = ctx.createLinearGradient(s.topX, 0, s.botX, s.len);
    grad.addColorStop(0, `rgba(232, 240, 168, ${(s.alpha * intensity).toFixed(3)})`);
    grad.addColorStop(0.32, `rgba(176, 218, 146, ${(s.alpha * 0.68 * intensity).toFixed(3)})`);
    grad.addColorStop(0.72, `rgba(96, 178, 134, ${(s.alpha * 0.24 * intensity).toFixed(3)})`);
    grad.addColorStop(1, 'rgba(32, 110, 96, 0)');

    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(s.topX - s.topW * 0.5 + jitter, -12);
    ctx.lineTo(s.topX + s.topW * 0.5 + jitter, -12);
    ctx.lineTo(s.botX + s.botW * 0.5, s.len);
    ctx.lineTo(s.botX - s.botW * 0.5, s.len);
    ctx.closePath();
    ctx.fill();
  }

  // Delicate crisp light filaments inside the main canyon shafts
  for (let i = 0; i < 7; i++) {
    const tx = 485 + i * 52 + (rng() - 0.5) * 18;
    const drift = (tx - 615) * 0.36;
    const len = 380 + rng() * 240;
    const wTop = 5 + rng() * 10;
    const wBot = 18 + rng() * 26;
    const g = ctx.createLinearGradient(tx, 0, tx + drift, len);
    g.addColorStop(0, `rgba(244, 248, 198, ${(0.12 * intensity).toFixed(3)})`);
    g.addColorStop(0.45, `rgba(180, 224, 152, ${(0.055 * intensity).toFixed(3)})`);
    g.addColorStop(1, 'rgba(72, 160, 126, 0)');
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
  // Mid-distance layered canyon walls receding into the emerald mist
  drawStratifiedCliff(
    ctx,
    {
      side: -1,
      topInset: 305,
      midInset: 430,
      baseInset: 488,
      topY: -10,
      floorY: 545,
      ridgeAmp: 24,
      strataTilt: 0.14,
      depth: 0.36,
      bodyStops: ['#1e554d', '#113b3c', '#082328'],
      litFacet: 'rgba(136, 184, 134, 0.18)',
      shadowFacet: 'rgba(3, 18, 22, 0.36)',
      strataLight: 'rgba(134, 182, 136, 0.13)',
      strataDark: 'rgba(4, 20, 24, 0.32)',
      rimColor: 'rgba(172, 214, 148, 0.28)',
      mossColor: 'rgba(84, 142, 92, 0.24)',
      creviceColor: 'rgba(3, 16, 20, 0.44)',
      detail: 0.65,
    },
    rng,
  );

  drawStratifiedCliff(
    ctx,
    {
      side: 1,
      topInset: 315,
      midInset: 424,
      baseInset: 482,
      topY: -10,
      floorY: 548,
      ridgeAmp: 26,
      strataTilt: -0.13,
      depth: 0.36,
      bodyStops: ['#1c524b', '#0f383a', '#072126'],
      litFacet: 'rgba(130, 180, 132, 0.17)',
      shadowFacet: 'rgba(3, 18, 22, 0.38)',
      strataLight: 'rgba(128, 178, 134, 0.13)',
      strataDark: 'rgba(4, 19, 24, 0.34)',
      rimColor: 'rgba(168, 212, 148, 0.26)',
      mossColor: 'rgba(78, 138, 90, 0.24)',
      creviceColor: 'rgba(3, 15, 20, 0.44)',
      detail: 0.65,
    },
    rng,
  );
}

function paintMidFarKelp(ctx: CanvasRenderingContext2D, rng: Rng): void {
  // Mid-distance kelp columns anchored along the inner canyon ledges,
  // scaling up gently from the distant forest while leaving the center clear.
  const fronds: Array<{ x: number; y: number; h: number; lean: number; s: number }> = [
    { x: 378, y: 545, h: 525, lean: 24, s: 0.44 },
    { x: 422, y: 530, h: 485, lean: 14, s: 0.39 },
    { x: 462, y: 516, h: 430, lean: -12, s: 0.34 },
    { x: 822, y: 518, h: 440, lean: 14, s: 0.35 },
    { x: 862, y: 532, h: 495, lean: -18, s: 0.40 },
    { x: 906, y: 546, h: 535, lean: -28, s: 0.45 },
  ];

  for (const f of fronds) {
    drawKelpFrond(
      ctx,
      {
        baseX: f.x,
        baseY: f.y,
        height: f.h,
        lean: f.lean,
        swayAmp: 12 + rng() * 10,
        swayFreq: 1.9 + rng() * 0.9,
        swayPhase: rng() * TAU,
        scale: f.s,
        depth: 0.35,
        blades: 15,
        sunDir: f.x < W * 0.5 ? 1 : -1,
        hasHoldfast: false,
        alpha: 0.72,
      },
      rng,
    );
  }
}

function paintMidWaterLegibilityVeil(ctx: CanvasRenderingContext2D): void {
  // Soft atmospheric veil across the middle water column so distant canyon geology
  // recedes cleanly and foreground animated fish pop effortlessly.
  const veil = ctx.createRadialGradient(W * 0.5, H * 0.43, 60, W * 0.5, H * 0.43, 520);
  veil.addColorStop(0, 'rgba(32, 108, 92, 0.18)');
  veil.addColorStop(0.55, 'rgba(18, 72, 68, 0.12)');
  veil.addColorStop(1, 'rgba(8, 36, 40, 0)');
  ctx.fillStyle = veil;
  ctx.fillRect(0, 0, W, H);
}

function paintSunkenSandFloor(ctx: CanvasRenderingContext2D, rng: Rng): void {
  // Base canyon seabed spanning the lower floor under the cliffs and sand channel
  ctx.save();
  const bedTopY = 470;
  ctx.beginPath();
  ctx.moveTo(-10, H + 10);
  ctx.lineTo(-10, 520);
  for (let i = 0; i <= 32; i++) {
    const f = i / 32;
    const x = lerp(-10, W + 10, f);
    // Low trough in the middle where the sunken sand path runs, rising toward canyon walls
    const bank = Math.pow(Math.abs(f - 0.5) * 2, 1.55) * 56;
    const wave = Math.sin(f * 13.5 + 0.4) * 5 + Math.cos(f * 27 - 0.9) * 2.5;
    const y = 472 - bank + wave + (f > 0.32 && f < 0.68 ? 14 : 0);
    ctx.lineTo(x, y);
  }
  ctx.lineTo(W + 10, H + 10);
  ctx.closePath();

  const bedGrad = ctx.createLinearGradient(0, bedTopY, 0, H);
  bedGrad.addColorStop(0, '#194642');
  bedGrad.addColorStop(0.35, '#123334');
  bedGrad.addColorStop(0.75, '#092025');
  bedGrad.addColorStop(1, '#041217');
  ctx.fillStyle = bedGrad;
  ctx.fill();
  ctx.restore();

  // Sunken winding sand path receding into the misty canyon throat
  const pathSamples = 28;
  const leftEdge: Pt[] = [];
  const rightEdge: Pt[] = [];
  for (let i = 0; i <= pathSamples; i++) {
    const t = i / pathSamples;
    const cy = sandPathY(t);
    const cx = sandPathCenterX(t);
    const hw = sandPathHalfWidth(t);
    const edgeNoiseL = Math.sin(t * 14 + 0.8) * hw * 0.08;
    const edgeNoiseR = Math.cos(t * 12.5 - 0.4) * hw * 0.08;
    leftEdge.push({ x: cx - hw + edgeNoiseL, y: cy });
    rightEdge.push({ x: cx + hw + edgeNoiseR, y: cy });
  }

  ctx.save();
  ctx.beginPath();
  for (let i = 0; i < leftEdge.length; i++) {
    const pt = leftEdge[i];
    if (!pt) continue;
    if (i === 0) ctx.moveTo(pt.x, pt.y);
    else ctx.lineTo(pt.x, pt.y);
  }
  for (let i = rightEdge.length - 1; i >= 0; i--) {
    const pt = rightEdge[i];
    if (!pt) continue;
    ctx.lineTo(pt.x, pt.y);
  }
  ctx.closePath();

  // Warm sunlit sunken sand gradient (hazy olive-emerald far, warm ochre-sand mid, deep teal-sand near)
  const sandGrad = ctx.createLinearGradient(W * 0.5, 456, W * 0.5, H);
  sandGrad.addColorStop(0, '#5a8169');
  sandGrad.addColorStop(0.24, '#708462');
  sandGrad.addColorStop(0.56, '#4f6856');
  sandGrad.addColorStop(0.84, '#2a4642');
  sandGrad.addColorStop(1, '#12282d');
  ctx.fillStyle = sandGrad;
  ctx.fill();

  ctx.save();
  ctx.clip();

  // Soft cliff-shadow falloff darkening the outer flanks of the sunken path
  const flankShadowL = ctx.createLinearGradient(250, 560, 560, 560);
  flankShadowL.addColorStop(0, 'rgba(3, 18, 22, 0.72)');
  flankShadowL.addColorStop(0.55, 'rgba(6, 26, 30, 0.22)');
  flankShadowL.addColorStop(1, 'rgba(6, 26, 30, 0)');
  ctx.fillStyle = flankShadowL;
  ctx.fillRect(180, 450, 420, 280);

  const flankShadowR = ctx.createLinearGradient(1040, 560, 720, 560);
  flankShadowR.addColorStop(0, 'rgba(3, 18, 22, 0.72)');
  flankShadowR.addColorStop(0.55, 'rgba(6, 26, 30, 0.22)');
  flankShadowR.addColorStop(1, 'rgba(6, 26, 30, 0)');
  ctx.fillStyle = flankShadowR;
  ctx.fillRect(680, 450, 420, 280);

  // Warm sunlit caustic pools landing along the center of the sunken sand trail
  const pools = [
    { x: 642, y: 500, rx: 95, ry: 22, a: 0.28 },
    { x: 655, y: 555, rx: 145, ry: 34, a: 0.26 },
    { x: 612, y: 625, rx: 190, ry: 44, a: 0.22 },
    { x: 585, y: 688, rx: 220, ry: 48, a: 0.14 },
  ];
  for (const p of pools) {
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.scale(1, p.ry / p.rx);
    const pg = ctx.createRadialGradient(0, 0, 4, 0, 0, p.rx);
    pg.addColorStop(0, `rgba(224, 232, 162, ${p.a.toFixed(3)})`);
    pg.addColorStop(0.55, `rgba(164, 198, 134, ${(p.a * 0.45).toFixed(3)})`);
    pg.addColorStop(1, 'rgba(84, 140, 114, 0)');
    ctx.fillStyle = pg;
    ctx.beginPath();
    ctx.arc(0, 0, p.rx, 0, TAU);
    ctx.fill();
    ctx.restore();
  }

  // Perspective-foreshortened current sand ripples across the sunken path
  ctx.lineCap = 'round';
  const rippleCount = 24;
  for (let i = 0; i < rippleCount; i++) {
    const t = Math.pow((i + 0.6) / rippleCount, 1.35);
    const y = sandPathY(t);
    const cx = sandPathCenterX(t);
    const hw = sandPathHalfWidth(t) * 0.92;
    const x1 = cx - hw + (rng() - 0.5) * hw * 0.18;
    const x2 = cx + hw + (rng() - 0.5) * hw * 0.18;
    const midX = cx + (rng() - 0.5) * hw * 0.35;
    const waveSag = (4 + t * 14) * (rng() > 0.5 ? 1 : -0.65);
    const strength = (0.12 + t * 0.22) * (1 - t * 0.22);

    // Sunlit ripple crest
    ctx.strokeStyle = `rgba(218, 226, 164, ${strength.toFixed(3)})`;
    ctx.lineWidth = 0.8 + t * 2.1;
    ctx.beginPath();
    ctx.moveTo(x1, y);
    ctx.quadraticCurveTo(midX, y + waveSag, x2, y - waveSag * 0.25);
    ctx.stroke();

    // Shadowed ripple trough directly beneath crest
    ctx.strokeStyle = `rgba(4, 20, 24, ${(strength * 1.15).toFixed(3)})`;
    ctx.lineWidth = 1.0 + t * 2.6;
    ctx.beginPath();
    ctx.moveTo(x1 + 2, y + 1.5 + t * 2.5);
    ctx.quadraticCurveTo(midX + 2, y + waveSag + 1.8 + t * 2.6, x2, y - waveSag * 0.25 + 1.5 + t * 2.5);
    ctx.stroke();
  }

  // Subtle caustic light-web ribbons shimmering softly on the mid-sand
  ctx.strokeStyle = 'rgba(232, 240, 178, 0.13)';
  ctx.lineWidth = 1.4;
  for (let c = 0; c < 14; c++) {
    const t = 0.14 + rng() * 0.62;
    const cx = sandPathCenterX(t) + (rng() - 0.5) * sandPathHalfWidth(t) * 1.1;
    const cy = sandPathY(t);
    const rx = (12 + t * 34) * (0.7 + rng() * 0.7);
    const ry = rx * (0.2 + rng() * 0.12);
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, (rng() - 0.5) * 0.35, 0, TAU);
    ctx.stroke();
  }

  // Fine mineral sand grains & tiny shell flecks scaled by depth
  for (let i = 0; i < 240; i++) {
    const t = Math.pow(rng(), 0.75);
    const y = sandPathY(t);
    const cx = sandPathCenterX(t);
    const hw = sandPathHalfWidth(t);
    const x = cx + (rng() - 0.5) * hw * 2.05;
    const r = (0.6 + t * 2.2) * (0.5 + rng() * 0.9);
    const light = rng() > 0.42;
    ctx.fillStyle = light
      ? `rgba(214, 224, 166, ${(0.08 + t * 0.16).toFixed(3)})`
      : `rgba(5, 22, 26, ${(0.14 + t * 0.22).toFixed(3)})`;
    ctx.beginPath();
    ctx.ellipse(x, y, r, r * 0.48, (rng() - 0.5) * 0.4, 0, TAU);
    ctx.fill();
  }

  ctx.restore();

  // Soft luminous shoulder edges blending the sunken path banks into the talus
  ctx.strokeStyle = 'rgba(182, 206, 146, 0.14)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  for (let i = 2; i < leftEdge.length; i++) {
    const pt = leftEdge[i];
    if (!pt) continue;
    if (i === 2) ctx.moveTo(pt.x, pt.y);
    else ctx.lineTo(pt.x, pt.y);
  }
  ctx.stroke();

  ctx.beginPath();
  for (let i = 2; i < rightEdge.length; i++) {
    const pt = rightEdge[i];
    if (!pt) continue;
    if (i === 2) ctx.moveTo(pt.x, pt.y);
    else ctx.lineTo(pt.x, pt.y);
  }
  ctx.stroke();
  ctx.restore();

  // Scattered smooth weathered pebbles & stepping cobbles flanking the sunken sand trail
  for (let i = 0; i < 44; i++) {
    const t = 0.16 + Math.pow(rng(), 0.85) * 0.82;
    const y = sandPathY(t);
    const cx = sandPathCenterX(t);
    const hw = sandPathHalfWidth(t);
    const side = rng() > 0.5 ? 1 : -1;
    // Concentrate pebbles along the sandy banks and edges, leaving path center open
    const edgeBias = 0.48 + rng() * 0.68;
    const x = cx + side * hw * edgeBias;
    const rx = (3.5 + t * 14) * (0.7 + rng() * 0.75);
    const ry = rx * (0.38 + rng() * 0.24);
    const rot = (rng() - 0.5) * 0.32;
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
  // Ambient occlusion shadow
  ctx.fillStyle = `rgba(2, 13, 17, ${(0.35 + depth * 0.34).toFixed(3)})`;
  ctx.beginPath();
  ctx.ellipse(x + rx * 0.1, y + ry * 0.4, rx * 1.08, ry * 0.72, rot, 0, TAU);
  ctx.fill();

  // Pebble mineral fill
  const g = ctx.createLinearGradient(x - rx * 0.7, y - ry, x + rx * 0.7, y + ry);
  g.addColorStop(0, depth > 0.5 ? '#486858' : '#355c52');
  g.addColorStop(0.55, depth > 0.5 ? '#20403f' : '#1b3e3d');
  g.addColorStop(1, '#081b20');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, rot, 0, TAU);
  ctx.fill();

  // Sunlit rim glint
  ctx.strokeStyle = `rgba(186, 212, 152, ${(0.18 + depth * 0.18).toFixed(3)})`;
  ctx.lineWidth = Math.max(0.7, rx * 0.09);
  ctx.beginPath();
  ctx.ellipse(x, y, rx * 0.84, ry * 0.72, rot, Math.PI * 1.12, Math.PI * 1.85);
  ctx.stroke();
  ctx.restore();
}

function paintMidgroundCliffsAndBoulders(ctx: CanvasRenderingContext2D, rng: Rng): void {
  // Towering sculpted midground canyon walls with clear geological strata, ridges & ledges
  drawStratifiedCliff(
    ctx,
    {
      side: -1,
      topInset: 185,
      midInset: 272,
      baseInset: 395,
      topY: -10,
      floorY: 668,
      ridgeAmp: 34,
      strataTilt: 0.17,
      depth: 0.72,
      bodyStops: ['#204c44', '#102f32', '#06191e'],
      litFacet: 'rgba(136, 178, 122, 0.24)',
      shadowFacet: 'rgba(2, 13, 18, 0.48)',
      strataLight: 'rgba(132, 174, 124, 0.16)',
      strataDark: 'rgba(2, 14, 18, 0.44)',
      rimColor: 'rgba(186, 216, 144, 0.36)',
      mossColor: 'rgba(92, 146, 84, 0.32)',
      creviceColor: 'rgba(2, 11, 16, 0.62)',
      detail: 1.0,
    },
    rng,
  );

  drawStratifiedCliff(
    ctx,
    {
      side: 1,
      topInset: 192,
      midInset: 278,
      baseInset: 388,
      topY: -10,
      floorY: 672,
      ridgeAmp: 36,
      strataTilt: -0.16,
      depth: 0.72,
      bodyStops: ['#1e4842', '#0f2c30', '#05171d'],
      litFacet: 'rgba(130, 174, 120, 0.22)',
      shadowFacet: 'rgba(2, 12, 17, 0.50)',
      strataLight: 'rgba(124, 168, 120, 0.15)',
      strataDark: 'rgba(2, 13, 18, 0.46)',
      rimColor: 'rgba(178, 210, 140, 0.34)',
      mossColor: 'rgba(86, 140, 82, 0.30)',
      creviceColor: 'rgba(2, 11, 16, 0.62)',
      detail: 1.0,
    },
    rng,
  );

  // Midground terraced talus boulders anchoring the canyon walls to the sunken sand path
  const boulders = [
    { cx: 345, cy: 598, rx: 108, ry: 58, tilt: 0.14, d: 0.65 },
    { cx: 248, cy: 642, rx: 132, ry: 74, tilt: 0.08, d: 0.78 },
    { cx: 432, cy: 615, rx: 56, ry: 28, tilt: 0.09, d: 0.58 },
    { cx: 938, cy: 600, rx: 112, ry: 60, tilt: -0.13, d: 0.65 },
    { cx: 1036, cy: 646, rx: 136, ry: 76, tilt: -0.09, d: 0.78 },
    { cx: 852, cy: 618, rx: 58, ry: 29, tilt: -0.08, d: 0.58 },
  ];

  for (const b of boulders) {
    drawSculptedBoulder(ctx, b.cx, b.cy, b.rx, b.ry, b.tilt, b.d, rng);
  }

  // Micro reef/kelp-forest details tucked along the sunlit boulder ledges & sand banks
  paintFloorMicroDetails(ctx, rng);
}

function drawStratifiedCliff(
  ctx: CanvasRenderingContext2D,
  cfg: CliffConfig,
  rng: Rng,
): void {
  const { side, topInset, midInset, baseInset, topY, floorY, ridgeAmp, strataTilt } = cfg;
  const edgeX = side === -1 ? -24 : W + 24;
  const steps = 34;
  const pts: Pt[] = [];

  for (let i = 0; i <= steps; i++) {
    const f = i / steps;
    const y = lerp(topY, floorY, f);
    // Stepped canyon profile: overhanging upper cornice, dramatic vertical ribs, flaring talus base
    let inset: number;
    if (f < 0.45) {
      inset = lerp(topInset, midInset, smoothstep(0, 0.45, f));
    } else {
      inset = lerp(midInset, baseInset, smoothstep(0.45, 1, f));
    }
    // Geological terraced steps & jagged ridge ledges
    const terrace = Math.sin(f * 11.5 + side * 1.2) * ridgeAmp * 0.72;
    const notch = Math.cos(f * 26.0 - side * 2.1) * ridgeAmp * 0.34;
    const jitter = (rng() - 0.5) * ridgeAmp * 0.38;
    const x = side === -1 ? inset + terrace + notch + jitter : W - (inset + terrace + notch + jitter);
    pts.push({ x, y });
  }

  ctx.save();
  ctx.beginPath();
  ctx.moveTo(edgeX, topY);
  for (const pt of pts) ctx.lineTo(pt.x, pt.y);
  ctx.lineTo(side === -1 ? baseInset + 48 : W - (baseInset + 48), floorY + 62);
  ctx.lineTo(edgeX, floorY + 72);
  ctx.closePath();

  // Main cliff rock gradient lit toward the sunlit canyon throat
  const grad = ctx.createLinearGradient(
    side === -1 ? baseInset : W - baseInset,
    topY + 40,
    side === -1 ? -10 : W + 10,
    floorY,
  );
  grad.addColorStop(0, cfg.bodyStops[0]);
  grad.addColorStop(0.42, cfg.bodyStops[1]);
  grad.addColorStop(1, cfg.bodyStops[2]);
  ctx.fillStyle = grad;
  ctx.fill();

  ctx.save();
  ctx.clip();

  // 1. Sculpted vertical ridge buttresses (3D faceted rock planes catching canyon light)
  const buttresses = Math.round(4 + cfg.detail * 3);
  for (let b = 0; b < buttresses; b++) {
    const bf = (b + 0.3) / buttresses;
    const bx = side === -1 ? lerp(20, midInset * 0.92, bf) : W - lerp(20, midInset * 0.92, bf);
    const byTop = topY + rng() * 140;
    const byBot = floorY + 40;
    const rw = 36 + rng() * 58;

    // Sunlit inner face of vertical ridge
    ctx.fillStyle = cfg.litFacet;
    ctx.beginPath();
    ctx.moveTo(bx, byTop);
    ctx.lineTo(bx + side * rw * 0.65, byTop + 50);
    ctx.lineTo(bx + side * rw * 0.95, byBot);
    ctx.lineTo(bx - side * rw * 0.12, byBot);
    ctx.closePath();
    ctx.fill();

    // Shadowed outer cleavage face
    ctx.fillStyle = cfg.shadowFacet;
    ctx.beginPath();
    ctx.moveTo(bx, byTop);
    ctx.lineTo(bx - side * rw * 0.85, byTop + 65);
    ctx.lineTo(bx - side * rw * 1.05, byBot);
    ctx.lineTo(bx - side * rw * 0.08, byBot);
    ctx.closePath();
    ctx.fill();
  }

  // 2. Tilted sedimentary strata bands across the cliff face
  const bandCount = Math.round(11 + cfg.detail * 7);
  for (let s = 0; s < bandCount; s++) {
    const sy = lerp(topY + 18, floorY + 10, s / bandCount) + (rng() - 0.5) * 14;
    const bandH = 8 + rng() * 18;
    const span = baseInset + 90;
    const dx = side * span;
    const dy = span * strataTilt;
    const sx = edgeX;

    ctx.fillStyle = s % 2 === 0 ? cfg.strataLight : cfg.strataDark;
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.quadraticCurveTo(sx + dx * 0.5, sy + dy * 0.45 + (rng() - 0.5) * 16, sx + dx, sy + dy);
    ctx.lineTo(sx + dx, sy + dy + bandH);
    ctx.quadraticCurveTo(sx + dx * 0.5, sy + dy * 0.45 + bandH, sx, sy + bandH);
    ctx.closePath();
    ctx.fill();

    // Crisp fissure line along strata bedding plane
    ctx.strokeStyle = cfg.creviceColor;
    ctx.lineWidth = 1.0 + cfg.detail * 0.9;
    ctx.beginPath();
    ctx.moveTo(sx, sy + bandH * 0.92);
    ctx.quadraticCurveTo(sx + dx * 0.5, sy + dy * 0.45 + bandH * 0.92, sx + dx, sy + dy + bandH * 0.92);
    ctx.stroke();

    // Subtle sunlit upper ledge catchlight above selected shelves
    if (s % 2 === 0) {
      ctx.strokeStyle = cfg.rimColor;
      ctx.globalAlpha = 0.45;
      ctx.lineWidth = 1.0;
      ctx.beginPath();
      ctx.moveTo(sx + dx * 0.25, sy + dy * 0.25);
      ctx.quadraticCurveTo(sx + dx * 0.62, sy + dy * 0.56, sx + dx * 0.95, sy + dy * 0.94);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
  }

  // 3. Vertical tectonic fracture crevices
  ctx.lineCap = 'round';
  const cracks = Math.round(5 + cfg.detail * 5);
  for (let c = 0; c < cracks; c++) {
    const cx = side === -1 ? 25 + rng() * (midInset * 0.95) : W - (25 + rng() * (midInset * 0.95));
    const cy1 = 40 + rng() * (floorY * 0.65);
    const len = 70 + rng() * 145;
    const midX = cx + (rng() - 0.5) * 26;
    ctx.strokeStyle = cfg.creviceColor;
    ctx.lineWidth = 1.2 + rng() * 1.8 * cfg.detail;
    ctx.beginPath();
    ctx.moveTo(cx, cy1);
    ctx.quadraticCurveTo(midX, cy1 + len * 0.5, cx + (rng() - 0.5) * 22, cy1 + len);
    ctx.stroke();
  }

  // 4. Emerald-olive moss & coralline turf cushions perched on cliff ledges
  const mossCount = Math.round(7 + cfg.detail * 7);
  for (let m = 0; m < mossCount; m++) {
    const idx = Math.floor(lerp(3, pts.length - 4, rng()));
    const pt = pts[idx];
    if (!pt) continue;
    const mx = pt.x - side * (12 + rng() * 68);
    const my = pt.y + (rng() - 0.5) * 22;
    const rx = 18 + rng() * 44;
    const ry = 5 + rng() * 11;
    ctx.fillStyle = cfg.mossColor;
    ctx.beginPath();
    ctx.ellipse(mx, my, rx, ry, strataTilt * 0.8 + (rng() - 0.5) * 0.2, 0, TAU);
    ctx.fill();
  }

  // 5. Seeded pitted mineral grain speckles
  const grains = Math.round(70 * cfg.detail);
  for (let g = 0; g < grains; g++) {
    const gx = side === -1 ? rng() * baseInset : W - rng() * baseInset;
    const gy = topY + rng() * (floorY - topY);
    const gr = 1.0 + rng() * 2.4;
    ctx.fillStyle = rng() > 0.52 ? cfg.rimColor : cfg.creviceColor;
    ctx.globalAlpha = 0.16 + rng() * 0.24;
    ctx.beginPath();
    ctx.ellipse(gx, gy, gr, gr * 0.62, rng() * Math.PI, 0, TAU);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.restore();

  // Crisp sunlit rim highlight tracing the inner canyon ridge edge
  ctx.strokeStyle = cfg.rimColor;
  ctx.lineWidth = 1.6 + cfg.depth * 1.4;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  for (let i = 1; i < pts.length - 1; i++) {
    const pt = pts[i];
    if (!pt) continue;
    if (i === 1) ctx.moveTo(pt.x, pt.y);
    else ctx.lineTo(pt.x, pt.y);
  }
  ctx.stroke();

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
  const verts = 22;
  const pts: Pt[] = [];
  const pA = rng() * TAU;
  const pB = rng() * TAU;
  const ct = Math.cos(tilt);
  const st = Math.sin(tilt);

  for (let i = 0; i < verts; i++) {
    const a = (i / verts) * TAU;
    const cos = Math.cos(a);
    const sin = Math.sin(a);
    const bottomFlat = sin > 0 ? 1 - sin * 0.3 : 1;
    const rough = 1 + Math.sin(a * 3 + pA) * 0.11 + Math.cos(a * 5 + pB) * 0.065 + (rng() - 0.5) * 0.08;
    const lx = cos * rx * rough;
    const ly = sin * ry * rough * bottomFlat;
    pts.push({
      x: cx + lx * ct - ly * st,
      y: cy + lx * st + ly * ct,
    });
  }

  ctx.save();
  // Grounding shadow
  ctx.fillStyle = `rgba(2, 12, 16, ${(0.45 + depth * 0.25).toFixed(3)})`;
  ctx.beginPath();
  ctx.ellipse(cx, cy + ry * 0.62, rx * 1.08, ry * 0.34, tilt * 0.5, 0, TAU);
  ctx.fill();

  ctx.beginPath();
  for (let i = 0; i < pts.length; i++) {
    const pt = pts[i];
    if (!pt) continue;
    if (i === 0) ctx.moveTo(pt.x, pt.y);
    else ctx.lineTo(pt.x, pt.y);
  }
  ctx.closePath();

  const lightSide = cx < W * 0.5 ? 1 : -1;
  const g = ctx.createLinearGradient(
    cx + lightSide * rx * 0.65,
    cy - ry,
    cx - lightSide * rx * 0.75,
    cy + ry * 0.9,
  );
  g.addColorStop(0, depth > 0.7 ? '#2c5a4d' : '#2f6053');
  g.addColorStop(0.44, '#153639');
  g.addColorStop(1, '#05151a');
  ctx.fillStyle = g;
  ctx.fill();

  ctx.save();
  ctx.clip();

  // Sunlit bevel facet facing the canyon center
  ctx.fillStyle = 'rgba(156, 194, 134, 0.22)';
  ctx.beginPath();
  ctx.ellipse(cx + lightSide * rx * 0.16, cy - ry * 0.42, rx * 0.68, ry * 0.32, tilt - lightSide * 0.15, 0, TAU);
  ctx.fill();

  // Mossy algae cap on top of boulder
  ctx.fillStyle = 'rgba(92, 148, 82, 0.30)';
  ctx.beginPath();
  ctx.ellipse(cx + lightSide * rx * 0.08, cy - ry * 0.58, rx * 0.52, ry * 0.18, tilt, 0, TAU);
  ctx.fill();

  // Strata fracture lines
  ctx.strokeStyle = 'rgba(2, 12, 16, 0.58)';
  ctx.lineWidth = 1.4;
  for (let k = 0; k < 3; k++) {
    const x1 = cx - rx * 0.62 + k * rx * 0.14;
    const y1 = cy - ry * (0.28 - k * 0.24);
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.quadraticCurveTo(cx, y1 + ry * 0.12, x1 + rx * 0.78, y1 + ry * 0.24);
    ctx.stroke();
  }

  // Caustic dapple across top face
  ctx.fillStyle = 'rgba(218, 228, 158, 0.17)';
  ctx.beginPath();
  ctx.ellipse(cx + lightSide * rx * 0.1, cy - ry * 0.52, rx * 0.42, ry * 0.12, tilt, 0, TAU);
  ctx.fill();

  ctx.restore();

  // Top edge rim highlight
  ctx.strokeStyle = 'rgba(186, 214, 146, 0.32)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  for (let i = 12; i <= 20; i++) {
    const pt = pts[i % pts.length];
    if (!pt) continue;
    if (i === 12) ctx.moveTo(pt.x, pt.y);
    else ctx.lineTo(pt.x, pt.y);
  }
  ctx.stroke();
  ctx.restore();
}

function paintFloorMicroDetails(ctx: CanvasRenderingContext2D, rng: Rng): void {
  // Fine ribbon seagrass tufts tucked along boulder edges & sand flanks
  const grassClusters = [
    { x: 382, y: 584, count: 9, h: 42, d: 0.58 },
    { x: 438, y: 616, count: 7, h: 34, d: 0.62 },
    { x: 295, y: 632, count: 11, h: 52, d: 0.78 },
    { x: 846, y: 618, count: 8, h: 36, d: 0.62 },
    { x: 904, y: 586, count: 10, h: 46, d: 0.60 },
    { x: 992, y: 636, count: 11, h: 54, d: 0.78 },
  ];

  ctx.save();
  ctx.lineCap = 'round';
  for (const cluster of grassClusters) {
    for (let i = 0; i < cluster.count; i++) {
      const f = i / Math.max(1, cluster.count - 1) - 0.5;
      const bx = cluster.x + f * 32 + (rng() - 0.5) * 6;
      const by = cluster.y + Math.abs(f) * 8;
      const h = cluster.h * (0.68 + rng() * 0.52);
      const lean = f * 24 + (cluster.x < W * 0.5 ? 10 : -10) + (rng() - 0.5) * 14;
      const g = ctx.createLinearGradient(bx, by, bx + lean, by - h);
      g.addColorStop(0, '#0f3632');
      g.addColorStop(0.55, '#3b7a57');
      g.addColorStop(1, '#98bd74');
      ctx.strokeStyle = g;
      ctx.lineWidth = 1.3 + cluster.d * 1.4;
      ctx.beginPath();
      ctx.moveTo(bx, by);
      ctx.quadraticCurveTo(bx + lean * 0.35, by - h * 0.58, bx + lean, by - h);
      ctx.stroke();
    }
  }

  // Subtle warm ochre & amber cold-water kelp-forest anemones perched on midground rocks
  const anemones = [
    { x: 332, y: 572, r: 12, hue: 'gold' as const },
    { x: 356, y: 579, r: 9, hue: 'coral' as const },
    { x: 266, y: 604, r: 14, hue: 'gold' as const },
    { x: 932, y: 575, r: 12, hue: 'coral' as const },
    { x: 956, y: 584, r: 10, hue: 'gold' as const },
    { x: 1018, y: 608, r: 14, hue: 'gold' as const },
  ];

  for (const a of anemones) {
    drawAnemone(ctx, a.x, a.y, a.r, a.hue, rng);
  }

  // Subtle barnacle & coralline mineral flecks on midground boulders
  const rockSpots = [
    { x: 318, y: 602 },
    { x: 245, y: 626 },
    { x: 955, y: 604 },
    { x: 1035, y: 628 },
  ];
  for (const spot of rockSpots) {
    for (let k = 0; k < 6; k++) {
      const bx = spot.x + (rng() - 0.5) * 44;
      const by = spot.y + (rng() - 0.5) * 18;
      const br = 1.6 + rng() * 2.2;
      ctx.fillStyle = 'rgba(182, 198, 156, 0.28)';
      ctx.beginPath();
      ctx.ellipse(bx, by, br, br * 0.62, 0, 0, TAU);
      ctx.fill();
      ctx.fillStyle = 'rgba(6, 22, 24, 0.55)';
      ctx.beginPath();
      ctx.ellipse(bx, by, br * 0.42, br * 0.26, 0, 0, TAU);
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
  hue: 'gold' | 'coral',
  rng: Rng,
): void {
  const base = hue === 'gold' ? '#6c4d1f' : '#6c2e28';
  const mid = hue === 'gold' ? '#c89b48' : '#c96846';
  const tip = hue === 'gold' ? '#f3dc98' : '#f4ba8e';

  ctx.save();
  // Soft warm glow halo
  const halo = ctx.createRadialGradient(x, y - r * 0.3, 1, x, y - r * 0.3, r * 1.9);
  halo.addColorStop(0, hue === 'gold' ? 'rgba(235, 204, 118, 0.20)' : 'rgba(228, 132, 92, 0.18)');
  halo.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(x, y - r * 0.3, r * 1.9, 0, TAU);
  ctx.fill();

  // Cushion stalk
  ctx.fillStyle = base;
  ctx.beginPath();
  ctx.ellipse(x, y, r * 0.65, r * 0.32, 0, 0, TAU);
  ctx.fill();

  // Radiating soft tentacles
  const tentacles = 11;
  ctx.lineCap = 'round';
  for (let i = 0; i < tentacles; i++) {
    const f = i / (tentacles - 1) - 0.5;
    const angle = -Math.PI / 2 + f * 1.65 + (rng() - 0.5) * 0.14;
    const len = r * (0.85 + (1 - Math.abs(f)) * 0.45) * (0.85 + rng() * 0.25);
    const tx = x + Math.cos(angle) * len;
    const ty = y + Math.sin(angle) * len;
    const cx = x + Math.cos(angle + f * 0.22) * len * 0.55;
    const cy = y + Math.sin(angle) * len * 0.55;

    ctx.strokeStyle = mid;
    ctx.lineWidth = Math.max(1.1, r * 0.14);
    ctx.beginPath();
    ctx.moveTo(x + f * r * 0.5, y);
    ctx.quadraticCurveTo(cx, cy, tx, ty);
    ctx.stroke();

    ctx.fillStyle = tip;
    ctx.beginPath();
    ctx.arc(tx, ty, Math.max(0.9, r * 0.1), 0, TAU);
    ctx.fill();
  }
  ctx.restore();
}

function paintMidgroundKelp(ctx: CanvasRenderingContext2D, rng: Rng): void {
  // Towering cathedral giant kelp fronds rising from left and right rock terraces.
  // Deliberately positioned along the canyon flanks (x < 350 and x > 930) so the
  // central swimming corridor stays spacious and readable.
  const leftFronds: KelpFrondConfig[] = [
    {
      baseX: 318,
      baseY: 618,
      height: 625,
      lean: 46,
      swayAmp: 20,
      swayFreq: 1.85,
      swayPhase: 0.4,
      scale: 0.70,
      depth: 0.66,
      blades: 19,
      sunDir: 1,
      hasHoldfast: true,
    },
    {
      baseX: 242,
      baseY: 652,
      height: 690,
      lean: 58,
      swayAmp: 24,
      swayFreq: 1.65,
      swayPhase: 1.7,
      scale: 0.82,
      depth: 0.74,
      blades: 21,
      sunDir: 1,
      hasHoldfast: true,
    },
    {
      baseX: 168,
      baseY: 678,
      height: 735,
      lean: 68,
      swayAmp: 22,
      swayFreq: 1.5,
      swayPhase: 3.1,
      scale: 0.90,
      depth: 0.80,
      blades: 22,
      sunDir: 1,
      hasHoldfast: true,
    },
    // Shorter companion juvenile kelp frond nestled beside holdfast
    {
      baseX: 282,
      baseY: 642,
      height: 330,
      lean: 52,
      swayAmp: 15,
      swayFreq: 2.1,
      swayPhase: 0.9,
      scale: 0.60,
      depth: 0.68,
      blades: 12,
      sunDir: 1,
      hasHoldfast: false,
    },
  ];

  const rightFronds: KelpFrondConfig[] = [
    {
      baseX: 964,
      baseY: 620,
      height: 630,
      lean: -48,
      swayAmp: 21,
      swayFreq: 1.8,
      swayPhase: 2.3,
      scale: 0.70,
      depth: 0.66,
      blades: 19,
      sunDir: -1,
      hasHoldfast: true,
    },
    {
      baseX: 1038,
      baseY: 654,
      height: 695,
      lean: -62,
      swayAmp: 25,
      swayFreq: 1.6,
      swayPhase: 0.8,
      scale: 0.82,
      depth: 0.74,
      blades: 21,
      sunDir: -1,
      hasHoldfast: true,
    },
    {
      baseX: 1114,
      baseY: 682,
      height: 740,
      lean: -70,
      swayAmp: 22,
      swayFreq: 1.55,
      swayPhase: 4.1,
      scale: 0.90,
      depth: 0.80,
      blades: 22,
      sunDir: -1,
      hasHoldfast: true,
    },
    // Shorter companion juvenile kelp frond on right shoulder
    {
      baseX: 998,
      baseY: 644,
      height: 315,
      lean: -46,
      swayAmp: 14,
      swayFreq: 2.2,
      swayPhase: 3.4,
      scale: 0.58,
      depth: 0.68,
      blades: 12,
      sunDir: -1,
      hasHoldfast: false,
    },
  ];

  for (const cfg of leftFronds) drawKelpFrond(ctx, cfg, rng);
  for (const cfg of rightFronds) drawKelpFrond(ctx, cfg, rng);
}

/**
 * Draws a detailed giant kelp frond (Macrocystis) scaled and shaded by depth:
 * tangled holdfast, tapering flexible stipe, pear-shaped gas bladders (pneumatocysts),
 * and wavy ruffled lanceolate blades with translucent sunlit edges and midribs.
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
    hasHoldfast,
  } = cfg;

  const samples = 24;
  const spine: Pt[] = [];
  for (let i = 0; i <= samples; i++) {
    const t = i / samples;
    const arch = Math.pow(t, 1.35) * lean;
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

  // Depth-blended color palette (misty sage-teal in far distance -> rich olive-emerald & amber-gold in foreground)
  const fogRgb: Rgb = [28, 92, 82];
  const stipeDark = mixRgb(fogRgb, [10, 42, 34], 0.25 + depth * 0.75);
  const stipeLit = mixRgb(fogRgb, [118, 162, 84], 0.22 + depth * 0.78);
  const bladeShadow = mixRgb(fogRgb, [12, 52, 42], 0.25 + depth * 0.75);
  const bladeMid = mixRgb(fogRgb, [48, 108, 66], 0.25 + depth * 0.75);
  const bladeLit = mixRgb(fogRgb, [132, 174, 86], 0.22 + depth * 0.78);
  const bladeGlow = mixRgb(fogRgb, [196, 212, 118], 0.18 + depth * 0.82);
  const bladderColor = mixRgb(fogRgb, [154, 182, 92], 0.24 + depth * 0.76);

  ctx.save();
  if (cfg.alpha !== undefined) ctx.globalAlpha = cfg.alpha;

  // 1. Holdfast root tangle gripping rock ledge
  if (hasHoldfast && depth > 0.45) {
    ctx.save();
    ctx.strokeStyle = rgba(stipeDark, 0.92);
    ctx.lineCap = 'round';
    for (let r = 0; r < 9; r++) {
      const f = r / 8 - 0.5;
      const spread = f * 34 * scale + (rng() - 0.5) * 6;
      const drop = (8 + Math.abs(f) * 14 + rng() * 6) * scale;
      ctx.lineWidth = (2.6 + (1 - Math.abs(f)) * 2.2) * scale;
      ctx.beginPath();
      ctx.moveTo(baseX, baseY - 6 * scale);
      ctx.quadraticCurveTo(baseX + spread * 0.6, baseY + drop * 0.2, baseX + spread, baseY + drop);
      ctx.stroke();
    }
    ctx.restore();
  }

  // 2. Rear-side kelp blades (drawn behind stipe for natural 3D spiral overlap)
  // Collect blades first so we can draw back blades -> stipe -> front blades
  type BladeSpec = {
    t: number;
    side: -1 | 1;
    back: boolean;
    len: number;
    width: number;
    droop: number;
    angleOffset: number;
    seed: number;
  };
  const bladeSpecs: BladeSpec[] = [];

  for (let i = 0; i < blades; i++) {
    const t = lerp(0.08, 0.96, i / Math.max(1, blades - 1));
    // Giant kelp leaves are longest in mid-upper canopy, tapering near base and apical crown
    const envelope = Math.sin(Math.pow(t, 0.75) * Math.PI * 0.92 + 0.18);
    const side: -1 | 1 = i % 2 === 0 ? sunDir : (-sunDir as -1 | 1);
    const len = (48 + envelope * 76) * scale * (0.82 + rng() * 0.34);
    const width = (11 + envelope * 15) * scale * (0.84 + rng() * 0.32);
    const droop = (0.15 + rng() * 0.42) * (1 - t * 0.38);
    const angleOffset = (0.48 + rng() * 0.42) * side;
    bladeSpecs.push({
      t,
      side,
      back: i % 3 === 0,
      len,
      width,
      droop,
      angleOffset,
      seed: rng() * TAU,
    });
  }

  const paintSingleBlade = (b: BladeSpec) => {
    const sp = sampleSpine(b.t);
    const facingSun = b.side === sunDir;
    // Upper blades catch much more sunlight filtering from above
    const lightFactor = clamp((facingSun ? 0.65 : 0.25) + b.t * 0.45, 0, 1);

    // Base direction sweeps outward from stipe and arcs slightly downward/current-ward
    const stemAngle = Math.atan2(sp.ty, sp.tx);
    const baseAngle = stemAngle + b.angleOffset + b.side * b.droop * 0.35;
    const tipAngle = baseAngle + b.side * (0.28 + b.droop * 0.55);

    // Pneumatocyst (pear-shaped gas bladder) at junction of stipe and blade
    const bladderLen = (5.5 + b.width * 0.22) * (depth > 0.3 ? 1 : 0.6);
    const bx = sp.x + Math.cos(baseAngle) * bladderLen * 0.55;
    const by = sp.y + Math.sin(baseAngle) * bladderLen * 0.55;
    const bladeStartX = sp.x + Math.cos(baseAngle) * bladderLen;
    const bladeStartY = sp.y + Math.sin(baseAngle) * bladderLen;

    // Build ruffled lanceolate blade outline
    const segs = depth > 0.5 ? 10 : 6;
    const upperPts: Pt[] = [];
    const lowerPts: Pt[] = [];
    const midPts: Pt[] = [];

    for (let s = 0; s <= segs; s++) {
      const sf = s / segs;
      const curAngle = lerp(baseAngle, tipAngle, Math.pow(sf, 1.15));
      const dist = b.len * sf;
      // Gentle S-undulation along leaf axis
      const waveOffset = Math.sin(sf * 4.4 + b.seed) * b.width * 0.24 * sf;
      const nx = -Math.sin(curAngle);
      const ny = Math.cos(curAngle);
      const mx = bladeStartX + Math.cos(curAngle) * dist + nx * waveOffset;
      const my = bladeStartY + Math.sin(curAngle) * dist + ny * waveOffset;
      midPts.push({ x: mx, y: my });

      // Lanceolate width profile: narrow neck -> broad belly around 0.28 -> long tapered tip
      const profile = Math.pow(Math.sin(Math.pow(sf, 0.72) * Math.PI), 0.85);
      const ruffleA = 1 + Math.sin(sf * 16 + b.seed) * (depth > 0.45 ? 0.24 : 0.1);
      const ruffleB = 1 + Math.cos(sf * 14 - b.seed * 1.3) * (depth > 0.45 ? 0.24 : 0.1);
      const hwTop = b.width * 0.52 * profile * ruffleA;
      const hwBot = b.width * 0.48 * profile * ruffleB;

      upperPts.push({ x: mx + nx * hwTop, y: my + ny * hwTop });
      lowerPts.push({ x: mx - nx * hwBot, y: my - ny * hwBot });
    }

    const tipPt = midPts[midPts.length - 1] ?? { x: bladeStartX, y: bladeStartY };

    ctx.beginPath();
    ctx.moveTo(bladeStartX, bladeStartY);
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

    // Directional backlit translucent blade gradient
    const bg = ctx.createLinearGradient(bladeStartX, bladeStartY, tipPt.x, tipPt.y);
    bg.addColorStop(0, rgba(bladeShadow, 0.94));
    bg.addColorStop(0.36, rgba(mixRgb(bladeMid, bladeLit, lightFactor * 0.55), 0.92));
    bg.addColorStop(0.78, rgba(mixRgb(bladeMid, bladeGlow, lightFactor * 0.82), 0.86));
    bg.addColorStop(1, rgba(mixRgb(bladeLit, bladeGlow, lightFactor), 0.78));
    ctx.fillStyle = bg;
    ctx.fill();

    // Detailed central midrib & translucent backlit rim on midground & foreground blades
    if (depth > 0.38) {
      ctx.strokeStyle = rgba(bladeGlow, 0.14 + lightFactor * 0.24);
      ctx.lineWidth = Math.max(0.7, b.width * 0.085);
      ctx.beginPath();
      for (let s = 0; s < midPts.length - 1; s++) {
        const p = midPts[s];
        if (!p) continue;
        if (s === 0) ctx.moveTo(p.x, p.y);
        else ctx.lineTo(p.x, p.y);
      }
      ctx.stroke();

      // Sunlit upper-margin translucency highlight
      if (depth > 0.6 && lightFactor > 0.45) {
        ctx.strokeStyle = rgba(bladeGlow, 0.26 + lightFactor * 0.22);
        ctx.lineWidth = Math.max(0.7, b.width * 0.06);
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

    // Gas bladder (pneumatocyst) bulb with tiny specular dot
    if (depth > 0.26) {
      const brX = Math.max(1.4, bladderLen * 0.48);
      const brY = Math.max(1.1, brX * 0.62);
      ctx.fillStyle = rgba(mixRgb(bladeShadow, bladderColor, 0.45 + lightFactor * 0.55), 0.95);
      ctx.beginPath();
      ctx.ellipse(bx, by, brX, brY, baseAngle, 0, TAU);
      ctx.fill();

      if (depth > 0.55) {
        ctx.fillStyle = rgba(bladeGlow, 0.55);
        ctx.beginPath();
        ctx.arc(bx - Math.sin(baseAngle) * brY * 0.28, by - Math.cos(baseAngle) * brY * 0.28, Math.max(0.7, brY * 0.34), 0, TAU);
        ctx.fill();
      }
    }
  };

  for (const b of bladeSpecs) {
    if (b.back) paintSingleBlade(b);
  }

  // 3. Flexible tapered main kelp stipe (stem)
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (let i = 0; i < samples; i++) {
    const p0 = spine[i];
    const p1 = spine[i + 1];
    if (!p0 || !p1) continue;
    const t = i / samples;
    const w = Math.max(1.0, (5.4 - t * 3.4) * scale);

    ctx.strokeStyle = rgba(stipeDark, 0.96);
    ctx.lineWidth = w;
    ctx.beginPath();
    ctx.moveTo(p0.x, p0.y);
    ctx.lineTo(p1.x, p1.y);
    ctx.stroke();

    // Sunlit side rim along the stipe
    if (depth > 0.35) {
      ctx.strokeStyle = rgba(stipeLit, 0.35 + t * 0.35);
      ctx.lineWidth = Math.max(0.6, w * 0.34);
      ctx.beginPath();
      ctx.moveTo(p0.x + sunDir * w * 0.24, p0.y);
      ctx.lineTo(p1.x + sunDir * w * 0.24, p1.y);
      ctx.stroke();
    }
  }

  // 4. Front-side kelp blades overlapping the stipe
  for (const b of bladeSpecs) {
    if (!b.back) paintSingleBlade(b);
  }

  // 5. Apical growing scimitar crown at the very top of the frond
  const top = sampleSpine(1);
  const crownCount = depth > 0.5 ? 4 : 2;
  for (let c = 0; c < crownCount; c++) {
    const spread = (c / Math.max(1, crownCount - 1) - 0.5) * 0.75 + sunDir * 0.25;
    const len = (24 + c * 7) * scale;
    const ang = -Math.PI / 2 + spread;
    const ex = top.x + Math.cos(ang) * len;
    const ey = top.y + Math.sin(ang) * len;
    const cx = top.x + Math.cos(ang + spread * 0.4) * len * 0.55;
    const cy = top.y + Math.sin(ang) * len * 0.55;
    ctx.fillStyle = rgba(bladeGlow, 0.65);
    ctx.beginPath();
    ctx.moveTo(top.x, top.y);
    ctx.quadraticCurveTo(cx - 4 * scale, cy, ex, ey);
    ctx.quadraticCurveTo(cx + 4 * scale, cy + 2 * scale, top.x, top.y);
    ctx.closePath();
    ctx.fill();
  }

  ctx.restore();
}

function paintLowMistAndMotes(ctx: CanvasRenderingContext2D, rng: Rng): void {
  ctx.save();

  // Warm golden-emerald canyon mist drifting gently above the sunken sand path
  const lowMist = ctx.createRadialGradient(W * 0.5, 515, 25, W * 0.5, 520, 390);
  lowMist.addColorStop(0, 'rgba(182, 214, 146, 0.14)');
  lowMist.addColorStop(0.5, 'rgba(84, 152, 118, 0.08)');
  lowMist.addColorStop(1, 'rgba(12, 46, 46, 0)');
  ctx.fillStyle = lowMist;
  ctx.fillRect(160, 320, 960, 340);

  // Subtle sunlit secondary shaft kiss illuminating midground kelp leaves & sand
  paintWarmMistAndShafts(ctx, rng, 0.24);

  // Delicate sunlit marine-snow motes suspended inside the canyon sunbeam zone
  // Kept ultra-subtle so they enrich atmosphere without distracting from live swimmers
  for (let i = 0; i < 64; i++) {
    const x = 230 + rng() * 820;
    const y = 45 + rng() * 590;
    // Stronger concentration near central sunbeam cone
    const centerDist = Math.abs(x - 635) / 420;
    const fade = clamp(1 - centerDist * 0.72, 0.15, 1) * (1 - y / 980);
    const r = 0.7 + rng() * 1.9;
    ctx.fillStyle =
      rng() > 0.35
        ? `rgba(226, 240, 178, ${(0.07 + fade * 0.20).toFixed(3)})`
        : `rgba(142, 224, 184, ${(0.06 + fade * 0.16).toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, TAU);
    ctx.fill();
  }
  ctx.restore();
}

function paintForegroundFraming(ctx: CanvasRenderingContext2D, rng: Rng): void {
  // Hero foreground giant kelp fronds framing the far-left & far-right margins
  const heroFronds: KelpFrondConfig[] = [
    {
      baseX: 98,
      baseY: 735,
      height: 790,
      lean: 72,
      swayAmp: 24,
      swayFreq: 1.45,
      swayPhase: 1.1,
      scale: 1.08,
      depth: 0.96,
      blades: 22,
      sunDir: 1,
      hasHoldfast: false,
    },
    {
      baseX: 28,
      baseY: 745,
      height: 810,
      lean: 96,
      swayAmp: 20,
      swayFreq: 1.35,
      swayPhase: 2.7,
      scale: 1.16,
      depth: 1.0,
      blades: 20,
      sunDir: 1,
      hasHoldfast: false,
    },
    {
      baseX: 1184,
      baseY: 735,
      height: 795,
      lean: -76,
      swayAmp: 24,
      swayFreq: 1.45,
      swayPhase: 0.5,
      scale: 1.08,
      depth: 0.96,
      blades: 22,
      sunDir: -1,
      hasHoldfast: false,
    },
    {
      baseX: 1254,
      baseY: 745,
      height: 815,
      lean: -98,
      swayAmp: 20,
      swayFreq: 1.35,
      swayPhase: 3.6,
      scale: 1.16,
      depth: 1.0,
      blades: 20,
      sunDir: -1,
      hasHoldfast: false,
    },
  ];

  for (const cfg of heroFronds) drawKelpFrond(ctx, cfg, rng);

  // Overhanging upper-corner kelp canopy blades arching subtly from top-left and top-right
  paintCanopyOverhang(ctx, -1, rng);
  paintCanopyOverhang(ctx, 1, rng);

  // Dark sculpted foreground canyon corner rocks anchoring the widescreen frame
  drawForegroundCornerCliff(ctx, -1, rng);
  drawForegroundCornerCliff(ctx, 1, rng);

  // Cinematic edge & corner depth vignette (keeps center completely crisp & clear)
  const vig = ctx.createRadialGradient(W * 0.5, H * 0.45, 220, W * 0.5, H * 0.48, 790);
  vig.addColorStop(0, 'rgba(2, 12, 16, 0)');
  vig.addColorStop(0.68, 'rgba(2, 12, 16, 0.14)');
  vig.addColorStop(1, 'rgba(1, 8, 12, 0.58)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, W, H);

  // Grounding dark bottom edge rim
  const botRim = ctx.createLinearGradient(0, H - 56, 0, H);
  botRim.addColorStop(0, 'rgba(1, 9, 13, 0)');
  botRim.addColorStop(1, 'rgba(1, 8, 12, 0.62)');
  ctx.fillStyle = botRim;
  ctx.fillRect(0, H - 56, W, 56);
}

function paintCanopyOverhang(
  ctx: CanvasRenderingContext2D,
  side: -1 | 1,
  rng: Rng,
): void {
  // Trailing canopy kelp blades floating just under the surface near top corners
  ctx.save();
  const count = 6;
  for (let i = 0; i < count; i++) {
    const startX = side === -1 ? -15 + i * 44 : W + 15 - i * 44;
    const startY = -8 + (i % 2) * 8;
    const len = 115 + (count - i) * 20 + rng() * 30;
    const angle = side === -1 ? 0.24 + i * 0.08 : Math.PI - (0.24 + i * 0.08);
    const width = 16 + rng() * 10;

    const ex = startX + Math.cos(angle) * len;
    const ey = startY + Math.sin(angle) * len + 18;
    const cx = (startX + ex) * 0.5;
    const cy = (startY + ey) * 0.5 + 14;

    const g = ctx.createLinearGradient(startX, startY, ex, ey);
    g.addColorStop(0, 'rgba(10, 38, 32, 0.88)');
    g.addColorStop(0.55, 'rgba(42, 92, 56, 0.72)');
    g.addColorStop(1, 'rgba(154, 192, 102, 0.54)');

    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(startX, startY);
    ctx.quadraticCurveTo(cx - side * 8, cy - width * 0.7, ex, ey);
    ctx.quadraticCurveTo(cx + side * 6, cy + width * 0.7, startX, startY + width * 0.45);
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
  const spanX = 278;
  const spanY = 178;
  const steps = 16;
  const pts: Pt[] = [];

  for (let i = 0; i <= steps; i++) {
    const f = i / steps;
    const angle = lerp(Math.PI * 0.5, 0, f);
    const crag = 1 + Math.sin(f * 15 + side * 1.3) * 0.08 + (rng() - 0.5) * 0.11;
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
  for (const pt of pts) ctx.lineTo(pt.x, pt.y);
  ctx.closePath();

  const grad = ctx.createLinearGradient(
    side === -1 ? spanX * 0.72 : W - spanX * 0.72,
    H - spanY,
    side === -1 ? 0 : W,
    H,
  );
  grad.addColorStop(0, '#133230');
  grad.addColorStop(0.45, '#07191d');
  grad.addColorStop(1, '#020a0d');
  ctx.fillStyle = grad;
  ctx.fill();

  ctx.save();
  ctx.clip();

  // Sharp inner basalt fissures
  ctx.strokeStyle = 'rgba(0, 6, 9, 0.82)';
  ctx.lineWidth = 2.4;
  ctx.lineCap = 'round';
  for (let k = 0; k < 4; k++) {
    const sx = side === -1 ? spanX * (0.14 + k * 0.16) : W - spanX * (0.14 + k * 0.16);
    const sy = H - spanY * (0.7 - k * 0.14);
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.quadraticCurveTo(sx - side * 42, sy + 32, sx - side * 88, sy + 64);
    ctx.stroke();
  }

  // Cool emerald rim grazing the upper ridge of the foreground corner boulder
  ctx.strokeStyle = 'rgba(138, 178, 126, 0.34)';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  for (let i = 1; i < pts.length - 1; i++) {
    const pt = pts[i];
    if (!pt) continue;
    if (i === 1) ctx.moveTo(pt.x, pt.y + 1.5);
    else ctx.lineTo(pt.x, pt.y + 1.5);
  }
  ctx.stroke();

  ctx.restore();
  ctx.restore();
}
