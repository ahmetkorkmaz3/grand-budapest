import { preloadAssets } from '../assets';
import { ERAS, formatEraLabel } from '../eras';
import { FrameController } from '../frame';
import { registerV2Assets } from './assets.v2';
import { renderDial } from './dial';
import { renderPartCard } from './partCard';
import { Elevator } from './elevator';
import { FLOORS, type Floor, type Ride } from './hotel';

const root = document.documentElement;
const frameEl = document.getElementById('frame')!;
const labelEl = document.getElementById('era-label')!;
const announcer = document.getElementById('announcer')!;
const track = document.getElementById('snap-track')!;
const guides = document.getElementById('guides')!;
const guidesRatio = document.getElementById('guides-ratio')!;

registerV2Assets();
const frame = new FrameController(frameEl, ERAS['1968'].ratio);

// Gösterge çerçevenin içinde, üstte ortada durur: kameranın bir parçası.
const dialHost = document.getElementById('dial')!;
frameEl.append(dialHost);
const dial = renderDial(dialHost, FLOORS, (level) => void elevator.goToLevel(level));
const partCard = renderPartCard(frameEl);

function onRender(level: number, from: Floor, to: Floor | null, p: number, ratio: number): void {
  const a = ERAS[from.era];
  const b = to ? ERAS[to.era] : a;
  const r = `${ratio.toFixed(2)}:1`;
  labelEl.textContent = to && a !== b && p > 0 ? `${a.label} → ${b.label} · ${r}` : `${formatEraLabel(p < 0.5 ? a : b)}`;
  guidesRatio.textContent = r;
  dial.set(level);
  partCard.update(from, to, p);
  if (level < 0.02 && elevator?.current.index === 0) root.dataset.scrollHint = '';
  else delete root.dataset.scrollHint;
}

function onLand(ride: Ride): void {
  dial.setCurrent(ride.floor.level);
  const end = ride.index === elevator?.ride.length - 1;
  announcer.textContent = ride.floor.level === 0 ? (end ? 'Lobby. End of the ride.' : 'Lobby.') : `Floor ${ride.floor.level}. ${ride.floor.plate}.`;
}

let elevator: Elevator;
elevator = new Elevator(frameEl, frame, track, {
  onRender,
  onLand,
  onRoom(scene, floor) {
    root.toggleAttribute('data-in-room', !!scene);
    announcer.textContent = scene ? scene.title || 'Room' : floor.plate;
  },
});
onLand(elevator.current);

void preloadAssets();

window.addEventListener('keydown', (e) => {
  if (e.altKey || e.ctrlKey || e.metaKey) return;
  if (elevator.inRoom) {
    if (e.key === 'ArrowRight') void elevator.roomStep(1);
    else if (e.key === 'ArrowLeft') void elevator.roomStep(-1);
    else if (e.key === 'Escape') void elevator.closeRoom();
    else return;
    e.preventDefault();
    return;
  }
  if (e.key === 'ArrowDown') {
    e.preventDefault();
    void elevator.step(1);
  } else if (e.key === 'ArrowUp') {
    e.preventDefault();
    void elevator.step(-1);
  } else if (e.key === 'g' || e.key === 'G') {
    guides.hidden = !guides.hidden;
  }
});

frameEl.addEventListener('click', (e) => {
  const el = (e.target as Element).closest<HTMLElement>('[data-action]');
  if (!el) return;
  if (el.dataset.action === 'room' && el.dataset.floor) void elevator.openRoom(el.dataset.floor, Number(el.dataset.room));
  else if (el.dataset.action === 'exit') void elevator.closeRoom();
});
