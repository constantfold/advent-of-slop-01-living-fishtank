const WIDTH = 1280;
const HEIGHT = 720;
const TAU = Math.PI * 2;

type Rng = () => number;
type Point = readonly [number, number];
type Chimney = {
  x: number;
  base: number;
  height: number;
  width: number;
  seed: number;
  depth: 'far' | 'mid' | 'near';
  glow: 'cyan' | 'violet';
};

function createRng(seed: number): Rng {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let value = Math.imul(state ^ (state >>> 15), 1 | state);
    value = (value + Math.imul(value ^ (value >>> 7), 61 | value)) ^ value;
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

function polygon(ctx: CanvasRenderingContext2D, points: readonly Point[]): void {
  ctx.beginPath();
  points.forEach(([x, y], index) => {
    if (index === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  });
  ctx.closePath();
}

function glow(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  inner: string,
  outer = 'rgba(0,0,0,0)',
): void {
  const gradient = ctx.createRadialGradient(x, y, 0, x, y, radius);
  gradient.addColorStop(0, inner);
  gradient.addColorStop(0.24, inner);
  gradient.addColorStop(1, outer);
  ctx.fillStyle = gradient;
  ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
}

function drawAtmosphere(ctx: CanvasRenderingContext2D): void {
  const water = ctx.createLinearGradient(0, 0, 0, HEIGHT);
  water.addColorStop(0, '#08091d');
  water.addColorStop(0.38, '#11102e');
  water.addColorStop(0.72, '#0b0b25');
  water.addColorStop(1, '#030510');
  ctx.fillStyle = water;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  glow(ctx, 198, 340, 510, 'rgba(75,36,128,0.20)');
  glow(ctx, 1080, 386, 460, 'rgba(22,93,130,0.14)');
  glow(ctx, 664, 580, 430, 'rgba(70,44,139,0.11)');
  ctx.restore();

  // Suspended layers recede horizontally instead of suggesting a sunlit surface.
  const rng = createRng(0xa81b55);
  for (let band = 0; band < 7; band++) {
    const y = 105 + band * 68 + rng() * 24;
    const drift = (rng() - 0.5) * 90;
    ctx.fillStyle = band % 2 === 0 ? 'rgba(92,66,143,0.026)' : 'rgba(44,113,142,0.022)';
    ctx.beginPath();
    ctx.moveTo(-80, y);
    ctx.bezierCurveTo(270, y - 32 + drift, 770, y + 38, 1360, y - 18);
    ctx.lineTo(1360, y + 31);
    ctx.bezierCurveTo(780, y + 66, 250, y + 14 + drift, -80, y + 43);
    ctx.closePath();
    ctx.fill();
  }
}

function drawDistantTerraces(ctx: CanvasRenderingContext2D): void {
  polygon(ctx, [
    [-30, 290], [54, 266], [106, 281], [106, 325], [169, 325], [169, 365],
    [235, 365], [235, 403], [298, 403], [298, 456], [370, 456], [370, 492],
    [442, 492], [493, 534], [580, 548], [666, 535], [737, 548], [803, 510],
    [874, 510], [874, 470], [937, 470], [937, 412], [1004, 412], [1004, 354],
    [1070, 354], [1070, 302], [1146, 302], [1146, 253], [1310, 229],
    [1310, 740], [-30, 740],
  ]);
  const ridge = ctx.createLinearGradient(0, 250, 0, 700);
  ridge.addColorStop(0, '#1a1838');
  ridge.addColorStop(0.5, '#11132e');
  ridge.addColorStop(1, '#090b20');
  ctx.fillStyle = ridge;
  ctx.fill();

  ctx.strokeStyle = 'rgba(105,78,151,0.17)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, 291);
  ctx.lineTo(54, 268);
  ctx.lineTo(106, 283);
  ctx.lineTo(106, 326);
  ctx.lineTo(169, 326);
  ctx.lineTo(169, 366);
  ctx.lineTo(235, 366);
  ctx.lineTo(235, 404);
  ctx.lineTo(298, 404);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(937, 413);
  ctx.lineTo(1004, 413);
  ctx.lineTo(1004, 355);
  ctx.lineTo(1070, 355);
  ctx.lineTo(1070, 303);
  ctx.lineTo(1146, 303);
  ctx.lineTo(1146, 254);
  ctx.lineTo(1280, 234);
  ctx.stroke();

  const haze = ctx.createLinearGradient(0, 300, 0, 590);
  haze.addColorStop(0, 'rgba(43,34,78,0)');
  haze.addColorStop(0.65, 'rgba(43,34,78,0.09)');
  haze.addColorStop(1, 'rgba(10,11,30,0)');
  ctx.fillStyle = haze;
  ctx.fillRect(0, 280, WIDTH, 340);
}

function drawPlume(ctx: CanvasRenderingContext2D, x: number, y: number, size: number, seed: number): void {
  const rng = createRng(seed);
  ctx.save();
  for (let i = 0; i < 7; i++) {
    const t = i / 6;
    const px = x + Math.sin(t * 5.2 + seed) * size * (0.12 + t * 0.24) + (rng() - 0.5) * size * 0.08;
    const py = y - t * size * 1.55;
    const radius = size * (0.20 + t * 0.39);
    ctx.save();
    ctx.translate(px, py);
    ctx.scale(1, 0.68 + t * 0.25);
    glow(ctx, 0, 0, radius, `rgba(66,51,94,${0.18 - t * 0.018})`);
    ctx.restore();
  }
  ctx.strokeStyle = 'rgba(102,75,135,0.10)';
  ctx.lineWidth = Math.max(1, size * 0.022);
  ctx.beginPath();
  ctx.moveTo(x - size * 0.08, y);
  ctx.bezierCurveTo(
    x + size * 0.32, y - size * 0.48,
    x - size * 0.38, y - size * 1.03,
    x + size * 0.13, y - size * 1.54,
  );
  ctx.stroke();
  ctx.restore();
}

function drawChimney(ctx: CanvasRenderingContext2D, spec: Chimney): void {
  const { x, base, height, width, seed, depth, glow: glowColor } = spec;
  const rng = createRng(seed);
  const levels = depth === 'far' ? 8 : 14;
  const left: Point[] = [];
  const right: Point[] = [];
  const centers: Point[] = [];
  let topX = x;
  let topWidth = width * 0.28;

  for (let i = 0; i <= levels; i++) {
    const t = i / levels;
    const y = base - height * t;
    const center = x + Math.sin(t * 6.1 + seed * 0.01) * width * 0.12 * t + (rng() - 0.5) * width * 0.045;
    const taper = 0.62 - t * 0.34 + Math.sin(t * 13.4) * 0.035;
    const half = width * taper * (0.86 + rng() * 0.25) * 0.5;
    left.push([center - half, y]);
    right.push([center + half, y]);
    centers.push([center, y]);
    if (i === levels) {
      topX = center;
      topWidth = half * 2;
    }
  }

  if (depth !== 'far') drawPlume(ctx, topX, base - height - 3, width * 1.22, seed + 91);

  ctx.save();
  polygon(ctx, [...left, ...right.reverse()]);
  const rock = ctx.createLinearGradient(x - width * 0.5, 0, x + width * 0.5, 0);
  if (depth === 'far') {
    rock.addColorStop(0, '#24203e');
    rock.addColorStop(0.48, '#17172f');
    rock.addColorStop(1, '#101127');
  } else if (depth === 'mid') {
    rock.addColorStop(0, '#302044');
    rock.addColorStop(0.34, '#17152e');
    rock.addColorStop(1, '#080a19');
  } else {
    rock.addColorStop(0, '#39244d');
    rock.addColorStop(0.25, '#21172f');
    rock.addColorStop(0.66, '#0c0d20');
    rock.addColorStop(1, '#040610');
  }
  ctx.fillStyle = rock;
  ctx.fill();

  if (depth !== 'far') {
    ctx.save();
    ctx.clip();
    ctx.lineCap = 'round';
    for (let seam = 0; seam < 9; seam++) {
      const start = 1 + Math.floor(rng() * (levels - 3));
      const end = Math.min(levels, start + 2 + Math.floor(rng() * 5));
      const a = centers[start]!;
      const b = centers[end]!;
      const offset = (rng() - 0.5) * width * 0.54;
      ctx.strokeStyle = seam % 3 === 0 ? 'rgba(117,72,137,0.22)' : 'rgba(2,4,13,0.58)';
      ctx.lineWidth = 1 + rng() * (depth === 'near' ? 3 : 1.5);
      ctx.beginPath();
      ctx.moveTo(a[0] + offset, a[1]);
      ctx.bezierCurveTo(
        a[0] + offset - width * 0.11, a[1] - height * 0.08,
        b[0] + offset + width * 0.09, b[1] + height * 0.08,
        b[0] + offset * 0.72, b[1],
      );
      ctx.stroke();
    }
    for (let shelf = 1; shelf < levels; shelf += 2) {
      const [cx, cy] = centers[shelf]!;
      const half = width * (0.18 + rng() * 0.12);
      ctx.strokeStyle = 'rgba(115,77,139,0.17)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(cx - half, cy);
      ctx.lineTo(cx - half * 0.2, cy + 3 + rng() * 4);
      ctx.lineTo(cx + half, cy - 1);
      ctx.stroke();
    }
    ctx.restore();

    ctx.strokeStyle = depth === 'near' ? 'rgba(132,83,157,0.35)' : 'rgba(98,73,133,0.23)';
    ctx.lineWidth = depth === 'near' ? 1.8 : 1;
    ctx.beginPath();
    left.forEach(([px, py], index) => {
      if (index === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    });
    ctx.stroke();
  }

  const topY = base - height;
  ctx.fillStyle = '#02040c';
  ctx.beginPath();
  ctx.ellipse(topX, topY, topWidth * 0.58, Math.max(2, topWidth * 0.15), 0, 0, TAU);
  ctx.fill();

  if (depth !== 'far') {
    const cyan = glowColor === 'cyan';
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    glow(
      ctx, topX, topY, width * (depth === 'near' ? 0.95 : 0.65),
      cyan ? 'rgba(53,238,233,0.18)' : 'rgba(173,77,255,0.17)',
    );
    ctx.restore();
    ctx.strokeStyle = cyan ? '#68f7ed' : '#c082ff';
    ctx.globalAlpha = depth === 'near' ? 0.9 : 0.62;
    ctx.lineWidth = depth === 'near' ? 2.1 : 1.2;
    ctx.beginPath();
    ctx.ellipse(topX, topY, topWidth * 0.58, Math.max(2, topWidth * 0.15), 0, Math.PI, TAU);
    ctx.stroke();
    ctx.globalAlpha = 1;

    // Incandescent mineral fissures stay tiny; the vent itself is the bright accent.
    ctx.strokeStyle = cyan ? 'rgba(80,239,230,0.72)' : 'rgba(196,116,255,0.68)';
    ctx.lineWidth = 1.25;
    for (let crack = 0; crack < 3; crack++) {
      const index = levels - 2 - crack;
      const [cx, cy] = centers[Math.max(1, index)]!;
      const side = crack % 2 === 0 ? -1 : 1;
      ctx.beginPath();
      ctx.moveTo(cx + side * topWidth * 0.34, cy);
      ctx.lineTo(cx + side * topWidth * 0.48, cy + 8);
      ctx.lineTo(cx + side * topWidth * 0.30, cy + 16 + crack * 3);
      ctx.stroke();
    }
  }
  ctx.restore();
}

function drawMidTerraces(ctx: CanvasRenderingContext2D): void {
  const shelves: Array<{ points: Point[]; color: string; rim: string }> = [
    {
      points: [[-30, 208], [66, 230], [66, 304], [139, 304], [139, 367], [208, 367], [208, 435], [284, 435], [284, 511], [353, 511], [353, 720], [-30, 720]],
      color: '#0b0b20', rim: 'rgba(108,66,139,0.40)',
    },
    {
      points: [[1310, 156], [1210, 182], [1210, 248], [1150, 248], [1150, 333], [1082, 333], [1082, 405], [1006, 405], [1006, 487], [935, 487], [935, 720], [1310, 720]],
      color: '#080b1c', rim: 'rgba(59,111,144,0.34)',
    },
    {
      points: [[-20, 484], [73, 466], [151, 483], [208, 472], [274, 510], [344, 523], [395, 574], [447, 602], [447, 740], [-20, 740]],
      color: '#080818', rim: 'rgba(91,54,124,0.38)',
    },
    {
      points: [[1300, 467], [1214, 453], [1140, 477], [1066, 469], [1000, 508], [943, 526], [891, 567], [825, 592], [825, 740], [1300, 740]],
      color: '#050815', rim: 'rgba(42,101,127,0.34)',
    },
  ];

  for (const shelf of shelves) {
    polygon(ctx, shelf.points);
    ctx.fillStyle = shelf.color;
    ctx.fill();
    ctx.strokeStyle = shelf.rim;
    ctx.lineWidth = 2;
    ctx.beginPath();
    shelf.points.slice(0, -2).forEach(([x, y], index) => {
      if (index === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.stroke();
  }

  // Faceted fractures emphasize sheer, stepping basalt rather than rounded reef rock.
  ctx.strokeStyle = 'rgba(74,48,101,0.25)';
  ctx.lineWidth = 2;
  for (const [x, y, dx, dy] of [
    [45, 270, 35, 105], [146, 384, -18, 100], [247, 497, 38, 108],
    [1190, 254, -43, 110], [1090, 388, 24, 105], [983, 513, -35, 110],
  ] as const) {
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + dx * 0.35, y + dy * 0.42);
    ctx.lineTo(x + dx, y + dy);
    ctx.stroke();
  }
}

function drawTubeWorms(ctx: CanvasRenderingContext2D, x: number, y: number, seed: number): void {
  const rng = createRng(seed);
  ctx.save();
  ctx.lineCap = 'round';
  for (let i = 0; i < 13; i++) {
    const px = x + (rng() - 0.5) * 76;
    const py = y + rng() * 13;
    const height = 9 + rng() * 25;
    const lean = (rng() - 0.5) * 9;
    ctx.strokeStyle = 'rgba(151,184,194,0.48)';
    ctx.lineWidth = 1.2 + rng();
    ctx.beginPath();
    ctx.moveTo(px, py);
    ctx.quadraticCurveTo(px - lean * 0.3, py - height * 0.55, px + lean, py - height);
    ctx.stroke();
    ctx.fillStyle = i % 4 === 0 ? '#ff87c8' : '#d84391';
    ctx.beginPath();
    ctx.ellipse(px + lean, py - height - 2, 2.2 + rng() * 1.8, 4 + rng() * 2.5, lean * 0.06, 0, TAU);
    ctx.fill();
  }
  ctx.restore();
}

function drawJelly(ctx: CanvasRenderingContext2D, x: number, y: number, radius: number, color: string, seed: number): void {
  const rng = createRng(seed);
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  glow(ctx, x, y, radius * 2.8, color.replace('1)', '0.10)'));
  ctx.strokeStyle = color;
  ctx.fillStyle = color.replace('1)', '0.055)');
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.moveTo(x - radius, y + radius * 0.16);
  ctx.bezierCurveTo(x - radius * 0.92, y - radius * 1.14, x + radius * 0.92, y - radius * 1.14, x + radius, y + radius * 0.16);
  ctx.quadraticCurveTo(x + radius * 0.56, y - radius * 0.03, x + radius * 0.22, y + radius * 0.18);
  ctx.quadraticCurveTo(x, y - radius * 0.03, x - radius * 0.24, y + radius * 0.18);
  ctx.quadraticCurveTo(x - radius * 0.62, y - radius * 0.02, x - radius, y + radius * 0.16);
  ctx.fill();
  ctx.stroke();

  ctx.globalAlpha = 0.52;
  for (let rib = -1; rib <= 1; rib++) {
    ctx.beginPath();
    ctx.moveTo(x + rib * radius * 0.46, y + radius * 0.06);
    ctx.quadraticCurveTo(x + rib * radius * 0.30, y - radius * 0.53, x, y - radius * 0.76);
    ctx.stroke();
  }
  ctx.globalAlpha = 0.68;
  for (let arm = 0; arm < 5; arm++) {
    const px = x + (arm - 2) * radius * 0.31;
    const length = radius * (1.15 + rng() * 1.25);
    ctx.beginPath();
    ctx.moveTo(px, y + radius * 0.16);
    ctx.bezierCurveTo(
      px + radius * 0.40, y + length * 0.42,
      px - radius * 0.43, y + length * 0.68,
      px + (rng() - 0.5) * radius * 0.55, y + length,
    );
    ctx.stroke();
  }
  ctx.restore();
}

function drawOrganisms(ctx: CanvasRenderingContext2D): void {
  drawJelly(ctx, 409, 184, 18, 'rgba(90,238,244,1)', 71);
  drawJelly(ctx, 847, 279, 14, 'rgba(183,119,255,1)', 81);
  drawJelly(ctx, 1149, 118, 9, 'rgba(255,115,194,1)', 91);

  // A distant siphonophore: a beaded, living thread rather than another coral shape.
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  ctx.strokeStyle = 'rgba(108,229,242,0.30)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(93, 334);
  ctx.bezierCurveTo(125, 365, 69, 410, 107, 451);
  ctx.stroke();
  for (let i = 0; i < 12; i++) {
    const t = i / 11;
    const x = 96 + Math.sin(t * 9.2) * 17;
    const y = 338 + t * 111;
    const radius = i % 3 === 0 ? 2.2 : 1.25;
    glow(ctx, x, y, 10, 'rgba(68,234,242,0.20)');
    ctx.fillStyle = i === 7 ? '#ff87cc' : '#8ffff7';
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, TAU);
    ctx.fill();
  }
  ctx.restore();

  drawTubeWorms(ctx, 264, 653, 0x119a);
  drawTubeWorms(ctx, 1034, 658, 0x229a);
  drawTubeWorms(ctx, 873, 610, 0x339a);

  const rng = createRng(0x51f15e);
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  for (let i = 0; i < 205; i++) {
    const x = rng() * WIDTH;
    const y = 36 + rng() * 610;
    const central = x > 440 && x < 810 && y > 175 && y < 545;
    if (central && rng() < 0.79) continue;
    const depth = rng();
    const alpha = central ? 0.20 : 0.18 + depth * 0.48;
    const color = i % 17 === 0 ? `rgba(255,116,198,${alpha})` : i % 3 === 0 ? `rgba(176,130,255,${alpha})` : `rgba(111,239,244,${alpha})`;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, y, 0.45 + depth * (i % 11 === 0 ? 1.8 : 0.85), 0, TAU);
    ctx.fill();
    if (i % 19 === 0) {
      glow(ctx, x, y, 12 + depth * 10, `rgba(71,225,239,${alpha * 0.17})`);
    }
  }
  ctx.restore();
}

function drawForeground(ctx: CanvasRenderingContext2D): void {
  polygon(ctx, [
    [-20, 637], [58, 612], [122, 623], [196, 608], [261, 629], [319, 621],
    [387, 650], [454, 656], [519, 678], [610, 682], [678, 671], [746, 680],
    [823, 658], [884, 644], [953, 618], [1022, 626], [1095, 603], [1175, 619],
    [1300, 590], [1300, 740], [-20, 740],
  ]);
  const floor = ctx.createLinearGradient(0, 606, 0, HEIGHT);
  floor.addColorStop(0, '#111126');
  floor.addColorStop(0.32, '#080a18');
  floor.addColorStop(1, '#02030a');
  ctx.fillStyle = floor;
  ctx.fill();
  ctx.strokeStyle = 'rgba(103,73,137,0.36)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, 637);
  ctx.lineTo(58, 613);
  ctx.lineTo(122, 624);
  ctx.lineTo(196, 609);
  ctx.lineTo(261, 630);
  ctx.lineTo(319, 622);
  ctx.lineTo(387, 651);
  ctx.lineTo(454, 657);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(823, 659);
  ctx.lineTo(884, 645);
  ctx.lineTo(953, 619);
  ctx.lineTo(1022, 627);
  ctx.lineTo(1095, 604);
  ctx.lineTo(1175, 620);
  ctx.lineTo(1280, 595);
  ctx.stroke();

  const rng = createRng(0xb45a17);
  for (let i = 0; i < 58; i++) {
    const x = rng() * WIDTH;
    const y = 665 + rng() * 54;
    const rx = 2 + rng() * 12;
    ctx.fillStyle = i % 4 === 0 ? 'rgba(48,36,70,0.65)' : 'rgba(3,5,13,0.88)';
    ctx.beginPath();
    ctx.ellipse(x, y, rx, rx * (0.25 + rng() * 0.22), (rng() - 0.5) * 0.3, 0, TAU);
    ctx.fill();
  }

  // Cold microbial mats trace only the outer ledges, leaving the central swim lane quiet.
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  ctx.strokeStyle = 'rgba(53,224,217,0.42)';
  ctx.lineWidth = 1.4;
  for (const [x, y, length] of [[52, 614, 59], [324, 625, 42], [963, 619, 54], [1121, 610, 48]] as const) {
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + length * 0.48, y - 5, x + length, y + 1);
    ctx.stroke();
  }
  ctx.restore();

  const vignette = ctx.createRadialGradient(640, 340, 150, 640, 350, 760);
  vignette.addColorStop(0, 'rgba(1,2,9,0)');
  vignette.addColorStop(0.62, 'rgba(1,2,9,0.10)');
  vignette.addColorStop(1, 'rgba(1,2,9,0.70)');
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
}

/** Paint the fixed-resolution, static abyss plate; callers may cache and scale it. */
export function paintTrench(ctx: CanvasRenderingContext2D): void {
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = 'source-over';
  ctx.shadowBlur = 0;
  ctx.lineJoin = 'round';

  drawAtmosphere(ctx);
  drawDistantTerraces(ctx);

  const distantChimneys: Chimney[] = [
    { x: 485, base: 541, height: 129, width: 32, seed: 11, depth: 'far', glow: 'violet' },
    { x: 750, base: 539, height: 165, width: 38, seed: 12, depth: 'far', glow: 'cyan' },
    { x: 820, base: 512, height: 94, width: 25, seed: 13, depth: 'far', glow: 'violet' },
  ];
  distantChimneys.forEach(chimney => drawChimney(ctx, chimney));

  drawMidTerraces(ctx);

  const chimneys: Chimney[] = [
    { x: 125, base: 634, height: 246, width: 73, seed: 101, depth: 'mid', glow: 'violet' },
    { x: 279, base: 654, height: 429, width: 119, seed: 102, depth: 'near', glow: 'cyan' },
    { x: 376, base: 647, height: 223, width: 62, seed: 103, depth: 'mid', glow: 'violet' },
    { x: 876, base: 616, height: 302, width: 79, seed: 104, depth: 'mid', glow: 'cyan' },
    { x: 1041, base: 661, height: 506, width: 133, seed: 105, depth: 'near', glow: 'violet' },
    { x: 1159, base: 635, height: 275, width: 72, seed: 106, depth: 'mid', glow: 'cyan' },
  ];
  chimneys.forEach(chimney => drawChimney(ctx, chimney));

  drawOrganisms(ctx);
  drawForeground(ctx);
  ctx.restore();
}
