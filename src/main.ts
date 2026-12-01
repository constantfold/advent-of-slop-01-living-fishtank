import './style.css';
import { Sketch } from './sketch';
import { specimen } from './specimens';
import { Tank } from './tank';
import { Reef } from './reef';
import { Lighting } from './lighting';
import { connectExpedition } from './expedition';
import { paintKelp } from './kelp-world';
import { paintWreck } from './wreck-world';
import { paintTrench } from './trench-world';
import { OceanAudio } from './ocean-audio';
import type { SiteId } from './survey';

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
const sound = element<HTMLButtonElement>('sound');
const page = document.querySelector<HTMLElement>('.page');
const colors = [...document.querySelectorAll<HTMLButtonElement>('[data-color]')];
const motion = matchMedia('(prefers-reduced-motion: reduce)');
const reef = new Reef(element<HTMLCanvasElement>('reef'));
const lighting = new Lighting(element<HTMLCanvasElement>('lighting'));
const world = element<HTMLCanvasElement>('world');
const worldContext = world.getContext('2d');
const builders = { kelp: paintKelp, wreck: paintWreck, trench: paintTrench };
const audio = new OceanAudio();
const scenes = new Map<SiteId, HTMLCanvasElement>();
const glass = tankSection.querySelector('.glass');
let descent: Animation | undefined;
let destination: SiteId = 'reef';
let lastVisualTime = -1;
let lastVisualNight = false;
const tank = new Tank(swimmers, size => {
  count.textContent = `${size} fish`;
}, (time, night) => {
  if (time > lastVisualTime && time - lastVisualTime < 1 / 32 && night === lastVisualNight) return;
  lastVisualTime = time;
  lastVisualNight = night;
  if (destination === 'reef') reef.draw(time, night);
  lighting.draw(time, night || destination === 'wreck' || destination === 'trench');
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
  if (value) descent?.cancel();
  tank.setPaused(value);
  ripple.disabled = value;
  if (page) page.dataset.motion = value ? 'paused' : 'running';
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

sound.addEventListener('click', async () => {
  sound.disabled = true;
  try {
    const enabled = await audio.setEnabled(sound.getAttribute('aria-pressed') !== 'true');
    sound.setAttribute('aria-pressed', String(enabled));
  } catch {
    sound.title = 'Ocean sound is unavailable in this browser window';
    sound.setAttribute('aria-pressed', 'false');
  } finally {
    sound.disabled = false;
  }
});

if (page) connectExpedition(page, site => {
  if (site.id !== destination && !paused && !motion.matches) {
    descent?.cancel();
    descent = glass?.animate([{ backgroundColor: '#010e1bcd' }, { backgroundColor: 'transparent' }], { duration: 750, easing: 'ease-out' });
  }
  destination = site.id;
  audio.setSite(destination);
  if (destination !== 'reef' && worldContext) {
    let scene = scenes.get(destination);
    if (!scene) {
      scene = document.createElement('canvas');
      scene.width = world.width;
      scene.height = world.height;
      const context = scene.getContext('2d');
      if (context) builders[destination](context);
      scenes.set(destination, scene);
    }
    worldContext.clearRect(0, 0, world.width, world.height);
    worldContext.drawImage(scene, 0, 0);
  }
  tank.setSite(destination);
}, sighting => {
  tank.ripple(sighting.x, sighting.y);
  audio.ping();
});

setPaused(paused);
for (let index = 0; index < 3; index++) tank.add(specimen(index));
syncTools();
