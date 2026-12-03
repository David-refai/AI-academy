import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

/**
 * Lessons, one MDX file each.
 * Path: src/content/lessons/<lang>/level-<n>/lesson-<level>-<n>.mdx
 * Frontmatter follows docs/LESSON_TEMPLATE.md exactly.
 */
const lessons = defineCollection({
  loader: glob({ pattern: '**/*.mdx', base: './src/content/lessons' }),
  schema: z.object({
    id: z.string().regex(/^\d+\.\d+$/, 'Lesson id must look like "2.3"'),
    title: z.string(),
    level: z.number().int().min(0),
    duration_min: z.number().int().positive(),
    prerequisites: z.array(z.string()).default([]),
    objectives: z.array(z.string()).min(1),
    has_simulation: z.boolean().default(false),
    live_env: z.enum(['none', 'optional', 'required']).default('none'),
    /** Date the install or tool steps were last checked against the official docs (LESSON_TEMPLATE.md) */
    verified: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'verified must look like "2026-12-03"').optional(),
  }),
});

export const collections = { lessons };
