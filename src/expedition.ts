import { sites } from './survey';
import type { Site, Sighting } from './survey';

const storageKey = 'living-fishtank:survey:v1';

function discoveries(): Set<string> {
  try {
    const raw: unknown = JSON.parse(localStorage.getItem(storageKey) ?? '[]');
    if (Array.isArray(raw)) {
      const valid = new Set(sites.flatMap(site => site.sightings.map(sighting => sighting.id)));
      return new Set(raw.filter((id): id is string => typeof id === 'string' && valid.has(id)));
    }
  } catch { /* The guide remains usable if storage is blocked. */ }
  return new Set();
}

export function connectExpedition(
  root: HTMLElement,
  onSite: (site: Site) => void,
  onScan: (sighting: Sighting) => void,
): void {
  function get<T extends HTMLElement>(id: string): T {
    const el = root.querySelector<T>(`#${id}`);
    if (!el) throw new Error(`Missing #${id}`);
    return el;
  }

  const found = discoveries();
  const total = sites.reduce((count, site) => count + site.sightings.length, 0);
  const links = get('site-links');
  const beacons = get('beacons');
  const sonar = get<HTMLButtonElement>('sonar');
  const status = get('expedition-status');
  const guide = get<HTMLDialogElement>('field-guide');
  const siteLinks: HTMLButtonElement[] = [];
  const active = sites[0];
  if (!active) return;
  let site = active;

  function updateCount() {
    get('journal-count').textContent = `${found.size}/${total}`;
    siteLinks.forEach(link => {
      const destination = sites.find(entry => entry.id === link.dataset.site);
      const complete = destination?.sightings.every(entry => found.has(entry.id)) ?? false;
      link.classList.toggle('is-surveyed', complete);
      link.title = complete ? 'All contacts logged' : '';
    });
  }

  function announce(text: string) {
    status.hidden = false;
    status.textContent = text;
  }

  function label(button: HTMLButtonElement, sighting: Sighting, index: number) {
    const known = found.has(sighting.id);
    button.classList.toggle('is-logged', known);
    button.setAttribute('aria-label', known ? `Inspect ${sighting.name}` : `Scan contact ${index + 1}`);
    button.textContent = known ? '✓' : String(index + 1).padStart(2, '0');
  }

  function setSite(next: Site) {
    site = next;
    root.dataset.site = site.id;
    root.style.setProperty('--site-accent', site.accent);
    get('site-title').textContent = site.name;
    get('site-depth').textContent = `/ ${site.depth} m`;
    get('site-brief').textContent = `${site.tag} · ${site.depth} m`;
    siteLinks.forEach(link => link.setAttribute('aria-pressed', String(link.dataset.site === site.id)));
    status.hidden = true;
    beacons.replaceChildren();
    site.sightings.forEach((sighting, index) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'beacon';
      button.style.setProperty('--signal', sighting.color);
      button.style.left = `${sighting.x * 100}%`;
      button.style.top = `${sighting.y * 100}%`;
      label(button, sighting, index);
      button.addEventListener('click', () => {
        const fresh = !found.has(sighting.id);
        found.add(sighting.id);
        if (fresh) {
          try { localStorage.setItem(storageKey, JSON.stringify([...found])); } catch { /* Memory-only is fine. */ }
          updateCount();
          label(button, sighting, index);
        }
        announce(`${fresh ? 'Logged: ' : ''}${sighting.name} — ${sighting.note}`);
        onScan(sighting);
      });
      beacons.append(button);
    });
    onSite(site);
  }

  sites.forEach((destination, index) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'site-link';
    button.dataset.site = destination.id;
    const number = document.createElement('span');
    number.textContent = `0${index + 1}`;
    number.setAttribute('aria-hidden', 'true');
    button.append(number, destination.name);
    button.addEventListener('click', () => {
      if (destination !== site) {
        setSite(destination);
        announce(`${site.name} — ${site.description}`);
      }
    });
    siteLinks.push(button);
    links.append(button);
  });

  sonar.addEventListener('click', () => {
    const on = beacons.hidden;
    beacons.hidden = !on;
    sonar.setAttribute('aria-pressed', String(on));
    if (on) {
      announce(site.sightings.every(entry => found.has(entry.id))
        ? 'This site is fully surveyed. Select a checkmark to revisit a contact.'
        : 'Sonar online. Select a numbered contact to scan it.');
      beacons.querySelector<HTMLButtonElement>('.beacon')?.focus({ preventScroll: true });
    } else status.hidden = true;
  });

  get('journal-open').addEventListener('click', () => {
    get('guide-progress').textContent = found.size === total
      ? 'Survey complete. All dive sites catalogued.'
      : `${found.size} of ${total} contacts logged. Use sonar at each dive site to discover more.`;
    const content = get('guide-content');
    content.replaceChildren();
    for (const destination of sites) {
      const section = document.createElement('section');
      const heading = document.createElement('h3');
      heading.textContent = `${destination.name} · ${destination.depth} m`;
      const list = document.createElement('ul');
      for (const entry of destination.sightings) {
        const item = document.createElement('li');
        if (found.has(entry.id)) {
          const title = document.createElement('strong');
          const type = document.createElement('small');
          type.className = 'log-type';
          type.textContent = entry.kind === 'animal' ? 'Wildlife' : 'Find';
          title.textContent = entry.name;
          item.append(type, title, ` — ${entry.note}`);
        } else item.textContent = 'Unidentified contact';
        list.append(item);
      }
      section.append(heading, list);
      content.append(section);
    }
    guide.showModal();
  });

  updateCount();
  setSite(site);
}
