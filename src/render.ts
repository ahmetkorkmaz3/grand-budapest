import { renderAsset, usableEntry } from './assets';
import type { Scene } from './scenes';

/** Sahneyi bir katman olarak çizer. Geçişler katmanları hareket ettirir. */
export function renderScene(scene: Scene): HTMLElement {
  const layer = document.createElement('div');
  layer.className = 'scene';
  layer.dataset.sceneId = scene.id;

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

  if (scene.end) {
    const replay = document.createElement('button');
    replay.type = 'button';
    replay.className = 'back replay';
    replay.dataset.action = 'replay';
    replay.textContent = 'Replay';
    layer.append(replay);
  }

  return layer;
}
