import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const posts = defineCollection({
  loader: glob({ pattern: '*/index.mdx', base: './src/content/posts' }),
  schema: z.object({
    title: z.string(),
    date: z.coerce.date(),
    category: z.string().optional(),
    description: z.string().optional(),
    featuredImage: z.string().optional(),
    hoverImages: z
      .array(z.object({ key: z.string(), image: z.string().nullable().optional() }))
      .default([]),
  }),
});

export const collections = { posts };
