import type { Floor } from './hotel';

/** Göstergenin açı aralığı: en alt kat -70°, en üst kat +70°. */
const SPAN = 70;

export interface Dial {
  el: HTMLElement;
  /** level 0–5 arası, ara değer olabilir. İbre buna göre döner. */
  set(level: number): void;
  setCurrent(level: number): void;
}

/**
 * Eski asansörlerin yarım daire kat göstergesi. Her kat numarası bir düğmedir.
 * İbre kaydırmayla döner ve kullanıcıya hangi katta olduğunu gösterir.
 */
export function renderDial(host: HTMLElement, floors: Floor[], onPick: (level: number) => void): Dial {
  const sorted = [...floors].sort((a, b) => a.level - b.level);
  const max = sorted[sorted.length - 1].level;
  const angle = (level: number): number => -SPAN + (level / max) * SPAN * 2;

  const face = document.createElement('div');
  face.className = 'dial__face';

  const buttons = sorted.map((floor) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'dial__num';
    btn.textContent = floor.short;
    btn.setAttribute('aria-label', floor.plate);
    const rad = (angle(floor.level) * Math.PI) / 180;
    // Yarım dairenin üzerinde: merkez altta ortada.
    btn.style.left = `${50 + Math.sin(rad) * 40}%`;
    btn.style.top = `${92 - Math.cos(rad) * 72}%`;
    btn.addEventListener('click', () => onPick(floor.level));
    face.append(btn);
    return btn;
  });

  const needle = document.createElement('span');
  needle.className = 'dial__needle';
  needle.setAttribute('aria-hidden', 'true');
  const hub = document.createElement('span');
  hub.className = 'dial__hub';
  hub.setAttribute('aria-hidden', 'true');
  face.append(needle, hub);
  host.replaceChildren(face);

  return {
    el: host,
    set(level) {
      needle.style.rotate = `${angle(level)}deg`;
    },
    setCurrent(level) {
      sorted.forEach((f, i) => {
        if (f.level === level) buttons[i].setAttribute('aria-current', 'true');
        else buttons[i].removeAttribute('aria-current');
      });
    },
  };
}
