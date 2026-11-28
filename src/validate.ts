import { SCENES } from './scenes';

const MAX_WORDS = 150;

/** Geliştirme modunda sahne verisini kontrol eder ve sorunları konsola yazar. */
export function validateScenes(): void {
  if (!import.meta.env.DEV) return;
  const problems: string[] = [];
  const ids = new Set<string>();

  for (const s of SCENES) {
    if (ids.has(s.id)) problems.push(`Tekrarlanan id: ${s.id}`);
    ids.add(s.id);
  }
  for (const s of SCENES) {
    if (s.parent && !ids.has(s.parent)) problems.push(`${s.id}: parent "${s.parent}" yok`);
    for (const l of s.links ?? []) {
      if (!ids.has(l.to)) problems.push(`${s.id}: link hedefi "${l.to}" yok`);
    }
    // "M. Gustave" gibi tek harfli kısaltmalar cümle sonu sayılmaz.
    const sentences = (s.sentence.match(/(?<!(?:^|\s)\p{Lu})[.!?…]+(?=\s|$)/gu) ?? []).length;
    if (sentences > 1) problems.push(`${s.id}: sentence alanında ${sentences} cümle var (en fazla 1)`);
  }

  const words = SCENES.flatMap((s) => `${s.title} ${s.sentence}`.split(/\s+/)).filter(Boolean).length;
  if (words > MAX_WORDS) problems.push(`Toplam metin ${words} kelime (en fazla ${MAX_WORDS})`);

  if (problems.length) console.warn(`[scenes]\n- ${problems.join('\n- ')}`);
}
