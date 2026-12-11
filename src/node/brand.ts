import { LIGHT_INK } from '../color.ts';

/** The getnothing mark: the six-armed star of the logo, in a 400 × 400 box. */
export const MARK_POINTS =
  '179 82 221 82 221 163.6 291.7 122.8 312.7 159.2 242 200 312.7 240.8 291.7 277.2 221 236.4 221 318 179 318 179 236.4 108.3 277.2 87.3 240.8 158 200 87.3 159.2 108.3 122.8 179 163.6';

const escapeXml = (text: string) =>
  text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');

/**
 * The site's icon (`square`: full bleed, for the Apple touch icon, which iOS rounds itself): the mark in the faceplate's ink on a faceplate of the project's colour, with the device's rounded
 * corners. It reads the same in light and dark browser chrome.
 */
export function faviconSvg(accent: string, ink: string = LIGHT_INK, options: { square?: boolean } = {}): string {
  return [
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400" width="400" height="400">',
    `<rect width="400" height="400"${options.square ? '' : ' rx="88"'} fill="${escapeXml(accent)}"/>`,
    `<polygon points="${MARK_POINTS}" transform="translate(200 200) scale(1.18) translate(-200 -200)" fill="${escapeXml(ink)}"/>`,
    '</svg>',
    '',
  ].join('');
}
