import type { EraId } from './eras';
import type { Tone } from './palettes';

/** Bir sahneden akıştaki sonrakine geçiş tipi. */
export type TransitionType = 'ratio' | 'zoom' | 'whipPan' | 'cut' | 'end';

/** Sahnenin ana görseline göre yüzde (0–100) olarak bir alan. */
export interface Area {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** Bir sahneden zoom ile girilen alt sahne (örneğin cephedeki pencere). */
export interface SceneLink {
  /** Hedef sahne id. */
  to: string;
  assetKey: string;
  /** Ekran okuyucu adı. Boşsa "Pencere N" kullanılır. */
  label?: string;
  /** Görseldeki konum. Boşsa pencereler ortada tek sıra durur. */
  area?: Area;
  tone?: Tone;
}

export interface Scene {
  id: string;
  era: EraId;
  /** Metinleri proje sahibi yazar. Boş bırakılabilir. */
  title: string;
  sentence: string;
  assetKey: string;
  /** Akıştaki sonraki sahneye geçiş. Dönem değişirse ratio da çalışır. */
  transition: TransitionType;
  /** Yer tutucu tonu. */
  tone?: Tone;
  /** Alt sahne ise üst sahnenin id değeri. Kardeşler arasında whipPan çalışır. */
  parent?: string;
  /** Bu sahneden zoom ile girilen alt sahneler. */
  links?: SceneLink[];
  /** Mobil dikey ekranda "yan çevir" ipucunu gösterir. */
  rotateHint?: boolean;
}

/**
 * Sahne verisi. Oran ve palet sahnenin döneminden gelir (src/eras.ts).
 * Ana akış parent alanı olmayan sahnelerdir, dizideki sırayla.
 */
export const SCENES: Scene[] = [
  { id: '1', era: 'present', title: '', sentence: '', assetKey: 'scene-1-book', transition: 'zoom' },
  { id: '2', era: '1968', title: '', sentence: '', assetKey: 'scene-2-lobby', transition: 'ratio', rotateHint: true },
  {
    id: '3',
    era: '1932',
    title: '',
    sentence: '',
    assetKey: 'scene-3-facade',
    transition: 'ratio',
    links: [
      { to: '3a', assetKey: 'scene-3-window-a' },
      { to: '3b', assetKey: 'scene-3-window-b' },
      { to: '3c', assetKey: 'scene-3-window-c' },
      { to: '3d', assetKey: 'scene-3-window-d' },
    ],
  },
  { id: '3a', era: '1932', parent: '3', title: '', sentence: '', assetKey: 'scene-3a-room', transition: 'whipPan', tone: 'accent-1' },
  { id: '3b', era: '1932', parent: '3', title: '', sentence: '', assetKey: 'scene-3b-room', transition: 'whipPan', tone: 'accent-3' },
  { id: '3c', era: '1932', parent: '3', title: '', sentence: '', assetKey: 'scene-3c-room', transition: 'whipPan', tone: 'accent-1' },
  { id: '3d', era: '1932', parent: '3', title: '', sentence: '', assetKey: 'scene-3d-room', transition: 'whipPan', tone: 'accent-3' },
  { id: '4', era: '1968', title: '', sentence: '', assetKey: 'scene-4-lobby-later', transition: 'ratio' },
  { id: '5', era: 'present', title: '', sentence: '', assetKey: 'scene-5-book-closed', transition: 'end' },
];

/** Ana akış: parent alanı olmayan sahneler, dizideki sırayla. */
export const MAIN_FLOW: Scene[] = SCENES.filter((s) => !s.parent);

/** Sahnenin ana akıştaki sırası. Oda için üst sahnenin sırası. */
export function mainIndexOf(scene: Scene): number {
  return MAIN_FLOW.findIndex((s) => s.id === (scene.parent ?? scene.id));
}

export function getScene(id: string): Scene | undefined {
  return SCENES.find((s) => s.id === id);
}

/** Aynı seviyedeki sahneler: ana akış veya aynı üst sahnenin odaları. */
export function siblingsOf(scene: Scene): Scene[] {
  return SCENES.filter((s) => s.parent === scene.parent);
}

export function allAssetKeys(): string[] {
  return SCENES.flatMap((s) => [s.assetKey, ...(s.links ?? []).map((l) => l.assetKey)]);
}
