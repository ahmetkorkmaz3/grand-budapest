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
    sentence: 'Günümüzde genç bir kız, Yazar’ın anıtının önünde kitabı açar.',
    assetKey: 'scene-1-book-cover',
    transition: 'zoom',
    // Kitap kapağı (kare 005).
    zoomArea: { x: 37.2, y: 9.1, w: 25.7, h: 73.5 },
  },
  {
    id: '2',
    era: '1968',
    title: 'Lobi, 1968',
    sentence: 'Genç Yazar, sönük otelde sessiz sahibi Zero Moustafa ile tanışır.',
    assetKey: 'scene-2-lobby-1968',
    transition: 'ratio',
    rotateHint: true,
  },
  {
    id: '3',
    era: '1932',
    title: 'Grand Budapest, 1932',
    sentence: 'Zubrowka’nın dağlarındaki otel, konsiyerj M. Gustave ile en parlak günlerini yaşar.',
    assetKey: 'scene-3-facade-1932',
    transition: 'ratio',
    links: [
      // Cephe karesinde (010) aynı kattaki dört pencere, merkez eksene göre simetrik.
      { to: '3a', assetKey: 'scene-3-window-a', label: 'Konsiyerj ve lobi çocuğu', area: { x: 24.8, y: 41.6, w: 4.6, h: 8 } },
      { to: '3b', assetKey: 'scene-3-window-b', label: 'Elmalı Çocuk tablosu', area: { x: 38.75, y: 41.6, w: 4.6, h: 8 } },
      { to: '3c', assetKey: 'scene-3-window-c', label: 'Mendl’s pastanesi', area: { x: 57.16, y: 41.6, w: 4.6, h: 8 } },
      { to: '3d', assetKey: 'scene-3-window-d', label: 'Çapraz Anahtarlar Derneği', area: { x: 71.11, y: 41.6, w: 4.6, h: 8 } },
    ],
  },
  {
    id: '3a',
    era: '1932',
    parent: '3',
    title: 'Konsiyerj ve lobi çocuğu',
    sentence: 'M. Gustave, yeni lobi çocuğu Zero’yu yanına alır ve ona mesleği öğretir.',
    assetKey: 'scene-3a-gustave-zero',
    transition: 'whipPan',
    tone: 'accent-1',
  },
  {
    id: '3b',
    era: '1932',
    parent: '3',
    title: 'Elmalı Çocuk',
    sentence: 'Madame D. ölünce tablo Gustave’a kalır ve oğlu Dmitri onu cinayetle suçlar.',
    assetKey: 'scene-3b-boy-with-apple',
    transition: 'whipPan',
    tone: 'accent-3',
  },
  {
    id: '3c',
    era: '1932',
    parent: '3',
    title: 'Mendl’s',
    sentence: 'Agatha, hapishaneden kaçış aletlerini pastaların içine saklayıp gönderir.',
    assetKey: 'scene-3c-mendls',
    transition: 'whipPan',
    tone: 'accent-1',
  },
  {
    id: '3d',
    era: '1932',
    parent: '3',
    title: 'Çapraz Anahtarlar Derneği',
    sentence: 'Avrupa’nın konsiyerjleri, kaçan Gustave’a gizli bir ağ ile yardım eder.',
    assetKey: 'scene-3d-crossed-keys',
    transition: 'whipPan',
    tone: 'accent-3',
  },
  {
    id: '4',
    era: '1968',
    title: 'Lobi, yıllar sonra',
    sentence: 'Zero, oteli Agatha’nın anısı için elinde tuttuğunu söyler.',
    assetKey: 'scene-4-lobby-later',
    transition: 'ratio',
  },
  {
    id: '5',
    era: 'present',
    title: 'Son',
    sentence: 'Kız kitabı kapatır ve otel yeniden sayfalarda kalır.',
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
