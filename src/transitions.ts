import { gsap } from 'gsap';
import { FADE_MOTION, WHIP_MOTION, ZOOM_MOTION } from './motion';

/** Çerçeveye göre normalize dikdörtgen (0–1). */
export interface NormRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** Elemanın çerçeve içindeki konumu. Eleman dönüşümsüz durumda ölçülmeli. */
export function measureIn(frame: HTMLElement, el: Element): NormRect {
  const f = frame.getBoundingClientRect();
  const r = el.getBoundingClientRect();
  return {
    x: (r.left - f.left) / f.width,
    y: (r.top - f.top) / f.height,
    w: r.width / f.width,
    h: r.height / f.height,
  };
}

function tween(from: number, to: number, durationMs: number, ease: string, apply: (p: number) => void): Promise<void> {
  const state = { p: from };
  apply(from);
  return new Promise((resolve) => {
    gsap.to(state, {
      p: to,
      duration: durationMs / 1000,
      ease,
      onUpdate: () => apply(state.p),
      onComplete: () => resolve(),
    });
  });
}

/** Geçişten sonra katmanın satır içi stillerini temizler. */
export function resetLayer(layer: HTMLElement): void {
  for (const prop of ['transform', 'transform-origin', 'clip-path', 'opacity', 'z-index', 'filter']) {
    layer.style.removeProperty(prop);
  }
}

/**
 * zoom: bir katman derine inmek ('in') veya çıkmak ('out').
 * outer: hedefi içeren dış sahne. inner: hedefin içindeki sahne.
 * Kamera hedefin merkezinden ölçekler. Hedef sonunda çerçeveye sığar
 * ve iç sahne hedefin sınırlarından çerçeveyi doldurana kadar açılır.
 */
export function zoom(outer: HTMLElement, inner: HTMLElement, target: NormRect, direction: 'in' | 'out'): Promise<void> {
  const k = Math.max(1.0001, Math.min(1 / target.w, 1 / target.h));
  const cx = target.x + target.w / 2;
  const cy = target.y + target.h / 2;
  // Hedefin iç sahne koordinatlarındaki kırpma payı (%).
  const insetX = Math.max(0, (1 - target.w * k) / 2) * 100;
  const insetY = Math.max(0, (1 - target.h * k) / 2) * 100;

  outer.style.transformOrigin = '0 0';
  inner.style.transformOrigin = '0 0';
  outer.style.zIndex = '1';
  inner.style.zIndex = '2';

  const apply = (p: number): void => {
    const s = Math.pow(k, p); // geometrik ölçek: algıda sabit hız
    const q = (s - 1) / (k - 1); // hedef merkezinin çerçeve merkezine yaklaşma oranı
    const lx = cx + (0.5 - cx) * q;
    const ly = cy + (0.5 - cy) * q;
    outer.style.transform = `translate(${(lx - s * cx) * 100}%, ${(ly - s * cy) * 100}%) scale(${s})`;
    const si = s / k;
    inner.style.transform = `translate(${(lx - si * 0.5) * 100}%, ${(ly - si * 0.5) * 100}%) scale(${si})`;
    const open = Math.max(0, (p - 0.5) / 0.5);
    inner.style.clipPath = `inset(${insetY * (1 - open)}% ${insetX * (1 - open)}%)`;
    inner.style.opacity = String(Math.min(1, p / 0.35));
  };

  return direction === 'in'
    ? tween(0, 1, ZOOM_MOTION.durationMs, ZOOM_MOTION.gsapEase, apply)
    : tween(1, 0, ZOOM_MOTION.durationMs, ZOOM_MOTION.gsapEase, apply);
}

/**
 * whipPan: aynı dönemdeki yan yana sahneler. dir 1 ise yeni sahne sağdan gelir.
 * Bulanıklık yalnızca yatay eksendedir (index.html içindeki #whip-blur filtresi).
 */
export function whipPan(from: HTMLElement, to: HTMLElement, dir: 1 | -1): Promise<void> {
  const blur = document.getElementById('whip-blur-std');
  if (blur) {
    from.style.filter = 'url(#whip-blur)';
    to.style.filter = 'url(#whip-blur)';
  }
  const apply = (p: number): void => {
    from.style.transform = `translateX(${-dir * p * 100}%)`;
    to.style.transform = `translateX(${dir * (1 - p) * 100}%)`;
    blur?.setAttribute('stdDeviation', `${WHIP_MOTION.maxBlurPx * Math.sin(Math.PI * p)} 0`);
  };
  return tween(0, 1, WHIP_MOTION.durationMs, WHIP_MOTION.gsapEase, apply).then(() => {
    blur?.setAttribute('stdDeviation', '0 0');
  });
}

/** Reduced motion: yeni katman eskinin üstünde belirir. Hareket ve bulanıklık yok. */
export function fade(from: HTMLElement, to: HTMLElement): Promise<void> {
  from.style.zIndex = '1';
  to.style.zIndex = '2';
  return tween(0, 1, FADE_MOTION.durationMs, FADE_MOTION.gsapEase, (p) => {
    to.style.opacity = String(p);
  });
}
