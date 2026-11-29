import type { EraId } from './eras';
import type { Tone } from './palettes';

/** Bir oda sahnesi: tam ekran görsel, başlık ve tek cümle. */
export interface Scene {
  id: string;
  era: EraId;
  /** Filmin özeti. Replik alıntılarını proje sahibi ekler. */
  title: string;
  sentence: string;
  assetKey: string;
  /** Yer tutucu tonu. */
  tone?: Tone;
  /** Odanın katı. Varsa Back düğmesi çizilir. */
  parent?: string;
  /** Turun son odası: Replay düğmesi çizilir. */
  end?: boolean;
}
