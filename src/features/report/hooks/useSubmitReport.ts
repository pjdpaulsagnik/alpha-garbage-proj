import { useCallback, useState } from 'react';
import { getReportRepository } from '@/features/report/hooks/useReportRepository';
import type { GarbageReport } from '@/features/report/models/garbageReport';
import { getCurrentCoordinates } from '@/services/locationService';
import { saveReportImage } from '@/services/imageStorageService';
import { syncReport } from '@/services/syncService';
import { useReportStore } from '@/store/reportStore';

export function useSubmitReport() {
  const setLastReport = useReportStore((state) => state.setLastReport);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submitReport = useCallback(
    async (tempImageUri: string): Promise<GarbageReport> => {
      setSubmitting(true);
      setError(null);

      try {
        const location = await getCurrentCoordinates();
        if (!location.ok) {
          throw new Error(location.error);
        }

        const imagePath = await saveReportImage(tempImageUri);
        const repository = getReportRepository();

        const report = await repository.createReport({
          imagePath,
          latitude: location.latitude,
          longitude: location.longitude,
          timestamp: new Date().toISOString(),
          synced: false,
        });

        console.log('[Clean Bharat] Report saved:', JSON.stringify(report, null, 2));
        setLastReport(report);
        void syncReport(report);
        return report;
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Failed to save report.';
        setError(message);
        throw err;
      } finally {
        setSubmitting(false);
      }
    },
    [setLastReport],
  );

  return { submitReport, submitting, error };
}
