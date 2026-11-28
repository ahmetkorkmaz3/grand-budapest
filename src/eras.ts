import type { PaletteId } from './palettes';

export type EraId = 'present' | '1968' | '1932';

export interface Era {
  id: EraId;
  /** Köşe etiketinde görünen ad. */
  label: string;
  /** Genişlik / yükseklik. */
  ratio: number;
  palette: PaletteId;
}

export const ERAS: Record<EraId, Era> = {
  present: { id: 'present', label: 'Present', ratio: 1.85, palette: 'present' },
  '1968': { id: '1968', label: '1968', ratio: 2.39, palette: 'faded' },
  '1932': { id: '1932', label: '1932', ratio: 1.37, palette: 'grand' },
};

export function formatEraLabel(era: Era): string {
  return `${era.label} · ${era.ratio.toFixed(2)}:1`;
}
