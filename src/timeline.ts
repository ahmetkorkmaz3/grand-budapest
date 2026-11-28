import { gsap } from 'gsap';
import { ERAS } from './eras';
import type { FrameController } from './frame';
import { motionFor, prefersReducedMotion } from './motion';
import { applyPalette } from './palettes';
import { renderScene } from './render';
import { buildTour, moveBetween, type Move, type Stop } from './tour';
import {
  clearWhipBlur,
  cutPlayer,
  fadePlayer,
  measureIn,
  resetLayer,
  whipPlayer,
  zoomPlayer,
  type Player,
} from './transitions';

export interface TimelineHooks {
  /** Her çizimde. pos: tur konumu (0 … durak sayısı - 1). to boşsa bir durakta duruluyor. */
  onRender(pos: number, from: Stop, to: Stop | null, p: number): void;
  /** Bir durağa varılınca. */
  onLand(stop: Stop): void;
}

interface Pair {
  key: string;
  a: number;
  b: number;
  player: Player;
}

function tween(durationMs: number, ease: string, apply: (p: number) => void): Promise<void> {
  const state = { p: 0 };
  return new Promise((resolve) => {
    gsap.to(state, {
      p: 1,
      duration: durationMs / 1000,
      ease,
      onUpdate: () => apply(state.p),
      onComplete: () => resolve(),
    });
  });
}

/**
 * Kaydırma ile yönetilen sahne turu. Sayfada her durak için ekran yüksekliğinde
 * bir bölüm vardır. İki bölüm arasındaki kaydırma oranı, iki durak arasındaki
 * geçişin ilerlemesidir: zoom, whipPan, oran bantları ve palet kaydırmayla birlikte ilerler.
 */
