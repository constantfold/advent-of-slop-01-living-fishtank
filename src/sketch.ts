// The drawing pad. A visitor draws a fish here with a finger, mouse or pen, and `snapshot()` hands the
// drawing to the tank as a small transparent picture. The canvas keeps one fixed backing size, set in the
// HTML; CSS only scales it, so every stroke is stored in backing pixels and undo stays small.

export type Tool = 'pen' | 'eraser';

const PEN_WIDTH = 6;
const ERASER_WIDTH = 14;
const MAX_UNDO = 20;
const SNAPSHOT_PADDING = 2;

// The pad as it was at some moment: its pixels, and whether anything was drawn on it.
interface PadState {
  image: ImageData;
  ink: boolean;
}

// The stroke being drawn: where it was started from, and the pad as it was just before.
interface Stroke extends PadState {
  pointerId: number;
  x: number;
  y: number;
}

export class Sketch {
  private readonly canvas: HTMLCanvasElement;
  private readonly ctx: CanvasRenderingContext2D;
  private readonly onChange: () => void;
  private readonly undoStack: PadState[] = [];
  private stroke: Stroke | null = null;
  private color = '#176f65';
  private tool: Tool = 'pen';
  private ink = false;

  constructor(canvas: HTMLCanvasElement, onChange: () => void) {
    this.canvas = canvas;
    this.onChange = onChange;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (ctx === null) throw new Error('This browser cannot draw on a canvas.');
    this.ctx = ctx;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    canvas.style.touchAction = 'none'; // a finger draws; it must not scroll the page
    canvas.addEventListener('pointerdown', this.onPointerDown);
    canvas.addEventListener('pointermove', this.onPointerMove);
    canvas.addEventListener('pointerup', this.onPointerUp);
    canvas.addEventListener('pointercancel', this.onPointerUp);
    canvas.addEventListener('lostpointercapture', this.onPointerUp);
  }

  get canUndo(): boolean {
    return this.undoStack.length > 0;
  }

  get hasInk(): boolean {
    return this.ink;
  }

  setColor(color: string): void {
    this.color = color;
  }

  setTool(tool: Tool): void {
    this.tool = tool;
  }

  undo(): void {
    // A stroke still being drawn is finished first, so this takes the whole of it back.
    this.endStroke(true);
    const previous = this.undoStack.pop();
    if (previous === undefined) return;
    this.ctx.putImageData(previous.image, 0, 0);
    this.ink = previous.ink;
    this.onChange();
  }

  clear(): void {
    this.endStroke(false);
    this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    this.undoStack.length = 0;
    this.ink = false;
    this.onChange();
  }

