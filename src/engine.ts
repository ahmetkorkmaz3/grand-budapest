import { ERAS } from './eras';
import type { FrameController } from './frame';
import { renderScene } from './render';
import { getScene, siblingsOf, type Scene } from './scenes';
import { prefersReducedMotion } from './motion';
import { fade, measureIn, resetLayer, whipPan, zoom } from './transitions';

type Move =
  | { kind: 'zoom'; dir: 'in' | 'out'; target: string }
  | { kind: 'whipPan'; dir: 1 | -1 }
  | { kind: 'cut' };

/**
 * Sahne motoru. Sahne verisinden hangi geçişin çalışacağına karar verir.
 * Dönem değişirse oran ve palet geçişi diğer geçişle aynı anda çalışır.
 */
export class Engine {
  private scene: Scene;
  private layer: HTMLElement;
  private busy = false;
  private running: Promise<void> = Promise.resolve();

  constructor(
    private readonly frameEl: HTMLElement,
    private readonly frame: FrameController,
    private readonly onSceneChange: (scene: Scene) => void,
    start: Scene,
  ) {
    this.scene = start;
    this.layer = renderScene(start);
    frameEl.append(this.layer);
    onSceneChange(start);
  }

  get current(): Scene {
    return this.scene;
  }

  /** Süren geçiş bitince çözülür. */
  idle(): Promise<void> {
    return this.running;
  }

  /** Görseller yüklenince geçerli sahneyi geçişsiz yeniden çizer. */
  refresh(): void {
    if (this.busy) return;
    const next = renderScene(this.scene);
    this.layer.replaceWith(next);
    this.layer = next;
  }

  /** ←/→: ana akışta sonraki/önceki sahne, odalarda yan oda. */
  step(delta: 1 | -1): Promise<void> {
    const list = siblingsOf(this.scene);
    const to = list[list.indexOf(this.scene) + delta];
    if (!to) return Promise.resolve();
    if (this.scene.parent) return this.run(to, { kind: 'whipPan', dir: delta });

    // İleri giderken çıkılan sahnenin, geri giderken varılan sahnenin geçişi kullanılır.
    const via = delta > 0 ? this.scene.transition : to.transition;
    const move: Move = via === 'zoom' ? { kind: 'zoom', dir: delta > 0 ? 'in' : 'out', target: 'main' } : { kind: 'cut' };
    return this.run(to, move);
  }

  /** Pencereden odaya zoom. */
  enter(id: string): Promise<void> {
    const to = getScene(id);
    if (!to || !this.scene.links?.some((l) => l.to === id)) return Promise.resolve();
    return this.run(to, { kind: 'zoom', dir: 'in', target: id });
  }

  /** Odadan üst sahneye zoom-out. Hedef, odanın penceresi. */
  exit(): Promise<void> {
    const parent = this.scene.parent ? getScene(this.scene.parent) : undefined;
    if (!parent) return Promise.resolve();
    return this.run(parent, { kind: 'zoom', dir: 'out', target: this.scene.id });
  }

  private run(to: Scene, move: Move): Promise<void> {
    if (this.busy) return this.running;
    this.setBusy(true);
    this.running = this.perform(to, move);
    return this.running;
  }

  private async perform(to: Scene, move: Move): Promise<void> {

    const from = this.scene;
    const oldLayer = this.layer;
    const newLayer = renderScene(to);
    this.frameEl.append(newLayer);
    this.scene = to;
    this.layer = newLayer;
    this.onSceneChange(to);

    const reduced = prefersReducedMotion();
    const jobs: Promise<void>[] = [];
    if (from.era !== to.era) jobs.push(this.frame.setRatio(ERAS[to.era].ratio, reduced));

    if (reduced) {
      jobs.push(fade(oldLayer, newLayer));
    } else if (move.kind === 'zoom') {
      const outer = move.dir === 'in' ? oldLayer : newLayer;
      const inner = move.dir === 'in' ? newLayer : oldLayer;
      const targetEl = outer.querySelector(`[data-zoom-target="${move.target}"]`);
      if (targetEl) jobs.push(zoom(outer, inner, measureIn(this.frameEl, targetEl), move.dir));
      else oldLayer.remove();
    } else if (move.kind === 'whipPan') {
      jobs.push(whipPan(oldLayer, newLayer, move.dir));
    } else {
      oldLayer.remove();
    }

    await Promise.all(jobs);
    oldLayer.remove();
    resetLayer(newLayer);
    this.moveFocus(move);
    this.setBusy(false);
  }

  /** Geçiş sürerken çerçevede data-busy durur. Yeni girdi yok sayılır. */
  private setBusy(value: boolean): void {
    this.busy = value;
    if (value) this.frameEl.dataset.busy = '';
    else delete this.frameEl.dataset.busy;
  }

  /** Geçişten sonra odağı yeni katmandaki anlamlı öğeye taşır. */
  private moveFocus(move: Move): void {
    let el: HTMLElement | null = null;
    if (move.kind === 'zoom' && move.dir === 'out') {
      el = this.layer.querySelector<HTMLElement>(`button[data-zoom-target="${move.target}"]`);
    }
    el ??= this.layer.querySelector<HTMLElement>('[data-action="exit"]');
    if (el) el.focus({ preventScroll: true });
    else if (!document.activeElement || document.activeElement === document.body || !document.activeElement.isConnected) {
      this.frameEl.focus({ preventScroll: true });
    }
  }
}
