import type { Tone } from './palettes';

/**
 * Görseli henüz olmayan anahtar için yer tutucu:
 * palet renginde düz blok, ortada anahtar adı.
 */
export function renderPlaceholder(assetKey: string, tone: Tone = 'accent-1'): HTMLElement {
  const el = document.createElement('div');
  el.className = 'placeholder';
  el.dataset.tone = tone;
  el.dataset.assetKey = assetKey;
  el.setAttribute('role', 'img');
  el.setAttribute('aria-label', `Placeholder: ${assetKey}`);
  const label = document.createElement('span');
  label.className = 'placeholder__key';
  label.textContent = assetKey;
  el.append(label);
  return el;
}
