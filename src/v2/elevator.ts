import { gsap } from 'gsap';
import { ERAS } from '../eras';
import type { FrameController } from '../frame';
import { FADE_MOTION, WHIP_MOTION, ZOOM_MOTION, prefersReducedMotion } from '../motion';
import { applyPalette } from '../palettes';
import { renderScene } from '../render';
import type { Scene } from '../scenes';
import { clearWhipBlur, fadePlayer, measureIn, resetLayer, whipPlayer, zoomPlayer, type Player } from '../transitions';
import { FLOORS, buildRide, type Floor, type Ride } from './hotel';
import { renderSection, type Section } from './section';

/** Asansörün bir kat boyunca hareket süresi (klavye ve gösterge için). */
const MS_PER_FLOOR = 650;
const MAX_RIDE_MS = 2400;

export interface ElevatorHooks {
  /** Her çizimde: kat seviyesi (ara değer olabilir), iki kat ve ilerleme. */
  onRender(level: number, from: Floor, to: Floor | null, p: number, ratio: number): void;
  onLand(ride: Ride): void;
  onRoom(scene: Scene | null, floor: Floor): void;
}

interface OpenRoom {
  floor: Floor;
  index: number;
  layer: HTMLElement;
}

function tween(durationMs: number, ease: string, apply: (p: number) => void): Promise<void> {
  const state = { p: 0 };
  return new Promise((resolve) => {
    gsap.to(state, { p: 1, duration: durationMs / 1000, ease, onUpdate: () => apply(state.p), onComplete: () => resolve() });
  });
}

const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;

/**
 * Asansör: kaydırma kamerayı katlar arasında dikey taşır. Dönem değişen katlar arasında
 * oran ve palet de kaydırmayla birlikte değişir. Odaya zoom ile girilir, Esc ile çıkılır.
 */
export class Elevator {
  readonly ride: Ride[] = buildRide();
  private readonly sections: HTMLElement[];
  private readonly section: Section;
  private readonly maxLevel = Math.max(...FLOORS.map((f) => f.level));
  private landed = -1;
  private animating = false;
  private room: OpenRoom | null = null;
  private raf = 0;
  private readonly root = document.documentElement;

  constructor(
    private readonly frameEl: HTMLElement,
    private readonly frame: FrameController,
    track: HTMLElement,
    private readonly hooks: ElevatorHooks,
  ) {
    this.sections = this.ride.map((r) => {
      const el = document.createElement('div');
      el.className = 'snap';
      el.dataset.floor = r.floor.id;
      return el;
    });
    track.replaceChildren(...this.sections);

    this.section = renderSection(FLOORS);
    frameEl.append(this.section.layer);

    history.scrollRestoration = 'manual';
    window.scrollTo({ top: 0, behavior: 'instant' });
    window.addEventListener('scroll', this.onScroll, { passive: true });
    window.addEventListener('resize', () => {
      if (!this.room) this.renderAt(this.readScroll());
    });
    this.renderAt(0);
  }

  get current(): Ride {
    return this.ride[Math.max(0, this.landed)];
  }

  get inRoom(): boolean {
    return this.room !== null;
  }

  // --- asansör ---

  /** ↑/↓: komşu durağa kaydırarak gider. */
  step(delta: 1 | -1): Promise<void> {
    return this.rideTo(this.landed + delta);
  }

  /** Kat göstergesi: o kata en yakın durağa gider. Asansör aradaki katlardan geçer. */
  goToLevel(level: number): Promise<void> {
    let best = -1;
    this.ride.forEach((r, i) => {
      if (r.floor.level === level && (best < 0 || Math.abs(i - this.landed) < Math.abs(best - this.landed))) best = i;
    });
    return this.rideTo(best);
  }

