import { integer, real, sqliteTable, text } from 'drizzle-orm/sqlite-core';

export const garbageReportsTable = sqliteTable('garbage_reports', {
  id: text('id').primaryKey().notNull(),
  imagePath: text('image_path').notNull(),
  latitude: real('latitude').notNull(),
  longitude: real('longitude').notNull(),
  timestamp: text('timestamp').notNull(),
  synced: integer('synced', { mode: 'boolean' }).notNull().default(false),
});

export type GarbageReportRow = typeof garbageReportsTable.$inferSelect;
export type NewGarbageReportRow = typeof garbageReportsTable.$inferInsert;
