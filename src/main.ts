import './style.css';
import { Sketch } from './sketch';
import { specimen } from './specimens';
import { Tank } from './tank';

function element<T extends HTMLElement>(id: string): T {
  const node = document.getElementById(id);
  if (!node) throw new Error(`Missing #${id}`);
  return node as T;
}

const release = element<HTMLButtonElement>('release');
const sample = element<HTMLButtonElement>('sample');
const eraser = element<HTMLButtonElement>('eraser');
const undo = element<HTMLButtonElement>('undo');
const clear = element<HTMLButtonElement>('clear');
const hint = element('paper-hint');
const notice = element('notice');
const seeTank = element('see-tank');
const count = element('fish-count');
const tankSection = element('tank');
const swimmers = element<HTMLCanvasElement>('swimmers');
const ripple = element<HTMLButtonElement>('ripple');
const pause = element<HTMLButtonElement>('pause');
const colors = [...document.querySelectorAll<HTMLButtonElement>('[data-color]')];
const motion = matchMedia('(prefers-reduced-motion: reduce)');
const tank = new Tank(swimmers, size => {
  count.textContent = `${size} fish`;
});

let paused = motion.matches;
let manuallyPaused = false;
let specimenIndex = 3;
const sketch = new Sketch(element<HTMLCanvasElement>('sketch'), syncTools);

function syncTools() {
  undo.disabled = !sketch.canUndo;
  hint.hidden = sketch.hasInk;
  clear.disabled = !sketch.hasInk;
  release.disabled = tank.full || !sketch.hasInk;
  sample.disabled = tank.full;
}

function setPaused(value: boolean) {
  paused = value;
  tank.setPaused(value);
  ripple.disabled = value;
  element('motion-icon').textContent = value ? '▶' : 'Ⅱ';
  element('motion-label').textContent = value ? 'Play' : 'Pause';
  pause.setAttribute('aria-label', `${value ? 'Play' : 'Pause'} aquarium animation`);
}

function addFish(image: HTMLCanvasElement, isSample: boolean) {
  if (!tank.add(image, true)) {
    return;
  }
  if (!isSample) sketch.clear();
  syncTools();
  seeTank.hidden = false;
  const action = isSample ? 'Sample added.' : 'Fish released!';
  notice.textContent = `${action} ${tank.count} fish in the tank.${tank.full ? ' The aquarium is full.' : ''}`;
  const water = swimmers.getBoundingClientRect();
  if (!isSample && (water.top + water.height * 0.1 < 0 || water.top >= innerHeight)) {
    pause.focus({ preventScroll: true });
    tankSection.scrollIntoView({ behavior: paused || motion.matches ? 'instant' : 'smooth' });
  }
}

function lightInk(image: HTMLCanvasElement): HTMLCanvasElement {
  const lit = document.createElement('canvas');
  lit.width = image.width + 12;
  lit.height = image.height + 12;
  const ctx = lit.getContext('2d');
  if (!ctx) return image;
  // A soft edge keeps dark ink readable against the water without filling the drawing.
  ctx.shadowColor = '#f9edb8';
  ctx.shadowBlur = 4;
  ctx.drawImage(image, 6, 6);
  return lit;
}

colors.forEach(button => button.addEventListener('click', () => {
  const color = button.dataset.color;
  if (!color) return;
  sketch.setColor(color);
  sketch.setTool('pen');
  eraser.setAttribute('aria-pressed', 'false');
  colors.forEach(swatch => swatch.setAttribute('aria-pressed', String(swatch === button)));
}));

eraser.addEventListener('click', () => {
  const enabled = eraser.getAttribute('aria-pressed') !== 'true';
  eraser.setAttribute('aria-pressed', String(enabled));
  sketch.setTool(enabled ? 'eraser' : 'pen');
});
undo.addEventListener('click', () => sketch.undo());
clear.addEventListener('click', () => sketch.clear());
release.addEventListener('click', () => {
  const image = sketch.snapshot();
  if (image) addFish(lightInk(image), false);
});
sample.addEventListener('click', () => addFish(specimen(specimenIndex++), true));
pause.addEventListener('click', () => {
  manuallyPaused = !paused;
  setPaused(manuallyPaused);
});
ripple.addEventListener('click', () => tank.ripple(0.5, 0.46));
swimmers.addEventListener('click', event => {
  const box = swimmers.getBoundingClientRect();
  tank.ripple((event.clientX - box.left) / box.width, (event.clientY - box.top) / box.height);
});
motion.addEventListener('change', event => setPaused(event.matches || manuallyPaused));

setPaused(paused);
for (let index = 0; index < 3; index++) tank.add(specimen(index));
syncTools();
