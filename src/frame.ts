interface Size {
  width: number;
  height: number;
}

/** Oranı koruyarak viewport'a sığan en büyük çerçeve. */
export function fitFrame(ratio: number, availW: number, availH: number): Size {
  if (availW / availH > ratio) {
    return { width: Math.round(availH * ratio), height: Math.round(availH) };
  }
  return { width: Math.round(availW), height: Math.round(availW / ratio) };
}

/**
 * Çerçevenin boyutunu yönetir. Oran değişimi CSS aspect-ratio ile değil,
 * genişlik/yükseklik ara değeriyle yapılır. t kaydırmadan gelir.
 */
export class FrameController {
  private a: number;
  private b: number;
  private t = 0;
  private w = 0;
  private h = 1;

  constructor(private readonly el: HTMLElement, ratio: number) {
    this.a = ratio;
    this.b = ratio;
    this.apply();
    window.addEventListener('resize', () => this.apply());
  }

  /** a oranından b oranına t (0–1) kadar ilerlemiş çerçeve. */
  set(a: number, b: number = a, t = 0): void {
    this.a = a;
    this.b = b;
    this.t = t;
    this.apply();
  }

  /** Çerçevenin şu anki oranı. */
  get ratio(): number {
    return this.w / this.h;
  }

  private apply(): void {
    const pad = parseFloat(getComputedStyle(this.el).getPropertyValue('--frame-pad')) || 0;
    const availW = Math.max(document.documentElement.clientWidth - pad * 2, 0);
    const availH = Math.max(document.documentElement.clientHeight - pad * 2, 0);
    const A = fitFrame(this.a, availW, availH);
    const B = fitFrame(this.b, availW, availH);
    this.w = A.width + (B.width - A.width) * this.t;
    this.h = Math.max(1, A.height + (B.height - A.height) * this.t);
    this.el.style.width = `${this.w}px`;
    this.el.style.height = `${this.h}px`;
  }
}
