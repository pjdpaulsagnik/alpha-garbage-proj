export interface GarbageReport {
  id: string;
  imagePath: string;
  latitude: number;
  longitude: number;
  timestamp: string;
  synced: boolean;
}

export type CreateGarbageReportInput = Omit<GarbageReport, 'id' | 'synced'> & {
  id?: string;
  synced?: boolean;
};

export type UpdateGarbageReportInput = Partial<
  Omit<GarbageReport, 'id'>
>;
