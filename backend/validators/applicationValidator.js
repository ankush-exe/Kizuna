import { z } from 'zod';

export const createApplicationSchema = z.object({
  internshipId: z.coerce.number().int().positive().safe(),
  coverLetter: z.string().trim().min(20).max(5000),
  resumeUrl: z.union([z.url(), z.literal('')]).optional().transform((value) => value || null),
});

export const applicationStatusSchema = z.object({
  status: z.enum(['pending', 'reviewing', 'shortlisted', 'hired', 'rejected']),
});

export const applicationIdSchema = z.object({ id: z.coerce.number().int().positive().safe() });
export const paginationSchema = z.object({
  page: z.coerce.number().int().min(1).max(100000).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});
