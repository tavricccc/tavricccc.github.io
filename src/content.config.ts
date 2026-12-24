import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

export const collections = {
  notes: defineCollection({
    loader: glob({ base: './content', pattern: '**/*.md', generateId: ({ entry }) => entry }),
    schema: ({ image }) => z.object({
      title: z.coerce.string().optional(),
      date: z.coerce.date(),
      updated: z.coerce.date().optional(),
      description: z.string().optional(),
      slug: z.coerce.string().optional(),
      draft: z.boolean().default(false),
      cover: image().optional(),
      icon: image().optional(),
      links: z.record(z.string(), z.string()).default({}),
    }),
  }),
};
