import { renderAsset, usableEntry } from './assets';
import type { Area, Scene } from './scenes';

function placeArea(el: HTMLElement, area: Area): void {
  // Merkezden konumlanır. Böylece en küçük dokunma boyutu merkezi kaydırmaz.
  Object.assign(el.style, {
    left: `${area.x + area.w / 2}%`,
    top: `${area.y + area.h / 2}%`,
    width: `${area.w}%`,
    height: `${area.h}%`,
  });
}

/** Sahneyi bir katman olarak çizer. Geçişler katmanları hareket ettirir. */
export function renderScene(scene: Scene): HTMLElement {
  const layer = document.createElement('div');
  layer.className = 'scene';
  layer.dataset.sceneId = scene.id;

  // Ana görsel ve pencereler aynı kutuda: area yüzdesi bu kutuya göredir.
  const main = document.createElement('div');
  main.className = 'scene-main';
  main.append(renderAsset(scene.assetKey, { tone: scene.tone }));
  layer.append(main);

  // Boyutu bilinen görsel çerçeveyi tam doldurur (cover). Kutu görselin oranındadır.
  const entry = usableEntry(scene.assetKey);
  if (entry?.size) {
    layer.classList.add('scene--cover');
    main.classList.add('scene-main--cover');
    main.style.setProperty('--ar', String(entry.size[0] / entry.size[1]));
  }

  if (scene.zoomArea) {
    const spot = document.createElement('div');
    spot.className = 'zoom-spot';
    spot.dataset.zoomTarget = 'main';
    placeArea(spot, scene.zoomArea);
    main.append(spot);
  } else {
    main.dataset.zoomTarget = 'main';
  }

  if (scene.links?.length) {
    const nav = document.createElement('nav');
    nav.className = 'links';
    nav.setAttribute('aria-label', 'Windows');
    const placed = scene.links.every((l) => l.area);
    if (placed) nav.classList.add('links--placed');

    scene.links.forEach((link, i) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'link';
      btn.dataset.action = 'enter';
      btn.dataset.to = link.to;
      btn.dataset.zoomTarget = link.to;
      btn.setAttribute('aria-label', link.label || `Window ${i + 1}`);
      if (placed && link.area) placeArea(btn, link.area);
      const visual = renderAsset(link.assetKey, { tone: link.tone ?? 'accent-2' });
      visual.setAttribute('aria-hidden', 'true');
      btn.append(visual);
      nav.append(btn);
    });
    main.append(nav);
  }

  if (scene.title || scene.sentence) {
    layer.classList.add('scene--text');
    const text = document.createElement('div');
    text.className = 'scene-text';
    if (scene.title) {
      const h = document.createElement('h2');
      h.className = 'scene-title';
      h.textContent = scene.title;
      text.append(h);
    }
    if (scene.sentence) {
      const p = document.createElement('p');
      p.className = 'scene-sentence';
      p.textContent = scene.sentence;
      text.append(p);
    }
    layer.append(text);
  }

  if (scene.parent) {
    const back = document.createElement('button');
    back.type = 'button';
    back.className = 'back';
    back.dataset.action = 'exit';
    back.textContent = 'Back';
    back.setAttribute('aria-label', 'Back (Esc)');
    layer.append(back);
  }

  if (scene.transition === 'end') {
    const replay = document.createElement('button');
    replay.type = 'button';
    replay.className = 'back replay';
    replay.dataset.action = 'replay';
    replay.textContent = 'Replay';
    layer.append(replay);
  }

  return layer;
}
