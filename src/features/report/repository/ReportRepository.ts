import type {
  CreateGarbageReportInput,
  GarbageReport,
  UpdateGarbageReportInput,
} from '@/features/report/models/garbageReport';

export interface ReportRepository {
  createReport(input: CreateGarbageReportInput): Promise<GarbageReport>;
  getAllReports(): Promise<GarbageReport[]>;
  getReportById(id: string): Promise<GarbageReport | null>;
  updateReport(id: string, input: UpdateGarbageReportInput): Promise<GarbageReport | null>;
  deleteReport(id: string): Promise<boolean>;
}
