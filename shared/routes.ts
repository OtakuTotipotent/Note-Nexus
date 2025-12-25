import { z } from 'zod';
import { insertNoteSchema, insertCategorySchema, notes, categories, attachments } from './schema';

export const errorSchemas = {
  validation: z.object({
    message: z.string(),
    field: z.string().optional(),
  }),
  notFound: z.object({
    message: z.string(),
  }),
  internal: z.object({
    message: z.string(),
  }),
};

export const api = {
  notes: {
    list: {
      method: 'GET' as const,
      path: '/api/notes',
      input: z.object({
        search: z.string().optional(),
        isDeleted: z.string().optional(), // "true" or "false"
        categoryId: z.string().optional(),
        isFavorite: z.string().optional(),
      }).optional(),
      responses: {
        200: z.array(z.custom<typeof notes.$inferSelect>()),
      },
    },
    get: {
      method: 'GET' as const,
      path: '/api/notes/:id',
      responses: {
        200: z.custom<typeof notes.$inferSelect>(),
        404: errorSchemas.notFound,
      },
    },
    create: {
      method: 'POST' as const,
      path: '/api/notes',
      input: insertNoteSchema,
      responses: {
        201: z.custom<typeof notes.$inferSelect>(),
        400: errorSchemas.validation,
      },
    },
    update: {
      method: 'PUT' as const,
      path: '/api/notes/:id',
      input: insertNoteSchema.partial(),
      responses: {
        200: z.custom<typeof notes.$inferSelect>(),
        400: errorSchemas.validation,
        404: errorSchemas.notFound,
      },
    },
    delete: {
      method: 'DELETE' as const, // Soft delete or permanent delete
      path: '/api/notes/:id',
      input: z.object({ permanent: z.boolean().optional() }).optional(),
      responses: {
        204: z.void(),
        404: errorSchemas.notFound,
      },
    },
    restore: {
      method: 'POST' as const,
      path: '/api/notes/:id/restore',
      responses: {
        200: z.custom<typeof notes.$inferSelect>(),
        404: errorSchemas.notFound,
      },
    },
    enhance: { // AI Enhance
      method: 'POST' as const,
      path: '/api/notes/:id/enhance',
      input: z.object({ instruction: z.string() }),
      responses: {
        200: z.object({ content: z.string() }),
        404: errorSchemas.notFound,
      },
    },
  },
  categories: {
    list: {
      method: 'GET' as const,
      path: '/api/categories',
      responses: {
        200: z.array(z.custom<typeof categories.$inferSelect>()),
      },
    },
    create: {
      method: 'POST' as const,
      path: '/api/categories',
      input: insertCategorySchema,
      responses: {
        201: z.custom<typeof categories.$inferSelect>(),
        400: errorSchemas.validation,
      },
    },
  },
  attachments: {
    list: {
      method: 'GET' as const,
      path: '/api/notes/:noteId/attachments',
      responses: {
        200: z.array(z.custom<typeof attachments.$inferSelect>()),
      },
    },
    create: { // Metadata creation after upload
      method: 'POST' as const,
      path: '/api/notes/:noteId/attachments',
      input: z.object({
        url: z.string(),
        fileName: z.string(),
        fileType: z.string(),
      }),
      responses: {
        201: z.custom<typeof attachments.$inferSelect>(),
      },
    }
  },
  stats: {
    get: {
      method: 'GET' as const,
      path: '/api/stats',
      responses: {
        200: z.object({
          totalNotes: z.number(),
          deletedNotes: z.number(),
          importantNotes: z.number(), // High priority
          // doneNotes? Maybe categorize "done" or add status? 
          // Requirement mentioned "count of done notes". I'll assume a category or tag, or just add 'done' to priority/status if requested.
          // Let's stick to what we have: Priority levels. "Done" is not in schema, but maybe user means "checked" items? 
          // Or maybe I should add `isComplete` boolean?
          // Adding `isComplete` to notes table.
        }),
      }
    }
  }
};

export function buildUrl(path: string, params?: Record<string, string | number>): string {
  let url = path;
  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      if (url.includes(`:${key}`)) {
        url = url.replace(`:${key}`, String(value));
      }
    });
  }
  return url;
}
