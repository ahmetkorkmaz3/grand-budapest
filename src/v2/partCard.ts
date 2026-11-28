import type { Floor } from './hotel';

export interface PartCard {
  /** Kaydırma ile çağrılır: from → to arasında p ilerlemesi. Kart yalnızca bir Part katına giderken görünür. */
  update(from: Floor, to: Floor | null, p: number): void;
}

const clamp01 = (v: number): number => Math.min(1, Math.max(0, v));

/**
 * Bölüm başlık kartı. Filmdeki ara yazılar gibi: üstte "PART 3", altta bölüm adı.
 * Asansör kata yaklaşırken kaydırmayla belirir, varmadan kaybolur.
 */
export function renderPartCard(host: HTMLElement): PartCard {
  const card = document.createElement('div');
  card.className = 'part-card';
  card.setAttribute('aria-hidden', 'true');
  const part = document.createElement('p');
  part.className = 'part-card__part';
  const name = document.createElement('p');
  name.className = 'part-card__name';
  card.append(part, name);
  host.append(card);

  let shown: string | null = null;

  return {
    update(from, to, p) {
      const target = to && to.level > 0 && to.id !== from.id ? to : null;
      // %20'de başlar, %45–75 arası tam görünür, %95'te biter.
      const opacity = target ? Math.min(clamp01((p - 0.2) / 0.25), clamp01((0.95 - p) / 0.2)) : 0;
      card.style.opacity = String(opacity);
      card.style.visibility = opacity > 0 ? 'visible' : 'hidden';
      if (target && shown !== target.id) {
        const [partText, ...rest] = target.plate.split(' · ');
        part.textContent = partText;
        name.textContent = rest.join(' · ');
        shown = target.id;
      }
    },
  };
}
