import { getCollection, type CollectionEntry } from 'astro:content';
import { findNote, isDraft, slugOf, titleOf } from './notes.mjs';

export interface Note {
  entry: CollectionEntry<'notes'>;
  slug: string;
  title: string;
  /** The first sentences, without markup. */
  excerpt: string;
  isWork: boolean;
  /** Notes that link here. */
  linkedFrom: Note[];
}

export async function getNotes(): Promise<Note[]> {
  const entries = await getCollection('notes', ({ data }) => import.meta.env.DEV || !isDraft(data));
  const notes: Note[] = entries
    .sort((a, b) => b.data.date.valueOf() - a.data.date.valueOf() || a.id.localeCompare(b.id))
    .map((entry) => ({
      entry,
      slug: slugOf(entry.id, entry.data),
      title: titleOf(entry.id, entry.data, entry.body ?? ''),
      excerpt: entry.data.description ?? firstParagraph(entry.body ?? ''),
      isWork: entry.id.startsWith('works/'),
      linkedFrom: [],
    }));
  const bySlug = new Map(notes.map((note) => [note.slug, note]));
  if (bySlug.size !== notes.length) {
    const twice = notes.find((note) => bySlug.get(note.slug) !== note)!;
    throw new Error(`兩篇文章的網址都是 /${twice.slug}/：${twice.entry.id}、${bySlug.get(twice.slug)!.entry.id}`);
  }
  for (const note of notes) {
    const targets = [...(note.entry.body ?? '').matchAll(/\[\[([^\]|#\n]+)/g)].map((m) => findNote(m[1])?.slug);
    for (const slug of new Set(targets)) {
      const target = slug && bySlug.get(slug);
      if (target && target !== note) target.linkedFrom.push(note);
    }
  }
  return notes;
}

/** Text for search and excerpts. */
export function plain(markdown: string): string {
  return markdown
    .replace(/^(`{3,}|~{3,})[^\n]*\n[\s\S]*?^\1.*$/gm, ' ')
    .replace(/%%[\s\S]*?%%|<!--[\s\S]*?-->|<[^>]+>/g, '')
    .replace(/!\[\[[^\]]*\]\]|!\[[^\]]*\]\([^)]*\)/g, '')
    .replace(/\[\[(?:[^\]|]*\|)?([^\]]*)\]\]/g, '$1')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/^\s*(?:#{1,6}|>|[-*+]|\d+[.)])\s+/gm, '')
    .replace(/\*\*|==|~~|`/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function firstParagraph(body: string): string {
  const paragraph = body.split(/\r?\n\s*\r?\n/).find((block) => /^[^#>|`~$!<\-\s]/.test(block.trim()));
  return paragraph ? plain(paragraph) : '';
}

export const isoDate = (date: Date) => date.toISOString().slice(0, 10);
