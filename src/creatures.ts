const TAU = Math.PI * 2;
const fraction = (value: number) => value - Math.floor(value);
const clamp = (min: number, max: number, value: number) => Math.max(min, Math.min(max, value));

type SchoolFish = {
  x: number;
  y: number;
  scale: number;
  phase: number;
  tone: number;
};

type School = {
  fish: SchoolFish[];
  lane: number;
  phase: number;
  pace: number;
  direction: number;
  reach: number;
  spread: number;
  scale: number;
  alpha: number;
  tail: string;
  colors: readonly [string, string, string];
};

type Jelly = {
  x: number;
  y: number;
  scale: number;
  phase: number;
  rgb: string;
};

function makeSchool(count: number, seed: number): SchoolFish[] {
  return Array.from({ length: count }, (_, index) => {
    const angle = index * 2.399963229728653 + seed * TAU;
    const radius = Math.sqrt(fraction((index + 1) * 0.61803398875 + seed));
    return {
      x: Math.cos(angle) * radius,
      y: Math.sin(angle) * radius * 0.76,
      scale: 0.8 + fraction((index + 1) * 0.41421356237 + seed) * 0.36,
      phase: fraction((index + 1) * 0.73205080757 + seed) * TAU,
      tone: index % 3,
    };
  });
}

// The far school is numerous and quiet; the nearer one is smaller and silver.
const schools: School[] = [
  {
    fish: makeSchool(24, 0.13),
    lane: 0.3,
    phase: 0.27,
    pace: 0.01,
    direction: 1,
    reach: 150,
    spread: 0.17,
    scale: 0.78,
    alpha: 0.19,
    tail: '#78b5ba',
    colors: ['#a7d2d1', '#b8dcd7', '#8fc4c8'],
  },
  {
    fish: makeSchool(18, 0.57),
    lane: 0.56,
    phase: 0.36,
    pace: 0.0125,
    direction: -1,
    reach: 125,
    spread: 0.14,
    scale: 0.96,
    alpha: 0.28,
    tail: '#8abdc0',
    colors: ['#d2ded6', '#b8d5d1', '#c4d9d4'],
  },
];

const jellies: Jelly[] = [
  { x: 0.16, y: 0.53, scale: 1.02, phase: 0.4, rgb: '139, 225, 215' },
  { x: 0.64, y: 0.22, scale: 1.22, phase: 2.7, rgb: '198, 164, 244' },
];

function drawJelly(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  time: number,
  night: boolean,
  jelly: Jelly,
): void {
  const { phase, rgb } = jelly;
  const radius = clamp(14, 30, Math.min(width, height) * 0.067) * jelly.scale;
  const x = width * jelly.x + Math.sin(time * 0.11 + phase) * width * 0.025;
  const y = height * jelly.y + Math.sin(time * 0.16 + phase * 1.7) * height * 0.022;
  const pulse = Math.sin(time * 1.35 + phase);

  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(Math.sin(time * 0.19 + phase) * 0.045);

  // A broad, low-alpha halo reads as light in water rather than a neon outline.
  const halo = ctx.createRadialGradient(0, -radius * 0.25, 0, 0, -radius * 0.25, radius * 1.9);
  halo.addColorStop(0, `rgba(${rgb}, ${night ? 0.13 : 0.075})`);
  halo.addColorStop(0.48, `rgba(${rgb}, ${night ? 0.055 : 0.03})`);
  halo.addColorStop(1, `rgba(${rgb}, 0)`);
  ctx.globalAlpha = night ? 0.9 : 0.7;
  ctx.fillStyle = halo;
  ctx.fillRect(-radius * 1.9, -radius * 2.15, radius * 3.8, radius * 3.8);

  // Two cubic spans per tentacle keep the motion fluid without a per-pixel trail.
  for (let index = 0; index < 6; index++) {
    const anchor = index / 2.5 - 1;
    const rootX = anchor * radius * 0.61;
    const rootY = radius * (0.025 + Math.abs(anchor) * 0.045);
    const length = radius * (1.55 + fraction((index + 1) * 0.618 + phase) * 0.38);
    const wave = time * (0.82 + (index % 2) * 0.11) + phase + index * 0.73;
    const pointX = (along: number) => rootX
      + Math.sin(wave - along * 4.2) * radius * 0.17 * along
      + Math.sin(wave * 0.57 + along * 7) * radius * 0.045 * along
      + anchor * radius * 0.12 * along;

    ctx.beginPath();
    ctx.moveTo(rootX, rootY);
    for (let segment = 0; segment < 2; segment++) {
      const start = segment * 0.5;
      const a = start + 1 / 6;
      const b = start + 1 / 3;
      const end = start + 0.5;
      ctx.bezierCurveTo(
        pointX(a), rootY + length * a,
        pointX(b), rootY + length * b,
        pointX(end), rootY + length * end,
      );
    }
    ctx.globalAlpha = (night ? 0.72 : 0.53) * (0.82 + (index % 3) * 0.07);
    ctx.strokeStyle = `rgba(${rgb}, ${index === 2 || index === 3 ? 0.42 : 0.34})`;
    ctx.lineWidth = Math.max(0.45, radius * (index === 2 || index === 3 ? 0.047 : 0.025));
    ctx.stroke();
  }

  ctx.save();
  ctx.translate(0, pulse * radius * 0.035);
  ctx.scale(1 + pulse * 0.05, 1 - pulse * 0.065);

  const bell = ctx.createRadialGradient(
    0, -radius * 0.48, radius * 0.04,
    0, -radius * 0.3, radius * 1.2,
  );
  bell.addColorStop(0, `rgba(${rgb}, ${night ? 0.34 : 0.24})`);
  bell.addColorStop(0.55, `rgba(${rgb}, ${night ? 0.15 : 0.1})`);
  bell.addColorStop(1, `rgba(${rgb}, ${night ? 0.05 : 0.028})`);

  ctx.beginPath();
  ctx.moveTo(-radius, 0);
  ctx.bezierCurveTo(-radius * 0.97, -radius * 0.72, -radius * 0.55, -radius * 1.08, 0, -radius * 1.1);
  ctx.bezierCurveTo(radius * 0.55, -radius * 1.08, radius * 0.97, -radius * 0.72, radius, 0);
  ctx.bezierCurveTo(radius * 0.78, radius * 0.22, radius * 0.52, radius * 0.2, radius * 0.32, radius * 0.045);
  ctx.bezierCurveTo(radius * 0.13, radius * 0.22, -radius * 0.13, radius * 0.22, -radius * 0.32, radius * 0.045);
  ctx.bezierCurveTo(-radius * 0.52, radius * 0.2, -radius * 0.78, radius * 0.22, -radius, 0);
  ctx.closePath();
  ctx.globalAlpha = night ? 0.95 : 0.78;
  ctx.fillStyle = bell;
  ctx.fill();
  ctx.globalAlpha = night ? 0.62 : 0.43;
  ctx.strokeStyle = `rgba(${rgb}, 0.58)`;
  ctx.lineWidth = Math.max(0.55, radius * 0.025);
  ctx.stroke();

  // Fine internal crescents give the transparent bell depth at mobile sizes.
  ctx.globalAlpha = night ? 0.34 : 0.22;
  ctx.strokeStyle = `rgba(${rgb}, 0.7)`;
  ctx.lineWidth = Math.max(0.45, radius * 0.019);
  ctx.beginPath();
  ctx.moveTo(-radius * 0.62, -radius * 0.1);
  ctx.bezierCurveTo(-radius * 0.45, -radius * 0.67, radius * 0.35, -radius * 0.8, radius * 0.63, -radius * 0.12);
  ctx.stroke();
  for (let index = -1; index <= 1; index++) {
    ctx.beginPath();
    ctx.moveTo(index * radius * 0.15, -radius * 0.82);
    ctx.quadraticCurveTo(index * radius * 0.28, -radius * 0.4, index * radius * 0.4, -radius * 0.035);
    ctx.stroke();
  }
  ctx.restore();
  ctx.restore();
}

