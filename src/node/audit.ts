import type { Element, Root, RootContent } from 'hast';
import { fromHtml } from 'hast-util-from-html';

/** Link names that say nothing about where the link goes. */
const VAGUE = new Set(['click here', 'here', 'read more', 'more', 'link', 'this', 'this page', 'learn more']);

/** Visits every element, saying whether it sits in a `<nav>`. */
function walk(nodes: Array<Root | RootContent>, visit: (node: Element, inNav: boolean) => void, inNav = false) {
  for (const node of nodes) {
    if (node.type === 'element') {
      visit(node, inNav);
      walk(node.children, visit, inNav || node.tagName === 'nav');
    } else if (node.type === 'root') walk(node.children, visit, inNav);
  }
}

/** The accessible text of an element: its text and its images' alt, or its `aria-label`. */
function name(node: Element): string {
  const label = node.properties.ariaLabel;
  if (typeof label === 'string' && label.trim() !== '') return label.trim();
  const parts: string[] = [];
  const collect = (children: RootContent[]) => {
    for (const child of children) {
      if (child.type === 'text') parts.push(child.value);
      else if (child.type === 'element') {
        if (String(child.properties.ariaHidden) === 'true') continue;
        if (child.tagName === 'img' && typeof child.properties.alt === 'string') parts.push(child.properties.alt);
        const childLabel = child.properties.ariaLabel;
        if (typeof childLabel === 'string') parts.push(childLabel);
        else collect(child.children);
      }
    }
  };
  collect(node.children);
  return parts.join(' ').replace(/\s+/g, ' ').trim();
}

/**
 * What search engines and assistive technology need from a rendered page and do not get: exactly one h1, heading
 * levels that do not skip, an `alt` on every image, a name on every link that says where it goes.
 */
export function auditPage(route: string, html: string): string[] {
  const problems: string[] = [];
  let h1 = 0;
  let level = 0;
  walk([fromHtml(html, { fragment: true })], (node, inNav) => {
    const heading = /^h([1-6])$/.exec(node.tagName);
    if (heading) {
      const depth = Number(heading[1]);
      if (depth === 1) h1 += 1;
      if (level > 0 && depth > level + 1) {
        problems.push(`${route}: heading "${name(node)}" is an h${depth} after an h${level}`);
      }
      level = depth;
    } else if (node.tagName === 'img' && node.properties.alt === undefined) {
      problems.push(`${route}: an image without alt (${String(node.properties.src ?? '')})`);
    } else if (node.tagName === 'a' && node.properties.href !== undefined) {
      const text = name(node);
      if (text === '') problems.push(`${route}: a link without a name (${String(node.properties.href)})`);
      // A navigation link is named by its page's title: a component called "Link" is not a vague name.
      else if (!inNav && VAGUE.has(text.toLowerCase())) {
        problems.push(`${route}: a link named "${text}" (${String(node.properties.href)}); say where it goes`);
      }
    }
  });
  if (h1 === 0) problems.unshift(`${route}: no h1`);
  else if (h1 > 1) problems.unshift(`${route}: ${h1} h1 headings (one per page)`);
  return problems;
}
