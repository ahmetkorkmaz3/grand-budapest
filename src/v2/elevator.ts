import { gsap } from 'gsap';
import { ERAS, type EraId } from '../eras';
import type { FrameController } from '../frame';
import { FADE_MOTION, WHIP_MOTION, ZOOM_MOTION, prefersReducedMotion } from '../motion';
import { applyPalette } from '../palettes';
import { renderScene } from '../render';
import {
  clearWhipBlur,
  fadePlayer,
  measureIn,
  resetLayer,
  whipPlayer,
  zoomPlayer,
  type Player,
} from '../transitions';
import { FLOORS, buildStops, type Floor, type Stop } from './hotel';
import { renderSection, type Section } from './section';

/** Asansörün bir kat boyunca hareket süresi (klavye, gösterge ve atlamalar için). */
const MS_PER_FLOOR = 650;
const MAX_RIDE_MS = 2400;

/** Her çizimde main.ts'e giden durum. */
export interface RenderState {
  /** Tur konumu (0 … durak sayısı - 1). */
  pos: number;
  /** Asansörün kat seviyesi, ara değer olabilir. */
  level: number;
  eraA: EraId;
  eraB: EraId;
  /** eraA'dan eraB'ye ilerleme. */
  t: number;
  ratio: number;
  /** Asansör bir kattan ötekine giderken: başlık kartı için. */
  card: { from: Floor; to: Floor; p: number } | null;
  /** Bir oda fotoğrafı görünüyor mu (gösterge ve ipuçları gizlenir). */
  roomVisible: boolean;
}

export interface TourHooks {
  onRender(state: RenderState): void;
  onLand(stop: Stop): void;
}

/** Bir geçişin bir parçası. Faz kendi başlangıç durumunu kurar ve q (0–1) ile ilerler. */
interface Phase {
  setup(): void;
  apply(q: number): void;
  eras: [EraId, EraId];
  levels: [number, number];
  card: [Floor, Floor] | null;
  /** Bu fazda oda fotoğrafı görünüyor mu: true, false veya q'ya göre. */
  roomVisible: (q: number) => boolean;
  /** Klavye ve atlama süresi. */
  ms: number;
  ease: string;
}

interface Pair {
  key: string;
  phases: Phase[];
  active: number;
}

function tween(durationMs: number, ease: string, apply: (p: number) => void): Promise<void> {
  const state = { p: 0 };
  // İlk durum hemen uygulanır. Yoksa yeni katman ilk GSAP karesine kadar son hâliyle görünür.
  apply(0);
  return new Promise((resolve) => {
    gsap.to(state, { p: 1, duration: durationMs / 1000, ease, onUpdate: () => apply(state.p), onComplete: () => resolve() });
  });
}

const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;

/**
 * Otel turu. Kaydırma her şeyi yönetir: asansör katlar arasında gider, kesitten odaya
 * zoom yapılır, odalar arasında whipPan, son odadan sonra zoom-out ve bir sonraki kat.
 * İki durak arasındaki kaydırma oranı geçişin ilerlemesidir. Geri kaydırma geçişi tersine oynatır.
 */
export class HotelTour {
  readonly stops: Stop[] = buildStops();
  private readonly sections: HTMLElement[];
  private readonly section: Section;
  private readonly maxLevel = Math.max(...FLOORS.map((f) => f.level));
  private readonly rooms = new Map<number, HTMLElement>();
  private pair: Pair | null = null;
  private landed = -1;
  private animating = false;
  private jumping = false;
  private raf = 0;
  private readonly root = document.documentElement;

  constructor(
    private readonly frameEl: HTMLElement,
    private readonly frame: FrameController,
    track: HTMLElement,
    private readonly hooks: TourHooks,
  ) {
    this.sections = this.stops.map((s) => {
      const el = document.createElement('div');
      el.className = 'snap';
      el.dataset.stop = String(s.index);
      return el;
    });
    track.replaceChildren(...this.sections);

    this.section = renderSection(FLOORS);
    frameEl.append(this.section.layer);

    history.scrollRestoration = 'manual';
    window.scrollTo({ top: 0, behavior: 'instant' });
    window.addEventListener('scroll', this.onScroll, { passive: true });
    window.addEventListener('resize', () => {
      this.pair = null;
      this.renderAt(this.readScroll());
    });
    this.renderAt(0);
  }

  get current(): Stop {
    return this.stops[Math.max(0, this.landed)];
  }

