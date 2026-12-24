import rss from '@astrojs/rss';
import type { APIContext } from 'astro';
import { getNotes } from '../lib/content';

export const GET = async (context: APIContext) =>
  rss({
    title: 'Tavric',
    description: 'Tavric 寫的文章和做的軟體。',
    site: context.site!,
    items: (await getNotes()).map((note) => ({
      title: note.title,
      link: `/${note.slug}/`,
      pubDate: note.entry.data.date,
      description: note.excerpt,
    })),
  });
