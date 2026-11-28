import { renderAsset } from './assets';
import type { Scene } from './scenes';

/** Sahneyi bir katman olarak çizer. Geçişler katmanları hareket ettirir. */
export function renderScene(scene: Scene): HTMLElement {
  const layer = document.createElement('div');
  layer.className = 'scene';
  layer.dataset.sceneId = scene.id;

  // Ana görsel ve pencereler aynı kutuda: area yüzdesi bu kutuya göredir.
  const main = document.createElement('div');
  main.className = 'scene-main';
  main.dataset.zoomTarget = 'main';
  main.append(renderAsset(scene.assetKey, { tone: scene.tone }));
  layer.append(main);

  if (scene.links?.length) {
    const nav = document.createElement('nav');
    nav.className = 'links';
    nav.setAttribute('aria-label', 'Pencereler');
    const placed = scene.links.every((l) => l.area);
    if (placed) nav.classList.add('links--placed');

    scene.links.forEach((link, i) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'link';
      btn.dataset.action = 'enter';
      btn.dataset.to = link.to;
      btn.dataset.zoomTarget = link.to;
      btn.setAttribute('aria-label', link.label || `Pencere ${i + 1}`);
      if (placed && link.area) {
        Object.assign(btn.style, {
          left: `${link.area.x}%`,
          top: `${link.area.y}%`,
          width: `${link.area.w}%`,
          height: `${link.area.h}%`,
        });
      }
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
    back.textContent = 'Geri';
    back.setAttribute('aria-label', 'Geri dön (Esc)');
    layer.append(back);
  }

  return layer;
}
