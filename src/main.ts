import { preloadAssets, reportMissingKeys } from './assets';
import { Engine } from './engine';
import { ERAS, formatEraLabel } from './eras';
import { FrameController } from './frame';
import { applyMotionTokens } from './motion';
import { applyPalette } from './palettes';
import { SCENES, allAssetKeys, type Scene } from './scenes';
import { ScrollSnap } from './scroll';
import { setupSound } from './sound';
import { validateScenes } from './validate';

const root = document.documentElement;
const frameEl = document.getElementById('frame')!;
const labelEl = document.getElementById('era-label')!;
const announcer = document.getElementById('announcer')!;
const track = document.getElementById('snap-track')!;
const guides = document.getElementById('guides')!;
const guidesRatio = document.getElementById('guides-ratio')!;

applyMotionTokens(root);
validateScenes();

const start = SCENES[0];
const frame = new FrameController(frameEl, ERAS[start.era].ratio);
let scroll: ScrollSnap | null = null;

function onSceneChange(scene: Scene): void {
  const era = ERAS[scene.era];
  applyPalette(root, era.palette);
  labelEl.textContent = formatEraLabel(era);
  announcer.textContent = [`Sahne ${scene.id}, ${era.label}`, scene.title].filter(Boolean).join('. ');
  guidesRatio.textContent = `${era.ratio.toFixed(2)}:1`;
  if (scene.rotateHint) root.dataset.rotateHint = '';
  else delete root.dataset.rotateHint;
  scroll?.follow(scene);
}

const engine = new Engine(frameEl, frame, onSceneChange, start);
scroll = new ScrollSnap(track, engine);

setupSound(document.getElementById('sound') as HTMLButtonElement);

reportMissingKeys(allAssetKeys());
// SVG'ler yüklenince geçerli sahneyi görselle yeniden çiz.
void preloadAssets().then(() => engine.refresh());

window.addEventListener('keydown', (e) => {
  if (e.key === 'ArrowRight') {
    e.preventDefault();
    void engine.step(1);
  } else if (e.key === 'ArrowLeft') {
    e.preventDefault();
    void engine.step(-1);
  } else if (e.key === 'Escape') {
    void engine.exit();
  } else if ((e.key === 'g' || e.key === 'G') && !e.ctrlKey && !e.metaKey && !e.altKey) {
    toggleGuides();
  }
});

/** Kadraj modu: merkez eksen, üçte bir çizgileri, oran etiketi. */
function toggleGuides(): void {
  guides.hidden = !guides.hidden;
  announcer.textContent = guides.hidden ? 'Kadraj modu kapalı' : 'Kadraj modu açık';
}

// Düğme dışına tıklama sonraki sahneyi (odada sonraki odayı) açar.
frameEl.addEventListener('click', (e) => {
  const el = (e.target as Element).closest<HTMLElement>('[data-action]');
  if (!el) void engine.step(1);
  else if (el.dataset.action === 'enter' && el.dataset.to) void engine.enter(el.dataset.to);
  else if (el.dataset.action === 'exit') void engine.exit();
});
