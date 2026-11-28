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
  /** Ekran okuyucu adı. Boşsa "Window N" kullanılır. */
  label?: string;
  /** Görseldeki konum. Boşsa pencereler ortada tek sıra durur. */
  area?: Area;
  tone?: Tone;
}

export interface Scene {
  id: string;
  era: EraId;
  /** Filmin özeti. Replik alıntılarını proje sahibi ekler. */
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
  /** zoom hedefi, ana görsele göre yüzde. Boşsa hedef bütün ana görseldir. */
  zoomArea?: Area;
  /** Mobil dikey ekranda "yan çevir" ipucunu gösterir. */
  rotateHint?: boolean;
}

/**
 * Sahne verisi. Oran ve palet sahnenin döneminden gelir (src/eras.ts).
 * Ana akış parent alanı olmayan sahnelerdir, dizideki sırayla.
 */
export const SCENES: Scene[] = [
  {
    id: '1',
    era: 'present',
    title: 'The Grand Budapest Hotel',
    sentence: 'Today, a young girl opens the book in front of the Author’s memorial.',
    assetKey: 'scene-1-book-cover',
    transition: 'zoom',
    // Kitap kapağı (kare 005).
    zoomArea: { x: 37.2, y: 9.1, w: 25.7, h: 73.5 },
  },
  {
    id: '2',
    era: '1968',
    title: 'The Lobby, 1968',
    sentence: 'A young writer meets the hotel’s quiet owner, Zero Moustafa.',
    assetKey: 'scene-2-lobby-1968',
    transition: 'ratio',
    rotateHint: true,
  },
  {
    id: '3',
    era: '1932',
    title: 'The Grand Budapest, 1932',
    sentence: 'In the mountains of Zubrowka, the hotel lives its golden age under concierge M. Gustave.',
    assetKey: 'scene-3-facade-1932',
    transition: 'ratio',
    links: [
      // Cephe karesinde (010) aynı kattaki dört pencere, merkez eksene göre simetrik.
      { to: '3a', assetKey: 'scene-3-window-a', label: 'The Concierge and the Lobby Boy', area: { x: 24.8, y: 41.6, w: 4.6, h: 8 } },
      { to: '3b', assetKey: 'scene-3-window-b', label: 'Boy with Apple', area: { x: 38.75, y: 41.6, w: 4.6, h: 8 } },
      { to: '3c', assetKey: 'scene-3-window-c', label: 'Mendl’s', area: { x: 57.16, y: 41.6, w: 4.6, h: 8 } },
      { to: '3d', assetKey: 'scene-3-window-d', label: 'The Society of the Crossed Keys', area: { x: 71.11, y: 41.6, w: 4.6, h: 8 } },
    ],
  },
  {
    id: '3a',
    era: '1932',
    parent: '3',
    title: 'The Concierge and the Lobby Boy',
    sentence: 'M. Gustave takes the new lobby boy, Zero, under his wing.',
    assetKey: 'scene-3a-gustave-zero',
    transition: 'whipPan',
    tone: 'accent-1',
  },
  {
    id: '3b',
    era: '1932',
    parent: '3',
    title: 'Boy with Apple',
    sentence: 'When Madame D. dies, the painting goes to Gustave, and her son Dmitri accuses him of murder.',
    assetKey: 'scene-3b-boy-with-apple',
    transition: 'whipPan',
    tone: 'accent-3',
  },
  {
    id: '3c',
    era: '1932',
    parent: '3',
    title: 'Mendl’s',
    sentence: 'Agatha hides the tools for a prison escape inside her pastries.',
    assetKey: 'scene-3c-mendls',
    transition: 'whipPan',
    tone: 'accent-1',
  },
  {
    id: '3d',
    era: '1932',
    parent: '3',
    title: 'The Society of the Crossed Keys',
    sentence: 'Concierges across Europe help Gustave escape through a secret network.',
    assetKey: 'scene-3d-crossed-keys',
    transition: 'whipPan',
    tone: 'accent-3',
  },
  {
    id: '4',
    era: '1968',
    title: 'The Lobby, Years Later',
    sentence: 'Zero explains that he keeps the hotel in memory of Agatha.',
    assetKey: 'scene-4-lobby-later',
    transition: 'ratio',
  },
  {
    id: '5',
    era: 'present',
    title: 'The End',
    sentence: 'The girl closes the book, and the hotel stays on its pages.',
    assetKey: 'scene-5-book-closed',
    transition: 'end',
  },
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
