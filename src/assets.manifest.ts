/**
 * Görsel manifesti. Kod görsellere yalnızca anahtarla erişir.
 * Dosyalar public/assets/ altında durur. `file` bu klasöre göre yoldur.
 *
 * kind: 'svg'   → sayfaya gömülür. Renkler palet değişkenlerinden gelebilir,
 *                  örneğin fill="var(--accent-1)". Dönem değişince renk de değişir.
 * kind: 'image' → <img> olarak gösterilir. Renkleri sabittir.
 * kind: 'audio' → ses dosyası. 'audio-ambient' anahtarı varsa ses düğmesi görünür.
 *
 * Kaydı olmayan anahtar için yer tutucu gösterilir.
 *
 * Örnek:
 *   'scene-3-facade': { kind: 'svg', file: 'scene-3-facade.svg', alt: '...' },
 *   'audio-ambient': { kind: 'audio', file: 'ambient.mp3', alt: '' },
 */
export type AssetKind = 'svg' | 'image' | 'audio';

export interface AssetEntry {
  kind: AssetKind;
  file: string;
  /** Ekran okuyucu metni. Süs görseli için boş dize. */
  alt: string;
  /**
   * Piksel boyutu [genişlik, yükseklik]. Verilirse görsel çerçeveyi tam doldurur
   * ve area yüzdeleri görselin kendisine göre hesaplanır.
   */
  size?: [number, number];
}

/**
 * Film kareleri: screenmusings.org Blu-ray galerisi (prototip).
 * Lobi ve ilk kareler: 005, 016, 010, 157, 052, 245, 252. Oda kareleri: 028, 050, 063, 078,
 * 085, 097, 118, 121, 142, 172, 183, 191, 208, 216, 226, 235.
 * Yayından önce lisanslı dosyalarla değiştirilmeli.
 */
export const ASSET_MANIFEST: Record<string, AssetEntry> = {
  'scene-1-book-cover': { kind: 'image', file: 'film/scene-1-book-cover.webp', alt: 'A girl holds a pink copy of the book The Grand Budapest Hotel', size: [1653, 898] },
  'scene-2-lobby-1968': { kind: 'image', file: 'film/scene-2-lobby-1968.webp', alt: 'The empty, faded orange hotel lobby in 1968', size: [1916, 828] },
  'scene-3-facade-1932': { kind: 'image', file: 'film/scene-3-facade-1932.webp', alt: 'The pink facade of the Grand Budapest Hotel in front of snowy mountains', size: [1369, 1031] },
  'scene-3a-gustave-zero': { kind: 'image', file: 'film/scene-3a-gustave-zero.webp', alt: 'Zero, the lobby boy in a purple uniform, with concierge M. Gustave', size: [1369, 1031] },
  'scene-3b-boy-with-apple': { kind: 'image', file: 'film/scene-3b-boy-with-apple.webp', alt: 'The painting Boy with Apple in an auction catalogue', size: [1369, 1031] },
  'scene-3d-crossed-keys': { kind: 'image', file: 'film/scene-3d-crossed-keys.webp', alt: 'The emblem of the Society of the Crossed Keys', size: [1369, 1031] },
  'scene-4-lobby-later': { kind: 'image', file: 'film/scene-4-lobby-later.webp', alt: 'Zero and the writer in the large dining room in 1968', size: [1916, 828] },
  'scene-5-book-closed': { kind: 'image', file: 'film/scene-5-book-closed.webp', alt: 'The girl at the Author’s memorial in a snowy cemetery', size: [1652, 907] },
  'p1-madame-d': { kind: 'image', file: 'film/p1-madame-d.webp', alt: 'Madame D. in red gloves and a fur collar, inside a car', size: [1369, 1031] },
  'p1-agatha': { kind: 'image', file: 'film/p1-agatha.webp', alt: 'Agatha decorates pastries in the Mendl’s kitchen', size: [1369, 1031] },
  'p2-news': { kind: 'image', file: 'film/p2-news.webp', alt: 'A newspaper page: Dowager Countess Found Dead in Boudoir', size: [1369, 1031] },
  'p2-lying-in-state': { kind: 'image', file: 'film/p2-lying-in-state.webp', alt: 'Madame D. lies in an open coffin surrounded by flowers', size: [1369, 1031] },
  'p2-will': { kind: 'image', file: 'film/p2-will.webp', alt: 'Deputy Kovacs reads a will aloud', size: [1369, 1031] },
  'p3-prison': { kind: 'image', file: 'film/p3-prison.webp', alt: 'Gustave in a striped prison uniform behind bars', size: [1369, 1031] },
  'p3-tools': { kind: 'image', file: 'film/p3-tools.webp', alt: 'Small tools pressed into pastry dough', size: [1369, 1031] },
  'p3-inspection': { kind: 'image', file: 'film/p3-inspection.webp', alt: 'A prison guard opens a pink Mendl’s box', size: [1369, 1031] },
  'p3-escape': { kind: 'image', file: 'film/p3-escape.webp', alt: 'Prisoners look down through a hole in the floor', size: [1369, 1031] },
  'p4-peak': { kind: 'image', file: 'film/p4-peak.webp', alt: 'A building on a snowy mountain peak in the fog', size: [1369, 1031] },
  'p4-monastery': { kind: 'image', file: 'film/p4-monastery.webp', alt: 'Monks in white robes sit in a long church', size: [1369, 1031] },
  'p4-chase': { kind: 'image', file: 'film/p4-chase.webp', alt: 'A sign for a winter games ski run between snowy trees', size: [1369, 1031] },
  'p5-disguise': { kind: 'image', file: 'film/p5-disguise.webp', alt: 'Gustave and Zero in Mendl’s caps inside a delivery van', size: [1369, 1031] },
  'p5-agatha-dmitri': { kind: 'image', file: 'film/p5-agatha-dmitri.webp', alt: 'Agatha and Dmitri in a red elevator', size: [1369, 1031] },
  'p5-second-will': { kind: 'image', file: 'film/p5-second-will.webp', alt: 'An envelope marked Confidential', size: [1369, 1031] },
  'p5-last-train': { kind: 'image', file: 'film/p5-last-train.webp', alt: 'Zero, Agatha and Gustave in a train window, in black and white', size: [1369, 1031] },
};
