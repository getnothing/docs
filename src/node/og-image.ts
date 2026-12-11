import { readFile } from 'node:fs/promises';

import { Resvg } from '@resvg/resvg-js';
import { createElement as h, type CSSProperties, type ReactElement, type ReactNode } from 'react';
import satori, { type Font } from 'satori';

import { MARK_POINTS } from './brand.ts';
import { packageFile } from './paths.ts';
import { OG_IMAGE } from './seo.ts';

// Plain `.ts` with createElement, not TSX: the CLI runs from source under Node, which strips types but not JSX.

/**
 * The light manual sheet of DESIGN.md (`sheet-light`, `ink-light`, `plate-light`): a link preview has no colour mode,
 * and the light sheet reads on both light and dark timelines.
 */
const SHEET = '#e9ebea';
const INK = '#15181b';
const PLATE = '#f7f8f7';
/** Ink at 5 % (the registration grid), 14 % (rules), 55 % (strong rules) and 72 % (secondary text) on the sheet. */
const GRID = 'rgba(21, 24, 27, 0.05)';
const RULE = 'rgba(21, 24, 27, 0.14)';
const STRONG_RULE = 'rgba(21, 24, 27, 0.55)';
const MUTED = 'rgba(21, 24, 27, 0.72)';

export interface OgImageInput {
  /** The page's title, or the project's name on the home. */
  title: string;
  description: string | null;
  /** The project's name, e.g. `nothing ui`. */
  project: string;
  /** What the sheet is: `Manual` (translated) on the home, else the page's sidebar group. */
  section: string;
  version: string | null;
  /** The site's host and the page's path, e.g. `ui.getnothing.dev/guides/setup/`. */
  address: string;
  accent: string;
  accentInk: string;
  home: boolean;
  /** The sheet's words, in the page's language. */
  labels: OgLabels;
}

export interface OgLabels {
  live: string;
  project: string;
  revision: string;
  licence: string;
  sheet: string;
}

let fonts: Promise<Font[]> | null = null;

/** The three cuts of Recursive the image uses, read once per process. */
function loadFonts(): Promise<Font[]> {
  fonts ??= Promise.all([
    readFile(packageFile('fonts/recursive-sans-400.ttf')),
    readFile(packageFile('fonts/recursive-sans-900.ttf')),
    readFile(packageFile('fonts/recursive-mono-700.ttf')),
  ]).then(([text, display, mono]) => [
    { name: 'Recursive', data: text, weight: 400, style: 'normal' },
    { name: 'Recursive', data: display, weight: 900, style: 'normal' },
    { name: 'Recursive Mono', data: mono, weight: 700, style: 'normal' },
  ]);
  return fonts;
}

/** Display size by length: a project name beside the device, a short title large, a long one still in three lines. */
export function titleSize(title: string, home: boolean): number {
  if (home) return title.length <= 10 ? 120 : 100;
  if (title.length <= 18) return 108;
  if (title.length <= 34) return 88;
  if (title.length <= 56) return 72;
  return 60;
}

const box = (style: CSSProperties, ...children: ReactNode[]): ReactElement =>
  h('div', { style: { display: 'flex', ...style } }, ...children);

function label(text: string, color: string = INK) {
  return box(
    {
      fontFamily: 'Recursive Mono',
      fontWeight: 700,
      fontSize: 20,
      letterSpacing: '0.08em',
      textTransform: 'uppercase',
      color,
    },
    text,
  );
}

function mark(size: number, color: string) {
  return h(
    'svg',
    { width: size, height: size, viewBox: '60 60 280 280' },
    h('polygon', { points: MARK_POINTS, fill: color }),
  );
}

/** One cell of the title block: a mono caption over its value, cut with an ellipsis when it does not fit. */
function cell(caption: string, value: string, grow = false) {
  return box(
    {
      flexDirection: 'column',
      gap: 6,
      padding: '12px 18px',
      borderLeft: `2px solid ${INK}`,
      minWidth: 0,
      ...(grow ? { flexGrow: 1, flexShrink: 1 } : { flexShrink: 0 }),
    },
    label(caption, MUTED),
    h(
      'div',
      {
        style: {
          display: 'block',
          fontFamily: 'Recursive Mono',
          fontWeight: 700,
          fontSize: 24,
          color: INK,
          whiteSpace: 'nowrap',
          overflow: 'hidden',
          textOverflow: 'ellipsis',
        },
      },
      value,
    ),
  );
}

