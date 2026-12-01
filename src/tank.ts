import { drawWildlife } from './creatures';
import { drawExpeditionWildlife } from './expedition-wildlife';
import type { SiteId } from './survey';

const capacity = 24;
const rippleDuration = 1.42;
const turn = Math.PI * 2;
const fraction = (value: number) => value - Math.floor(value);
const starterPositions = [[0.17, 0.33], [3.11, 0.69], [3.85, 0.68]] as const;

type Fish = {
  image: HTMLCanvasElement;
  phase: number;
  lane: number;
  depth: number;
  pace: number;
  entered?: number;
};

export class Tank {
  private readonly ctx: CanvasRenderingContext2D;
  private readonly fish: Fish[] = [];
  private width = 0;
  private height = 0;
  private time = 0;
  private previous: number | undefined;
  private frame: number | undefined;
  private paused = false;
  private night = false;
  private site: SiteId = 'reef';
  private pulse?: { x: number; y: number; since: number };

  constructor(
    private readonly canvas: HTMLCanvasElement,
    private readonly onCountChange?: (count: number) => void,
    private readonly onDraw?: (time: number, night: boolean) => void,
  ) {
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas 2D is unavailable');
    this.ctx = ctx;
    new ResizeObserver(this.resize).observe(canvas);
    window.addEventListener('resize', this.resize);
    this.resize();
    this.frame = requestAnimationFrame(this.tick);
  }

  get count(): number {
    return this.fish.length;
  }

  get full(): boolean {
    return this.count >= capacity;
  }

  add(image: HTMLCanvasElement, introduce = false): boolean {
    if (this.full || !image.width || !image.height) return false;
    const index = this.count;
    const starter = starterPositions[index];
    this.fish.push({
      image,
      phase: introduce ? (this.paused ? 0.14 : 2.64) : (starter?.[0] ?? (0.35 + index * 2.4)),
      lane: introduce && this.paused ? 0.49 : (starter?.[1] ?? (0.14 + 0.7 * fraction(0.23 + index * 0.618))),
      depth: fraction(0.82 + index * 0.37),
      pace: 0.19 + Math.min(2.5, image.width / image.height) * 0.055 + Math.random() * 0.1,
      entered: introduce && !this.paused ? this.time : undefined,
    });
    this.fish.sort((a, b) => a.depth - b.depth);
    this.draw();
    this.onCountChange?.(this.count);
    return true;
  }

  setPaused(paused: boolean): void {
    if (this.paused === paused) return;
    this.paused = paused;
    this.previous = undefined;
    if (paused) {
      if (this.frame !== undefined) cancelAnimationFrame(this.frame);
      this.frame = undefined;
      this.draw();
    } else {
      this.frame = requestAnimationFrame(this.tick);
    }
  }

  setNight(night: boolean): void {
    this.night = night;
    this.draw();
  }

  setSite(site: SiteId): void {
    this.site = site;
    this.pulse = undefined;
    this.draw();
  }

  ripple(x: number, y: number): void {
    if (!this.paused && (!this.pulse || this.time - this.pulse.since >= rippleDuration)) {
      this.pulse = { x, y, since: this.time };
    }
  }

