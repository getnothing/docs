// Pure: imported by the config resolver and the browser bundle.

/** The two inks a faceplate can carry. */
export const LIGHT_INK = '#ffffff';
export const DARK_INK = '#0b0c0e';

const WEIGHTS = [0.2126, 0.7152, 0.0722];

/** WCAG relative luminance of a `#rgb` or `#rrggbb` colour; `null` for anything else. */
function luminance(color: string): number | null {
  const hex = /^#([\da-f]{3}|[\da-f]{6})$/i.exec(color.trim())?.[1];
  if (!hex) return null;
  const full = hex.length === 3 ? [...hex].map((digit) => digit + digit).join('') : hex;
  return WEIGHTS.reduce((sum, weight, index) => {
    const value = Number.parseInt(full.slice(index * 2, index * 2 + 2), 16) / 255;
    return sum + weight * (value <= 0.040_45 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4);
  }, 0);
}

/** WCAG contrast ratio of two hex colours; 1 when either cannot be read. */
export function contrastRatio(a: string, b: string): number {
  const la = luminance(a);
  const lb = luminance(b);
  if (la === null || lb === null) return 1;
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

/** The ink (light or dark) that reads best on a hex colour; light for anything that is not hex. */
export function readableOn(color: string): string {
  if (luminance(color) === null) return LIGHT_INK;
  return contrastRatio(color, DARK_INK) > contrastRatio(color, LIGHT_INK) ? DARK_INK : LIGHT_INK;
}
