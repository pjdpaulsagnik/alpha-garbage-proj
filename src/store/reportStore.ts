import { create } from 'zustand';
import type { GarbageReport } from '@/features/report/models/garbageReport';

type ReportStore = {
  lastReport: GarbageReport | null;
  setLastReport: (report: GarbageReport | null) => void;
};

export const useReportStore = create<ReportStore>((set) => ({
  lastReport: null,
  setLastReport: (report) => set({ lastReport: report }),
}));
