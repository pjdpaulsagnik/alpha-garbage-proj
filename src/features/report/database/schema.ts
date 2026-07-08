import { integer, real, sqliteTable, text } from 'drizzle-orm/sqlite-core';

export const garbageReportsTable = sqliteTable('garbage_reports', {
  id: text('id').primaryKey().notNull(),
  trackingId: text('tracking_id'),
  imagePath: text('image_path').notNull(),
  latitude: real('latitude').notNull(),
  longitude: real('longitude').notNull(),
  timestamp: text('timestamp').notNull(),
  category: text('category').notNull().default('Other'),
  description: text('description').notNull().default(''),
  status: text('status').notNull().default('pending'),
  aiCategory: text('ai_category'),
  aiConfidence: real('ai_confidence'),
  aiSeverity: text('ai_severity'),
  impactMessage: text('impact_message'),
  synced: integer('synced', { mode: 'boolean' }).notNull().default(false),
});

export type GarbageReportRow = typeof garbageReportsTable.$inferSelect;
export type NewGarbageReportRow = typeof garbageReportsTable.$inferInsert;
