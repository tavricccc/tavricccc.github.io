// The Markdown that Plinth writes beyond GFM: ==marks==, ^sup^, ~sub~, %%comments%%,
// [[links]], ![[pictures]], callouts, emoji codes, [TOC] and Mermaid.
import { nameToEmoji } from 'gemoji';
import { slug as slugify } from 'github-slugger';
import { SKIP, visit } from 'unist-util-visit';
import { findNote } from './notes.mjs';
import { normalize } from './normalize.mjs';
import { readVisual } from './visual-block.mjs';

const PICTURE = /\.(png|jpe?g|webp|gif|svg|avif)$/i;
const CALLOUTS = { note: '補充', tip: '提示', important: '重點', warning: '注意', caution: '小心' };
const PAIRS = [
  { mark: '%%', tag: null },
  { mark: '==', tag: 'mark' },
  { mark: '^', tag: 'sup' },
  { mark: '~', tag: 'sub' },
];

const element = (tag, children, properties = {}) => ({
  type: 'plinth',
  data: { hName: tag, hProperties: properties },
  children,
});
const text = (value) => ({ type: 'text', value });

export function remarkPlinth() {
  const parse = this.parser;
  this.parser = (source, file) => parse(normalize(source), file);
  return (tree, file) => {
    dropTitle(tree);
    visit(tree, 'code', (node, index, parent) => {
      if (node.lang !== 'visual') return;
      parent.children[index] = visual(node, file);
      return SKIP;
    });
    visit(tree, 'code', (node, index, parent) => {
      if (node.lang?.toLowerCase() !== 'mermaid') return;
      parent.children[index] = {
        type: 'plinth',
        children: [],
        // Handed over as is: a Markdown text node would lose its indentation, which Mermaid needs.
        data: { hName: 'div', hProperties: { className: ['mermaid'] }, hChildren: [text(node.value)] },
      };
      return SKIP;
    });
    visit(tree, 'html', htmlPicture);
    visit(tree, 'text', brackets);
    visit(tree, 'text', (node) => {
      node.value = node.value.replace(/:([a-z0-9_+-]+):/g, (all, name) => nameToEmoji[name] ?? all);
    });
    visit(tree, (node) => {
      if (!node.children?.some((child) => child.type === 'text')) return;
      for (const pair of PAIRS) node.children = wrapPairs(node.children, pair);
    });
    visit(tree, 'link', (node) => {
      if (/^[a-z][a-z\d+.-]*:|^[#/]/i.test(node.url) || !/\.md(#|$)/i.test(node.url)) return;
      const [path, hash] = decodeURI(node.url).split('#');
      Object.assign(node, noteLink(path, hash, node.children));
    });
    visit(tree, 'blockquote', callout);
    visit(tree, 'paragraph', (node) => {
      if (node.children.length === 1 && /^\[toc\]$/i.test(node.children[0].value?.trim() ?? '')) {
        node.data = { hName: 'nav', hProperties: { className: ['toc-here'] } };
        node.children = [];
      }
    });
  };
}

function visual(node, file) {
  let data;
  try {
    data = readVisual(node.meta, node.value);
  } catch (error) {
    throw new Error(`${file.path ?? '文章'} 第 ${node.position?.start.line} 行的 visual：${error.message}`);
  }
  const json = JSON.stringify(data).replace(/</g, '\\u003c');
  return {
    type: 'plinth',
    children: [],
    data: {
      hName: 'div',
      hProperties: { className: ['visual'], style: `min-height:${data.height}` },
      hChildren: [{ type: 'element', tagName: 'script', properties: { type: 'application/json' }, children: [text(json)] }],
    },
  };
}

/** The page shows the title itself. */
function dropTitle(tree) {
  const first = tree.children.findIndex((node) => node.type !== 'yaml');
  if (tree.children[first]?.type === 'heading' && tree.children[first].depth === 1) tree.children.splice(first, 1);
}

function htmlPicture(node, index, parent) {
  if (!/^<img\b[^>]*>$/i.test(node.value.trim())) return;
  const attribute = (name) => new RegExp(`\\b${name}\\s*=\\s*["']?([^"'>\\s][^"'>]*)`, 'i').exec(node.value)?.[1];
  const url = attribute('src');
  if (!url) return;
  parent.children[index] = picture(url, attribute('alt') ?? '', attribute('width'));
}

const picture = (url, alt, width) => ({
  type: 'image',
  url,
  alt,
  data: { hProperties: /^\d+$/.test(width ?? '') ? { width: Number(width) } : {} },
});

function noteLink(target, hash, children) {
  const note = target.trim() ? findNote(target) : { slug: '' };
  // The note is not on the site: keep the words, drop the link.
  if (!note) return { type: 'plinth', data: { hName: 'span' }, children };
  const anchor = hash ? `#${slugify(hash.trim())}` : '';
  return { type: 'link', url: note.slug ? `/${note.slug}/${anchor}` : anchor, children };
}

function brackets(node, index, parent) {
  if (parent.type === 'link' || !node.value.includes('[[')) return;
  const out = [];
  let last = 0;
  for (const match of node.value.matchAll(/(!?)\[\[([^\]\n]+)\]\]/g)) {
    const [target, label] = match[2].split(/\\?\|/);
    const [path, hash] = target.split('#');
    if (match.index > last) out.push(text(node.value.slice(last, match.index)));
    if (match[1] && PICTURE.test(path)) out.push(picture(`./assets/${path.split('/').pop()}`, '', label));
    else out.push(noteLink(path, hash, [text(label?.trim() || findNote(path)?.title || path || hash)]));
    last = match.index + match[0].length;
  }
  if (!out.length) return;
  if (last < node.value.length) out.push(text(node.value.slice(last)));
  parent.children.splice(index, 1, ...out);
  return [SKIP, index + out.length];
}

/** Wraps what lies between two marks, which may sit in different text nodes: `==a **b** c==`. */
export function wrapPairs(children, { mark, tag }) {
  const single = mark.length === 1;
  const parts = [];
  for (const node of children) {
    if (node.type !== 'text') {
      parts.push(node);
      continue;
    }
    node.value.split(mark).forEach((piece, i) => {
      if (i) parts.push({ type: 'delimiter' });
      if (piece) parts.push(text(piece));
    });
  }
  const out = [];
  for (let i = 0; i < parts.length; i++) {
    if (parts[i].type !== 'delimiter') {
      out.push(parts[i]);
      continue;
    }
    const end = parts.findIndex((part, k) => k > i && part.type === 'delimiter');
    const inside = parts.slice(i + 1, end);
    if (end > i + 1 && tight(inside, single)) {
      if (tag) out.push(element(tag, inside));
      i = end;
    } else out.push(text(mark));
  }
  return out;
}

/** No spaces just inside the marks; super- and subscripts hold no space at all. */
function tight(nodes, single) {
  const first = nodes[0];
  const last = nodes[nodes.length - 1];
  if (single) return nodes.length === 1 && first.type === 'text' && !/\s/.test(first.value);
  return !(first.type === 'text' && /^\s/.test(first.value)) && !(last.type === 'text' && /\s$/.test(last.value));
}

function callout(node) {
  const lead = node.children[0]?.type === 'paragraph' ? node.children[0].children[0] : undefined;
  const match = lead?.type === 'text' && /^\[!(\w+)\]([+-]?)[ \t]*/.exec(lead.value);
  if (!match) return;
  const kind = match[1].toLowerCase();
  const paragraph = node.children[0];
  lead.value = lead.value.slice(match[0].length);
  const title = [];
  // The title runs to the end of the first line; the rest is the body.
  while (paragraph.children.length) {
    const child = paragraph.children.shift();
    const cut = child.type === 'text' ? child.value.indexOf('\n') : -1;
    if (cut < 0 && child.type !== 'break') {
      title.push(child);
      continue;
    }
    if (cut >= 0) {
      if (cut) title.push(text(child.value.slice(0, cut)));
      paragraph.children.unshift(text(child.value.slice(cut + 1)));
    }
    break;
  }
  if (!paragraph.children.length) node.children.shift();
  const named = title.some((child) => child.type !== 'text' || child.value.trim());
  const heading = named ? title : [text(CALLOUTS[kind] ?? match[1])];
  node.data = {
    hName: match[2] ? 'details' : 'aside',
    hProperties: { className: ['callout', kind], ...(match[2] === '+' && { open: true }) },
  };
  node.children.unshift(element(match[2] ? 'summary' : 'p', heading, { className: ['callout-title'] }));
}
