/** Her paletin tanımladığı CSS değişkenleri. */
export const PALETTE_TOKENS = ['--bg', '--ink', '--accent-1', '--accent-2', '--accent-3', '--band'] as const;
export type PaletteToken = (typeof PALETTE_TOKENS)[number];

export type PaletteId = 'present' | 'faded' | 'grand';

/** Yer tutucu ve vurgu blokları için seçilebilen tonlar. */
export type Tone = 'accent-1' | 'accent-2' | 'accent-3';

/**
 * Palet değerleri. Kaydırma ile geçişte iki palet arası ara renk hesaplanır,
 * bu yüzden değerler burada durur. Sonuç :root üzerinde CSS değişkeni olarak yazılır.
 */
export const PALETTES: Record<PaletteId, Record<PaletteToken, string>> = {
  // Günümüz
  present: {
    '--bg': '#efe6d8',
    '--ink': '#2b2420',
    '--accent-1': '#b5543c',
    '--accent-2': '#3f5a6b',
    '--accent-3': '#d9b46a',
    '--band': '#14110f',
  },
  // 1968
  faded: {
    '--bg': '#cfc29f',
    '--ink': '#3a3326',
    '--accent-1': '#8a7a3e',
    '--accent-2': '#6e7d63',
    '--accent-3': '#a8573f',
    '--band': '#1b1912',
  },
  // 1932
  grand: {
    '--bg': '#f1c9cf',
    '--ink': '#3b1d3a',
    '--accent-1': '#d98aa0',
    '--accent-2': '#6b3b6f',
    '--accent-3': '#c9a14a',
    '--band': '#120c12',
  },
};

function rgb(hex: string): [number, number, number] {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

/** a paletinden b paletine t (0–1) oranında karışımı :root üzerine yazar. */
export function applyPalette(root: HTMLElement, a: PaletteId, b: PaletteId = a, t = 0): void {
  for (const token of PALETTE_TOKENS) {
    const ca = rgb(PALETTES[a][token]);
    const cb = rgb(PALETTES[b][token]);
    const mix = ca.map((v, i) => Math.round(v + (cb[i] - v) * t));
    root.style.setProperty(token, `rgb(${mix[0]} ${mix[1]} ${mix[2]})`);
  }
  root.dataset.palette = t < 0.5 ? a : b;
}