export class Timeline {
  readonly stops: Stop[] = buildTour();
  private readonly sections: HTMLElement[];
  private readonly layers = new Map<number, HTMLElement>();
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
    private readonly hooks: TimelineHooks,
  ) {
    this.sections = this.stops.map((stop) => {
      const el = document.createElement('div');
      el.className = 'snap';
      el.dataset.stop = String(stop.index);
      return el;
    });
    track.replaceChildren(...this.sections);

    history.scrollRestoration = 'manual';
    window.scrollTo({ top: 0, behavior: 'instant' });
    window.addEventListener('scroll', this.onScroll, { passive: true });
    window.addEventListener('resize', () => this.renderAt(this.readScroll()));
    this.renderAt(0);
  }

  get current(): Stop {
    return this.stops[Math.max(0, this.landed)];
  }

  get isAnimating(): boolean {
    return this.animating;
  }

  /** Görseller yüklenince geçerli durağı yeniden çizer. */
  refresh(): void {
    if (this.animating) return;
    for (const el of this.layers.values()) el.remove();
    this.layers.clear();
    this.pair = null;
    this.renderAt(this.readScroll());
  }

  /** ←/→: komşu durağa kaydırarak gider. Geçiş kaydırmayla aynı yolu izler. */
  async step(delta: 1 | -1): Promise<void> {
    if (this.animating) return;
    const from = this.landed;
    const to = from + delta;
    if (to < 0 || to >= this.stops.length) return;

    const move = moveBetween(this.stops[from], this.stops[to]);
    const { durationMs, gsapEase } = motionFor(move, this.eraChange(from, to));
    const y0 = window.scrollY;
    const y1 = this.topOf(to);

    this.animating = true;
    this.root.style.scrollSnapType = 'none';
    await tween(durationMs, gsapEase, (p) => {
      window.scrollTo(0, y0 + (y1 - y0) * p);
      this.renderAt(from + delta * p);
    });
    window.scrollTo(0, y1);
    this.renderAt(to);
    requestAnimationFrame(() => this.root.style.removeProperty('scroll-snap-type'));
    this.animating = false;
    this.fixFocus(null);
  }

  /**
   * Düğmeler (pencere, Back, Replay, ilerleme çubuğu): hedef durağa doğrudan geçer.
   * moveFocus false ise odak yerinde kalır (ilerleme çubuğu için).
   */
  async jumpTo(target: number, moveFocus = true): Promise<void> {
    if (this.animating || target === this.landed || !this.stops[target]) return;
    const from = this.landed;
    if (Math.abs(target - from) === 1) {
      await this.step(target > from ? 1 : -1);
      if (moveFocus) this.fixFocus(moveBetween(this.stops[from], this.stops[target]));
      return;
    }

    const move = moveBetween(this.stops[from], this.stops[target]);
    const { durationMs, gsapEase } = motionFor(move, this.eraChange(from, target));

    this.animating = true;
    this.jumping = true;
    await tween(durationMs, gsapEase, (p) => this.showPair(from, target, move, p));
    this.showStop(target);
    this.root.style.scrollSnapType = 'none';
    window.scrollTo({ top: this.topOf(target), behavior: 'instant' });
    requestAnimationFrame(() => {
      this.root.style.removeProperty('scroll-snap-type');
      this.jumping = false;
    });
    this.animating = false;
    this.fixFocus(moveFocus ? move : null);
  }

  /** Bir sahnenin tur içindeki durak sırası. Dönüş durakları isteğe bağlı. */
  indexOf(sceneId: string, isReturn = false): number {
    return this.stops.findIndex((s) => s.scene.id === sceneId && s.isReturn === isReturn);
  }

  // --- çizim ---

  private onScroll = (): void => {
    if (this.jumping || this.animating) return;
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
    if (i >= last || p < 0.002) return this.showStop(i);
    if (p > 0.998) return this.showStop(i + 1);
    this.showPair(i, i + 1, moveBetween(this.stops[i], this.stops[i + 1]), p);
  }

  private layer(i: number): HTMLElement {
    let el = this.layers.get(i);
    if (!el) {
      el = renderScene(this.stops[i].scene);
      this.layers.set(i, el);
      this.frameEl.append(el);
    }
    return el;
  }

  private keepOnly(keep: number[]): void {
    for (const [i, el] of this.layers) {
      if (!keep.includes(i)) {
        el.remove();
        this.layers.delete(i);
      }
    }
  }

  private showStop(i: number): void {
    if (this.pair || !this.layers.has(i) || this.layers.size > 1) {
      this.keepOnly([i]);
      resetLayer(this.layer(i));
      clearWhipBlur();
      this.pair = null;
    }
    const era = ERAS[this.stops[i].scene.era];
    this.frame.set(era.ratio);
    applyPalette(this.root, era.palette);
    this.hooks.onRender(i, this.stops[i], null, 0);
    if (this.landed !== i) {
      this.landed = i;
      this.hooks.onLand(this.stops[i]);
    }
  }

  private showPair(a: number, b: number, move: Move, p: number): void {
    const ea = ERAS[this.stops[a].scene.era];
    const eb = ERAS[this.stops[b].scene.era];
    const key = `${a}>${b}:${move.kind}:${prefersReducedMotion()}`;

    if (this.pair?.key !== key) {
      this.keepOnly([a, b]);
      const from = this.layer(a);
      const to = this.layer(b);
      resetLayer(from);
      resetLayer(to);
      clearWhipBlur();
      // Zoom hedefi geçişin başındaki çerçevede ölçülür.
      this.frame.set(ea.ratio, eb.ratio, 0);
      this.pair = { key, a, b, player: this.makePlayer(from, to, move) };
    }

    // Reduced motion: oran ve palet ortada bir kerede değişir.
    const t = prefersReducedMotion() ? (p < 0.5 ? 0 : 1) : p;
    this.frame.set(ea.ratio, eb.ratio, t);
    applyPalette(this.root, ea.palette, eb.palette, t);
    this.pair.player(p);
    this.hooks.onRender(a + (b - a) * p, this.stops[a], this.stops[b], p);
  }

  private makePlayer(from: HTMLElement, to: HTMLElement, move: Move): Player {
    if (prefersReducedMotion()) return fadePlayer(from, to);
    if (move.kind === 'whipPan') return whipPlayer(from, to, move.dir);
    if (move.kind === 'zoom') {
      const outer = move.dir === 'in' ? from : to;
      const inner = move.dir === 'in' ? to : from;
      const targetEl = outer.querySelector(`[data-zoom-target="${move.target}"]`);
      if (!targetEl) return cutPlayer(from, to);
      const zoom = zoomPlayer(outer, inner, measureIn(this.frameEl, targetEl));
      return move.dir === 'in' ? zoom : (p) => zoom(1 - p);
    }
    return cutPlayer(from, to);
  }

  private eraChange(a: number, b: number): boolean {
    return this.stops[a].scene.era !== this.stops[b].scene.era;
  }

  /** Geçişten sonra odağı anlamlı öğeye taşır. Kaydırmada odak yalnızca kaybolursa taşınır. */
  private fixFocus(move: Move | null): void {
    const layer = this.layers.get(this.landed);
    if (!layer) return;
    let el: HTMLElement | null = null;
    if (move?.kind === 'zoom' && move.dir === 'out') {
      el = layer.querySelector<HTMLElement>(`button[data-zoom-target="${move.target}"]`);
    } else if (move) {
      el = layer.querySelector<HTMLElement>('[data-action]');
    }
    const active = document.activeElement;
    if (el) el.focus({ preventScroll: true });
    else if (!active || active === document.body || !active.isConnected) this.frameEl.focus({ preventScroll: true });
  }
}
