export const REPORT_CATEGORIES = [
  'Smoke',
  'Garbage Burning',
  'Industrial Emission',
  'Dust',
  'Vehicle Emission',
  'Other',
] as const;

export type ReportCategory = (typeof REPORT_CATEGORIES)[number];

export type ReportStatus = 'pending' | 'in_progress' | 'resolved';

export interface GarbageReport {
  id: string;
  trackingId: string | null;
  imagePath: string;
  latitude: number;
  longitude: number;
  timestamp: string;
  category: ReportCategory;
  description: string;
  status: ReportStatus;
  aiCategory: string | null;
  aiConfidence: number | null;
  aiSeverity: string | null;
  impactMessage: string | null;
  synced: boolean;
}

export type CreateGarbageReportInput = Omit<
  GarbageReport,
  'id' | 'synced' | 'trackingId' | 'status' | 'impactMessage'
> & {
  id?: string;
  trackingId?: string | null;
  status?: ReportStatus;
  impactMessage?: string | null;
  synced?: boolean;
};

export type UpdateGarbageReportInput = Partial<Omit<GarbageReport, 'id'>>;
