type ColorStops = readonly [string, string, string];

type CoralPalette = {
  base: string;
  mid: string;
  bright: string;
  tip: string;
  glow: string;
  shadow: string;
};

type ThemePalette = {
  farRock: ColorStops;
  farCoral: string;
  rockBase: readonly [string, string, string, string];
  rockLit: string;
  rockRim: string;
  rockCrevice: string;
  caustic: string;
  sand: readonly [string, string, string, string, string];
  coralline: readonly [string, string, string];
  pink: CoralPalette;
  tangerine: CoralPalette;
  mint: CoralPalette;
  kelpBack: readonly [string, string, string, string];
  kelpMid: readonly [string, string, string, string];
  kelpFront: readonly [string, string, string, string];
  bladder: string;
  foreRock: readonly [string, string, string];
  foreRim: string;
  cornerShadow: string;
  flecks: readonly [string, string, string, string];
  glowAlpha: number;
  fleckAlpha: number;
};

type CoralGlowAnchor = {
  x: number;
  y: number;
  radius: number;
  spriteIndex: number;
  phase: number;
  speed: number;
  strength: number;
};

type KelpBlade = {
  x: number;
  y: number;
  length: number;
  maxWidth: number;
  lean: number;
  amp: number;
  speed: number;
  phase: number;
  waveFreq: number;
  ruffleFreq: number;
  tier: 0 | 1 | 2;
  hasBladders: boolean;
  side: -1 | 1;
};

type Fleck = {
  baseX: number;
  baseY: number;
  driftRangeY: number;
  swayAmp: number;
  swayFreq: number;
  riseSpeed: number;
  twinkleFreq: number;
  phase: number;
  size: number;
  alpha: number;
  spriteIndex: number;
};

type Rng = () => number;

const TAU = Math.PI * 2;
const MAX_DPR = 2;
const SPRITE_SIZE = 32;

const DAY_PALETTE: ThemePalette = {
  farRock: ['#133c42', '#0b2931', '#05171e'],
  farCoral: 'rgba(18, 66, 68, 0.44)',
  rockBase: ['#4c685a', '#24454a', '#112830', '#06131a'],
  rockLit: 'rgba(155, 178, 126, 0.36)',
  rockRim: 'rgba(196, 214, 152, 0.34)',
  rockCrevice: 'rgba(3, 11, 16, 0.68)',
  caustic: 'rgba(210, 224, 154, 0.24)',
  sand: ['#4b5e50', '#2b4342', '#10232a', 'rgba(180, 198, 140, 0.20)', 'rgba(4, 14, 20, 0.34)'],
  coralline: ['rgba(152, 64, 102, 0.26)', 'rgba(84, 134, 96, 0.26)', 'rgba(44, 138, 128, 0.24)'],
  pink: {
    base: '#7a1942',
    mid: '#df3b74',
    bright: '#ff6e9c',
    tip: '#ffc8dc',
    glow: 'rgba(255, 118, 166, 0.30)',
    shadow: 'rgba(36, 6, 20, 0.48)',
  },
  tangerine: {
    base: '#7d2415',
    mid: '#e6582a',
    bright: '#ff8e47',
    tip: '#ffd5a3',
    glow: 'rgba(255, 146, 78, 0.30)',
    shadow: 'rgba(44, 11, 8, 0.48)',
  },
  mint: {
    base: '#0d5753',
    mid: '#1fb89d',
    bright: '#5ff0cd',
    tip: '#cbfff0',
    glow: 'rgba(95, 240, 205, 0.28)',
    shadow: 'rgba(4, 30, 32, 0.48)',
  },
  kelpBack: ['#296556', '#154442', '#082328', 'rgba(116, 172, 134, 0.24)'],
  kelpMid: ['#5a8e62', '#265c4e', '#0d2e32', 'rgba(156, 196, 136, 0.32)'],
  kelpFront: ['#7da56a', '#356f55', '#103436', 'rgba(202, 219, 148, 0.40)'],
  bladder: '#9fb872',
  foreRock: ['#1a3539', '#091820', '#02090e'],
  foreRim: 'rgba(110, 152, 134, 0.30)',
  cornerShadow: 'rgba(1, 7, 11, 0.84)',
  flecks: ['#fff2ba', '#88ffe2', '#ff9ec2', '#ffbe82'],
  glowAlpha: 0.24,
  fleckAlpha: 0.78,
};

