import { visit, SKIP } from 'unist-util-visit';
import { slug as slugify } from 'github-slugger';

const el = (tagName, properties, children) => ({ type: 'element', tagName, properties, children });
const textOf = (node) => node.value ?? (node.children ?? []).map(textOf).join('');

/** Wide tables scroll in their own box, titled pictures get a caption, `[TOC]` gets its list. */
export function rehypeLayout() {
  return (tree) => {
    const headings = [];
    visit(tree, 'element', (node, index, parent) => {
      if (/^h[23]$/.test(node.tagName)) headings.push(node);
      if (node.tagName === 'table') {
        parent.children[index] = el('div', { className: ['scroll'], tabIndex: 0 }, [node]);
        return SKIP;
      }
      if (node.tagName !== 'p') return;
      const only = node.children.filter((child) => child.type !== 'text' || child.value.trim());
      if (only.length !== 1 || only[0].tagName !== 'img') return;
      const { title } = only[0].properties;
      delete only[0].properties.title;
      const caption = title ? [el('figcaption', {}, [{ type: 'text', value: title }])] : [];
      parent.children[index] = el('figure', {}, [only[0], ...caption]);
      return SKIP;
    });
    visit(tree, 'element', (node) => {
      if (!node.properties?.className?.includes?.('toc-here')) return;
      node.children = [
        el('ul', {}, headings.map((heading) =>
          el('li', { className: [heading.tagName] }, [
            el('a', { href: `#${slugify(textOf(heading))}` }, [{ type: 'text', value: textOf(heading) }]),
          ]),
        )),
      ];
    });
  };
}
