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
}

export const ASSET_MANIFEST: Record<string, AssetEntry> = {};
