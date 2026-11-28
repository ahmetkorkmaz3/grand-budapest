/** Her paletin tanımladığı CSS değişkenleri (src/styles/palettes.css). */
export const PALETTE_TOKENS = ['--bg', '--ink', '--accent-1', '--accent-2', '--accent-3', '--band'] as const;
export type PaletteToken = (typeof PALETTE_TOKENS)[number];

export type PaletteId = 'present' | 'faded' | 'grand';

/** Yer tutucu ve vurgu blokları için seçilebilen tonlar. */
export type Tone = 'accent-1' | 'accent-2' | 'accent-3';

export function applyPalette(root: HTMLElement, palette: PaletteId): void {
  root.dataset.palette = palette;
}
