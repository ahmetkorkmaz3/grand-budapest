import { assetUrl } from './assets';
import { ASSET_MANIFEST } from './assets.manifest';

export const SOUND_KEY = 'audio-ambient';

/**
 * Tek düğmeli ses. Varsayılan kapalı ve tercih kaydedilmez.
 * Manifestte ses kaydı yoksa düğme gizli kalır.
 */
export function setupSound(button: HTMLButtonElement): void {
  const entry = ASSET_MANIFEST[SOUND_KEY];
  if (!entry || entry.kind !== 'audio') {
    button.hidden = true;
    return;
  }

  let audio: HTMLAudioElement | null = null;
  let on = false;

  const render = (): void => {
    button.setAttribute('aria-pressed', String(on));
    button.textContent = on ? 'Ses: açık' : 'Ses: kapalı';
  };

  button.addEventListener('click', () => {
    on = !on;
    if (on) {
      audio ??= Object.assign(new Audio(assetUrl(entry)), { loop: true, preload: 'auto' });
      audio.play().catch((err: unknown) => {
        console.warn('[sound] Ses çalınamadı:', err);
        on = false;
        render();
      });
    } else {
      audio?.pause();
    }
    render();
  });

  render();
  button.hidden = false;
}
