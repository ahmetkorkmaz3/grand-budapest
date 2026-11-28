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
 * Film kareleri: screenmusings.org Blu-ray galerisi (prototip). Kare numaraları:
 * 005, 016, 010, 031, 166, 052, 157, 245, 252. Pencereler oda karelerinin orta kesitidir.
 * Yayından önce lisanslı dosyalarla değiştirilmeli.
 */
export const ASSET_MANIFEST: Record<string, AssetEntry> = {
  'scene-1-book-cover': { kind: 'image', file: 'film/scene-1-book-cover.webp', alt: 'A girl holds a pink copy of the book The Grand Budapest Hotel', size: [1653, 898] },
  'scene-2-lobby-1968': { kind: 'image', file: 'film/scene-2-lobby-1968.webp', alt: 'The empty, faded orange hotel lobby in 1968', size: [1916, 828] },
  'scene-3-facade-1932': { kind: 'image', file: 'film/scene-3-facade-1932.webp', alt: 'The pink facade of the Grand Budapest Hotel in front of snowy mountains', size: [1369, 1031] },
  'scene-3-window-a': { kind: 'image', file: 'film/scene-3-window-a.webp', alt: '' },
  'scene-3-window-b': { kind: 'image', file: 'film/scene-3-window-b.webp', alt: '' },
  'scene-3-window-c': { kind: 'image', file: 'film/scene-3-window-c.webp', alt: '' },
  'scene-3-window-d': { kind: 'image', file: 'film/scene-3-window-d.webp', alt: '' },
  'scene-3a-gustave-zero': { kind: 'image', file: 'film/scene-3a-gustave-zero.webp', alt: 'Zero, the lobby boy in a purple uniform, with concierge M. Gustave', size: [1369, 1031] },
  'scene-3b-boy-with-apple': { kind: 'image', file: 'film/scene-3b-boy-with-apple.webp', alt: 'The painting Boy with Apple in an auction catalogue', size: [1369, 1031] },
  'scene-3c-mendls': { kind: 'image', file: 'film/scene-3c-mendls.webp', alt: 'A pink Mendl’s pastry box', size: [1369, 1031] },
  'scene-3d-crossed-keys': { kind: 'image', file: 'film/scene-3d-crossed-keys.webp', alt: 'The emblem of the Society of the Crossed Keys', size: [1369, 1031] },
  'scene-4-lobby-later': { kind: 'image', file: 'film/scene-4-lobby-later.webp', alt: 'Zero and the writer in the large dining room in 1968', size: [1916, 828] },
  'scene-5-book-closed': { kind: 'image', file: 'film/scene-5-book-closed.webp', alt: 'The girl at the Author’s memorial in a snowy cemetery', size: [1652, 907] },
};
