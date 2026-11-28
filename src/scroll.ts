import type { Engine } from './engine';
import { MAIN_FLOW, mainIndexOf, type Scene } from './scenes';

const SETTLE_MS = 140;

/**
 * Scroll snap ile ilerleme. Sayfada her ana sahne için görünmez,
 * ekran yüksekliğinde bir bölüm vardır. Kaydırma durunca motor
 * hedef bölüme doğru birer adım ilerler. Metin kaydırılmaz.
 */
export class ScrollSnap {
  private readonly sections: HTMLElement[];
  private syncing = false;
  private settleTimer = 0;

  constructor(
    track: HTMLElement,
    private readonly engine: Engine,
  ) {
    this.sections = MAIN_FLOW.map((scene) => {
      const el = document.createElement('div');
      el.className = 'snap';
      el.dataset.sceneId = scene.id;
      return el;
    });
    track.replaceChildren(...this.sections);

    history.scrollRestoration = 'manual';
    window.scrollTo({ top: 0, behavior: 'instant' });

    window.addEventListener('scroll', this.onScroll, { passive: true });
    window.addEventListener('resize', () => this.follow(this.engine.current));
  }

  /** Klavye veya tıklama ile sahne değişince kaydırma konumunu eşitler. */
  follow(scene: Scene): void {
    if (this.syncing) return;
    const el = this.sections[mainIndexOf(scene)];
    if (el && Math.abs(window.scrollY - el.offsetTop) > 1) {
      window.scrollTo({ top: el.offsetTop, behavior: 'instant' });
    }
  }

  private onScroll = (): void => {
    window.clearTimeout(this.settleTimer);
    this.settleTimer = window.setTimeout(() => void this.sync(), SETTLE_MS);
  };

  private nearestIndex(): number {
    let best = 0;
    this.sections.forEach((el, i) => {
      if (Math.abs(el.offsetTop - window.scrollY) < Math.abs(this.sections[best].offsetTop - window.scrollY)) best = i;
    });
    return best;
  }

  private async sync(): Promise<void> {
    if (this.syncing) return;
    this.syncing = true;
    try {
      for (let guard = 0; guard < MAIN_FLOW.length * 2; guard++) {
        await this.engine.idle();
        const target = this.nearestIndex();
        const scene = this.engine.current;
        const current = mainIndexOf(scene);
        if (target === current) break;
        // Odadayken önce cepheye dön, sonra ana akışta ilerle.
        if (scene.parent) await this.engine.exit();
        else await this.engine.step(target > current ? 1 : -1);
      }
    } finally {
      this.syncing = false;
      this.follow(this.engine.current);
    }
  }
}
