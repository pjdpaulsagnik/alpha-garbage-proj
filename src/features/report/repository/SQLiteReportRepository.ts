import { eq } from 'drizzle-orm';
import { getDatabase } from '@/database/client';
import { garbageReportsTable } from '@/features/report/database/schema';
import type {
  CreateGarbageReportInput,
  GarbageReport,
  UpdateGarbageReportInput,
} from '@/features/report/models/garbageReport';
import { createGarbageReportSchema } from '@/features/report/models/garbageReport.schema';
import type { ReportRepository } from '@/features/report/repository/ReportRepository';
import { createUuid } from '@/utils/uuid';

function mapRow(row: typeof garbageReportsTable.$inferSelect): GarbageReport {
  return {
    id: row.id,
    trackingId: row.trackingId,
    imagePath: row.imagePath,
    latitude: row.latitude,
    longitude: row.longitude,
    timestamp: row.timestamp,
    category: row.category as GarbageReport['category'],
    description: row.description,
    status: row.status as GarbageReport['status'],
    aiCategory: row.aiCategory,
    aiConfidence: row.aiConfidence,
    aiSeverity: row.aiSeverity,
    impactMessage: row.impactMessage,
    synced: row.synced,
  };
}

export class SQLiteReportRepository implements ReportRepository {
  private db = getDatabase();

  async createReport(input: CreateGarbageReportInput): Promise<GarbageReport> {
    const id = input.id ?? createUuid();
    const report: GarbageReport = {
      id,
      trackingId:
        input.trackingId ??
        `RPT-${new Date().getFullYear()}-${id.replace(/-/g, '').slice(0, 4).toUpperCase()}`,
      imagePath: input.imagePath,
      latitude: input.latitude,
      longitude: input.longitude,
      timestamp: input.timestamp,
      category: input.category,
      description: input.description,
      status: input.status ?? 'pending',
      aiCategory: input.aiCategory,
      aiConfidence: input.aiConfidence,
      aiSeverity: input.aiSeverity,
      impactMessage: input.impactMessage ?? null,
      synced: input.synced ?? false,
    };

    createGarbageReportSchema.parse(report);

    await this.db.insert(garbageReportsTable).values(report);
    return report;
  }

  async getAllReports(): Promise<GarbageReport[]> {
    const rows = await this.db.select().from(garbageReportsTable);
    return rows.map(mapRow);
  }

  async getReportById(id: string): Promise<GarbageReport | null> {
    const rows = await this.db
      .select()
      .from(garbageReportsTable)
      .where(eq(garbageReportsTable.id, id))
      .limit(1);

    return rows[0] ? mapRow(rows[0]) : null;
  }

  async updateReport(
    id: string,
    input: UpdateGarbageReportInput,
  ): Promise<GarbageReport | null> {
    const existing = await this.getReportById(id);
    if (!existing) {
      return null;
    }

    await this.db
      .update(garbageReportsTable)
      .set(input)
      .where(eq(garbageReportsTable.id, id));

    return { ...existing, ...input };
  }

  async deleteReport(id: string): Promise<boolean> {
    const existing = await this.getReportById(id);
    if (!existing) {
      return false;
    }

    await this.db.delete(garbageReportsTable).where(eq(garbageReportsTable.id, id));
    return true;
  }
}

export const sqliteReportRepository = new SQLiteReportRepository();
