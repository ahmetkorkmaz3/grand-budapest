import { preloadAssets } from './assets';
import { ERAS, formatEraLabel } from './eras';
import { FrameController } from './frame';
import { renderDial } from './dial';
import { HotelTour, type RenderState } from './elevator';
import { FLOORS, type Stop } from './hotel';
import { setupIntro } from './intro';
import { renderPartCard } from './partCard';

const root = document.documentElement;
const frameEl = document.getElementById('frame')!;
const labelEl = document.getElementById('era-label')!;
const announcer = document.getElementById('announcer')!;
const track = document.getElementById('snap-track')!;
const guides = document.getElementById('guides')!;
const guidesRatio = document.getElementById('guides-ratio')!;
const guidesToggle = document.getElementById('guides-toggle')!;

const frame = new FrameController(frameEl, ERAS['1968'].ratio);

// Gösterge çerçevenin içinde, üstte ortada durur: kameranın bir parçası.
// Dar dikey ekranda çerçeve alçak olduğu için gösterge çerçevenin üstündeki banda geçer.
const dialHost = document.getElementById('dial')!;
const stage = frameEl.parentElement!;
const narrow = window.matchMedia('(max-width: 600px) and (orientation: portrait)');
const placeDial = (): void => {
  if (narrow.matches) stage.insertBefore(dialHost, frameEl);
  else frameEl.append(dialHost);
};
placeDial();
narrow.addEventListener('change', placeDial);

let tour: HotelTour;
const dial = renderDial(dialHost, FLOORS, (level) => {
  const floor = FLOORS.find((f) => f.level === level);
  if (floor) void tour.jumpTo(tour.sectionStopOf(floor.id));
});
const partCard = renderPartCard(frameEl);

/** Her çizimde: köşe etiketi, gösterge, başlık kartı, ipuçları. */
function onRender(s: RenderState): void {
  const a = ERAS[s.eraA];
  const b = ERAS[s.eraB];
  const r = `${s.ratio.toFixed(2)}:1`;
  labelEl.textContent = a !== b && s.t > 0 && s.t < 1 ? `${a.label} → ${b.label} · ${r}` : formatEraLabel(s.t < 0.5 ? a : b);
  guidesRatio.textContent = labelEl.textContent;
  dial.set(s.level);
  if (s.card) partCard.update(s.card.from, s.card.to, s.card.p);
  else partCard.update(FLOORS[0], null, 0);
  root.toggleAttribute('data-in-room', s.roomVisible);
  root.toggleAttribute('data-scroll-hint', s.pos < 0.02);
}

/** Bir durağa varılınca: duyuru, gösterge, yan çevir ipucu. */
function onLand(stop: Stop): void {
  dial.setCurrent(stop.floor.level);
  const era = stop.room === null ? stop.floor.era : stop.floor.rooms[stop.room].era;
  // 2.39 oranlı lobide dar dikey ekranda "yan çevir" ipucu.
  root.toggleAttribute('data-rotate-hint', era === '1968');
  if (stop.room === null) {
    announcer.textContent = stop.floor.level === 0 ? 'Lobby.' : `Floor ${stop.floor.level}. ${stop.floor.plate}.`;
  } else {
    const n = stop.ride.rooms.indexOf(stop.room) + 1;
    announcer.textContent = `${stop.floor.plate}, room ${n} of ${stop.ride.rooms.length}. ${stop.label}.`;
  }
}

tour = new HotelTour(frameEl, frame, track, { onRender, onLand });
onLand(tour.current);
// Yalnızca geliştirme: tarayıcı konsolunda test için.
if (import.meta.env.DEV) (window as unknown as { __tour: HotelTour }).__tour = tour;
void preloadAssets();

const intro = setupIntro(document.getElementById('intro') as HTMLDialogElement, document.getElementById('intro-open')!);

/** Kadraj modu: G tuşu veya köşedeki Guides düğmesi. */
let guidesOn = false;
function setGuides(on: boolean): void {
  guidesOn = on;
  guides.hidden = !on;
  guidesToggle.setAttribute('aria-pressed', String(on));
  announcer.textContent = on ? 'Framing guides on' : 'Framing guides off';
}
guidesToggle.addEventListener('click', () => setGuides(!guidesOn));

/** Odadan o katın kesitine dönüş. */
function backToFloor(): void {
  const stop = tour.current;
  if (stop.room !== null) void tour.jumpTo(tour.sectionStopOf(stop.floor.id));
}

window.addEventListener('keydown', (e) => {
  if (e.altKey || e.ctrlKey || e.metaKey) return;
  // Kullanım penceresi açıkken tuşlar pencereye aittir (Esc pencereyi kapatır).
  if (intro.isOpen) return;
  if (e.key === '?') {
    e.preventDefault();
    intro.open();
    return;
  }
  if (e.key === 'ArrowDown' || e.key === 'ArrowRight') {
    e.preventDefault();
    void tour.step(1);
  } else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') {
    e.preventDefault();
    void tour.step(-1);
  } else if (e.key === 'Escape') {
    backToFloor();
  } else if (e.key === 'g' || e.key === 'G') {
    setGuides(!guidesOn);
  }
});

// Tıklama yalnızca düğmelerde çalışır: oda hücresi, Back, ‹ ›, Replay.
frameEl.addEventListener('click', (e) => {
  const el = (e.target as Element).closest<HTMLElement>('[data-action]');
  if (!el) return;
  const action = el.dataset.action;
  if (action === 'room' && el.dataset.floor) void tour.jumpTo(tour.roomStopOf(el.dataset.floor, Number(el.dataset.room)));
  else if (action === 'exit') backToFloor();
  else if (action === 'step-next') void tour.step(1);
  else if (action === 'step-prev') void tour.step(-1);
  else if (action === 'replay') void tour.jumpTo(0);
});

// Telefonda odadayken yatay parmak hareketi komşu durağa gider. Dikey hareket kaydırmadır.
const SWIPE_MIN = 50;
let touchStart: { x: number; y: number } | null = null;
window.addEventListener(
  'touchstart',
  (e) => {
    const t = e.touches[0];
    touchStart = t ? { x: t.clientX, y: t.clientY } : null;
  },
  { passive: true },
);
window.addEventListener(
  'touchend',
  (e) => {
    const t = e.changedTouches[0];
    if (!touchStart || !t || intro.isOpen || tour.current.room === null) return;
    const dx = t.clientX - touchStart.x;
    const dy = t.clientY - touchStart.y;
    touchStart = null;
    if (Math.abs(dx) > SWIPE_MIN && Math.abs(dx) > Math.abs(dy)) void tour.step(dx < 0 ? 1 : -1);
  },
  { passive: true },
);