/** The hero's 32 px registration grid, as hairlines. */
function grid() {
  const { width, height } = OG_IMAGE;
  const columns = Array.from({ length: Math.floor(width / 32) }, (_, index) => (index + 1) * 32);
  const rows = Array.from({ length: Math.floor(height / 32) }, (_, index) => (index + 1) * 32);
  const d = [...columns.map((x) => `M${x} 0V${height}`), ...rows.map((y) => `M0 ${y}H${width}`)].join('');
  return h(
    'svg',
    { width, height, style: { position: 'absolute', top: 0, left: 0 } },
    h('path', { d, stroke: GRID, strokeWidth: 1 }),
  );
}

/** A crop mark at a corner of the sheet. */
function crop(top: boolean, left: boolean) {
  const line = `2px solid ${STRONG_RULE}`;
  return h('div', {
    style: {
      position: 'absolute',
      width: 26,
      height: 26,
      ...(top ? { top: 34, borderTop: line } : { bottom: 34, borderBottom: line }),
      ...(left ? { left: 34, borderLeft: line } : { right: 34, borderRight: line }),
    },
  });
}

/** The home's device: the faceplate in the project's colour, its label bar and a screen showing the mark. */
function device(accent: string, ink: string, live: string) {
  return box(
    {
      flexDirection: 'column',
      flexShrink: 0,
      width: 300,
      height: 300,
      padding: '10px 14px 14px',
      borderRadius: 22,
      backgroundColor: accent,
      boxShadow: '0 32px 64px -28px rgba(0, 0, 0, 0.42)',
    },
    box(
      { alignItems: 'center', gap: 10, height: 36 },
      box({ width: 12, height: 12, borderRadius: 2, backgroundColor: ink }),
      label(live, ink),
    ),
    box(
      {
        flexGrow: 1,
        alignItems: 'center',
        justifyContent: 'center',
        borderRadius: 14,
        backgroundColor: SHEET,
        border: `1px solid ${RULE}`,
      },
      mark(150, INK),
    ),
  );
}

/** The sheet: grid, faceplate rule, crop marks, header line, title, description, device (home) and title block. */
export function ogSheet(input: OgImageInput): ReactElement {
  const text = (style: CSSProperties, value: string) => h('div', { style: { display: 'block', ...style } }, value);
  return box(
    {
      flexDirection: 'column',
      position: 'relative',
      width: OG_IMAGE.width,
      height: OG_IMAGE.height,
      backgroundColor: SHEET,
      fontFamily: 'Recursive',
      color: INK,
    },
    grid(),
    box({ height: 12, backgroundColor: input.accent }),
    crop(true, true),
    crop(true, false),
    crop(false, true),
    crop(false, false),
    box(
      { flexDirection: 'column', flexGrow: 1, padding: '52px 72px 64px' },
      box(
        { alignItems: 'center', justifyContent: 'space-between' },
        box(
          { alignItems: 'center', gap: 16 },
          box(
            {
              alignItems: 'center',
              justifyContent: 'center',
              width: 44,
              height: 44,
              borderRadius: 9,
              backgroundColor: input.accent,
            },
            mark(30, input.accentInk),
          ),
          box({ fontWeight: 900, fontSize: 32, letterSpacing: '-0.02em' }, input.project),
        ),
        label(input.section, MUTED),
      ),
      box(
        { flexGrow: 1, alignItems: 'center', gap: 48 },
        box(
          { flexDirection: 'column', flexGrow: 1, flexShrink: 1, gap: 22 },
          text(
            {
              fontWeight: 900,
              fontSize: titleSize(input.title, input.home),
              lineHeight: 0.98,
              letterSpacing: '-0.04em',
              lineClamp: 3,
            },
            input.title,
          ),
          input.description
            ? text({ fontSize: input.home ? 28 : 30, lineHeight: 1.35, color: MUTED, lineClamp: 2 }, input.description)
            : null,
        ),
        input.home ? device(input.accent, input.accentInk, input.labels.live) : null,
      ),
      box(
        { backgroundColor: PLATE, border: `2px solid ${INK}`, borderLeftWidth: 0 },
        cell(input.labels.project, input.project),
        input.version ? cell(input.labels.revision, input.version) : null,
        cell(input.labels.licence, 'MIT'),
        cell(input.labels.sheet, input.address, true),
      ),
    ),
  );
}

/** Renders a page's link preview as a 1200 × 630 PNG. */
export async function renderOgImage(input: OgImageInput): Promise<Buffer> {
  const svg = await satori(ogSheet(input), { ...OG_IMAGE, fonts: await loadFonts() });
  return new Resvg(svg, { fitTo: { mode: 'width', value: OG_IMAGE.width } }).render().asPng();
}

/** Rasterises an SVG (the favicon) to a square PNG of `size` pixels. */
export function svgToPng(svg: string, size: number): Buffer {
  return new Resvg(svg, { fitTo: { mode: 'width', value: size } }).render().asPng();
}
