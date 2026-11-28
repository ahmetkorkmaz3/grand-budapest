import { ASSET_MANIFEST, type AssetEntry } from './assets.manifest';
import { renderPlaceholder } from './placeholder';
import type { Tone } from './palettes';

const svgCache = new Map<string, SVGSVGElement>();
const failed = new Set<string>();

export function assetUrl(entry: AssetEntry): string {
  return `${import.meta.env.BASE_URL}assets/${entry.file}`;
}

/** Sahibinin eklediği SVG'den çalıştırılabilir içeriği siler. */
function sanitizeSvg(svg: SVGSVGElement): void {
  svg.querySelectorAll('script, foreignObject').forEach((n) => n.remove());
  for (const el of [svg, ...svg.querySelectorAll('*')]) {
    for (const attr of [...el.attributes]) {
      const name = attr.name.toLowerCase();
      const value = attr.value.trim().toLowerCase();
      if (name.startsWith('on')) el.removeAttribute(attr.name);
      else if ((name === 'href' || name === 'xlink:href') && value.startsWith('javascript:')) {
        el.removeAttribute(attr.name);
      }
    }
  }
}

async function loadSvg(key: string, entry: AssetEntry): Promise<void> {
  const res = await fetch(assetUrl(entry));
  if (!res.ok) throw new Error(`${res.status} ${entry.file}`);
  const doc = new DOMParser().parseFromString(await res.text(), 'image/svg+xml');
  const svg = doc.documentElement;
  if (!(svg instanceof SVGSVGElement)) throw new Error(`Geçersiz SVG: ${entry.file}`);
  sanitizeSvg(svg);
  svgCache.set(key, svg);
}

/**
 * Manifestteki SVG'leri bir kez yükler. Sahne geçişinde bekleme olmaz.
 * Yüklenemeyen anahtar yer tutucuya düşer.
 */
export async function preloadAssets(): Promise<void> {
  const jobs = Object.entries(ASSET_MANIFEST)
    .filter(([, entry]) => entry.kind === 'svg')
    .map(([key, entry]) =>
      loadSvg(key, entry).catch((err: unknown) => {
        failed.add(key);
        console.warn(`[assets] ${key} yüklenemedi:`, err);
      }),
    );
  await Promise.all(jobs);
}

/** Geliştirme modunda, manifestte kaydı olmayan anahtarları bir kez listeler. */
export function reportMissingKeys(keys: string[]): void {
  if (!import.meta.env.DEV) return;
  const missing = [...new Set(keys)].filter((k) => !(k in ASSET_MANIFEST));
  if (missing.length) console.info(`[assets] Yer tutucu gösterilen anahtarlar: ${missing.join(', ')}`);
}

/** Gösterilebilir görsel kaydı. Kayıt yoksa, ses ise veya yüklenemediyse undefined. */
export function usableEntry(key: string): AssetEntry | undefined {
  const entry = ASSET_MANIFEST[key];
  if (!entry || entry.kind === 'audio' || failed.has(key)) return undefined;
  return entry;
}

export interface RenderOptions {
  /** Yer tutucunun rengi. */
  tone?: Tone;
}

/** Anahtarın görselini döner. Kayıt yoksa veya yükleme hatası varsa yer tutucu döner. */
export function renderAsset(key: string, options: RenderOptions = {}): HTMLElement {
  const entry = ASSET_MANIFEST[key];
  if (!entry || entry.kind === 'audio' || failed.has(key)) return renderPlaceholder(key, options.tone);

  const wrap = document.createElement('div');
  wrap.className = 'asset';
  wrap.dataset.assetKey = key;

  if (entry.kind === 'svg') {
    const cached = svgCache.get(key);
    if (!cached) return renderPlaceholder(key, options.tone);
    const svg = cached.cloneNode(true) as SVGSVGElement;
    if (entry.alt) {
      svg.setAttribute('role', 'img');
      svg.setAttribute('aria-label', entry.alt);
    } else {
      svg.setAttribute('aria-hidden', 'true');
    }
    svg.setAttribute('focusable', 'false');
    wrap.append(svg);
    return wrap;
  }

  const img = document.createElement('img');
  img.src = assetUrl(entry);
  img.alt = entry.alt;
  img.decoding = 'async';
  img.addEventListener(
    'error',
    () => {
      failed.add(key);
      wrap.replaceWith(renderPlaceholder(key, options.tone));
    },
    { once: true },
  );
  wrap.append(img);
  return wrap;
}
