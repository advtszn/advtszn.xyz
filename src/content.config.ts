import { defineCollection } from "astro:content";
import { glob } from "astro/loaders";
import { z } from "astro/zod";

const writings = defineCollection({
  loader: glob({
    pattern: ["*.mdx", "!_*.mdx"],
    base: "./src/content/writings",
  }),
  schema: ({ image }) =>
    z.object({
      title: z.string(),
      description: z.string(),
      date: z.coerce.date(),
      /** Shown on the homepage wall. */
      thumbnail: image(),
    }),
});

const works = defineCollection({
  loader: glob({
    pattern: ["*.mdx", "!_*.mdx"],
    base: "./src/content/works",
  }),
  schema: z.object({
    title: z.string(),
    category: z.string(),
    role: z.string(),
    tech: z.array(z.string()),
    url: z.string().optional(),
    date: z.coerce.date(),
    featured: z.boolean().default(false),
    /** Used by share cards, and on the homepage when there's no clip. */
    thumbnail: z.string(),
    /** Silent loop for the homepage. Needs its first frame beside it as .webp. */
    clip: z.string().endsWith(".mp4").optional(),
    timeline: z.string(),
    overview: z.string(),
    contribution: z.string(),
  }),
});

export const collections = { writings, works };
