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
  // Son sahne Replay düğmesini korur (transition 'end').
  return { ...s, id: `v2-${id}`, parent: floorId, transition: s.transition === 'end' ? 'end' : 'cut', links: undefined, zoomArea: undefined, rotateHint: undefined };
}

/** v2 için yazılmış oda: görseli src/v2/assets.v2.ts içinde. */
function room(floorId: string, key: string, title: string, sentence: string): Scene {
  return { id: `v2-${key}`, era: '1932', title, sentence, assetKey: `v2-${key}`, transition: 'cut', parent: floorId };
}

/**
 * Otel verisi. Kat eklemek veya oda değiştirmek kod değil veri değişikliğidir.
 * Her katın dört odası filmin o bölümünü sırayla anlatır. Metinler filmin özetidir.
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
    rooms: [
      fromV1('3', 'p1'),
      fromV1('3a', 'p1'),
      room('p1', 'p1-madame-d', 'Madame D.', 'A rich and frightened guest leaves the hotel, sure she will never see Gustave again.'),
      room('p1', 'p1-agatha', 'Agatha', 'Zero falls in love with Agatha, an apprentice at Mendl’s bakery.'),
    ],
  },
  {
    id: 'p2',
    level: 2,
    short: '2',
    plate: 'Part 2 · Madame C.V.D.u.T.',
    era: '1932',
    rooms: [
      room('p2', 'p2-news', 'News from Lutz', 'A newspaper reports that Madame D. is dead.'),
      room('p2', 'p2-lying-in-state', 'Lying in State', 'Gustave and Zero travel to Schloss Lutz to say goodbye to her.'),
      room('p2', 'p2-will', 'The Last Will', 'Deputy Kovacs reads that Madame D. leaves the painting Boy with Apple to Gustave.'),
      { ...fromV1('3b', 'p2'), sentence: 'Gustave takes the painting, and her son Dmitri accuses him of murder.' },
    ],
  },
  {
    id: 'p3',
    level: 3,
    short: '3',
    plate: 'Part 3 · Check-Point 19 Criminal Internment Camp',
    era: '1932',
    rooms: [
      room('p3', 'p3-prison', 'Check-Point 19', 'Arrested for murder, Gustave keeps his manners in prison.'),
      room('p3', 'p3-tools', 'Tools in Pastries', 'Agatha hides small tools for the escape inside her pastries.'),
      room('p3', 'p3-inspection', 'Inspection', 'The guard cuts open every parcel, but he spares the Mendl’s pastries.'),
      room('p3', 'p3-escape', 'The Escape', 'Gustave and his fellow prisoners break out through a hole in the floor.'),
    ],
  },
  {
    id: 'p4',
    level: 4,
    short: '4',
    plate: 'Part 4 · The Society of the Crossed Keys',
    era: '1932',
    rooms: [
      fromV1('3d', 'p4'),
      room('p4', 'p4-peak', 'Gabelmeister’s Peak', 'Gustave and Zero go up the mountain to meet the missing butler, Serge X.'),
      room('p4', 'p4-monastery', 'The Monastery', 'Serge X tells Gustave that a second copy of the will exists.'),
      room('p4', 'p4-chase', 'The Chase', 'Zero and Gustave chase the killer Jopling down a ski run on a sled.'),
    ],
  },
  {
    id: 'p5',
    level: 5,
    short: '5',
    plate: 'Part 5 · The Second Copy of the Second Will',
    era: '1932',
    rooms: [
      room('p5', 'p5-disguise', 'Back in Disguise', 'Dressed as Mendl’s bakers, Gustave and Zero drive back into the hotel.'),
      room('p5', 'p5-agatha-dmitri', 'Agatha and Dmitri', 'Dmitri catches Agatha with the painting inside the hotel.'),
      room('p5', 'p5-second-will', 'The Second Will', 'Behind the painting is a second will, and it leaves everything to Gustave.'),
      room('p5', 'p5-last-train', 'The Last Train', 'On a later train, Gustave stands up for Zero one last time.'),
    ],
  },
];

/**
 * Bir kat ziyareti: asansör kata gelir, sonra bu ziyaretin odaları sırayla gezilir.
 * Lobi iki kez ziyaret edilir: başta ilk iki oda, sonda son iki oda.
 */
export interface Ride {
  index: number;
  floor: Floor;
  rooms: number[];
}

export function buildRide(): Ride[] {
  const byLevel = [...FLOORS].sort((a, b) => a.level - b.level);
  const lobby = byLevel[0];
  const visits: Array<[Floor, number[]]> = [
    [lobby, [0, 1]],
    ...byLevel.slice(1).map((f): [Floor, number[]] => [f, f.rooms.map((_, i) => i)]),
    [lobby, [2, 3]],
  ];
  return visits.map(([floor, rooms], index) => ({ index, floor, rooms }));
}

/** Kaydırma turundaki bir durak: bir katın kesiti (room null) veya bir oda. */
export interface Stop {
  index: number;
  ride: Ride;
  floor: Floor;
  room: number | null;
  label: string;
}

export function buildStops(): Stop[] {
  const stops: Stop[] = [];
  for (const ride of buildRide()) {
    stops.push({ index: stops.length, ride, floor: ride.floor, room: null, label: ride.floor.plate });
    for (const r of ride.rooms) {
      stops.push({ index: stops.length, ride, floor: ride.floor, room: r, label: roomLabel(ride.floor, r) });
    }
  }
  return stops;
}

export function roomLabel(floor: Floor, i: number): string {
  return floor.rooms[i].title || `${floor.plate}, room ${i + 1}`;
}
