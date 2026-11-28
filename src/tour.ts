import { MAIN_FLOW, getScene, type Scene } from './scenes';

/** Kaydırma turundaki bir durak. Bir sahne iki kez durak olabilir (cepheye dönüş). */
export interface Stop {
  index: number;
  scene: Scene;
  label: string;
  /** Alt sahnelerden sonra üst sahneye dönüş durağı. */
  isReturn: boolean;
  /** 0: ana akış, 1: oda. */
  depth: 0 | 1;
}

export type Move =
  | { kind: 'zoom'; dir: 'in' | 'out'; target: string }
  | { kind: 'whipPan'; dir: 1 | -1 }
  | { kind: 'cut' };

/**
 * Turu sahne verisinden kurar: ana akış sırayla, her sahnenin odaları
 * links sırasıyla, odalardan sonra üst sahneye dönüş.
 * 1 → 2 → 3 → 3a → 3b → 3c → 3d → 3 (dönüş) → 4 → 5
 */
export function buildTour(): Stop[] {
  const stops: Stop[] = [];
  const add = (scene: Scene, isReturn: boolean, depth: 0 | 1): void => {
    const base = scene.title || `Scene ${scene.id}`;
    stops.push({ index: stops.length, scene, label: isReturn ? `${base}, outside again` : base, isReturn, depth });
  };
  for (const scene of MAIN_FLOW) {
    add(scene, false, 0);
    const rooms = (scene.links ?? []).map((l) => getScene(l.to)).filter((s): s is Scene => !!s);
    if (rooms.length) {
      rooms.forEach((room) => add(room, false, 1));
      add(scene, true, 0);
    }
  }
  return stops;
}

/**
 * İki durak arasındaki hareket. Yönden bağımsız kurallar:
 * odaya giriş ve çıkış zoom, odalar arası whipPan, zoom geçişli ana sahne zoom, diğerleri cut.
 * Dönem değişirse oran ve palet geçişi buna ek olarak çalışır.
 */
export function moveBetween(from: Stop, to: Stop): Move {
  const a = from.scene;
  const b = to.scene;
  if (b.parent === a.id) return { kind: 'zoom', dir: 'in', target: b.id };
  if (a.parent && b.id === a.parent) return { kind: 'zoom', dir: 'out', target: a.id };
  if (a.parent && a.parent === b.parent) return { kind: 'whipPan', dir: to.index > from.index ? 1 : -1 };
  if (to.index === from.index + 1 && a.transition === 'zoom') return { kind: 'zoom', dir: 'in', target: 'main' };
  if (to.index === from.index - 1 && b.transition === 'zoom') return { kind: 'zoom', dir: 'out', target: 'main' };
  return { kind: 'cut' };
}
