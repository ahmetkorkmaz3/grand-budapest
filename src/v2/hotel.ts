import type { EraId } from '../eras';
import { getScene, type Scene } from '../scenes';

/** Kesitteki bir kat. level 0 lobi, 1–5 filmin bölümleri. */
export interface Floor {
  id: string;
  level: number;
  /** Kat göstergesindeki kısa ad. */
  short: string;
  /** Kat levhası: "Part 1 · M. Gustave". */
  plate: string;
  era: EraId;
  /** Soldan sağa dört oda. Ortadaki asansör boşluğu ikinci ile üçüncü arasındadır. */
  rooms: Scene[];
}

/** v1 sahnesini v2 odası olarak kullanır: aynı görsel ve metin, odaya ait üst kat. */
function fromV1(id: string, floorId: string): Scene {
  const s = getScene(id);
  if (!s) throw new Error(`v1 sahnesi yok: ${id}`);
  return { ...s, id: `v2-${id}`, parent: floorId, transition: 'cut', links: undefined, zoomArea: undefined, rotateHint: undefined };
}

/** Görseli henüz olmayan oda. Anahtar manifestte yoksa yer tutucu görünür. */
function room(floorId: string, n: number, era: EraId): Scene {
  return { id: `v2-${floorId}-r${n}`, era, title: '', sentence: '', assetKey: `v2-${floorId}-room-${n}`, transition: 'cut', parent: floorId };
}

/**
 * Otel verisi. Kat eklemek veya oda değiştirmek kod değil veri değişikliğidir.
 * Aşama 2'de her kat filmin o bölümündeki dört sahneyle dolar.
 */
export const FLOORS: Floor[] = [
  {
    id: 'lobby',
    level: 0,
    short: 'L',
    plate: 'Lobby',
    era: '1968',
    rooms: [fromV1('1', 'lobby'), fromV1('2', 'lobby'), fromV1('4', 'lobby'), fromV1('5', 'lobby')],
  },
  {
    id: 'p1',
    level: 1,
    short: '1',
    plate: 'Part 1 · M. Gustave',
    era: '1932',
    rooms: [fromV1('3', 'p1'), fromV1('3a', 'p1'), room('p1', 3, '1932'), room('p1', 4, '1932')],
  },
  {
    id: 'p2',
    level: 2,
    short: '2',
    plate: 'Part 2 · Madame C.V.D.u.T.',
    era: '1932',
    rooms: [room('p2', 1, '1932'), fromV1('3b', 'p2'), room('p2', 3, '1932'), room('p2', 4, '1932')],
  },
  {
    id: 'p3',
    level: 3,
    short: '3',
    plate: 'Part 3 · Check-Point 19 Criminal Internment Camp',
    era: '1932',
    rooms: [room('p3', 1, '1932'), room('p3', 2, '1932'), fromV1('3c', 'p3'), room('p3', 4, '1932')],
  },
  {
    id: 'p4',
    level: 4,
    short: '4',
    plate: 'Part 4 · The Society of the Crossed Keys',
    era: '1932',
    rooms: [room('p4', 1, '1932'), fromV1('3d', 'p4'), room('p4', 3, '1932'), room('p4', 4, '1932')],
  },
  {
    id: 'p5',
    level: 5,
    short: '5',
    plate: 'Part 5 · The Second Copy of the Second Will',
    era: '1932',
    rooms: [room('p5', 1, '1932'), room('p5', 2, '1932'), room('p5', 3, '1932'), room('p5', 4, '1932')],
  },
];

/** Asansör turu: lobi → 1 → 2 → 3 → 4 → 5 → lobi. Son adımda asansör tek seferde iner. */
export interface Ride {
  index: number;
  floor: Floor;
}

export function buildRide(): Ride[] {
  const order = [...FLOORS.slice().sort((a, b) => a.level - b.level), FLOORS[0]];
  return order.map((floor, index) => ({ index, floor }));
}

export function roomLabel(floor: Floor, i: number): string {
  return floor.rooms[i].title || `${floor.plate}, room ${i + 1}`;
}
