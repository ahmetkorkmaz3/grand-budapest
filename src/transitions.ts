import { WHIP_MOTION } from './motion';

/** Çerçeveye göre normalize dikdörtgen (0–1). */
export interface NormRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

/**
 * Sarılabilir geçiş: p (0–1) verilince iki katmanı o ana göre çizer.
 * p kaydırmadan veya bir animasyondan gelir. Geri kaydırma geçişi tersine oynatır.
 */
export type Player = (p: number) => void;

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

/** Katmanın geçiş stillerini temizler. */
export function resetLayer(layer: HTMLElement): void {
  for (const prop of ['transform', 'transform-origin', 'clip-path', 'opacity', 'z-index', 'filter', 'visibility']) {
    layer.style.removeProperty(prop);
  }
}

/**
 * zoom: q = 0 dış sahne, q = 1 iç sahne. Kamera hedefin merkezinden ölçekler.
 * Hedef sonunda çerçeveye sığar ve iç sahne hedefin sınırlarından çerçeveyi doldurana kadar açılır.
 */
export function zoomPlayer(outer: HTMLElement, inner: HTMLElement, target: NormRect): Player {
  const k = Math.max(1.0001, Math.min(1 / target.w, 1 / target.h));
  const cx = target.x + target.w / 2;
  const cy = target.y + target.h / 2;
  const insetX = Math.max(0, (1 - target.w * k) / 2) * 100;
  const insetY = Math.max(0, (1 - target.h * k) / 2) * 100;

  outer.style.transformOrigin = '0 0';
  inner.style.transformOrigin = '0 0';
  outer.style.zIndex = '1';
  inner.style.zIndex = '2';

  return (q) => {
    const s = Math.pow(k, q); // geometrik ölçek: algıda sabit hız
    const m = (s - 1) / (k - 1); // hedef merkezinin çerçeve merkezine yaklaşma oranı
    const lx = cx + (0.5 - cx) * m;
    const ly = cy + (0.5 - cy) * m;
    outer.style.transform = `translate(${(lx - s * cx) * 100}%, ${(ly - s * cy) * 100}%) scale(${s})`;
    const si = s / k;
    inner.style.transform = `translate(${(lx - si * 0.5) * 100}%, ${(ly - si * 0.5) * 100}%) scale(${si})`;
    const open = Math.max(0, (q - 0.5) / 0.5);
    inner.style.clipPath = `inset(${insetY * (1 - open)}% ${insetX * (1 - open)}%)`;
    inner.style.opacity = String(Math.min(1, q / 0.35));
  };
}

/**
 * whipPan: aynı dönemdeki yan yana sahneler. dir 1 ise yeni sahne sağdan gelir.
 * Bulanıklık yalnızca yatay eksendedir (index.html içindeki #whip-blur filtresi).
 */
export function whipPlayer(from: HTMLElement, to: HTMLElement, dir: 1 | -1): Player {
  const blur = document.getElementById('whip-blur-std');
  if (blur) {
    from.style.filter = 'url(#whip-blur)';
    to.style.filter = 'url(#whip-blur)';
  }
  return (p) => {
    from.style.transform = `translateX(${-dir * p * 100}%)`;
    to.style.transform = `translateX(${dir * (1 - p) * 100}%)`;
    blur?.setAttribute('stdDeviation', `${WHIP_MOTION.maxBlurPx * Math.sin(Math.PI * p)} 0`);
  };
}

/** cut: içerik ortada anında değişir. Dönem geçişinde bantlar ve palet buna eşlik eder. */
export function cutPlayer(from: HTMLElement, to: HTMLElement): Player {
  return (p) => {
    const showTo = p >= 0.5;
    from.style.visibility = showTo ? 'hidden' : '';
    to.style.visibility = showTo ? '' : 'hidden';
  };
}

/** Reduced motion: yeni katman eskinin üstünde belirir. Hareket ve bulanıklık yok. */
export function fadePlayer(from: HTMLElement, to: HTMLElement): Player {
  from.style.zIndex = '1';
  to.style.zIndex = '2';
  return (p) => {
    to.style.opacity = String(p);
  };
}

export function clearWhipBlur(): void {
  document.getElementById('whip-blur-std')?.setAttribute('stdDeviation', '0 0');
}
