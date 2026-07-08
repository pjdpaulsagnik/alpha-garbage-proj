import { z } from 'zod';
import { REPORT_CATEGORIES } from './garbageReport';

export const garbageReportSchema = z.object({
  id: z.uuid(),
  trackingId: z.string().nullable(),
  imagePath: z.string().min(1),
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
  timestamp: z.iso.datetime(),
  category: z.enum(REPORT_CATEGORIES),
  description: z.string().max(500),
  status: z.enum(['pending', 'in_progress', 'resolved']),
  aiCategory: z.string().nullable(),
  aiConfidence: z.number().min(0).max(1).nullable(),
  aiSeverity: z.string().nullable(),
  impactMessage: z.string().nullable(),
  synced: z.boolean(),
});

export const createGarbageReportSchema = garbageReportSchema;

export type GarbageReportSchema = z.infer<typeof garbageReportSchema>;
