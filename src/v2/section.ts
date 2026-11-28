import { renderAsset } from '../assets';
import { roomLabel, type Floor } from './hotel';

export interface Section {
  /** Çerçeve boyutunda katman. zoom bu katmanı hareket ettirir. */
  layer: HTMLElement;
  /** Bütün katları taşıyan bina. Asansör hareketi binayı dikey kaydırır. */
  building: HTMLElement;
  cell(floorId: string, room: number): HTMLButtonElement | null;
}

/**
 * Otelin kesiti: katlar üst üste, her katta ortada asansör boşluğu,
 * iki yanında ikişer oda. Kabin çerçevenin ortasında sabit durur, bina kabinin arkasında kayar.
 */
export function renderSection(floors: Floor[]): Section {
  const layer = document.createElement('div');
  layer.className = 'scene section';

  const building = document.createElement('div');
  building.className = 'building';
  building.style.setProperty('--floors', String(floors.length));

  // Yukarıdan aşağıya: en üst kat önce.
  for (const floor of [...floors].sort((a, b) => b.level - a.level)) {
    const row = document.createElement('section');
    row.className = 'floor';
    row.dataset.floor = floor.id;
    row.setAttribute('aria-label', floor.plate);

    const rooms = document.createElement('div');
    rooms.className = 'floor__rooms';
    floor.rooms.forEach((scene, i) => {
      if (i === 2) {
        const shaft = document.createElement('div');
        shaft.className = 'shaft';
        shaft.setAttribute('aria-hidden', 'true');
        rooms.append(shaft);
      }
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'cell';
      btn.dataset.action = 'room';
      btn.dataset.floor = floor.id;
      btn.dataset.room = String(i);
      btn.setAttribute('aria-label', roomLabel(floor, i));
      const visual = renderAsset(scene.assetKey, { tone: i % 2 ? 'accent-3' : 'accent-1' });
      visual.setAttribute('aria-hidden', 'true');
      visual.classList.add('cell__visual');
      const name = document.createElement('span');
      name.className = 'cell__name';
      name.setAttribute('aria-hidden', 'true');
      name.textContent = scene.title || `Room ${i + 1}`;
      btn.append(visual, name);
      rooms.append(btn);
    });

    // Levha iki parça: "Part 3" ve bölüm adı. Dar ekranda yalnızca ilk parça görünür.
    const plate = document.createElement('p');
    plate.className = 'floor__plate';
    const [partText, ...rest] = floor.plate.split(' · ');
    const partEl = document.createElement('span');
    partEl.className = 'floor__plate-part';
    partEl.textContent = partText;
    plate.append(partEl);
    if (rest.length) {
      const nameEl = document.createElement('span');
      nameEl.className = 'floor__plate-name';
      nameEl.textContent = ` · ${rest.join(' · ')}`;
      plate.append(nameEl);
    }

    row.append(rooms, plate);
    building.append(row);
  }

  const cab = document.createElement('div');
  cab.className = 'cab';
  cab.setAttribute('aria-hidden', 'true');

  layer.append(building, cab);
  return {
    layer,
    building,
    cell: (floorId, room) =>
      building.querySelector<HTMLButtonElement>(`.cell[data-floor="${floorId}"][data-room="${room}"]`),
  };
}
