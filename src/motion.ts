import type { Move } from './tour';

/** Klavye ve düğme geçişlerinin süreleri. Kaydırmada hızı kullanıcı belirler. */
export const RATIO_MOTION = { durationMs: 900, gsapEase: 'power2.inOut' } as const;
export const ZOOM_MOTION = { durationMs: 900, gsapEase: 'power2.inOut' } as const;
export const WHIP_MOTION = {
  durationMs: 350,
  gsapEase: 'power3.inOut',
  /** Hareketin ortasındaki en yüksek yatay bulanıklık (px). */
  maxBlurPx: 18,
} as const;
/** Reduced motion ve dönem değişmeyen cut için. */
export const FADE_MOTION = { durationMs: 200, gsapEase: 'power1.out' } as const;

const REDUCED_QUERY = '(prefers-reduced-motion: reduce)';

/** Her çağrıda yeniden okunur. Ayar sayfa açıkken değişebilir. */
export function prefersReducedMotion(): boolean {
  return window.matchMedia(REDUCED_QUERY).matches;
}

export function motionFor(move: Move, eraChange: boolean): { durationMs: number; gsapEase: string } {
  if (prefersReducedMotion()) return FADE_MOTION;
  if (move.kind === 'zoom') return ZOOM_MOTION;
  if (move.kind === 'whipPan') return WHIP_MOTION;
  return eraChange ? RATIO_MOTION : FADE_MOTION;
}