function drawSchool(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  time: number,
  night: boolean,
  school: School,
): void {
  const baseSize = clamp(4.8, 8.2, Math.min(width, height) * 0.019);
  const spreadX = Math.min(width * school.spread, school.reach);
  const spreadY = Math.min(height * 0.09, 42);
  const margin = spreadX + baseSize * school.scale * 3.2 + 5;
  const travel = width + margin * 2;
  const progress = fraction(school.phase + time * school.pace);
  const centerX = school.direction === 1
    ? -margin + progress * travel
    : width + margin - progress * travel;
  const centerY = height * school.lane
    + Math.sin(time * 0.17 + school.phase * TAU) * height * 0.018;
  const opacity = school.alpha * (night ? 1.16 : 1);

  for (const fish of school.fish) {
    const size = baseSize * school.scale * fish.scale;
    const x = centerX + fish.x * spreadX + Math.sin(time * 0.45 + fish.phase) * size * 0.22;
    const y = centerY + fish.y * spreadY + Math.sin(time * 0.65 + fish.phase) * size * 0.32;
    const heading = Math.sin(time * 0.7 + fish.phase) * 0.055
      + Math.cos(time * 0.23 + school.phase * TAU) * 0.025;
    const flutter = Math.sin(time * 5.1 + fish.phase) * size * 0.18;

    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(heading * school.direction);
    ctx.scale(school.direction, 1);

    ctx.globalAlpha = opacity * 0.62;
    ctx.fillStyle = school.tail;
    ctx.beginPath();
    ctx.moveTo(-size * 0.65, 0);
    ctx.quadraticCurveTo(-size * 1.04, flutter * 0.25, -size * 1.5, -size * 0.53 + flutter);
    ctx.quadraticCurveTo(-size * 1.34, flutter, -size * 1.5, size * 0.53 + flutter);
    ctx.quadraticCurveTo(-size * 1.04, flutter * 0.25, -size * 0.65, 0);
    ctx.fill();

    ctx.globalAlpha = opacity * (0.82 + (fish.scale - 0.8) * 0.35);
    ctx.fillStyle = school.colors[fish.tone]!;
    ctx.beginPath();
    ctx.ellipse(0, 0, size, size * 0.29, 0, 0, TAU);
    ctx.fill();

    ctx.globalAlpha = opacity * 0.34;
    ctx.strokeStyle = '#effff7';
    ctx.lineWidth = 0.45;
    ctx.beginPath();
    ctx.moveTo(-size * 0.2, -size * 0.16);
    ctx.quadraticCurveTo(size * 0.34, -size * 0.31, size * 0.77, -size * 0.035);
    ctx.stroke();
    ctx.restore();
  }
}

export function drawWildlife(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  time: number,
  night: boolean,
): void {
  ctx.save();
  if (width <= 0 || height <= 0) {
    ctx.restore();
    return;
  }

  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const jelly of jellies) drawJelly(ctx, width, height, time, night, jelly);
  for (const school of schools) drawSchool(ctx, width, height, time, night, school);
  ctx.restore();
}