  private readonly resize = () => {
    const { canvas, ctx } = this;
    this.width = canvas.clientWidth;
    this.height = canvas.clientHeight;
    if (!this.width || !this.height) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(4_000_000 / (this.width * this.height)));
    const width = Math.max(1, Math.round(this.width * dpr));
    const height = Math.max(1, Math.round(this.height * dpr));
    if (canvas.width !== width) canvas.width = width;
    if (canvas.height !== height) canvas.height = height;
    ctx.setTransform(width / this.width, 0, 0, height / this.height, 0, 0);
    this.draw();
  };

  private readonly tick = (now: number) => {
    const dt = this.previous === undefined ? 0 : Math.min((now - this.previous) / 1000, 0.05);
    this.previous = now;
    this.time += dt;
    const speed = Math.min(1.35, 760 / Math.max(1, this.width));
    for (const fish of this.fish) fish.phase += dt * fish.pace * speed;
    this.draw();
    this.frame = requestAnimationFrame(this.tick);
  };

  private draw(): void {
    const { ctx, width, height, time, pulse } = this;
    if (!width || !height) return;
    this.onDraw?.(time, this.night);
    ctx.clearRect(0, 0, width, height);
    if (this.site === 'reef' || this.site === 'kelp') drawWildlife(ctx, width, height, time, this.night);
    drawExpeditionWildlife(ctx, width, height, time, this.site);

    ctx.lineWidth = 0.85;
    const wreck = this.site === 'wreck';
    const trench = this.site === 'trench';
    ctx.strokeStyle = wreck ? '#ffd5ab' : trench ? '#d5c9ff' : '#d9fff6';
    ctx.fillStyle = ctx.strokeStyle;
    const bubbles = (width < 550 ? 20 : 39) + (trench ? 14 : 0);
    for (let i = 0; i < bubbles; i++) {
      const progress = fraction(i * 0.618 + time * (11 + (i % 5) * 3) / height);
      const x = width * (0.06 + 0.88 * fraction(i * 0.387 + (wreck ? time * .004 : 0))) + Math.sin(progress * 9 + i) * 6;
      const y = height * (trench ? progress : 1 - progress);
      const radius = 0.8 + (i % 5) * (wreck || trench ? 0.42 : 0.85);
      ctx.globalAlpha = (0.13 + (i % 4) * 0.06) * Math.sin(progress * Math.PI);
      ctx.beginPath();
      ctx.arc(x, y, radius, 0, turn);
      if (radius < 2) ctx.fill();
      else ctx.stroke();
    }

    const pulseAge = pulse ? time - pulse.since : Infinity;
    const pulseRadius = Math.min(width, height) * 0.68;
    if (pulse && pulseAge < 1.25) {
      for (let ring = 0; ring < 3; ring++) {
        const progress = (pulseAge - ring * 0.1) / 1;
        if (progress <= 0 || progress >= 1) continue;
        ctx.globalAlpha = 0.65 * (1 - progress) ** 2;
        ctx.beginPath();
        const radius = 3 + progress * pulseRadius;
        ctx.ellipse(width * pulse.x, height * pulse.y, radius, radius * 0.72, 0, 0, turn);
        ctx.stroke();
      }
    }

    for (const { image, phase, lane, depth, entered } of this.fish) {
      const size = Math.min(275, width * 0.29, height * 0.36) * (0.64 + depth * 0.57);
      const scale = Math.min(size / image.width, size * 0.86 / image.height);
      const w = image.width * scale;
      const h = image.height * scale;
      let x = width / 2 + Math.sin(phase) * (width * 0.46 - w / 2);
      let y = h / 2 + (height - h) * (lane + Math.sin(phase * 1.7 + lane * turn) * 0.05);
      const heading = Math.cos(phase);
      const age = entered === undefined ? Infinity : time - entered;
      const kick = Math.max(0, 1 - age / 1.6);
      if (age < 1.6) {
        const glide = Math.max(0, (age - 0.46) / 1.14);
        const blend = glide * glide * (3 - 2 * glide);
        const dive = 1 - Math.max(0, 1 - age / 0.32) ** 2;
        x = width * 0.58 * (1 - blend) + x * blend;
        const surface = height * (width <= 520 ? 0.38 : 0.19);
        y = (surface - h * 0.29 + Math.max(height * 0.22, h * 0.8) * dive) * (1 - blend) + y * blend;
        this.splash(width * 0.58, surface, age);
      } else if (pulse && pulseAge < rippleDuration) {
        const dx = x - pulse.x * width;
        const dy = y - pulse.y * height;
        const distance = Math.hypot(dx, dy / 0.72);
        const response = (pulseAge - distance / pulseRadius) / 0.42;
        if (distance < pulseRadius && response > 0 && response < 1) {
          const reach = Math.min(1, (pulseRadius - distance) / (pulseRadius * 0.22));
          const drift = Math.min(38, width * 0.08) * reach * Math.sin(response * Math.PI) ** 2;
          x += dx / Math.max(distance, 1) * drift;
          y += dy / Math.max(distance, 1) * drift;
          x = Math.max(w / 2 + 5, Math.min(width - w / 2 - 5, x));
          y = Math.max(h / 2 + 5, Math.min(height - h / 2 - 5, y));
        }
      }
      // Narrow briefly as a fish turns, without ever flattening the drawing to a line.
      const facing = Math.sign(heading) * (0.17 + 0.83 * Math.min(1, Math.abs(heading) * 4));
      ctx.save();
      ctx.globalAlpha = 0.72 + depth * 0.28;
      ctx.translate(x, y);
      ctx.rotate(Math.cos(phase * 1.7 + lane * turn) * heading * 0.09);
      ctx.scale(facing, 1);
      // Move the existing artwork in strips, with the largest flex at the tail.
      const strips = Math.min(12, image.width);
      const amplitude = Math.min(6, h * 0.08) * (0.65 + kick);
      const beat = time * 5.5 + lane * turn + (1 - kick) * 2;
      const flex = (tail: number) => Math.sin(beat - tail * 4) * tail ** 2 * amplitude;
      let leftOffset = flex(1);
      for (let i = 0; i < strips; i++) {
        const srcLeft = Math.floor(image.width * i / strips);
        const srcRight = Math.floor(image.width * (i + 1) / strips);
        const srcWidth = srcRight - srcLeft;
        const segment = srcWidth * scale;
        const rightOffset = flex(1 - srcRight / image.width);
        ctx.save();
        ctx.transform(1, (rightOffset - leftOffset) / segment, 0, 1, -w / 2 + srcLeft * scale, -h / 2 + leftOffset);
        ctx.drawImage(image, srcLeft, 0, srcWidth, image.height, 0, 0, segment, h);
        ctx.restore();
        leftOffset = rightOffset;
      }
      ctx.restore();
    }
    ctx.globalAlpha = 1;
  }

  private splash(x: number, y: number, age: number): void {
    const { ctx } = this;
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    ctx.strokeStyle = this.night ? '#c29aff' : '#9dffe2';
    ctx.fillStyle = ctx.strokeStyle;
    for (let ring = 0; ring < 3; ring++) {
      const spread = (age - ring * 0.085) / 0.95;
      if (spread < 0 || spread >= 1) continue;
      ctx.globalAlpha = 0.82 * (1 - spread) ** 2;
      ctx.lineWidth = 2 - spread;
      ctx.beginPath();
      ctx.ellipse(x, y, 4 + spread * 113, 1.5 + spread * 30, 0, 0, turn);
      ctx.stroke();
    }
    for (let i = 0; i < 28; i++) {
      const t = age - i % 4 * 0.036;
      const alpha = Math.max(0, 1 - t / (0.65 + (i % 5) * 0.13));
      if (t <= 0 || alpha === 0) continue;
      const direction = i * 2.4;
      const speed = 49 + (i * 43 % 126);
      const px = x + Math.cos(direction) * speed * t;
      const py = y - Math.abs(Math.sin(direction)) * speed * t + 161 * t * t;
      ctx.globalAlpha = alpha * 0.76;
      ctx.beginPath();
      ctx.arc(px, py, 1 + (i % 4) * .65, 0, turn);
      if (i % 3 === 0) ctx.stroke();
      else ctx.fill();
    }
    ctx.restore();
  }
}
