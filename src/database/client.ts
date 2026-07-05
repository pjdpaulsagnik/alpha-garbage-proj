import { openDatabaseSync, type SQLiteDatabase } from 'expo-sqlite';
import { drizzle, type ExpoSQLiteDatabase } from 'drizzle-orm/expo-sqlite';
import * as schema from '@/features/report/database/schema';

export const DATABASE_NAME = 'clean_bharat.db';

let dbInstance: ExpoSQLiteDatabase<typeof schema> | null = null;

export function getDatabase(): ExpoSQLiteDatabase<typeof schema> {
  if (!dbInstance) {
    const sqlite: SQLiteDatabase = openDatabaseSync(DATABASE_NAME, {
      enableChangeListener: true,
    });
    dbInstance = drizzle(sqlite, { schema });
  }
  return dbInstance;
}

export { schema };
