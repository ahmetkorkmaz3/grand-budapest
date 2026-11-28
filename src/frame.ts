import { gsap } from 'gsap';
import { RATIO_MOTION } from './motion';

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
 * genişlik/yükseklik animasyonuyla yapılır.
 */
export class FrameController {
  private ratio: number;
  private tween: gsap.core.Tween | null = null;

  constructor(
    private readonly el: HTMLElement,
    initialRatio: number,
  ) {
    this.ratio = initialRatio;
    gsap.set(this.el, this.targetSize());
    window.addEventListener('resize', this.onResize);
  }

  /** Oranı değiştirir. Animasyon bitince çözülür. instant ise animasyon yok. */
  setRatio(ratio: number, instant = false): Promise<void> {
    this.ratio = ratio;
    this.tween?.kill();
    if (instant) {
      this.tween = null;
      gsap.set(this.el, this.targetSize());
      return Promise.resolve();
    }
    return new Promise((resolve) => {
      this.tween = gsap.to(this.el, {
        ...this.targetSize(),
        duration: RATIO_MOTION.durationMs / 1000,
        ease: RATIO_MOTION.gsapEase,
        onComplete: () => {
          this.tween = null;
          resolve();
        },
        onInterrupt: () => resolve(),
      });
    });
  }

  private targetSize(): Size {
    const pad = parseFloat(getComputedStyle(this.el).getPropertyValue('--frame-pad')) || 0;
    const w = document.documentElement.clientWidth - pad * 2;
    const h = document.documentElement.clientHeight - pad * 2;
    return fitFrame(this.ratio, Math.max(w, 0), Math.max(h, 0));
  }

  private onResize = (): void => {
    // Pencere değişince animasyonu beklemeden hedef boyuta geç.
    this.tween?.progress(1);
    gsap.set(this.el, this.targetSize());
  };
}
