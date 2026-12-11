import type { Element, ElementContent, Root } from 'hast';
import { fromHtml } from 'hast-util-from-html';
import { toHtml } from 'hast-util-to-html';
import { toString } from 'hast-util-to-string';

/** The number of releases a feed carries: readers only need the recent ones. */
export const FEED_SIZE = 20;

export interface Release {
  /** The `## ` heading of the release, e.g. `0.2.4`. */
  title: string;
  /** The heading's id on the changelog page. */
  anchor: string;
  /** The release notes, as HTML. */
  html: string;
}

function findContent(node: Root | Element): Element | null {
  for (const child of node.children) {
    if (child.type !== 'element') continue;
    if (child.properties.dataNdContent !== undefined) return child;
    const found = findContent(child);
    if (found) return found;
  }
  return null;
}

/** The releases of the rendered changelog page, newest first: each `h2` of its content and what follows it. */
export function releasesFromHtml(html: string): Release[] {
  const content = findContent(fromHtml(html, { fragment: true }));
  if (!content) return [];
  const releases: Array<{ title: string; anchor: string; nodes: ElementContent[] }> = [];
  for (const node of content.children) {
    if (node.type === 'element' && node.tagName === 'h2') {
      const id = node.properties.id;
      releases.push({ title: toString(node).trim(), anchor: typeof id === 'string' ? id : '', nodes: [] });
    } else {
      releases.at(-1)?.nodes.push(node);
    }
  }
  return releases.map(({ title, anchor, nodes }) => ({ title, anchor, html: toHtml(nodes).trim() }));
}

/** The commit date of each `## ` heading of a changelog's Markdown source, by heading text. */
export function releaseDates(source: string, lineDates: Map<number, string>): Map<string, string> {
  const dates = new Map<string, string>();
  source.split(/\r?\n/).forEach((line, index) => {
    const heading = /^##\s+(.+?)\s*#*\s*$/.exec(line)?.[1];
    const date = lineDates.get(index + 1);
    if (heading !== undefined && date !== undefined && !dates.has(heading)) dates.set(heading, date);
  });
  return dates;
}

const escapeXml = (text: string) =>
  text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');

export interface FeedInput {
  /** The project's name, e.g. `nothing ui`. */
  project: string;
  /** Absolute URL of the changelog page. */
  page: string;
  /** Absolute URL of the feed itself. */
  self: string;
  releases: Release[];
  dates: Map<string, string>;
  /** Used for releases without a known date (no git history), and as the feed's date when none is known. */
  fallbackDate: string;
}

/** The changelog as an Atom feed (RFC 4287): one entry per release, newest first. */
export function atomFeed({ project, page, self, releases, dates, fallbackDate }: FeedInput): string {
  const entries = releases.slice(0, FEED_SIZE).map((release) => {
    const link = release.anchor ? `${page}#${release.anchor}` : page;
    const updated = dates.get(release.title) ?? fallbackDate;
    return [
      '  <entry>',
      `    <id>${escapeXml(link)}</id>`,
      `    <title>${escapeXml(`${project} ${release.title}`)}</title>`,
      `    <link rel="alternate" type="text/html" href="${escapeXml(link)}"/>`,
      `    <updated>${escapeXml(updated)}</updated>`,
      `    <content type="html" xml:base="${escapeXml(page)}">${escapeXml(release.html)}</content>`,
      '  </entry>',
    ].join('\n');
  });
  const known = releases.slice(0, FEED_SIZE).flatMap((release) => dates.get(release.title) ?? []);
  const updated = known.length > 0 ? known.reduce((a, b) => (Date.parse(a) >= Date.parse(b) ? a : b)) : fallbackDate;
  return [
    '<?xml version="1.0" encoding="utf-8"?>',
    '<feed xmlns="http://www.w3.org/2005/Atom" xml:lang="en">',
    `  <id>${escapeXml(self)}</id>`,
    `  <title>${escapeXml(`${project} changelog`)}</title>`,
    `  <subtitle>${escapeXml(`Every release of ${project}.`)}</subtitle>`,
    `  <link rel="self" type="application/atom+xml" href="${escapeXml(self)}"/>`,
    `  <link rel="alternate" type="text/html" href="${escapeXml(page)}"/>`,
    `  <updated>${escapeXml(updated)}</updated>`,
    `  <author><name>getnothing</name></author>`,
    ...entries,
    '</feed>',
    '',
  ].join('\n');
}
