import { sqliteReportRepository } from '@/features/report/repository/SQLiteReportRepository';
import type { ReportRepository } from '@/features/report/repository/ReportRepository';

export function getReportRepository(): ReportRepository {
  return sqliteReportRepository;
}
