import type { EmojiData } from './types';

/**
 * Détecte la version Emoji la plus récente que la police du système sait afficher,
 * pour ne pas montrer de cases vides ou de glyphes décomposés.
 * On dessine un emoji témoin par version sur un canvas : il doit être en couleur
 * et tenir en un seul glyphe (une séquence ZWJ non gérée s'affiche en plusieurs).
 */
export function maxSupportedVersion(data: EmojiData[]): number {
  const versions = [...new Set(data.map((d) => d.v))].sort((a, b) => a - b);
  const cacheKey = `emoji-support:${navigator.userAgent}:${versions.at(-1)}`;
  const cached = Number(localStorage.getItem(cacheKey));
  if (cached) return cached;

  const ctx = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
  if (!ctx) return Infinity;
  const size = 32;
  ctx.canvas.width = ctx.canvas.height = size * 2;
  ctx.font = `${size}px 'Apple Color Emoji', 'Segoe UI Emoji', 'Noto Color Emoji', sans-serif`;
  ctx.textBaseline = 'top';
  const refWidth = ctx.measureText('😀').width;

  const renders = (emoji: string) => {
    if (ctx.measureText(emoji).width > refWidth * 1.4) return false;
    ctx.clearRect(0, 0, size * 2, size * 2);
    ctx.fillText(emoji, 0, 0);
    const px = ctx.getImageData(0, 0, size * 2, size * 2).data;
    for (let i = 0; i < px.length; i += 4) {
      if (px[i + 3] < 128) continue;
      const [r, g, b] = [px[i], px[i + 1], px[i + 2]];
      if (Math.max(r, g, b) - Math.min(r, g, b) > 40) return true; // pixel en couleur
    }
    return false;
  };

  let max = versions[0];
  for (const v of versions) {
    if (v < 11) {
      max = v;
      continue;
    }
    // Témoins : de préférence des emojis d'un seul caractère, hors drapeaux
    const sentinels = data
      .filter((d) => d.v === v && d.c !== 'flags')
      .sort((a, b) => [...a.e].length - [...b.e].length)
      .slice(0, 2);
    if (!sentinels.some((d) => renders(d.e))) break;
    max = v;
  }
  try {
    localStorage.setItem(cacheKey, String(max));
  } catch {
    /* ignore */
  }
  return max;
}
