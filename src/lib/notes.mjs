// What a Markdown file is called and where it lives, shared by the pages and by [[links]].
import { readFileSync, readdirSync } from 'node:fs';
import { basename, join } from 'node:path';
import { slug as slugify } from 'github-slugger';
import { parse } from 'yaml';

const CONTENT = join(process.cwd(), 'content');
const FRONT = /^\uFEFF?---\r?\n([\s\S]*?)\r?\n---[ \t]*(?:\r?\n|$)/;

export function splitFront(source) {
  const match = FRONT.exec(source);
  if (!match) return { data: {}, body: source };
  const data = parse(match[1]);
  return { data: data && typeof data === 'object' ? data : {}, body: source.slice(match[0].length) };
}

export const nameOf = (path) => basename(path).replace(/\.md$/i, '');
export const slugOf = (path, data) => slugify(String(data.slug ?? nameOf(path)));
export const isDraft = (data) => data.draft === true;

export function titleOf(path, data, body) {
  if (data.title) return String(data.title);
  const heading = /^\s*#[ \t]+(.+?)[ \t]*#*[ \t]*(?:\r?\n|$)/.exec(body);
  return heading ? heading[1] : nameOf(path);
}

let cache = { at: 0, notes: new Map() };

/** Published notes by lowercase file name, so `[[Name]]` can find its page. */
export function noteIndex() {
  if (Date.now() - cache.at < 1000) return cache.notes;
  const notes = new Map();
  for (const file of readdirSync(CONTENT, { recursive: true })) {
    if (!/\.md$/i.test(file)) continue;
    const { data, body } = splitFront(readFileSync(join(CONTENT, file), 'utf8'));
    if (isDraft(data) && process.env.NODE_ENV === 'production') continue;
    notes.set(nameOf(file).toLowerCase(), { slug: slugOf(file, data), title: titleOf(file, data, body) });
  }
  cache = { at: Date.now(), notes };
  return notes;
}

export function findNote(target) {
  return noteIndex().get(nameOf(target.trim()).toLowerCase());
}