  private async rideTo(target: number): Promise<void> {
    if (this.animating || this.room || target < 0 || target >= this.ride.length || target === this.landed) return;
    const floors = Math.abs(this.ride[target].floor.level - this.current.floor.level) || 1;
    const durationMs = prefersReducedMotion() ? FADE_MOTION.durationMs : Math.min(MAX_RIDE_MS, floors * MS_PER_FLOOR);
    const y0 = window.scrollY;
    const y1 = this.topOf(target);
    const from = this.readScroll();

    this.animating = true;
    this.root.style.scrollSnapType = 'none';
    await tween(durationMs, 'power2.inOut', (p) => {
      window.scrollTo(0, lerp(y0, y1, p));
      this.renderAt(lerp(from, target, p));
    });
    window.scrollTo(0, y1);
    this.renderAt(target);
    requestAnimationFrame(() => this.root.style.removeProperty('scroll-snap-type'));
    this.animating = false;
  }

  private onScroll = (): void => {
    if (this.animating || this.room) return;
    cancelAnimationFrame(this.raf);
    this.raf = requestAnimationFrame(() => this.renderAt(this.readScroll()));
  };

  private readScroll(): number {
    const y = window.scrollY;
    const s = this.sections;
    for (let i = 0; i < s.length - 1; i++) {
      const top = s[i].offsetTop;
      const next = s[i + 1].offsetTop;
      if (y < next) return i + Math.max(0, (y - top) / (next - top));
    }
    return s.length - 1;
  }

  private topOf(i: number): number {
    return this.sections[i].offsetTop;
  }

  /** pos: tur konumu. İki durak arasında kat seviyesi, oran ve palet ara değer alır. */
  private renderAt(pos: number): void {
    const last = this.ride.length - 1;
    const clamped = Math.min(Math.max(pos, 0), last);
    const i = Math.min(Math.floor(clamped), last);
    const p = clamped - i;
    const a = this.ride[i].floor;
    const b = i < last ? this.ride[i + 1].floor : null;

    // Reduced motion: bina kaymaz, kat ortada bir kerede değişir.
    const level = b ? (prefersReducedMotion() ? (p < 0.5 ? a.level : b.level) : lerp(a.level, b.level, p)) : a.level;
    this.setLevel(level);

    const ea = ERAS[a.era];
    const eb = ERAS[(b ?? a).era];
    const t = prefersReducedMotion() ? (p < 0.5 ? 0 : 1) : p;
    this.frame.set(ea.ratio, eb.ratio, t);
    applyPalette(this.root, ea.palette, eb.palette, t);
    this.hooks.onRender(level, a, b, p, this.frame.ratio);

    const at = p < 0.002 ? i : p > 0.998 ? i + 1 : -1;
    if (at >= 0 && at !== this.landed) {
      this.landed = at;
      this.setActiveFloor(this.ride[at].floor.id);
      this.hooks.onLand(this.ride[at]);
    }
  }

  /** Tab tuşu yalnızca bulunulan kattaki odalara gider. */
  private setActiveFloor(floorId: string): void {
    this.section.building.querySelectorAll<HTMLElement>('.floor').forEach((row) => {
      row.inert = row.dataset.floor !== floorId;
    });
  }

  /** Odada ‹ › düğmeleri: aynı kattaki komşu odalar. Uçta ilgili düğme yok. */
  private addRoomNav(layer: HTMLElement, floor: Floor, index: number): void {
    const add = (delta: 1 | -1): void => {
      const target = floor.rooms[index + delta];
      if (!target) return;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `room-nav room-nav--${delta > 0 ? 'next' : 'prev'}`;
      btn.dataset.action = delta > 0 ? 'room-next' : 'room-prev';
      btn.textContent = delta > 0 ? '›' : '‹';
      btn.setAttribute('aria-label', `${delta > 0 ? 'Next' : 'Previous'} room: ${target.title || `Room ${index + delta + 1}`}`);
      layer.append(btn);
    };
    add(-1);
    add(1);
    const count = document.createElement('p');
    count.className = 'room-count';
    count.textContent = `${index + 1} / ${floor.rooms.length}`;
    layer.append(count);
  }

  /** Kamera kabini izler: bina, istenen kat çerçevenin ortasına gelecek kadar kayar. */
  private setLevel(level: number): void {
    const n = FLOORS.length;
    this.section.building.style.transform = `translateY(${(-(this.maxLevel - level) / n) * 100}%)`;
  }

  // --- odalar ---

