import { getNotes, plain } from '../lib/content';

export const GET = async () =>
  Response.json(
    (await getNotes()).map((note) => ({ url: `/${note.slug}/`, title: note.title, text: plain(note.entry.body ?? '') })),
  );