  // The drawing alone, cropped to its ink plus a small transparent margin. Null when nothing is drawn.
  snapshot(): HTMLCanvasElement | null {
    const { canvas, ctx } = this;
    const w = canvas.width;
    const h = canvas.height;
    const { data } = ctx.getImageData(0, 0, w, h);
    let left = w;
    let top = h;
    let right = -1;
    let bottom = -1;
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        if (data[(y * w + x) * 4 + 3] === 0) continue;
        left = Math.min(left, x);
        top = Math.min(top, y);
        right = Math.max(right, x);
        bottom = Math.max(bottom, y);
      }
    }
    if (right < 0) return null;

    const out = document.createElement('canvas');
    out.width = right - left + 1 + 2 * SNAPSHOT_PADDING;
    out.height = bottom - top + 1 + 2 * SNAPSHOT_PADDING;
    // The pad is drawn shifted so the crop's corner lands at the margin; the new canvas clips the rest.
    out.getContext('2d')?.drawImage(canvas, SNAPSHOT_PADDING - left, SNAPSHOT_PADDING - top);
    return out;
  }

  private onPointerDown = (e: PointerEvent): void => {
    // One stroke at a time (a second finger is ignored), and only the main button.
    if (this.stroke !== null || e.button !== 0) return;
    e.preventDefault();
    const { canvas, ctx } = this;
    const point = this.toCanvas(e.clientX, e.clientY);
    if (point === null) return;

    this.stroke = {
      image: ctx.getImageData(0, 0, canvas.width, canvas.height),
      ink: this.ink,
      pointerId: e.pointerId,
      x: point.x,
      y: point.y,
    };
    try {
      canvas.setPointerCapture(e.pointerId); // keep the stroke while the pointer leaves the pad
    } catch {
      // The pointer is gone already; the stroke still ends on its pointerup.
    }
    const eraser = this.tool === 'eraser';
    // The eraser cuts alpha out of the pad instead of painting, so the fish stays transparent where erased.
    ctx.globalCompositeOperation = eraser ? 'destination-out' : 'source-over';
    ctx.strokeStyle = eraser ? '#000' : this.color;
    ctx.lineWidth = eraser ? ERASER_WIDTH : PEN_WIDTH;
    this.dab(point.x, point.y); // a tap leaves a dot
  };

  private onPointerMove = (e: PointerEvent): void => {
    const stroke = this.stroke;
    if (stroke === null || e.pointerId !== stroke.pointerId) return;
    // Coalesced events carry the points between two moves, so a fast pen or finger still draws a smooth line.
    const points = e.getCoalescedEvents?.() ?? [];
    points.push(e);
    const { ctx } = this;
    for (const p of points) {
      const point = this.toCanvas(p.clientX, p.clientY);
      if (point === null || (point.x === stroke.x && point.y === stroke.y)) continue;
      ctx.beginPath();
      ctx.moveTo(stroke.x, stroke.y);
      ctx.lineTo(point.x, point.y);
      ctx.stroke();
      stroke.x = point.x;
      stroke.y = point.y;
    }
  };

  private onPointerUp = (e: PointerEvent): void => {
    const stroke = this.stroke;
    if (stroke === null || e.pointerId !== stroke.pointerId) return;
    this.endStroke(true);
  };

  // Ends the stroke; when it is kept, it becomes an undo step if it changed anything.
  private endStroke(keep: boolean): void {
    const stroke = this.stroke;
    if (stroke === null) return;
    this.stroke = null;
    if (this.canvas.hasPointerCapture(stroke.pointerId)) this.canvas.releasePointerCapture(stroke.pointerId);
    if (!keep) return;

    // Compare the pad with how it was: a stroke that changed nothing (an eraser over bare canvas) is not
    // an undo step. The same pass tells whether anything is left at all.
    const before = stroke.image.data;
    const after = this.ctx.getImageData(0, 0, this.canvas.width, this.canvas.height).data;
    let changed = false;
    let ink = false;
    for (let i = 0; i < after.length; i += 4) {
      if (after[i + 3] !== 0) ink = true;
      if (
        after[i] !== before[i] ||
        after[i + 1] !== before[i + 1] ||
        after[i + 2] !== before[i + 2] ||
        after[i + 3] !== before[i + 3]
      ) {
        changed = true;
      }
      if (changed && ink) break;
    }
    this.ink = ink;
    if (!changed) return;

    this.undoStack.push({ image: stroke.image, ink: stroke.ink });
    if (this.undoStack.length > MAX_UNDO) this.undoStack.shift();
    this.onChange();
  }

  /** A filled circle of the current line width: the start of every stroke. */
  private dab(x: number, y: number): void {
    const { ctx } = this;
    ctx.beginPath();
    ctx.arc(x, y, ctx.lineWidth / 2, 0, 2 * Math.PI);
    ctx.fill();
  }

  /** A pointer's client position in backing pixels, however the CSS has scaled and placed the canvas. */
  private toCanvas(clientX: number, clientY: number): { x: number; y: number } | null {
    const { canvas } = this;
    const rect = canvas.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return null;
    return {
      x: ((clientX - rect.left) * canvas.width) / rect.width,
      y: ((clientY - rect.top) * canvas.height) / rect.height,
    };
  }
}