  /** Bir katın bu ziyaretteki kesit durağı. Verilen durağa en yakın olanı seçer. */
  sectionStopOf(floorId: string, near = this.landed): number {
    let best = -1;
    for (const s of this.stops) {
      if (s.room === null && s.floor.id === floorId && (best < 0 || Math.abs(s.index - near) < Math.abs(best - near))) best = s.index;
    }
    return best;
  }

  roomStopOf(floorId: string, room: number, near = this.landed): number {
    let best = -1;
    for (const s of this.stops) {
      if (s.room === room && s.floor.id === floorId && (best < 0 || Math.abs(s.index - near) < Math.abs(best - near))) best = s.index;
    }
    return best;
  }

  // --- gezinme ---

  /** Klavye ve ‹ ›: komşu durağa kaydırarak gider. Geçiş kaydırmayla aynı yolu izler. */
  async step(delta: 1 | -1): Promise<void> {
    if (this.animating) return;
    const from = this.landed;
    const to = from + delta;
    if (to < 0 || to >= this.stops.length) return;

    const phases = this.phasesBetween(Math.min(from, to), Math.max(from, to));
    const ms = prefersReducedMotion() ? FADE_MOTION.durationMs : phases.reduce((sum, ph) => sum + ph.ms, 0);
    const ease = phases.length === 1 ? phases[0].ease : 'power2.inOut';
    const y0 = window.scrollY;
    const y1 = this.topOf(to);

    this.animating = true;
    this.root.style.scrollSnapType = 'none';
    await tween(ms, ease, (p) => {
      window.scrollTo(0, lerp(y0, y1, p));
      this.renderAt(from + delta * p);
    });
    window.scrollTo(0, y1);
    this.renderAt(to);
    requestAnimationFrame(() => this.root.style.removeProperty('scroll-snap-type'));
    this.animating = false;
    this.focusAfter(this.stops[from]);
  }

  /** Pencere, Back, gösterge, Replay: hedef durağa doğrudan gider. */
  async jumpTo(target: number): Promise<void> {
    if (this.animating || target < 0 || target === this.landed || !this.stops[target]) return;
    const from = this.landed;
    if (Math.abs(target - from) === 1) return this.step(target > from ? 1 : -1);

    const phases = this.phasesBetween(from, target);
    const total = prefersReducedMotion() ? FADE_MOTION.durationMs : phases.reduce((sum, ph) => sum + ph.ms, 0) || FADE_MOTION.durationMs;

    this.animating = true;
    this.jumping = true;
    this.pair = null;
    await tween(total, 'power2.inOut', (p) => this.showPair(from, target, p, phases));
    this.pair = null;
    this.showStop(target);
    this.root.style.scrollSnapType = 'none';
    window.scrollTo({ top: this.topOf(target), behavior: 'instant' });
    requestAnimationFrame(() => {
      this.root.style.removeProperty('scroll-snap-type');
      this.jumping = false;
    });
    this.animating = false;
    this.focusAfter(this.stops[from]);
  }

  // --- kaydırma ---

