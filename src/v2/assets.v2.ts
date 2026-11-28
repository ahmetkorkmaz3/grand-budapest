import { ASSET_MANIFEST, type AssetEntry } from '../assets.manifest';

/**
 * v2 odalarının görselleri: screenmusings.org Blu-ray galerisi (prototip).
 * Kare numaraları: 028, 050, 063, 078, 085, 097, 118, 121, 142, 172, 183, 191, 208, 216, 226, 235.
 * v1 manifestini değiştirmemek için kayıtlar çalışma anında eklenir.
 */
const SIZE: [number, number] = [1369, 1031];
const img = (name: string, alt: string): AssetEntry => ({ kind: 'image', file: `film/v2/${name}.webp`, alt, size: SIZE });

export const V2_ASSETS: Record<string, AssetEntry> = {
  'v2-p1-madame-d': img('p1-madame-d', 'Madame D. in red gloves and a fur collar, inside a car'),
  'v2-p1-agatha': img('p1-agatha', 'Agatha decorates pastries in the Mendl’s kitchen'),
  'v2-p2-news': img('p2-news', 'A newspaper page: Dowager Countess Found Dead in Boudoir'),
  'v2-p2-lying-in-state': img('p2-lying-in-state', 'Madame D. lies in an open coffin surrounded by flowers'),
  'v2-p2-will': img('p2-will', 'Deputy Kovacs reads a will aloud'),
  'v2-p3-prison': img('p3-prison', 'Gustave in a striped prison uniform behind bars'),
  'v2-p3-tools': img('p3-tools', 'Small tools pressed into pastry dough'),
  'v2-p3-inspection': img('p3-inspection', 'A prison guard opens a pink Mendl’s box'),
  'v2-p3-escape': img('p3-escape', 'Prisoners look down through a hole in the floor'),
  'v2-p4-peak': img('p4-peak', 'A building on a snowy mountain peak in the fog'),
  'v2-p4-monastery': img('p4-monastery', 'Monks in white robes sit in a long church'),
  'v2-p4-chase': img('p4-chase', 'A sign for a winter games ski run between snowy trees'),
  'v2-p5-disguise': img('p5-disguise', 'Gustave and Zero in Mendl’s caps inside a delivery van'),
  'v2-p5-agatha-dmitri': img('p5-agatha-dmitri', 'Agatha and Dmitri in a red elevator'),
  'v2-p5-second-will': img('p5-second-will', 'An envelope marked Confidential'),
  'v2-p5-last-train': img('p5-last-train', 'Zero, Agatha and Gustave in a train window, in black and white'),
};

/** v2 sayfası açılınca kayıtları ortak manifeste ekler. */
export function registerV2Assets(): void {
  Object.assign(ASSET_MANIFEST, V2_ASSETS);
}
