import { z } from 'zod';

const internshipFields = {
  title: z.string().trim().min(2).max(160),
  company: z.string().trim().min(2).max(160),
  description: z.string().trim().min(10).max(10000),
  location: z.string().trim().min(2).max(160),
  internshipType: z.enum(['remote', 'onsite', 'hybrid']),
  duration: z.string().trim().min(1).max(100),
  stipend: z.union([z.string().max(100), z.number().finite()]).optional().transform((value) => String(value ?? '')),
  requirements: z.array(z.string().trim().min(1).max(300)).max(30).default([]),
  applicationDeadline: z.iso.date(),
  status: z.enum(['active', 'inactive']).default('active'),
};

export const createInternshipSchema = z.object(internshipFields);
export const updateInternshipSchema = z.object({ ...internshipFields, status: z.enum(['active', 'inactive']) });
export const internshipIdSchema = z.object({ id: z.coerce.number().int().positive().safe() });
export const internshipQuerySchema = z.object({
  q: z.string().trim().max(160).optional().default(''),
  status: z.enum(['active', 'inactive', 'all']).default('active'),
  page: z.coerce.number().int().min(1).max(100000).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});