  /** Kesitteki odaya zoom. Kaydırma oda açıkken kilitlidir. */
  async openRoom(floorId: string, index: number): Promise<void> {
    if (this.animating || this.room) return;
    const floor = FLOORS.find((f) => f.id === floorId);
    const cell = this.section.cell(floorId, index);
    if (!floor || !cell || floor.id !== this.current.floor.id) return;

    const scene = floor.rooms[index];
    const layer = renderScene(scene);
    this.addRoomNav(layer, floor, index);
    this.frameEl.append(layer);
    resetLayer(this.section.layer);
    const player: Player = prefersReducedMotion()
      ? fadePlayer(this.section.layer, layer)
      : zoomPlayer(this.section.layer, layer, measureIn(this.frameEl, cell));

    this.animating = true;
    this.root.style.overflow = 'hidden';
    await this.play(player, floor.era, scene.era, ZOOM_MOTION.durationMs, ZOOM_MOTION.gsapEase);
    this.room = { floor, index, layer };
    this.section.layer.inert = true;
    this.animating = false;
    this.hooks.onRoom(scene, floor);
    layer.querySelector<HTMLElement>('[data-action="exit"]')?.focus({ preventScroll: true });
  }

  /** Odadan kesite zoom-out. Hedef, o anki odanın hücresi. */
  async closeRoom(): Promise<void> {
    if (this.animating || !this.room) return;
    const { floor, index, layer } = this.room;
    const cell = this.section.cell(floor.id, index);

    resetLayer(this.section.layer);
    resetLayer(layer);
    const zoom = prefersReducedMotion() || !cell ? null : zoomPlayer(this.section.layer, layer, measureIn(this.frameEl, cell));
    const player: Player = zoom ? (p) => zoom(1 - p) : fadePlayer(layer, this.section.layer);

    this.animating = true;
    await this.play(player, floor.rooms[index].era, floor.era, ZOOM_MOTION.durationMs, ZOOM_MOTION.gsapEase);
    layer.remove();
    resetLayer(this.section.layer);
    this.room = null;
    this.section.layer.inert = false;
    this.root.style.removeProperty('overflow');
    this.animating = false;
    this.hooks.onRoom(null, floor);
    this.renderAt(this.readScroll());
    cell?.focus({ preventScroll: true });
  }

  /** Odadayken ←/→: aynı kattaki komşu odaya whipPan. */
  async roomStep(delta: 1 | -1): Promise<void> {
    if (this.animating || !this.room) return;
    const { floor, index, layer } = this.room;
    const next = index + delta;
    if (next < 0 || next >= floor.rooms.length) return;

    const scene = floor.rooms[next];
    const nextLayer = renderScene(scene);
    this.addRoomNav(nextLayer, floor, next);
    this.frameEl.append(nextLayer);
    const player = prefersReducedMotion() ? fadePlayer(layer, nextLayer) : whipPlayer(layer, nextLayer, delta);
    const motion = prefersReducedMotion() ? FADE_MOTION : WHIP_MOTION;

    this.animating = true;
    await this.play(player, floor.rooms[index].era, scene.era, motion.durationMs, motion.gsapEase);
    layer.remove();
    resetLayer(nextLayer);
    clearWhipBlur();
    this.room = { floor, index: next, layer: nextLayer };
    this.animating = false;
    this.hooks.onRoom(scene, floor);
    nextLayer.querySelector<HTMLElement>('[data-action="exit"]')?.focus({ preventScroll: true });
  }

  /** Zamanlı geçiş: içerik, oran ve palet birlikte ilerler. */
  private play(player: Player, fromEra: Scene['era'], toEra: Scene['era'], ms: number, ease: string): Promise<void> {
    const a = ERAS[fromEra];
    const b = ERAS[toEra];
    const floor = this.current.floor;
    return tween(prefersReducedMotion() ? FADE_MOTION.durationMs : ms, ease, (p) => {
      const t = prefersReducedMotion() ? (p < 0.5 ? 0 : 1) : p;
      this.frame.set(a.ratio, b.ratio, t);
      applyPalette(this.root, a.palette, b.palette, t);
      player(p);
      this.hooks.onRender(floor.level, floor, null, 0, this.frame.ratio);
    });
  }
}
