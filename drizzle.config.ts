import { defineConfig } from 'drizzle-kit';

export default defineConfig({
  schema: './src/features/report/database/schema.ts',
  out: './drizzle',
  dialect: 'sqlite',
  driver: 'expo',
});
