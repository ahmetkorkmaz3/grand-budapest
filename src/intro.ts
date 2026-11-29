/** İlk ziyarette açılan kullanım penceresi. "?" düğmesi ve tuşu pencereyi yeniden açar. */
const SEEN_KEY = 'gb-intro-seen';

export interface Intro {
  open(): void;
  readonly isOpen: boolean;
}

function readSeen(): boolean {
  try {
    return localStorage.getItem(SEEN_KEY) === '1';
  } catch {
    return false;
  }
}

function writeSeen(): void {
  try {
    localStorage.setItem(SEEN_KEY, '1');
  } catch {
    // Depolama kapalıysa pencere bir sonraki ziyarette yeniden açılır.
  }
}

export function setupIntro(dialog: HTMLDialogElement, opener: HTMLElement): Intro {
  let returnFocus: HTMLElement | null = null;

  const open = (): void => {
    if (dialog.open) return;
    returnFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    dialog.showModal();
  };

  dialog.addEventListener('close', () => {
    writeSeen();
    // Odak pencereyi açan öğeye döner. Öğe yoksa çerçeveye gider.
    (returnFocus ?? document.getElementById('frame'))?.focus({ preventScroll: true });
    returnFocus = null;
  });

  // Pencerenin dışına (arka plana) tıklama pencereyi kapatır.
  dialog.addEventListener('click', (e) => {
    if (e.target === dialog) dialog.close();
  });

  opener.addEventListener('click', open);

  if (!readSeen()) open();

  return {
    open,
    get isOpen() {
      return dialog.open;
    },
  };
}
