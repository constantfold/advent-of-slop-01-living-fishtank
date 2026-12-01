import './style.css';
import { Sketch } from './sketch';
import { specimen } from './specimens';
import { Tank } from './tank';
import { Reef } from './reef';
import { Lighting } from './lighting';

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
const nightSwitch = element<HTMLButtonElement>('light-mode');
const studio = element('studio');
const openStudio = element<HTMLButtonElement>('open-studio');
const closeStudio = element<HTMLButtonElement>('close-studio');
const fullscreen = element<HTMLButtonElement>('fullscreen');
const page = document.querySelector<HTMLElement>('.page');
const colors = [...document.querySelectorAll<HTMLButtonElement>('[data-color]')];
const motion = matchMedia('(prefers-reduced-motion: reduce)');
const reef = new Reef(element<HTMLCanvasElement>('reef'));
const lighting = new Lighting(element<HTMLCanvasElement>('lighting'));
let lastVisualTime = -1;
let lastVisualNight = false;
const tank = new Tank(swimmers, size => {
  count.textContent = `${size} fish`;
}, (time, night) => {
  if (time > lastVisualTime && time - lastVisualTime < 1 / 32 && night === lastVisualNight) return;
  lastVisualTime = time;
  lastVisualNight = night;
  reef.draw(time, night);
  lighting.draw(time, night);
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
  const water = swimmers.getBoundingClientRect();
  if (!isSample && (water.top + water.height * 0.21 < 30 || water.top >= innerHeight)) {
    pause.focus({ preventScroll: true });
    tankSection.scrollIntoView({ behavior: 'instant' });
  }
  if (!tank.add(image, !isSample)) {
    return;
  }
  if (!isSample) sketch.clear();
  syncTools();
  seeTank.hidden = false;
  const action = isSample ? 'Sample added.' : 'Fish released!';
  notice.textContent = `${action} ${tank.count} fish in the tank.${tank.full ? ' The aquarium is full.' : ''}`;
}

function lightInk(image: HTMLCanvasElement): HTMLCanvasElement {
  const lit = document.createElement('canvas');
  const edge = Math.max(2, Math.ceil(Math.max(image.width, image.height) / 64));
  lit.width = image.width + edge * 2;
  lit.height = image.height + edge * 2;
  const outline = document.createElement('canvas');
  outline.width = image.width;
  outline.height = image.height;
  const mask = outline.getContext('2d');
  const ctx = lit.getContext('2d');
  if (!ctx || !mask) return image;
  // Give dark ink a thin light edge without filling the shape.
  mask.drawImage(image, 0, 0);
  mask.globalCompositeOperation = 'source-in';
  mask.fillStyle = '#e9ddad';
  mask.fillRect(0, 0, outline.width, outline.height);
  for (let i = 0; i < 8; i++) {
    const angle = i * Math.PI / 4;
    ctx.drawImage(outline, edge + edge * Math.cos(angle), edge + edge * Math.sin(angle));
  }
  ctx.drawImage(image, edge, edge);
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
nightSwitch.addEventListener('click', () => {
  const night = nightSwitch.getAttribute('aria-pressed') !== 'true';
  nightSwitch.setAttribute('aria-pressed', String(night));
  if (page) page.dataset.light = night ? 'night' : 'sunlight';
  tank.setNight(night);
});

function showStudio(open: boolean) {
  studio.hidden = !open;
  openStudio.hidden = open;
  if (page) page.classList.toggle('is-cinema', !open);
  openStudio.setAttribute('aria-expanded', String(open));
  (open ? closeStudio : openStudio).focus();
}
openStudio.addEventListener('click', () => showStudio(true));
closeStudio.addEventListener('click', () => showStudio(false));
if (page && document.fullscreenEnabled) {
  fullscreen.hidden = false;
  fullscreen.addEventListener('click', async () => {
    try {
      if (document.fullscreenElement === page) await document.exitFullscreen();
      else await page.requestFullscreen();
    } catch {
      fullscreen.title = 'Full screen is unavailable in this browser window';
    }
  });
  document.addEventListener('fullscreenchange', () => {
    const active = document.fullscreenElement === page;
    fullscreen.setAttribute('aria-pressed', String(active));
    fullscreen.setAttribute('aria-label', active ? 'Exit full screen' : 'Full screen');
  });
}
ripple.addEventListener('click', () => tank.ripple(0.5, 0.46));
swimmers.addEventListener('click', event => {
  const box = swimmers.getBoundingClientRect();
  tank.ripple((event.clientX - box.left) / box.width, (event.clientY - box.top) / box.height);
});
motion.addEventListener('change', event => setPaused(event.matches || manuallyPaused));

setPaused(paused);
for (let index = 0; index < 3; index++) tank.add(specimen(index));
syncTools();
