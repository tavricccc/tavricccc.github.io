// Copies the notes marked `publish: true` in the Plinth library into content/notes.
// Everything else in the library, the diary included, stays where it is.
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { basename, dirname, extname, isAbsolute, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { stringify } from 'yaml';
import { mapOutsideCode } from '../src/lib/normalize.mjs';
import { splitFront } from '../src/lib/notes.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
export const OUTPUT = join(ROOT, 'content', 'notes');
export const LIBRARY = process.env.PLINTH_LIBRARY ?? join(process.env.LOCALAPPDATA ?? '', 'plinth', 'Cloud');

/** Other properties may be private, so only these reach the public repository. */
const PUBLIC_FIELDS = ['title', 'date', 'updated', 'description', 'slug', 'draft', 'links', 'cover'];
const PICTURE = /\.(png|jpe?g|webp|gif|svg|avif)$/i;
const day = (value) => {
  const pad = (n) => String(n).padStart(2, '0');
  return `${value.getFullYear()}-${pad(value.getMonth() + 1)}-${pad(value.getDate())}`;
};

function walk(folder) {
  return readdirSync(folder, { withFileTypes: true }).flatMap((item) => {
    if (item.name.startsWith('.')) return [];
    const path = join(folder, item.name);
    return item.isDirectory() ? walk(path) : [path];
  });
}

function inside(folder, path) {
  const way = relative(folder, path);
  return way !== '' && !way.startsWith('..') && !isAbsolute(way);
}

/** Returns the files to write, by path relative to the output folder, and what to tell the author. */
export function collect(library, output) {
  const files = walk(library);
  const pictures = files.filter((file) => PICTURE.test(file));
  const wanted = new Map();
  const warnings = [];

  function addPicture(address, note) {
    const clean = safeDecode(address.split(/[?#]/)[0]);
    const candidates = [resolve(dirname(note), clean), resolve(library, clean)];
    const found =
      candidates.find((file) => inside(library, file) && existsSync(file)) ??
      pictures.find((file) => basename(file) === basename(clean));
    if (!found) {
      warnings.push(`「${basename(note, '.md')}」裡的圖片找不到：${address}`);
      return undefined;
    }
    const bytes = readFileSync(found);
    let path = `assets/${basename(found)}`;
    if (wanted.has(path) && !wanted.get(path).equals(bytes)) {
      const mark = createHash('sha256').update(bytes).digest('hex').slice(0, 8);
      path = `assets/${basename(found, extname(found))}-${mark}${extname(found)}`;
    }
    wanted.set(path, bytes);
    return `./${path}`;
  }

  for (const file of files.filter((path) => /\.md$/i.test(path))) {
    const source = readFileSync(file, 'utf8');
    if (!/^publish\s*:/m.test(source)) continue;
    const { data, body } = splitFront(source);
    if (data.publish !== true) continue;
    const name = basename(file);
    if (wanted.has(name)) throw new Error(`有兩篇要發布的筆記都叫「${name}」，請改其中一篇的檔名。`);
    const front = Object.fromEntries(PUBLIC_FIELDS.filter((key) => data[key] != null).map((key) => [key, data[key]]));
    if (front.cover) front.cover = addPicture(String(front.cover).replace(/^!?\[\[|\]\]$/g, ''), file);
    if (!front.cover) delete front.cover;
    front.date ??= publishedDate(join(output, name)) ?? day(statSync(file).birthtime);
    const text = rewrite(body, (address) => addPicture(address, file));
    wanted.set(name, Buffer.from(`---\n${stringify(front)}---\n\n${text.trimStart()}`));
  }
  return { wanted, warnings };
}

/** The date a note was first published with, so later syncs do not move it. */
function publishedDate(path) {
  return existsSync(path) ? splitFront(readFileSync(path, 'utf8')).data.date : undefined;
}

function safeDecode(address) {
  try {
    return decodeURIComponent(address);
  } catch {
    return address;
  }
}

/** Drops comments and points pictures at their copies. */
function rewrite(body, copy) {
  const local = (address) => !/^(?:[a-z][a-z\d+.-]+:|\/\/|#)/i.test(address) && PICTURE.test(address.split(/[?#]/)[0]);
  const moved = (address) => (local(address) && copy(address)) || address;
  const link = (address) => encodeURI(moved(address));
  return mapOutsideCode(body, (text) =>
    text
      .replace(/%%[\s\S]*?%%|<!--[\s\S]*?-->/g, '')
      .replace(/!\[\[([^\]|\n]+)(\|[^\]\n]*)?\]\]/g, (all, path, size = '') =>
        local(path) ? `![[${basename(moved(path.trim()))}${size}]]` : all)
      .replace(/(!\[[^\]\n]*\]\()(?:<([^>\n]+)>|([^)\s]+))/g, (all, open, angled, bare) =>
        local(angled ?? bare) ? open + link(angled ?? bare) : all)
      .replace(/(<img\b[^>]*?\bsrc\s*=\s*["'])([^"']+)/gi, (all, open, address) => (local(address) ? open + link(address) : all))
      .replace(/^(\[[^\]\n]+\]:\s*)(\S+)/gm, (all, open, address) => (local(address) ? open + link(address) : all)),
  );
}

export function sync({ library = LIBRARY, output = OUTPUT } = {}) {
  // Stop before removing anything: a missing library is not an empty one.
  if (!existsSync(library)) throw new Error(`找不到 Plinth 筆記庫：${library}\n可以用環境變數 PLINTH_LIBRARY 指定位置。`);
  const { wanted, warnings } = collect(library, output);
  const report = { added: [], changed: [], removed: [], warnings };
  mkdirSync(join(output, 'assets'), { recursive: true });
  const existing = walk(output).map((file) => relative(output, file).replaceAll('\\', '/'));
  for (const path of existing.filter((path) => !wanted.has(path))) {
    rmSync(join(output, path));
    if (/\.md$/i.test(path)) report.removed.push(basename(path, '.md'));
  }
  for (const [path, bytes] of wanted) {
    const target = join(output, path);
    const before = existsSync(target) ? readFileSync(target) : undefined;
    if (before?.equals(bytes)) continue;
    writeFileSync(target, bytes);
    if (/\.md$/i.test(path)) (before ? report.changed : report.added).push(basename(path, '.md'));
  }
  return report;
}

export function print({ added, changed, removed, warnings }) {
  for (const [label, names] of [['新增', added], ['更新', changed], ['收回', removed]]) {
    for (const name of names) console.log(`${label}　${name}`);
  }
  for (const warning of warnings) console.warn(`注意　${warning}`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  try {
    print(sync());
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