  private onScroll = (): void => {
    if (this.animating || this.jumping) return;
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

  private renderAt(pos: number): void {
    const last = this.stops.length - 1;
    const clamped = Math.min(Math.max(pos, 0), last);
    const i = Math.floor(clamped);
    const p = clamped - i;
    if (i >= last || p < 0.002) return this.showStop(Math.min(i, last));
    if (p > 0.998) return this.showStop(i + 1);
    this.showPair(i, i + 1, p);
  }

  // --- katmanlar ---

  private roomLayer(i: number): HTMLElement {
    let el = this.rooms.get(i);
    if (!el) {
      const stop = this.stops[i];
      el = renderScene(stop.floor.rooms[stop.room!]);
      this.addRoomNav(el, i);
      this.rooms.set(i, el);
      this.frameEl.append(el);
    }
    return el;
  }

  private keepRooms(keep: number[]): void {
    for (const [i, el] of this.rooms) {
      if (!keep.includes(i)) {
        el.remove();
        this.rooms.delete(i);
      }
    }
  }

  /** Odada ‹ › düğmeleri ve "2 / 4" sayacı. Düğmeler komşu durağa gider. */
  private addRoomNav(layer: HTMLElement, i: number): void {
    const stop = this.stops[i];
    const add = (delta: 1 | -1): void => {
      const target = this.stops[i + delta];
      if (!target) return;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `room-nav room-nav--${delta > 0 ? 'next' : 'prev'}`;
      btn.dataset.action = delta > 0 ? 'step-next' : 'step-prev';
      btn.textContent = delta > 0 ? '›' : '‹';
      btn.setAttribute('aria-label', `${delta > 0 ? 'Next' : 'Previous'}: ${target.label}`);
      layer.append(btn);
    };
    add(-1);
    add(1);
    const count = document.createElement('p');
    count.className = 'room-count';
    count.textContent = `${stop.ride.rooms.indexOf(stop.room!) + 1} / ${stop.ride.rooms.length}`;
    layer.append(count);
  }

  private setLevel(level: number): void {
    const n = FLOORS.length;
    this.section.building.style.transform = `translateY(${(-(this.maxLevel - level) / n) * 100}%)`;
  }

  private setEra(a: EraId, b: EraId, t: number): void {
    const step = prefersReducedMotion() ? (t < 0.5 ? 0 : 1) : t;
    this.frame.set(ERAS[a].ratio, ERAS[b].ratio, step);
    applyPalette(this.root, ERAS[a].palette, ERAS[b].palette, step);
  }

  private eraOf(stop: Stop): EraId {
    return stop.room === null ? stop.floor.era : stop.floor.rooms[stop.room].era;
  }

  private setActiveFloor(floorId: string): void {
    this.section.building.querySelectorAll<HTMLElement>('.floor').forEach((row) => {
      row.inert = row.dataset.floor !== floorId;
    });
  }

  private showStop(i: number): void {
    const stop = this.stops[i];
    if (this.pair) {
      this.pair = null;
      clearWhipBlur();
    }
    resetLayer(this.section.layer);
    this.setLevel(stop.floor.level);
    const era = this.eraOf(stop);
    this.setEra(era, era, 0);

    if (stop.room === null) {
      this.keepRooms([]);
      this.section.layer.inert = false;
    } else {
      this.keepRooms([i]);
      const layer = this.roomLayer(i);
      resetLayer(layer);
      layer.style.zIndex = '2';
      // Oda açıkken kesit görünmez ve odaklanamaz.
      this.section.layer.style.visibility = 'hidden';
      this.section.layer.inert = true;
    }

    this.hooks.onRender({
      pos: i,
      level: stop.floor.level,
      eraA: era,
      eraB: era,
      t: 0,
      ratio: this.frame.ratio,
      card: null,
      roomVisible: stop.room !== null,
    });
    if (this.landed !== i) {
      this.landed = i;
      this.setActiveFloor(stop.floor.id);
      this.hooks.onLand(stop);
    }
  }

  /** a → b geçişini p (0–1) noktasında çizer. Fazlar sırayla oynar. */
  private showPair(a: number, b: number, p: number, phases?: Phase[]): void {
    const key = `${a}>${b}:${prefersReducedMotion()}`;
    if (this.pair?.key !== key) {
      this.pair = { key, phases: phases ?? this.phasesBetween(a, b), active: -1 };
    }
    const pair = this.pair;
    const n = pair.phases.length;
    if (n === 0) {
      // Aynı kattaki iki kesit durağı (olmaz) veya boş geçiş: ortada değiş.
      return this.showStop(p < 0.5 ? a : b);
    }

    const idx = Math.min(n - 1, Math.floor(p * n));
    const q = p * n - idx;
    const phase = pair.phases[idx];
    if (pair.active !== idx) {
      pair.active = idx;
      phase.setup();
    }
    phase.apply(q);
    this.setEra(phase.eras[0], phase.eras[1], q);

    const [la, lb] = phase.levels;
    const level = prefersReducedMotion() && la !== lb ? (q < 0.5 ? la : lb) : lerp(la, lb, q);
    this.hooks.onRender({
      pos: a + (b - a) * p,
      level,
      eraA: phase.eras[0],
      eraB: phase.eras[1],
      t: q,
      ratio: this.frame.ratio,
      card: phase.card ? { from: phase.card[0], to: phase.card[1], p: q } : null,
      roomVisible: phase.roomVisible(q),
    });
  }

  /**
   * İki durak arasındaki fazlar. Yönden bağımsız kurallar:
   * aynı katta oda → oda whipPan, kesit ↔ oda zoom. Farklı katlarda:
   * odadaysa önce zoom-out, sonra asansör, hedef odaysa sonunda zoom-in.
   */
  private phasesBetween(a: number, b: number): Phase[] {
    const A = this.stops[a];
    const B = this.stops[b];
    const phases: Phase[] = [];
    const sameFloor = A.floor.id === B.floor.id;

    if (sameFloor && A.room !== null && B.room !== null) {
      phases.push(this.whipPhase(a, b));
      return phases;
    }
    if (A.room !== null) phases.push(this.zoomPhase(a, 'out'));
    if (!sameFloor) phases.push(this.elevatorPhase(A.floor, B.floor));
    if (B.room !== null) phases.push(this.zoomPhase(b, 'in'));
    return phases;
  }

  /** Kesit ile oda arasında zoom. 'in': kesitten odaya, 'out': odadan kesite. */
  private zoomPhase(roomStop: number, dir: 'in' | 'out'): Phase {
    const stop = this.stops[roomStop];
    const floor = stop.floor;
    const roomEra = this.eraOf(stop);
    let player: Player = () => {};
    return {
      setup: () => {
        this.keepRooms([roomStop]);
        const layer = this.roomLayer(roomStop);
        resetLayer(this.section.layer);
        resetLayer(layer);
        clearWhipBlur();
        this.section.layer.inert = false;
        // Hedef hücre, kesit dönüşümsüzken ve katın kendi oranındayken ölçülür.
        this.setLevel(floor.level);
        this.setEra(floor.era, floor.era, 0);
        const cell = this.section.cell(floor.id, stop.room!);
        player =
          prefersReducedMotion() || !cell
            ? fadePlayer(this.section.layer, layer)
            : zoomPlayer(this.section.layer, layer, measureIn(this.frameEl, cell));
      },
      apply: (q) => player(dir === 'in' ? q : 1 - q),
      eras: dir === 'in' ? [floor.era, roomEra] : [roomEra, floor.era],
      levels: [floor.level, floor.level],
      card: null,
      roomVisible: (q) => (dir === 'in' ? q > 0.05 : q < 0.95),
      ms: ZOOM_MOTION.durationMs,
      ease: ZOOM_MOTION.gsapEase,
    };
  }

  /** Aynı kattaki iki oda arasında whipPan. */
  private whipPhase(a: number, b: number): Phase {
    const A = this.stops[a];
    const B = this.stops[b];
    let player: Player = () => {};
    return {
      setup: () => {
        this.keepRooms([a, b]);
        const from = this.roomLayer(a);
        const to = this.roomLayer(b);
        resetLayer(from);
        resetLayer(to);
        this.section.layer.style.visibility = 'hidden';
        player = prefersReducedMotion() ? fadePlayer(from, to) : whipPlayer(from, to, b > a ? 1 : -1);
      },
      apply: (q) => player(q),
      eras: [this.eraOf(A), this.eraOf(B)],
      levels: [A.floor.level, A.floor.level],
      card: null,
      roomVisible: () => true,
      ms: WHIP_MOTION.durationMs,
      ease: WHIP_MOTION.gsapEase,
    };
  }

  /** Asansör: kesit görünür, bina kat seviyesine göre kayar. */
  private elevatorPhase(from: Floor, to: Floor): Phase {
    const floors = Math.abs(to.level - from.level) || 1;
    return {
      setup: () => {
        this.keepRooms([]);
        resetLayer(this.section.layer);
        clearWhipBlur();
        this.section.layer.inert = false;
      },
      apply: (q) => {
        const level = prefersReducedMotion() ? (q < 0.5 ? from.level : to.level) : lerp(from.level, to.level, q);
        this.setLevel(level);
      },
      eras: [from.era, to.era],
      levels: [from.level, to.level],
      card: [from, to],
      roomVisible: () => false,
      ms: Math.min(MAX_RIDE_MS, floors * MS_PER_FLOOR),
      ease: 'power2.inOut',
    };
  }

  /** Klavye veya düğmeyle varınca odak yeni durağa geçer. Odadan kesite dönünce o odanın hücresine. */
  private focusAfter(prev: Stop): void {
    const here = this.stops[this.landed];
    if (here.room === null && prev.room !== null && prev.floor.id === here.floor.id) {
      this.section.cell(here.floor.id, prev.room)?.focus({ preventScroll: true });
      return;
    }
    const layer = this.rooms.get(this.landed);
    const active = document.activeElement;
    const lost = !active || active === document.body || !active.isConnected || (active instanceof HTMLElement && active.closest('[inert]'));
    if (layer) {
      const keep = active instanceof HTMLElement && layer.contains(active);
      if (!keep) layer.querySelector<HTMLElement>('[data-action="exit"]')?.focus({ preventScroll: true });
    } else if (lost) {
      this.frameEl.focus({ preventScroll: true });
    }
  }
}
