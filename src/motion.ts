/**
 * Geçiş zamanlamaları. CSS tarafı (palet geçişi) oran değerlerini
 * applyMotionTokens() ile custom property olarak alır.
 */
export const RATIO_MOTION = {
  durationMs: 900,
  /** GSAP adı ve aynı eğrinin CSS karşılığı (cubic in-out). */
  gsapEase: 'power2.inOut',
  cssEase: 'cubic-bezier(0.645, 0.045, 0.355, 1)',
} as const;

/** Dönem de değişirse zoom oran geçişiyle aynı sürede biter. */
export const ZOOM_MOTION = {
  durationMs: RATIO_MOTION.durationMs,
  gsapEase: 'power2.inOut',
} as const;

export const WHIP_MOTION = {
  durationMs: 350,
  gsapEase: 'power3.inOut',
  /** Hareketin ortasındaki en yüksek yatay bulanıklık (px). */
  maxBlurPx: 18,
} as const;

/** prefers-reduced-motion açıkken bütün geçişler bu fade'e döner. Bulanıklık yok. */
export const FADE_MOTION = {
  durationMs: 200,
  gsapEase: 'power1.out',
} as const;

const REDUCED_QUERY = '(prefers-reduced-motion: reduce)';

/** Her çağrıda yeniden okunur. Ayar sayfa açıkken değişebilir. */
export function prefersReducedMotion(): boolean {
  return window.matchMedia(REDUCED_QUERY).matches;
}

export function applyMotionTokens(root: HTMLElement): void {
  const apply = (): void => {
    const ms = prefersReducedMotion() ? FADE_MOTION.durationMs : RATIO_MOTION.durationMs;
    root.style.setProperty('--t-ratio', `${ms}ms`);
    root.style.setProperty('--ease-ratio', RATIO_MOTION.cssEase);
  };
  apply();
  window.matchMedia(REDUCED_QUERY).addEventListener('change', apply);
}
