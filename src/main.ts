import { preloadAssets, reportMissingKeys } from './assets';
import { ERAS, formatEraLabel } from './eras';
import { FrameController } from './frame';
import { setupSound } from './sound';
import { allAssetKeys } from './scenes';
import { Timeline } from './timeline';
import type { Stop } from './tour';
import { validateScenes } from './validate';

const root = document.documentElement;
const frameEl = document.getElementById('frame')!;
const labelEl = document.getElementById('era-label')!;
const announcer = document.getElementById('announcer')!;
const track = document.getElementById('snap-track')!;
const guides = document.getElementById('guides')!;
const guidesRatio = document.getElementById('guides-ratio')!;
const rail = document.getElementById('rail')!;

validateScenes();

const frame = new FrameController(frameEl, ERAS.present.ratio);
let railButtons: HTMLButtonElement[] = [];
let railFill: HTMLElement | null = null;
let stopCount = 1;

/** Her çizimde: köşe etiketi, kadraj etiketi, ilerleme çubuğu, scroll ipucu. */
function onRender(pos: number, from: Stop, to: Stop | null, p: number): void {
  const a = ERAS[from.scene.era];
  const b = to ? ERAS[to.scene.era] : a;
  const ratio = `${frame.ratio.toFixed(2)}:1`;
  // Dönem değişirken etiket canlı değişir: "1968 → 1932 · 1.88:1".
  labelEl.textContent = to && a !== b && p > 0 ? `${a.label} → ${b.label} · ${ratio}` : formatEraLabel(p < 0.5 ? a : b);
  guidesRatio.textContent = ratio;
  railFill?.style.setProperty('--progress', String(pos / Math.max(1, stopCount - 1)));
  // Kaydırma sırasında en yakın durak dolu görünür.
  const nearest = Math.round(pos);
  railButtons.forEach((btn, i) => btn.classList.toggle('is-near', i === nearest));
  if (pos < 0.02) root.dataset.scrollHint = '';
  else delete root.dataset.scrollHint;
}

/** Bir durağa varılınca: duyuru, ilerleme çubuğu, ipuçları. */
function onLand(stop: Stop): void {
  const era = ERAS[stop.scene.era];
  announcer.textContent = [`${stop.index + 1} of ${stopCount}`, era.label, stop.label].join('. ');
  railButtons.forEach((btn, i) => {
    if (i === stop.index) btn.setAttribute('aria-current', 'step');
    else btn.removeAttribute('aria-current');
  });
  if (stop.scene.rotateHint) root.dataset.rotateHint = '';
  else delete root.dataset.rotateHint;
}

const timeline = new Timeline(frameEl, frame, track, { onRender, onLand });
stopCount = timeline.stops.length;
buildRail();
onLand(timeline.current);

setupSound(document.getElementById('sound') as HTMLButtonElement);
reportMissingKeys(allAssetKeys());
// SVG'ler yüklenince geçerli durağı görselle yeniden çiz.
void preloadAssets().then(() => timeline.refresh());

/** İlerleme çubuğu: her durak bir nokta. Odalar küçük nokta. Tıklayınca o durağa gider. */
function buildRail(): void {
  const list = document.createElement('ol');
  list.className = 'rail__list';
  railButtons = timeline.stops.map((stop) => {
    const li = document.createElement('li');
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `rail__dot rail__dot--d${stop.depth}`;
    btn.setAttribute('aria-label', stop.label);
    const name = document.createElement('span');
    name.className = 'rail__name';
    name.setAttribute('aria-hidden', 'true');
    name.textContent = stop.label;
    btn.append(name);
    btn.addEventListener('click', () => void timeline.jumpTo(stop.index, false));
    li.append(btn);
    list.append(li);
    return btn;
  });
  railFill = document.createElement('span');
  railFill.className = 'rail__fill';
  railFill.setAttribute('aria-hidden', 'true');
  rail.replaceChildren(railFill, list);
}

window.addEventListener('keydown', (e) => {
  if (e.altKey || e.ctrlKey || e.metaKey) return;
  if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
    e.preventDefault();
    void timeline.step(1);
  } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
    e.preventDefault();
    void timeline.step(-1);
  } else if (e.key === 'Escape') {
    exitRoom();
  } else if (e.key === 'g' || e.key === 'G') {
    toggleGuides();
  }
});

/** Odadan cepheye dönüş: dönüş durağına zoom-out. */
function exitRoom(): void {
  const parent = timeline.current.scene.parent;
  if (parent) void timeline.jumpTo(timeline.indexOf(parent, true));
}

/** Kadraj modu: merkez eksen, üçte bir çizgileri, oran etiketi. */
function toggleGuides(): void {
  guides.hidden = !guides.hidden;
  announcer.textContent = guides.hidden ? 'Framing guides off' : 'Framing guides on';
}

// Tıklama yalnızca düğmelerde çalışır: pencere, Back, Replay.
frameEl.addEventListener('click', (e) => {
  const el = (e.target as Element).closest<HTMLElement>('[data-action]');
  if (!el) return;
  if (el.dataset.action === 'enter' && el.dataset.to) void timeline.jumpTo(timeline.indexOf(el.dataset.to));
  else if (el.dataset.action === 'exit') exitRoom();
  else if (el.dataset.action === 'replay') void timeline.jumpTo(0);
});