const TWILIGHT_PALETTE: ThemePalette = {
  farRock: ['#0d2440', '#07172d', '#030b18'],
  farCoral: 'rgba(20, 50, 84, 0.46)',
  rockBase: ['#27496b', '#132a46', '#091629', '#030812'],
  rockLit: 'rgba(98, 162, 208, 0.26)',
  rockRim: 'rgba(128, 204, 232, 0.32)',
  rockCrevice: 'rgba(2, 6, 14, 0.78)',
  caustic: 'rgba(104, 196, 224, 0.16)',
  sand: ['#233c54', '#12253a', '#071120', 'rgba(112, 186, 214, 0.16)', 'rgba(2, 7, 15, 0.44)'],
  coralline: ['rgba(164, 52, 118, 0.28)', 'rgba(38, 124, 134, 0.24)', 'rgba(92, 68, 152, 0.24)'],
  pink: {
    base: '#4b0d35',
    mid: '#d6277a',
    bright: '#ff5ea9',
    tip: '#ffcce8',
    glow: 'rgba(255, 86, 174, 0.46)',
    shadow: 'rgba(18, 3, 18, 0.62)',
  },
  tangerine: {
    base: '#541414',
    mid: '#d64526',
    bright: '#ff7b47',
    tip: '#ffcfb0',
    glow: 'rgba(255, 122, 70, 0.44)',
    shadow: 'rgba(24, 5, 10, 0.62)',
  },
  mint: {
    base: '#073c46',
    mid: '#15b8a8',
    bright: '#52ffe0',
    tip: '#d2fff7',
    glow: 'rgba(72, 255, 224, 0.48)',
    shadow: 'rgba(3, 18, 28, 0.62)',
  },
  kelpBack: ['#123d52', '#092336', '#03101d', 'rgba(84, 168, 192, 0.22)'],
  kelpMid: ['#1c586b', '#0d3247', '#051726', 'rgba(102, 198, 216, 0.28)'],
  kelpFront: ['#2c7382', '#134257', '#061d2e', 'rgba(134, 224, 232, 0.34)'],
  bladder: '#54a6b5',
  foreRock: ['#0e2238', '#05101e', '#01050c'],
  foreRim: 'rgba(84, 154, 196, 0.28)',
  cornerShadow: 'rgba(1, 4, 11, 0.90)',
  flecks: ['#ffe9a8', '#68ffea', '#ff80c4', '#ffa472'],
  glowAlpha: 0.44,
  fleckAlpha: 1.0,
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

function clamp(value: number, min: number, max: number): number {
  return value < min ? min : value > max ? max : value;
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function fraction(value: number): number {
  return value - Math.floor(value);
}

function makeCanvas(width: number, height: number): {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
} {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D is unavailable');
  return { canvas, ctx };
}

function buildGlowSprite(color: string): HTMLCanvasElement {
  const { canvas, ctx } = makeCanvas(SPRITE_SIZE, SPRITE_SIZE);
  const half = SPRITE_SIZE / 2;
  const grad = ctx.createRadialGradient(half, half, 0, half, half, half);
  grad.addColorStop(0, '#ffffff');
  grad.addColorStop(0.18, color);
  grad.addColorStop(0.45, color);
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = grad;
  ctx.globalAlpha = 0.95;
  ctx.fillRect(0, 0, SPRITE_SIZE, SPRITE_SIZE);
  // Crisp soft-halo fade mask so outer border hits true zero.
  ctx.globalCompositeOperation = 'destination-in';
  const mask = ctx.createRadialGradient(half, half, 0, half, half, half);
  mask.addColorStop(0, 'rgba(255,255,255,1)');
  mask.addColorStop(0.32, 'rgba(255,255,255,0.62)');
  mask.addColorStop(0.7, 'rgba(255,255,255,0.16)');
  mask.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = mask;
  ctx.fillRect(0, 0, SPRITE_SIZE, SPRITE_SIZE);
  return canvas;
}

export class Reef {
  private readonly canvas: HTMLCanvasElement;
  private readonly ctx: CanvasRenderingContext2D;
  private readonly backCanvas: HTMLCanvasElement;
  private readonly backCtx: CanvasRenderingContext2D;
  private readonly foreCanvas: HTMLCanvasElement;
  private readonly foreCtx: CanvasRenderingContext2D;

  private width = 0;
  private height = 0;
  private backingW = 0;
  private backingH = 0;
  private night = false;
  private ready = false;

  private palette: ThemePalette = DAY_PALETTE;
  private sprites: HTMLCanvasElement[] = [];
  private kelp: KelpBlade[] = [];
  private flecks: Fleck[] = [];
  private glows: CoralGlowAnchor[] = [];

  // Reusable scratch buffers for kelp ribbon rendering to keep per-frame GC near zero.
  private readonly spineX = new Float64Array(12);
  private readonly spineY = new Float64Array(12);
  private readonly leftX = new Float64Array(12);
  private readonly leftY = new Float64Array(12);
  private readonly rightX = new Float64Array(12);
  private readonly rightY = new Float64Array(12);

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas 2D is unavailable');
    this.ctx = ctx;

    const back = makeCanvas(1, 1);
    this.backCanvas = back.canvas;
    this.backCtx = back.ctx;

    const fore = makeCanvas(1, 1);
    this.foreCanvas = fore.canvas;
    this.foreCtx = fore.ctx;
  }

  draw(time: number, night: boolean): void {
    const { canvas } = this;
    let cssW = canvas.clientWidth;
    let cssH = canvas.clientHeight;
    if (cssW <= 0 || cssH <= 0) {
      const rect = canvas.getBoundingClientRect();
      cssW = rect.width;
      cssH = rect.height;
    }
    const w = Math.round(cssW);
    const h = Math.round(cssH);
    if (w <= 0 || h <= 0) return;

    const dpr = Math.min(window.devicePixelRatio || 1, MAX_DPR, Math.sqrt(2_500_000 / (w * h)));
    const bw = Math.max(1, Math.round(w * dpr));
    const bh = Math.max(1, Math.round(h * dpr));

    const resized =
      w !== this.width ||
      h !== this.height ||
      bw !== this.backingW ||
      bh !== this.backingH ||
      canvas.width !== bw ||
      canvas.height !== bh;
    const themeChanged = night !== this.night;

    if (!this.ready || resized || themeChanged) {
      this.rebuild(w, h, bw, bh, night, !this.ready || themeChanged);
    }

    const t = Number.isFinite(time) ? time : 0;
    const { ctx } = this;
    ctx.setTransform(bw / w, 0, 0, bh / h, 0, 0);
    ctx.clearRect(0, 0, w, h);

    // 1. Pre-rendered distant ridges, irregular rocky seafloor, corals, and fan sponges.
    ctx.drawImage(this.backCanvas, 0, 0, w, h);

    // 2. Gentle breathing luminosity around focal coral & sponge colonies.
    this.drawCoralGlows(ctx, t);

    // 3. Gently swaying broad kelp anchored behind foreground corner rocks.
    this.drawKelpLayer(ctx, t);

    // 4. Pre-rendered dark foreground corner boulders, crevices, and edge vignette.
    ctx.drawImage(this.foreCanvas, 0, 0, w, h);

    // 5. Drifting glowing flecks (sunlit motes by day, bioluminescent plankton at twilight).
    this.drawFlecks(ctx, t);
  }

  private rebuild(
    w: number,
    h: number,
    bw: number,
    bh: number,
    night: boolean,
    rebuildSprites: boolean,
  ): void {
    this.width = w;
    this.height = h;
    this.backingW = bw;
    this.backingH = bh;
    this.night = night;
    this.palette = night ? TWILIGHT_PALETTE : DAY_PALETTE;
    this.ready = true;

    if (this.canvas.width !== bw) this.canvas.width = bw;
    if (this.canvas.height !== bh) this.canvas.height = bh;
    if (this.backCanvas.width !== bw) this.backCanvas.width = bw;
    if (this.backCanvas.height !== bh) this.backCanvas.height = bh;
    if (this.foreCanvas.width !== bw) this.foreCanvas.width = bw;
    if (this.foreCanvas.height !== bh) this.foreCanvas.height = bh;

    if (rebuildSprites || this.sprites.length === 0) {
      this.sprites = this.palette.flecks.map(color => buildGlowSprite(color));
    }

    const sx = bw / w;
    const sy = bh / h;

    this.backCtx.setTransform(sx, 0, 0, sy, 0, 0);
    this.backCtx.clearRect(0, 0, w, h);

    this.foreCtx.setTransform(sx, 0, 0, sy, 0, 0);
    this.foreCtx.clearRect(0, 0, w, h);

    this.glows = [];
    this.buildStaticScene(w, h);
    this.buildKelpDescriptors(w, h);
    this.buildFleckDescriptors(w, h);
  }

  private floorY(xNorm: number, h: number, narrow: number): number {
    // Higher rocky banks on bottom-left and bottom-right, low sandy saddle in center.
    const leftBank = Math.exp(-((xNorm / (0.28 + narrow * 0.08)) ** 2)) * (0.14 + narrow * 0.04);
    const rightBank = Math.exp(-(((1 - xNorm) / (0.30 + narrow * 0.08)) ** 2)) * (0.16 + narrow * 0.04);
    const undulation =
      Math.sin(xNorm * 11.4 + 0.6) * 0.011 +
      Math.cos(xNorm * 23.1 - 1.1) * 0.0055;
    const base = 0.875 - narrow * 0.035;
    return h * (base - leftBank - rightBank + undulation);
  }

  private buildStaticScene(w: number, h: number): void {
    const aspect = w / Math.max(1, h);
    const narrow = clamp((1.12 - aspect) / 0.62, 0, 1);
    const unit = Math.min(h * 0.96, w * (1.28 + narrow * 0.16));
    const rng = createRng(0x517cc1b7);
    const p = this.palette;

    // --- BACK STATIC LAYER ---
    this.drawDistantReef(this.backCtx, w, h, unit, narrow, rng, p);
    this.drawSeafloorBase(this.backCtx, w, h, unit, narrow, rng, p);
    this.drawBackCoralCanopy(this.backCtx, w, h, unit, narrow, rng, p);
    this.drawMidgroundRocks(this.backCtx, w, h, unit, narrow, rng, p);
    this.drawHeroCoralColonies(this.backCtx, w, h, unit, narrow, rng, p);
    this.drawSeafloorDetails(this.backCtx, w, h, unit, narrow, rng, p);

    // --- FOREGROUND STATIC LAYER (dark corner rocks, rim highlights, framing vignette) ---
    this.drawForegroundCorners(this.foreCtx, w, h, unit, narrow, rng, p);
  }

  private drawDistantReef(
    ctx: CanvasRenderingContext2D,
    w: number,
    h: number,
    unit: number,
    narrow: number,
    rng: Rng,
    p: ThemePalette,
  ): void {
    // Distant hazy rocky wings tucked behind the left and right reef mounds.
    const drawWing = (side: -1 | 1) => {
      const reach = w * (0.34 + narrow * 0.08);
      const startX = side === -1 ? -w * 0.03 : w * 1.03;
      const endX = side === -1 ? reach : w - reach;
      const baseTop = h * (0.69 - narrow * 0.03);
      const steps = 16;

      ctx.save();
      ctx.beginPath();
      ctx.moveTo(startX, h + 10);
      ctx.lineTo(startX, baseTop);
      for (let i = 0; i <= steps; i++) {
        const f = i / steps;
        const x = lerp(startX, endX, f);
        const slope = Math.pow(f, 1.45) * h * 0.18;
        const crag = (Math.sin(f * 13 + side * 2.1) * 0.5 + (rng() - 0.5)) * unit * 0.028 * (1 - f * 0.5);
        const y = baseTop + slope + crag;
        ctx.lineTo(x, y);
      }
      ctx.lineTo(endX, h + 10);
      ctx.closePath();

      const grad = ctx.createLinearGradient(0, baseTop - unit * 0.04, 0, h);
      grad.addColorStop(0, p.farRock[0]);
      grad.addColorStop(0.45, p.farRock[1]);
      grad.addColorStop(1, p.farRock[2]);
      ctx.globalAlpha = 0.72;
      ctx.fillStyle = grad;
      ctx.fill();

      // Distant silhouetted staghorn & fan hints rising faintly behind the ridge.
      ctx.strokeStyle = p.farCoral;
      ctx.lineCap = 'round';
      for (let i = 0; i < 4; i++) {
        const f = 0.16 + i * 0.18;
        const bx = lerp(startX, endX, f);
        const by = baseTop + Math.pow(f, 1.45) * h * 0.17;
        const bh = unit * (0.075 + rng() * 0.055) * (1 - f * 0.35);
        this.drawSilhouetteBranch(ctx, bx, by, -Math.PI / 2 + side * (0.14 - f * 0.25), bh, unit * 0.0085, 3, rng);
      }
      ctx.restore();
    };

    drawWing(-1);
    drawWing(1);
  }

  private drawSilhouetteBranch(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    angle: number,
    len: number,
    thickness: number,
    depth: number,
    rng: Rng,
  ): void {
    if (depth <= 0 || len < 4) return;
    const bend = (rng() - 0.5) * 0.32;
    const cx = x + Math.cos(angle + bend) * len * 0.52;
    const cy = y + Math.sin(angle + bend) * len * 0.52;
    const ex = x + Math.cos(angle) * len;
    const ey = y + Math.sin(angle) * len;

    ctx.lineWidth = thickness;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(cx, cy, ex, ey);
    ctx.stroke();

    const branches = depth === 3 ? 2 : 2;
    for (let i = 0; i < branches; i++) {
      const spread = (i === 0 ? -1 : 1) * (0.34 + rng() * 0.22);
      const t = 0.58 + rng() * 0.42;
      const sx = lerp(x, ex, t);
      const sy = lerp(y, ey, t);
      this.drawSilhouetteBranch(
        ctx,
        sx,
        sy,
        angle + spread,
        len * (0.58 + rng() * 0.14),
        thickness * 0.66,
        depth - 1,
        rng,
      );
    }
  }

  private drawSeafloorBase(
    ctx: CanvasRenderingContext2D,
    w: number,
    h: number,
    unit: number,
    narrow: number,
    rng: Rng,
    p: ThemePalette,
  ): void {
    const steps = 48;
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(-12, h + 12);
    for (let i = 0; i <= steps; i++) {
      const f = i / steps;
      const x = lerp(-12, w + 12, f);
      const y = this.floorY(f, h, narrow) + (rng() - 0.5) * unit * 0.008;
      ctx.lineTo(x, y);
    }
    ctx.lineTo(w + 12, h + 12);
    ctx.closePath();

    const grad = ctx.createLinearGradient(0, h * 0.72, 0, h);
    grad.addColorStop(0, p.sand[0]);
    grad.addColorStop(0.38, p.sand[1]);
    grad.addColorStop(1, p.sand[2]);
    ctx.fillStyle = grad;
    ctx.fill();

    // Clip to seafloor for caustic dapples, sediment ripples, and fine mineral texture.
    ctx.clip();

    // Soft sunlit/moonlit caustic pool across the center-left seafloor saddle.
    const poolX = w * 0.44;
    const poolY = h * (0.90 - narrow * 0.02);
    const pool = ctx.createRadialGradient(poolX, poolY, 0, poolX, poolY, w * 0.34);
    pool.addColorStop(0, p.caustic);
    pool.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = pool;
    ctx.fillRect(0, h * 0.72, w, h * 0.30);

    // Subtle undulating seafloor sediment ridges.
    ctx.lineCap = 'round';
    for (let r = 0; r < 7; r++) {
      const yOff = h * (0.875 + r * 0.021 - narrow * 0.025);
      const xStart = w * (0.14 + (r % 3) * 0.06);
      const xEnd = w * (0.86 - ((r + 1) % 3) * 0.06);
      const midX = (xStart + xEnd) * 0.5 + (rng() - 0.5) * w * 0.08;
      const sag = unit * (0.015 + rng() * 0.018);

      ctx.strokeStyle = p.sand[3];
      ctx.lineWidth = Math.max(0.8, unit * 0.0022);
      ctx.beginPath();
      ctx.moveTo(xStart, yOff);
      ctx.quadraticCurveTo(midX, yOff + sag, xEnd, yOff - sag * 0.3);
      ctx.stroke();

      ctx.strokeStyle = p.sand[4];
      ctx.lineWidth = Math.max(1.0, unit * 0.003);
      ctx.beginPath();
      ctx.moveTo(xStart + 3, yOff + 2.2);
      ctx.quadraticCurveTo(midX + 2, yOff + sag + 2.4, xEnd, yOff - sag * 0.3 + 2.2);
      ctx.stroke();
    }

    // Coarse sandy mineral speckles.
    const specks = Math.round(clamp(w * 0.14, 70, 170));
    for (let i = 0; i < specks; i++) {
      const fx = rng();
      const x = fx * w;
      const top = this.floorY(fx, h, narrow);
      const y = top + rng() * (h - top);
      const rx = unit * (0.0014 + rng() * 0.0032);
      const ry = rx * (0.42 + rng() * 0.25);
      ctx.fillStyle = rng() > 0.45 ? p.sand[3] : p.sand[4];
      ctx.beginPath();
      ctx.ellipse(x, y, rx, ry, (rng() - 0.5) * 0.3, 0, TAU);
      ctx.fill();
    }

    ctx.restore();
  }

  private drawBackCoralCanopy(
    ctx: CanvasRenderingContext2D,
    w: number,
    h: number,
    unit: number,
    narrow: number,
    rng: Rng,
    p: ThemePalette,
  ): void {
    // Sea-fan / gorgonian fan sponge colonies rising behind the midground rocks
    // on bottom-left and bottom-right.
    const lx = w * (0.14 + narrow * 0.04);
    const ly = this.floorY(0.14, h, narrow) + unit * 0.025;
    this.drawSeaFan(ctx, lx, ly, unit * 0.23, -Math.PI / 2 + 0.18, p.pink, rng, true);
    this.registerGlow(lx + unit * 0.02, ly - unit * 0.12, unit * 0.15, 2, 0.75);

    const lx2 = w * (0.25 + narrow * 0.05);
    const ly2 = this.floorY(0.25, h, narrow) + unit * 0.02;
    this.drawSeaFan(ctx, lx2, ly2, unit * 0.16, -Math.PI / 2 + 0.32, p.mint, rng, false);
    this.registerGlow(lx2 + unit * 0.02, ly2 - unit * 0.08, unit * 0.11, 1, 0.7);

    const rx = w * (0.85 - narrow * 0.04);
    const ry = this.floorY(0.85, h, narrow) + unit * 0.02;
    this.drawSeaFan(ctx, rx, ry, unit * 0.24, -Math.PI / 2 - 0.20, p.tangerine, rng, true);
    this.registerGlow(rx - unit * 0.02, ry - unit * 0.13, unit * 0.15, 3, 0.78);

    const rx2 = w * (0.74 - narrow * 0.05);
    const ry2 = this.floorY(0.74, h, narrow) + unit * 0.025;
    this.drawSeaFan(ctx, rx2, ry2, unit * 0.155, -Math.PI / 2 - 0.34, p.pink, rng, false);
    this.registerGlow(rx2 - unit * 0.02, ry2 - unit * 0.08, unit * 0.10, 2, 0.65);

    // Tall rear branching corals tucked into the outer slopes.
    this.drawBranchingCoral(
      ctx,
      w * (0.06 + narrow * 0.02),
      this.floorY(0.06, h, narrow) + unit * 0.02,
      unit * 0.19,
      0.16,
      p.tangerine,
      rng,
      4,
    );
    this.drawBranchingCoral(
      ctx,
      w * (0.93 - narrow * 0.02),
      this.floorY(0.93, h, narrow) + unit * 0.02,
      unit * 0.20,
      -0.18,
      p.mint,
      rng,
      4,
    );
  }

  private drawMidgroundRocks(
    ctx: CanvasRenderingContext2D,
    w: number,
    h: number,
    unit: number,
    narrow: number,
    rng: Rng,
    p: ThemePalette,
  ): void {
    // Left irregular rocky reef terrace.
    const lY1 = this.floorY(0.08, h, narrow);
    this.drawTexturedRock(ctx, w * 0.05, lY1 + unit * 0.07, unit * 0.22, unit * 0.135, -0.08, rng, p, 0.92);
    this.drawTexturedRock(ctx, w * (0.17 + narrow * 0.03), this.floorY(0.18, h, narrow) + unit * 0.065, unit * 0.18, unit * 0.105, 0.06, rng, p, 1.0);
    this.drawTexturedRock(ctx, w * (0.28 + narrow * 0.05), this.floorY(0.28, h, narrow) + unit * 0.05, unit * 0.115, unit * 0.062, 0.1, rng, p, 0.88);
    this.drawTexturedRock(ctx, w * (0.35 + narrow * 0.04), this.floorY(0.35, h, narrow) + unit * 0.042, unit * 0.065, unit * 0.036, -0.05, rng, p, 0.78);

    // Right irregular rocky reef terrace.
    const rY1 = this.floorY(0.92, h, narrow);
    this.drawTexturedRock(ctx, w * 0.95, rY1 + unit * 0.07, unit * 0.23, unit * 0.145, 0.09, rng, p, 0.94);
    this.drawTexturedRock(ctx, w * (0.82 - narrow * 0.03), this.floorY(0.82, h, narrow) + unit * 0.065, unit * 0.185, unit * 0.11, -0.07, rng, p, 1.0);
    this.drawTexturedRock(ctx, w * (0.71 - narrow * 0.05), this.floorY(0.71, h, narrow) + unit * 0.052, unit * 0.12, unit * 0.064, -0.09, rng, p, 0.88);
    this.drawTexturedRock(ctx, w * (0.63 - narrow * 0.04), this.floorY(0.63, h, narrow) + unit * 0.044, unit * 0.068, unit * 0.036, 0.06, rng, p, 0.76);

    // Low weathered stepping stones along the bottom-center seafloor so the bed feels continuous and geological.
    this.drawTexturedRock(ctx, w * 0.45, this.floorY(0.45, h, narrow) + unit * 0.068, unit * 0.074, unit * 0.032, -0.04, rng, p, 0.72);
    this.drawTexturedRock(ctx, w * 0.54, this.floorY(0.54, h, narrow) + unit * 0.075, unit * 0.058, unit * 0.026, 0.05, rng, p, 0.68);
  }

  private drawHeroCoralColonies(
    ctx: CanvasRenderingContext2D,
    w: number,
    h: number,
    unit: number,
    narrow: number,
    rng: Rng,
    p: ThemePalette,
  ): void {
    // --- BOTTOM-LEFT HERO COLONIES (greatest detail) ---
    const lBaseY = this.floorY(0.16, h, narrow) + unit * 0.045;

    // 1. Vibrant pink staghorn branching coral crowning the left rock shoulder.
    const pinkLeftX = w * (0.16 + narrow * 0.04);
    this.drawBranchingCoral(ctx, pinkLeftX, lBaseY, unit * 0.185, 0.12, p.pink, rng, 5);
    this.registerGlow(pinkLeftX, lBaseY - unit * 0.09, unit * 0.14, 2, 0.92);

    // 2. Luminous mint fluted tube sponge cluster nestled right beside the pink coral.
    const mintLeftX = w * (0.24 + narrow * 0.06);
    const mintLeftY = this.floorY(0.24, h, narrow) + unit * 0.048;
    this.drawTubeSponges(ctx, mintLeftX, mintLeftY, unit * 0.125, p.mint, rng, 5);
    this.registerGlow(mintLeftX, mintLeftY - unit * 0.05, unit * 0.10, 1, 0.85);

    // 3. Bright tangerine branching coral & ruffled cup sponge along the lower-left shelf.
    const tangLeftX = w * (0.09 + narrow * 0.03);
    const tangLeftY = this.floorY(0.09, h, narrow) + unit * 0.08;
    this.drawBranchingCoral(ctx, tangLeftX, tangLeftY, unit * 0.145, 0.24, p.tangerine, rng, 4);
    this.drawCupSponges(ctx, w * (0.29 + narrow * 0.05), this.floorY(0.29, h, narrow) + unit * 0.048, unit * 0.072, p.tangerine, rng);

    // 4. Crisp mint branching sprig bridging toward the sandy clearing.
    this.drawBranchingCoral(
      ctx,
      w * (0.33 + narrow * 0.04),
      this.floorY(0.33, h, narrow) + unit * 0.052,
      unit * 0.088,
      0.26,
      p.mint,
      rng,
      3,
    );

    // --- BOTTOM-RIGHT HERO COLONIES (greatest detail) ---
    const rBaseY = this.floorY(0.83, h, narrow) + unit * 0.042;

    // 1. Radiant tangerine-coral staghorn colony anchoring the right reef mound.
    const tangRightX = w * (0.83 - narrow * 0.04);
    this.drawBranchingCoral(ctx, tangRightX, rBaseY, unit * 0.19, -0.14, p.tangerine, rng, 5);
    this.registerGlow(tangRightX, rBaseY - unit * 0.095, unit * 0.145, 3, 0.94);

    // 2. Bright mint branching coral sweeping inward from the right shoulder.
    const mintRightX = w * (0.74 - narrow * 0.05);
    const mintRightY = this.floorY(0.74, h, narrow) + unit * 0.048;
    this.drawBranchingCoral(ctx, mintRightX, mintRightY, unit * 0.15, -0.24, p.mint, rng, 4);
    this.registerGlow(mintRightX, mintRightY - unit * 0.075, unit * 0.115, 1, 0.88);

    // 3. Vivid pink tube sponge & ruffled fan sponge cluster nestled in the right crevices.
    const pinkRightX = w * (0.90 - narrow * 0.03);
    const pinkRightY = this.floorY(0.90, h, narrow) + unit * 0.078;
    this.drawTubeSponges(ctx, pinkRightX, pinkRightY, unit * 0.13, p.pink, rng, 5);
    this.drawCupSponges(ctx, w * (0.68 - narrow * 0.05), this.floorY(0.68, h, narrow) + unit * 0.052, unit * 0.074, p.pink, rng);

    // 4. Delicate glowing mint cup sponge accent on the inner right rock edge.
    this.drawCupSponges(ctx, w * (0.63 - narrow * 0.04), this.floorY(0.63, h, narrow) + unit * 0.056, unit * 0.056, p.mint, rng);
  }

  private drawSeafloorDetails(
    ctx: CanvasRenderingContext2D,
    w: number,
    h: number,
    unit: number,
    narrow: number,
    rng: Rng,
    p: ThemePalette,
  ): void {
    // Scattered weathered pebbles & small mineral cobbles across the lower seafloor.
    const count = Math.round(clamp(w * 0.04, 20, 42));
    for (let i = 0; i < count; i++) {
      const fx = 0.06 + rng() * 0.88;
      const x = fx * w;
      const minY = this.floorY(fx, h, narrow) + unit * 0.035;
      const y = minY + rng() * Math.max(4, h - minY - unit * 0.015);
      const rx = unit * (0.008 + rng() * 0.019);
      const ry = rx * (0.42 + rng() * 0.24);
      const rot = (rng() - 0.5) * 0.35;

      // Ambient occlusion shadow under pebble.
      ctx.fillStyle = p.rockCrevice;
      ctx.beginPath();
      ctx.ellipse(x + rx * 0.1, y + ry * 0.35, rx * 1.08, ry * 0.72, rot, 0, TAU);
      ctx.fill();

      // Pebble body with directional gradient.
      const g = ctx.createLinearGradient(x - rx, y - ry, x + rx, y + ry);
      g.addColorStop(0, p.rockBase[0]);
      g.addColorStop(0.55, p.rockBase[1]);
      g.addColorStop(1, p.rockBase[3]);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.ellipse(x, y, rx, ry, rot, 0, TAU);
      ctx.fill();

      // Crisp sunlit/moonlit upper edge glint.
      ctx.strokeStyle = p.rockRim;
      ctx.lineWidth = Math.max(0.7, unit * 0.0014);
      ctx.beginPath();
      ctx.ellipse(x, y, rx * 0.84, ry * 0.72, rot, Math.PI * 1.12, Math.PI * 1.82);
      ctx.stroke();
    }
  }

  private drawForegroundCorners(
    ctx: CanvasRenderingContext2D,
    w: number,
    h: number,
    unit: number,
    narrow: number,
    rng: Rng,
    p: ThemePalette,
  ): void {
    // Deep cinematic corner vignette pools in bottom-left and bottom-right only
    // (leaving upper and center completely transparent).
    const cornerR = Math.max(w * 0.34, unit * 0.52);

    const leftVig = ctx.createRadialGradient(0, h, 0, 0, h, cornerR);
    leftVig.addColorStop(0, p.cornerShadow);
    leftVig.addColorStop(0.52, 'rgba(1, 7, 12, 0.34)');
    leftVig.addColorStop(1, 'rgba(1, 7, 12, 0)');
    ctx.fillStyle = leftVig;
    ctx.fillRect(0, h - cornerR, cornerR, cornerR);

    const rightVig = ctx.createRadialGradient(w, h, 0, w, h, cornerR);
    rightVig.addColorStop(0, p.cornerShadow);
    rightVig.addColorStop(0.52, 'rgba(1, 7, 12, 0.34)');
    rightVig.addColorStop(1, 'rgba(1, 7, 12, 0)');
    ctx.fillStyle = rightVig;
    ctx.fillRect(w - cornerR, h - cornerR, cornerR, cornerR);

    // Sculpted dark foreground corner basalt boulders framing bottom-left & bottom-right.
    this.drawDarkCornerBoulder(ctx, w, h, unit, narrow, -1, rng, p);
    this.drawDarkCornerBoulder(ctx, w, h, unit, narrow, 1, rng, p);

    // Crisp small foreground coral accents nestled into the inner edges of the dark corners.
    this.drawBranchingCoral(
      ctx,
      w * (0.14 + narrow * 0.04),
      h * (0.955 - narrow * 0.01),
      unit * 0.095,
      0.24,
      p.pink,
      rng,
      3,
    );
    this.drawBranchingCoral(
      ctx,
      w * (0.85 - narrow * 0.04),
      h * (0.955 - narrow * 0.01),
      unit * 0.098,
      -0.26,
      p.mint,
      rng,
      3,
    );

    // Grounding dark rim along the very bottom edge (thin, keeps center open).
    const bottomH = Math.max(18, h * 0.075);
    const botGrad = ctx.createLinearGradient(0, h - bottomH, 0, h);
    botGrad.addColorStop(0, 'rgba(1, 6, 11, 0)');
    botGrad.addColorStop(1, p.cornerShadow);
    ctx.fillStyle = botGrad;
    ctx.fillRect(0, h - bottomH, w, bottomH);
  }

  private drawDarkCornerBoulder(
    ctx: CanvasRenderingContext2D,
    w: number,
    h: number,
    unit: number,
    narrow: number,
    side: -1 | 1,
    rng: Rng,
    p: ThemePalette,
  ): void {
    const spanX = w * (0.25 + narrow * 0.08);
    const spanY = h * (0.21 + narrow * 0.04);
    const steps = 14;
    const pts: Array<{ x: number; y: number }> = [];

    for (let i = 0; i <= steps; i++) {
      const f = i / steps;
      const angle = lerp(Math.PI * 0.5, 0, f);
      const crag = 1 + (Math.sin(f * 16.5 + side * 1.4) * 0.08 + (rng() - 0.5) * 0.11);
      const rx = Math.cos(angle) * spanX * crag;
      const ry = Math.sin(angle) * spanY * crag;
      const x = side === -1 ? -14 + rx : w + 14 - rx;
      const y = h + 14 - ry;
      pts.push({ x, y });
    }

    ctx.save();
    ctx.beginPath();
    ctx.moveTo(side === -1 ? -14 : w + 14, h + 14);
    for (const pt of pts) ctx.lineTo(pt.x, pt.y);
    ctx.closePath();

    const grad = ctx.createLinearGradient(
      side === -1 ? spanX * 0.7 : w - spanX * 0.7,
      h - spanY,
      side === -1 ? 0 : w,
      h,
    );
    grad.addColorStop(0, p.foreRock[0]);
    grad.addColorStop(0.45, p.foreRock[1]);
    grad.addColorStop(1, p.foreRock[2]);
    ctx.fillStyle = grad;
    ctx.fill();

    // Inner geological strata cracks & cool rim highlight along top ridge.
    ctx.save();
    ctx.clip();
    ctx.strokeStyle = p.foreRim;
    ctx.lineWidth = Math.max(1.2, unit * 0.0028);
    ctx.beginPath();
    for (let i = 1; i < pts.length - 1; i++) {
      const pt = pts[i];
      if (!pt) continue;
      if (i === 1) ctx.moveTo(pt.x, pt.y + 1.5);
      else ctx.lineTo(pt.x, pt.y + 1.5);
    }
    ctx.stroke();

    // Deep foreground basalt fissures.
    ctx.strokeStyle = 'rgba(0, 4, 8, 0.78)';
    ctx.lineWidth = Math.max(1.3, unit * 0.003);
    for (let k = 0; k < 3; k++) {
      const sx = side === -1 ? spanX * (0.1 + k * 0.18) : w - spanX * (0.1 + k * 0.18);
      const sy = h - spanY * (0.62 - k * 0.14);
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.quadraticCurveTo(
        sx - side * spanX * 0.14,
        sy + spanY * 0.18,
        sx - side * spanX * 0.28,
        sy + spanY * 0.34,
      );
      ctx.stroke();
    }
    ctx.restore();
    ctx.restore();
  }

  private drawTexturedRock(
    ctx: CanvasRenderingContext2D,
    cx: number,
    cy: number,
    rx: number,
    ry: number,
    tilt: number,
    rng: Rng,
    p: ThemePalette,
    detail: number,
  ): void {
    const verts = 24;
    const pts: Array<{ x: number; y: number }> = [];
    const phaseA = rng() * TAU;
    const phaseB = rng() * TAU;

    for (let i = 0; i < verts; i++) {
      const a = (i / verts) * TAU;
      const cos = Math.cos(a);
      const sin = Math.sin(a);
      // Flatten underside slightly so boulders sit naturally in the seafloor.
      const bottomFlat = sin > 0 ? 1 - sin * 0.28 : 1;
      const rough =
        1 +
        Math.sin(a * 3 + phaseA) * 0.12 +
        Math.cos(a * 5 + phaseB) * 0.075 +
        (rng() - 0.5) * 0.09;
      const lx = cos * rx * rough;
      const ly = sin * ry * rough * bottomFlat;
      const ct = Math.cos(tilt);
      const st = Math.sin(tilt);
      pts.push({
        x: cx + lx * ct - ly * st,
        y: cy + lx * st + ly * ct,
      });
    }

    // Grounding ambient occlusion shadow.
    ctx.save();
    ctx.fillStyle = p.rockCrevice;
    ctx.beginPath();
    ctx.ellipse(cx + rx * 0.04, cy + ry * 0.68, rx * 1.05, ry * 0.32, tilt * 0.5, 0, TAU);
    ctx.fill();

    // Build closed irregular polygon path.
    ctx.beginPath();
    for (let i = 0; i < pts.length; i++) {
      const pt = pts[i];
      if (!pt) continue;
      if (i === 0) ctx.moveTo(pt.x, pt.y);
      else ctx.lineTo(pt.x, pt.y);
    }
    ctx.closePath();

    // Main rock gradient (lit from upper-left).
    const grad = ctx.createLinearGradient(cx - rx * 0.85, cy - ry, cx + rx * 0.75, cy + ry * 0.9);
    grad.addColorStop(0, p.rockBase[0]);
    grad.addColorStop(0.36, p.rockBase[1]);
    grad.addColorStop(0.75, p.rockBase[2]);
    grad.addColorStop(1, p.rockBase[3]);
    ctx.fillStyle = grad;
    ctx.fill();

    ctx.clip();

    // Upper-left sunlit / moonlit bevel facet.
    ctx.fillStyle = p.rockLit;
    ctx.beginPath();
    ctx.moveTo(cx - rx * 1.1, cy - ry * 0.1);
    ctx.quadraticCurveTo(cx - rx * 0.25, cy - ry * 1.15, cx + rx * 0.85, cy - ry * 0.3);
    ctx.quadraticCurveTo(cx + rx * 0.15, cy - ry * 0.26, cx - rx * 0.55, cy + ry * 0.12);
    ctx.closePath();
    ctx.fill();

    // Lower-right shadowed ledge facet for blocky geological mass.
    ctx.fillStyle = 'rgba(2, 9, 15, 0.36)';
    ctx.beginPath();
    ctx.moveTo(cx - rx * 0.25, cy + ry * 0.22);
    ctx.lineTo(cx + rx * 1.1, cy - ry * 0.18);
    ctx.lineTo(cx + rx * 1.1, cy + ry * 1.1);
    ctx.lineTo(cx - rx * 0.9, cy + ry * 1.1);
    ctx.closePath();
    ctx.fill();

    // Subtle coralline algae & mossy mineral crusts clinging to upper shoulders.
    const crusts = Math.max(2, Math.round(3 * detail));
    for (let c = 0; c < crusts; c++) {
      const ccx = cx + (rng() - 0.52) * rx * 1.15;
      const ccy = cy - ry * (0.18 + rng() * 0.52);
      const cr = rx * (0.14 + rng() * 0.18);
      ctx.fillStyle = p.coralline[c % p.coralline.length] ?? p.coralline[0];
      ctx.beginPath();
      ctx.ellipse(ccx, ccy, cr, cr * (0.36 + rng() * 0.25), (rng() - 0.5) * 0.8, 0, TAU);
      ctx.fill();
    }

    // Geological strata cracks & shadowed fissures.
    const cracks = Math.max(2, Math.round(4 * detail));
    ctx.lineCap = 'round';
    for (let k = 0; k < cracks; k++) {
      const x1 = cx - rx * (0.65 - k * 0.12) + (rng() - 0.5) * rx * 0.2;
      const y1 = cy - ry * (0.45 - k * 0.24) + (rng() - 0.5) * ry * 0.15;
      const x2 = x1 + rx * (0.55 + rng() * 0.45);
      const y2 = y1 + ry * (0.12 + rng() * 0.26);
      const mx = (x1 + x2) * 0.5 + (rng() - 0.5) * rx * 0.16;
      const my = (y1 + y2) * 0.5 - ry * 0.08;

      ctx.strokeStyle = p.rockCrevice;
      ctx.lineWidth = Math.max(0.9, ry * 0.022);
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.quadraticCurveTo(mx, my, x2, y2);
      ctx.stroke();

      ctx.strokeStyle = p.rockRim;
      ctx.lineWidth = Math.max(0.6, ry * 0.012);
      ctx.beginPath();
      ctx.moveTo(x1, y1 - 1.3);
      ctx.quadraticCurveTo(mx, my - 1.3, x2, y2 - 1.3);
      ctx.stroke();
    }

    // Pitted mineral rock grain speckles.
    const grains = Math.round(clamp(rx * 0.42 * detail, 16, 64));
    for (let g = 0; g < grains; g++) {
      const gx = cx + (rng() - 0.5) * rx * 1.7;
      const gy = cy + (rng() - 0.5) * ry * 1.5;
      const gr = Math.max(0.7, rx * (0.008 + rng() * 0.015));
      ctx.fillStyle = rng() > 0.48 ? p.rockRim : p.rockCrevice;
      ctx.globalAlpha = 0.26 + rng() * 0.34;
      ctx.beginPath();
      ctx.ellipse(gx, gy, gr, gr * 0.65, rng() * Math.PI, 0, TAU);
      ctx.fill();
    }

    // Soft caustic rib resting on top of the rock.
    ctx.globalAlpha = 0.72;
    ctx.fillStyle = p.caustic;
    ctx.beginPath();
    ctx.ellipse(cx - rx * 0.16, cy - ry * 0.54, rx * 0.48, ry * 0.16, -0.18 + tilt, 0, TAU);
    ctx.fill();

    ctx.restore();

    // Crisp subtle top-ridge rim highlight outside clip for clean silhouette separation.
    ctx.save();
    ctx.strokeStyle = p.rockRim;
    ctx.lineWidth = Math.max(0.9, ry * 0.018);
    ctx.beginPath();
    for (let i = 13; i <= 21; i++) {
      const pt = pts[i % pts.length];
      if (!pt) continue;
      if (i === 13) ctx.moveTo(pt.x, pt.y);
      else ctx.lineTo(pt.x, pt.y);
    }
    ctx.stroke();
    ctx.restore();
  }

  private drawSeaFan(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    size: number,
    baseAngle: number,
    coral: CoralPalette,
    rng: Rng,
    hero: boolean,
  ): void {
    ctx.save();

    // Soft glowing backdrop halo behind the fan lacework.
    const haloX = x + Math.cos(baseAngle) * size * 0.56;
    const haloY = y + Math.sin(baseAngle) * size * 0.56;
    const halo = ctx.createRadialGradient(haloX, haloY, 0, haloX, haloY, size * 0.72);
    halo.addColorStop(0, coral.glow);
    halo.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = halo;
    ctx.fillRect(haloX - size, haloY - size, size * 2, size * 2);

    const ribs = hero ? 9 : 7;
    const fanSpread = hero ? 1.42 : 1.24;
    const rings = 5;
    const ringPts: Array<Array<{ x: number; y: number }>> = Array.from({ length: rings }, () => []);

    ctx.lineCap = 'round';
    const stemGrad = ctx.createLinearGradient(
      x,
      y,
      x + Math.cos(baseAngle) * size,
      y + Math.sin(baseAngle) * size,
    );
    stemGrad.addColorStop(0, coral.base);
    stemGrad.addColorStop(0.5, coral.mid);
    stemGrad.addColorStop(0.85, coral.bright);
    stemGrad.addColorStop(1, coral.tip);

    // Radiating curved fan ribs + secondary twigs.
    for (let i = 0; i < ribs; i++) {
      const f = i / (ribs - 1);
      const offset = (f - 0.5) * fanSpread;
      const arch = Math.cos(offset * 0.92);
      const ribLen = size * (0.64 + arch * 0.36) * (0.9 + rng() * 0.16);
      const angle = baseAngle + offset + (rng() - 0.5) * 0.08;
      const curve = (f - 0.5) * 0.24 + (rng() - 0.5) * 0.12;

      let px = x;
      let py = y;
      const segs = rings;
      for (let s = 1; s <= segs; s++) {
        const sf = s / segs;
        const a = angle + curve * sf;
        const nx = x + Math.cos(a) * ribLen * sf + Math.sin(sf * 4 + i) * size * 0.015;
        const ny = y + Math.sin(a) * ribLen * sf;

        // Shadow pass.
        ctx.strokeStyle = coral.shadow;
        ctx.lineWidth = Math.max(0.8, size * (0.026 * (1 - sf * 0.72)));
        ctx.beginPath();
        ctx.moveTo(px + 1.5, py + 1.5);
        ctx.lineTo(nx + 1.5, ny + 1.5);
        ctx.stroke();

        // Main luminous rib segment.
        ctx.strokeStyle = stemGrad;
        ctx.lineWidth = Math.max(0.75, size * (0.022 * (1 - sf * 0.72)));
        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.lineTo(nx, ny);
        ctx.stroke();

        ringPts[s - 1]?.push({ x: nx, y: ny });

        // Fine offshoot twigs along outer ribs.
        if (s >= 2) {
          for (const dir of [-1, 1] as const) {
            if (rng() < 0.72) {
              const twigAngle = a + dir * (0.38 + rng() * 0.34);
              const twigLen = size * (0.07 + rng() * 0.09) * (1.15 - sf * 0.45);
              const tx = nx + Math.cos(twigAngle) * twigLen;
              const ty = ny + Math.sin(twigAngle) * twigLen;
              ctx.strokeStyle = sf > 0.6 ? coral.bright : coral.mid;
              ctx.lineWidth = Math.max(0.65, size * 0.008 * (1 - sf * 0.35));
              ctx.beginPath();
              ctx.moveTo(nx, ny);
              ctx.lineTo(tx, ty);
              ctx.stroke();
            }
          }
        }

        px = nx;
        py = ny;
      }
    }

    // Delicate reticulated cross-filaments (the signature sea-fan sponge lattice).
    for (let r = 1; r < rings; r++) {
      const row = ringPts[r];
      if (!row) continue;
      ctx.strokeStyle = r >= rings - 2 ? coral.bright : coral.mid;
      ctx.globalAlpha = 0.56;
      ctx.lineWidth = Math.max(0.6, size * 0.0065);
      for (let i = 0; i < row.length - 1; i++) {
        const a = row[i];
        const b = row[i + 1];
        if (!a || !b) continue;
        const mx = (a.x + b.x) * 0.5 + (rng() - 0.5) * size * 0.02;
        const my = (a.y + b.y) * 0.5 + (rng() - 0.5) * size * 0.02;
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.quadraticCurveTo(mx, my, b.x, b.y);
        ctx.stroke();
      }
    }

    // Tiny luminous polyp nodes scattered across the outer fan tips.
    ctx.globalAlpha = 0.85;
    ctx.fillStyle = coral.tip;
    for (let r = 2; r < rings; r++) {
      const row = ringPts[r];
      if (!row) continue;
      for (const pt of row) {
        const dotR = Math.max(0.9, size * (0.008 + rng() * 0.006));
        ctx.beginPath();
        ctx.arc(pt.x + (rng() - 0.5) * 4, pt.y + (rng() - 0.5) * 4, dotR, 0, TAU);
        ctx.fill();
      }
    }

    ctx.restore();
  }

  private drawBranchingCoral(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    size: number,
    lean: number,
    coral: CoralPalette,
    rng: Rng,
    stems: number,
  ): void {
    ctx.save();

    // Subtle localized glow behind the coral colony.
    const gx = x + Math.sin(lean) * size * 0.35;
    const gy = y - size * 0.52;
    const glow = ctx.createRadialGradient(gx, gy, 0, gx, gy, size * 0.78);
    glow.addColorStop(0, coral.glow);
    glow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(gx - size, gy - size, size * 2, size * 2);

    // Encrusted coral holdfast base gripping the rock.
    ctx.fillStyle = coral.base;
    ctx.beginPath();
    ctx.ellipse(x, y, size * 0.16, size * 0.055, lean * 0.25, 0, TAU);
    ctx.fill();

    // Collect branch segments so we can paint shadows first, then lush bodies, then highlights & tips!
    type Segment = {
      x0: number;
      y0: number;
      cx: number;
      cy: number;
      x1: number;
      y1: number;
      w0: number;
      w1: number;
      depth: number;
      maxDepth: number;
      terminal: boolean;
    };
    const segments: Segment[] = [];
    const maxDepth = stems >= 5 ? 4 : 3;

    const grow = (
      sx: number,
      sy: number,
      angle: number,
      len: number,
      width: number,
      depth: number,
    ) => {
      const curve = (rng() - 0.5) * 0.36;
      const cx = sx + Math.cos(angle + curve) * len * 0.54;
      const cy = sy + Math.sin(angle + curve) * len * 0.54;
      const ex = sx + Math.cos(angle) * len;
      const ey = sy + Math.sin(angle) * len;
      const nextW = width * 0.72;
      const terminal = depth <= 1 || len < size * 0.11;

      segments.push({
        x0: sx,
        y0: sy,
        cx,
        cy,
        x1: ex,
        y1: ey,
        w0: width,
        w1: nextW,
        depth,
        maxDepth,
        terminal,
      });

      if (terminal) return;

      const forks = depth === maxDepth && rng() > 0.35 ? 3 : 2;
      for (let i = 0; i < forks; i++) {
        const spreadBase = forks === 3 ? (i - 1) * 0.44 : (i === 0 ? -1 : 1) * (0.32 + rng() * 0.24);
        const startF = i === forks - 1 ? 1.0 : 0.64 + rng() * 0.32;
        // Point along the quadratic curve at startF.
        const inv = 1 - startF;
        const bx = inv * inv * sx + 2 * inv * startF * cx + startF * startF * ex;
        const by = inv * inv * sy + 2 * inv * startF * cy + startF * startF * ey;
        const childAngle = angle + spreadBase + (rng() - 0.5) * 0.14;
        // Gently steer branches upward so corals reach naturally toward the light.
        const upwardAngle = lerp(childAngle, -Math.PI / 2 + lean * 0.45, 0.14);
        grow(
          bx,
          by,
          upwardAngle,
          len * (0.62 + rng() * 0.18),
          lerp(width, nextW, startF) * 0.86,
          depth - 1,
        );
      }
    };

    for (let s = 0; s < stems; s++) {
      const f = stems === 1 ? 0.5 : s / (stems - 1);
      const spread = (f - 0.5) * 1.18;
      const startX = x + (f - 0.5) * size * 0.22;
      const startY = y + Math.abs(f - 0.5) * size * 0.04;
      const stemLen = size * (0.36 + (1 - Math.abs(f - 0.5)) * 0.18) * (0.88 + rng() * 0.22);
      const baseWidth = size * (0.048 + (1 - Math.abs(f - 0.5)) * 0.022);
      grow(startX, startY, -Math.PI / 2 + lean + spread, stemLen, baseWidth, maxDepth);
    }

    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    // Pass 1: Dark depth shadow offset underneath branches.
    ctx.strokeStyle = coral.shadow;
    for (const seg of segments) {
      ctx.lineWidth = (seg.w0 + seg.w1) * 0.56;
      ctx.beginPath();
      ctx.moveTo(seg.x0 + 2, seg.y0 + 2.5);
      ctx.quadraticCurveTo(seg.cx + 2, seg.cy + 2.5, seg.x1 + 2, seg.y1 + 2.5);
      ctx.stroke();
    }

    // Pass 2: Rich saturated coral branch volume.
    const bodyGrad = ctx.createLinearGradient(x, y + size * 0.05, x, y - size * 1.05);
    bodyGrad.addColorStop(0, coral.base);
    bodyGrad.addColorStop(0.38, coral.mid);
    bodyGrad.addColorStop(0.82, coral.bright);
    bodyGrad.addColorStop(1, coral.tip);
    ctx.strokeStyle = bodyGrad;

    for (const seg of segments) {
      ctx.lineWidth = (seg.w0 + seg.w1) * 0.52;
      ctx.beginPath();
      ctx.moveTo(seg.x0, seg.y0);
      ctx.quadraticCurveTo(seg.cx, seg.cy, seg.x1, seg.y1);
      ctx.stroke();
    }

    // Pass 3: Sunlit / luminous inner ridge highlight + bulbous glowing polyp tips.
    ctx.strokeStyle = coral.tip;
    ctx.globalAlpha = 0.42;
    for (const seg of segments) {
      ctx.lineWidth = Math.max(0.8, seg.w1 * 0.34);
      ctx.beginPath();
      ctx.moveTo(seg.x0 - seg.w0 * 0.16, seg.y0 - seg.w0 * 0.12);
      ctx.quadraticCurveTo(seg.cx - seg.w0 * 0.14, seg.cy - seg.w0 * 0.12, seg.x1 - seg.w1 * 0.12, seg.y1 - seg.w1 * 0.1);
      ctx.stroke();
    }

    ctx.globalAlpha = 0.94;
    for (const seg of segments) {
      if (seg.terminal) {
        const tipR = Math.max(1.3, seg.w1 * 0.62);
        ctx.fillStyle = coral.tip;
        ctx.beginPath();
        ctx.arc(seg.x1, seg.y1, tipR, 0, TAU);
        ctx.fill();
      } else if (rng() < 0.65) {
        // Tiny surface corallite polyp highlight along upper limbs.
        ctx.fillStyle = coral.tip;
        ctx.beginPath();
        ctx.arc(seg.cx + (rng() - 0.5) * seg.w0 * 0.4, seg.cy, Math.max(0.8, seg.w1 * 0.24), 0, TAU);
        ctx.fill();
      }
    }

    ctx.restore();
  }

  private drawTubeSponges(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    size: number,
    coral: CoralPalette,
    rng: Rng,
    count: number,
  ): void {
    ctx.save();

    // Soft ambient sponge glow.
    const glow = ctx.createRadialGradient(x, y - size * 0.5, 0, x, y - size * 0.5, size * 0.85);
    glow.addColorStop(0, coral.glow);
    glow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(x - size, y - size * 1.4, size * 2, size * 1.6);

    // Draw taller rear tubes first, shorter foreground tubes last.
    const tubes: Array<{
      dx: number;
      height: number;
      radius: number;
      tilt: number;
      bend: number;
    }> = [];

    for (let i = 0; i < count; i++) {
      const f = count === 1 ? 0.5 : i / (count - 1);
      const centerWeight = 1 - Math.abs(f - 0.5) * 1.1;
      tubes.push({
        dx: (f - 0.5) * size * 0.72,
        height: size * (0.48 + centerWeight * 0.52) * (0.85 + rng() * 0.24),
        radius: size * (0.085 + rng() * 0.045),
        tilt: (f - 0.5) * 0.46 + (rng() - 0.5) * 0.14,
        bend: (f - 0.5) * size * 0.14,
      });
    }
    tubes.sort((a, b) => b.height - a.height);

    for (const tube of tubes) {
      const bx = x + tube.dx;
      const by = y + Math.abs(tube.dx) * 0.12;
      const tx = bx + Math.sin(tube.tilt) * tube.height;
      const ty = by - Math.cos(tube.tilt) * tube.height;
      const mx = (bx + tx) * 0.5 + tube.bend;
      const my = (by + ty) * 0.5;
      const baseR = tube.radius * 0.74;
      const topR = tube.radius * 1.06;

      // Shadowed outer silhouette.
      ctx.beginPath();
      ctx.moveTo(bx - baseR, by);
      ctx.quadraticCurveTo(mx - tube.radius * 1.14, my, tx - topR, ty);
      ctx.lineTo(tx + topR, ty);
      ctx.quadraticCurveTo(mx + tube.radius * 1.14, my, bx + baseR, by);
      ctx.closePath();

      const tubeGrad = ctx.createLinearGradient(tx - topR, ty, tx + topR, by);
      tubeGrad.addColorStop(0, coral.bright);
      tubeGrad.addColorStop(0.45, coral.mid);
      tubeGrad.addColorStop(1, coral.base);
      ctx.fillStyle = tubeGrad;
      ctx.fill();

      // Subtle fluted vertical ridges & sponge pores.
      ctx.save();
      ctx.clip();
      ctx.strokeStyle = coral.tip;
      ctx.globalAlpha = 0.28;
      ctx.lineWidth = Math.max(0.8, tube.radius * 0.14);
      for (let r = -1; r <= 1; r++) {
        ctx.beginPath();
        ctx.moveTo(bx + baseR * r * 0.5, by);
        ctx.quadraticCurveTo(mx + tube.radius * r * 0.55, my, tx + topR * r * 0.48, ty);
        ctx.stroke();
      }
      ctx.fillStyle = coral.shadow;
      ctx.globalAlpha = 0.30;
      for (let d = 0; d < 7; d++) {
        const df = 0.18 + rng() * 0.68;
        const px = lerp(bx, tx, df) + (rng() - 0.5) * tube.radius * 1.2;
        const py = lerp(by, ty, df);
        ctx.beginPath();
        ctx.arc(px, py, Math.max(0.7, tube.radius * 0.11), 0, TAU);
        ctx.fill();
      }
      ctx.restore();

      // Luminous rim & deep shadowed inner osculum (tube opening).
      ctx.fillStyle = coral.tip;
      ctx.beginPath();
      ctx.ellipse(tx, ty, topR, topR * 0.36, tube.tilt * 0.45, 0, TAU);
      ctx.fill();

      ctx.fillStyle = coral.shadow;
      ctx.beginPath();
      ctx.ellipse(tx, ty + topR * 0.04, topR * 0.68, topR * 0.22, tube.tilt * 0.45, 0, TAU);
      ctx.fill();
    }

    ctx.restore();
  }

  private drawCupSponges(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    size: number,
    coral: CoralPalette,
    rng: Rng,
  ): void {
    // Ruffled fan/cup sponge rosette nestled on rock ledges.
    ctx.save();
    const lobes = 3;
    for (let i = 0; i < lobes; i++) {
      const f = i - 1;
      const lx = x + f * size * 0.36;
      const ly = y + Math.abs(f) * size * 0.12;
      const w = size * (0.48 - Math.abs(f) * 0.08);
      const h = size * (0.58 - Math.abs(f) * 0.12);
      const lean = f * 0.34 + (rng() - 0.5) * 0.12;

      ctx.save();
      ctx.translate(lx, ly);
      ctx.rotate(lean);

      ctx.beginPath();
      ctx.moveTo(-w * 0.26, 0);
      ctx.bezierCurveTo(-w * 0.95, -h * 0.35, -w * 0.85, -h * 0.96, -w * 0.22, -h);
      ctx.quadraticCurveTo(0, -h * 0.84, w * 0.22, -h * 1.02);
      ctx.bezierCurveTo(w * 0.88, -h * 0.94, w * 0.95, -h * 0.34, w * 0.26, 0);
      ctx.closePath();

      const grad = ctx.createLinearGradient(0, -h, 0, 0);
      grad.addColorStop(0, coral.bright);
      grad.addColorStop(0.55, coral.mid);
      grad.addColorStop(1, coral.base);
      ctx.fillStyle = grad;
      ctx.fill();

      // Translucent glowing top ruffle rim.
      ctx.strokeStyle = coral.tip;
      ctx.lineWidth = Math.max(1.0, size * 0.032);
      ctx.beginPath();
      ctx.moveTo(-w * 0.72, -h * 0.76);
      ctx.quadraticCurveTo(-w * 0.3, -h * 1.04, 0, -h * 0.88);
      ctx.quadraticCurveTo(w * 0.34, -h * 1.05, w * 0.72, -h * 0.74);
      ctx.stroke();

      // Delicate radial pleats.
      ctx.strokeStyle = coral.shadow;
      ctx.globalAlpha = 0.28;
      ctx.lineWidth = Math.max(0.7, size * 0.015);
      for (let pIdx = -2; pIdx <= 2; pIdx++) {
        ctx.beginPath();
        ctx.moveTo(pIdx * w * 0.08, -h * 0.08);
        ctx.quadraticCurveTo(pIdx * w * 0.22, -h * 0.5, pIdx * w * 0.28, -h * 0.85);
        ctx.stroke();
      }

      ctx.restore();
    }
    ctx.restore();
  }

  private registerGlow(
    x: number,
    y: number,
    radius: number,
    spriteIndex: number,
    strength: number,
  ): void {
    const idx = this.glows.length;
    this.glows.push({
      x,
      y,
      radius,
      spriteIndex,
      phase: idx * 1.37,
      speed: 0.55 + (idx % 3) * 0.16,
      strength,
    });
  }

  private buildKelpDescriptors(w: number, h: number): void {
    const aspect = w / Math.max(1, h);
    const narrow = clamp((1.12 - aspect) / 0.62, 0, 1);
    const unit = Math.min(h * 0.96, w * (1.28 + narrow * 0.16));
    const rng = createRng(0x27d4eb2f);
    const blades: KelpBlade[] = [];

    // Left kelp grove (6 broad blades anchored along far-left and mid-left rock pockets).
    const leftSpecs: ReadonlyArray<{ x: number; len: number; width: number; lean: number; tier: 0 | 1 | 2; bladders?: boolean }> = [
      { x: 0.015, len: 0.62, width: 0.068, lean: 0.14, tier: 0 },
      { x: 0.055, len: 0.55, width: 0.072, lean: 0.20, tier: 1, bladders: true },
      { x: 0.105, len: 0.48, width: 0.064, lean: 0.26, tier: 2 },
      { x: 0.155, len: 0.37, width: 0.054, lean: 0.32, tier: 1 },
      { x: 0.205, len: 0.29, width: 0.044, lean: 0.38, tier: 0 },
      { x: -0.01, len: 0.44, width: 0.078, lean: 0.18, tier: 2 },
    ];

    // Right kelp grove (6 broad blades anchored along far-right and mid-right rock pockets).
    const rightSpecs: ReadonlyArray<{ x: number; len: number; width: number; lean: number; tier: 0 | 1 | 2; bladders?: boolean }> = [
      { x: 0.985, len: 0.64, width: 0.070, lean: -0.14, tier: 0 },
      { x: 0.940, len: 0.54, width: 0.074, lean: -0.21, tier: 1, bladders: true },
      { x: 0.890, len: 0.46, width: 0.062, lean: -0.27, tier: 2 },
      { x: 0.840, len: 0.36, width: 0.052, lean: -0.33, tier: 1 },
      { x: 0.790, len: 0.28, width: 0.044, lean: -0.38, tier: 0 },
      { x: 1.01, len: 0.43, width: 0.078, lean: -0.18, tier: 2 },
    ];

    const addGroup = (specs: typeof leftSpecs, side: -1 | 1) => {
      for (const spec of specs) {
        const clampedX = clamp(spec.x, 0, 1);
        const anchorY = Math.min(h + 10, this.floorY(clampedX, h, narrow) + unit * (0.11 + spec.tier * 0.03));
        const lenScale = h * (spec.len * (0.94 - narrow * 0.14));
        blades.push({
          x: spec.x * w,
          y: anchorY,
          length: lenScale,
          maxWidth: Math.max(12, unit * spec.width),
          lean: spec.lean * (1 - narrow * 0.18),
          amp: Math.max(8, unit * (0.042 + rng() * 0.026)),
          speed: 0.48 + rng() * 0.30,
          phase: rng() * TAU,
          waveFreq: 2.3 + rng() * 0.9,
          ruffleFreq: 13 + rng() * 6,
          tier: spec.tier,
          hasBladders: Boolean(spec.bladders),
          side,
        });
      }
    };

    addGroup(leftSpecs, -1);
    addGroup(rightSpecs, 1);
    blades.sort((a, b) => a.tier - b.tier);
    this.kelp = blades;
  }

  private buildFleckDescriptors(w: number, h: number): void {
    const rng = createRng(0x9e3779b9);
    const count = w < 520 ? 32 : 44;
    const flecks: Fleck[] = [];

    for (let i = 0; i < count; i++) {
      // Weight flecks around the bottom-left & bottom-right coral reefs,
      // with a sparse delicate dusting drifting higher along the margins.
      const band = i % 5;
      let baseX: number;
      let baseY: number;
      let driftRangeY: number;

      if (band === 0 || band === 1) {
        // Left coral reef & kelp zone.
        baseX = 0.03 + rng() * 0.33;
        baseY = 0.46 + rng() * 0.46;
        driftRangeY = 0.24 + rng() * 0.16;
      } else if (band === 2 || band === 3) {
        // Right coral reef & kelp zone.
        baseX = 0.64 + rng() * 0.33;
        baseY = 0.46 + rng() * 0.46;
        driftRangeY = 0.24 + rng() * 0.16;
      } else {
        // Gentle low seafloor & subtle upper-edge motes (keeping center uncluttered).
        const nearFloor = rng() < 0.72;
        baseX = nearFloor ? 0.24 + rng() * 0.52 : (rng() < 0.5 ? 0.05 + rng() * 0.20 : 0.75 + rng() * 0.20);
        baseY = nearFloor ? 0.74 + rng() * 0.20 : 0.20 + rng() * 0.34;
        driftRangeY = 0.14 + rng() * 0.12;
      }

      flecks.push({
        baseX,
        baseY,
        driftRangeY,
        swayAmp: (0.008 + rng() * 0.016) * Math.min(w, h),
        swayFreq: 0.45 + rng() * 0.55,
        riseSpeed: 0.014 + rng() * 0.022,
        twinkleFreq: 0.85 + rng() * 1.45,
        phase: rng() * TAU,
        size: 5.5 + rng() * 11.5,
        alpha: 0.34 + rng() * 0.56,
        spriteIndex: Math.floor(rng() * 4),
      });
    }

    this.flecks = flecks;
  }

  private drawCoralGlows(ctx: CanvasRenderingContext2D, time: number): void {
    const baseAlpha = this.palette.glowAlpha;
    if (baseAlpha <= 0 || this.glows.length === 0) return;

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const g of this.glows) {
      const sprite = this.sprites[g.spriteIndex];
      if (!sprite) continue;
      const pulse = 0.84 + 0.16 * Math.sin(time * g.speed + g.phase);
      const r = g.radius * (0.96 + 0.04 * pulse);
      ctx.globalAlpha = baseAlpha * g.strength * pulse;
      ctx.drawImage(sprite, g.x - r, g.y - r, r * 2, r * 2);
    }
    ctx.restore();
  }

  private drawKelpLayer(ctx: CanvasRenderingContext2D, time: number): void {
    const p = this.palette;
    const segs = 10;
    const spineX = this.spineX;
    const spineY = this.spineY;
    const leftX = this.leftX;
    const leftY = this.leftY;
    const rightX = this.rightX;
    const rightY = this.rightY;

    ctx.save();
    ctx.lineCap = 'round';

    for (const blade of this.kelp) {
      const colors = blade.tier === 0 ? p.kelpBack : blade.tier === 1 ? p.kelpMid : p.kelpFront;

      // Compute undulating spine from anchored base to swaying tip.
      for (let i = 0; i <= segs; i++) {
        const s = i / segs;
        const primarySway =
          Math.sin(time * blade.speed + blade.phase - s * blade.waveFreq) *
          Math.pow(s, 1.55) *
          blade.amp;
        const secondarySway =
          Math.sin(time * blade.speed * 0.57 + blade.phase * 1.6 - s * 1.4) *
          s *
          s *
          blade.amp *
          0.34;
        const arch = Math.sin(s * Math.PI * 0.72) * blade.lean * blade.length * 0.42;
        spineX[i] = blade.x + arch + primarySway + secondarySway;
        spineY[i] = blade.y - s * blade.length;
      }

      // Compute ruffled broad ribbon edges perpendicular to spine tangent.
      for (let i = 0; i <= segs; i++) {
        const s = i / segs;
        const prev = i > 0 ? i - 1 : 0;
        const next = i < segs ? i + 1 : segs;
        const dx = (spineX[next] ?? 0) - (spineX[prev] ?? 0);
        const dy = (spineY[next] ?? 0) - (spineY[prev] ?? 0);
        const dist = Math.hypot(dx, dy) || 1;
        const nx = -dy / dist;
        const ny = dx / dist;

        // Broad leaf silhouette tapering gracefully at root & tip with soft ruffled margins.
        const envelope = Math.sin(Math.pow(s, 0.82) * Math.PI);
        const ruffle = 0.84 + 0.16 * Math.sin(s * blade.ruffleFreq + blade.phase);
        const halfW = blade.maxWidth * 0.5 * Math.max(0.04, envelope * ruffle);
        const sx = spineX[i] ?? blade.x;
        const sy = spineY[i] ?? blade.y;

        leftX[i] = sx + nx * halfW;
        leftY[i] = sy + ny * halfW;
        rightX[i] = sx - nx * halfW;
        rightY[i] = sy - ny * halfW;
      }

      // Trace closed smooth kelp ribbon.
      ctx.beginPath();
      ctx.moveTo(leftX[0] ?? blade.x, leftY[0] ?? blade.y);
      for (let i = 1; i <= segs; i++) {
        const px = leftX[i - 1] ?? blade.x;
        const py = leftY[i - 1] ?? blade.y;
        const cx = leftX[i] ?? blade.x;
        const cy = leftY[i] ?? blade.y;
        ctx.quadraticCurveTo(px, py, (px + cx) * 0.5, (py + cy) * 0.5);
      }
      ctx.lineTo(spineX[segs] ?? blade.x, spineY[segs] ?? blade.y);
      for (let i = segs; i >= 1; i--) {
        const px = rightX[i] ?? blade.x;
        const py = rightY[i] ?? blade.y;
        const cx = rightX[i - 1] ?? blade.x;
        const cy = rightY[i - 1] ?? blade.y;
        ctx.quadraticCurveTo(px, py, (px + cx) * 0.5, (py + cy) * 0.5);
      }
      ctx.closePath();

      const grad = ctx.createLinearGradient(
        spineX[segs] ?? blade.x,
        spineY[segs] ?? blade.y - blade.length,
        blade.x,
        blade.y,
      );
      grad.addColorStop(0, colors[0]);
      grad.addColorStop(0.5, colors[1]);
      grad.addColorStop(1, colors[2]);
      ctx.globalAlpha = blade.tier === 0 ? 0.78 : blade.tier === 1 ? 0.88 : 0.94;
      ctx.fillStyle = grad;
      ctx.fill();

      // Translucent central botanical midrib vein.
      ctx.strokeStyle = colors[3];
      ctx.lineWidth = Math.max(0.9, blade.maxWidth * 0.042);
      ctx.beginPath();
      ctx.moveTo(spineX[0] ?? blade.x, spineY[0] ?? blade.y);
      for (let i = 1; i <= segs; i++) {
        ctx.lineTo(spineX[i] ?? blade.x, spineY[i] ?? blade.y);
      }
      ctx.stroke();

      // Subtle translucent rim catchlight on the inward-facing blade edge.
      ctx.lineWidth = Math.max(0.7, blade.maxWidth * 0.025);
      ctx.globalAlpha = 0.28;
      const edgeX = blade.side === -1 ? rightX : leftX;
      const edgeY = blade.side === -1 ? rightY : leftY;
      ctx.beginPath();
      ctx.moveTo(edgeX[2] ?? blade.x, edgeY[2] ?? blade.y);
      for (let i = 3; i < segs; i++) {
        ctx.lineTo(edgeX[i] ?? blade.x, edgeY[i] ?? blade.y);
      }
      ctx.stroke();

      // Occasional tiny kelp gas floats (pneumatocysts) along select stems.
      if (blade.hasBladders) {
        ctx.globalAlpha = 0.74;
        ctx.fillStyle = p.bladder;
        for (let b = 3; b <= 7; b += 2) {
          const bx = (spineX[b] ?? blade.x) - blade.side * blade.maxWidth * 0.24;
          const by = spineY[b] ?? blade.y;
          const r = Math.max(2.2, blade.maxWidth * 0.095);
          ctx.beginPath();
          ctx.ellipse(bx, by, r * 0.72, r, blade.side * 0.25, 0, TAU);
          ctx.fill();
        }
      }
    }

    ctx.restore();
  }

  private drawFlecks(ctx: CanvasRenderingContext2D, time: number): void {
    const w = this.width;
    const h = this.height;
    const boost = this.palette.fleckAlpha;
    if (this.sprites.length === 0) return;

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    for (const fleck of this.flecks) {
      const sprite = this.sprites[fleck.spriteIndex];
      if (!sprite) continue;

      const cycle = fraction(fleck.phase / TAU + time * fleck.riseSpeed);
      const fadeEnvelope = Math.sin(cycle * Math.PI);
      const twinkle = 0.52 + 0.48 * Math.sin(time * fleck.twinkleFreq + fleck.phase);
      const alpha = fleck.alpha * boost * fadeEnvelope * twinkle;
      if (alpha <= 0.02) continue;

      const x =
        fleck.baseX * w +
        Math.sin(time * fleck.swayFreq + fleck.phase) * fleck.swayAmp +
        Math.cos(time * fleck.swayFreq * 0.53 + fleck.phase) * fleck.swayAmp * 0.42;
      const y = (fleck.baseY - cycle * fleck.driftRangeY) * h;

      const drawSize = fleck.size * (0.82 + 0.28 * twinkle);
      const half = drawSize * 0.5;
      ctx.globalAlpha = Math.min(1, alpha);
      ctx.drawImage(sprite, x - half, y - half, drawSize, drawSize);
    }

    ctx.restore();
  }
}
