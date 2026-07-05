import { z } from 'zod';

export const garbageReportSchema = z.object({
  id: z.uuid(),
  imagePath: z.string().min(1),
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
  timestamp: z.iso.datetime(),
  synced: z.boolean(),
});

export const createGarbageReportSchema = garbageReportSchema;

export type GarbageReportSchema = z.infer<typeof garbageReportSchema>;
