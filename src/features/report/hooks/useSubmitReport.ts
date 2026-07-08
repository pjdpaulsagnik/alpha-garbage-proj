import { useCallback, useState } from 'react';
import { getReportRepository } from '@/features/report/hooks/useReportRepository';
import type { GarbageReport, ReportCategory } from '@/features/report/models/garbageReport';
import type { AiClassificationResult } from '@/services/aiClassificationService';
import { getCurrentCoordinates } from '@/services/locationService';
import { saveReportImage } from '@/services/imageStorageService';
import { syncReport } from '@/services/syncService';
import { useReportStore } from '@/store/reportStore';

export type SubmitReportDetails = {
  category: ReportCategory;
  description: string;
  aiResult: AiClassificationResult | null;
  latitude?: number;
  longitude?: number;
};

export function useSubmitReport() {
  const setLastReport = useReportStore((state) => state.setLastReport);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submitReport = useCallback(
    async (tempImageUri: string, details: SubmitReportDetails): Promise<GarbageReport> => {
      setSubmitting(true);
      setError(null);

      try {
        let { latitude, longitude } = details;
        if (latitude === undefined || longitude === undefined) {
          const location = await getCurrentCoordinates();
          if (!location.ok) {
            throw new Error(location.error);
          }
          latitude = location.latitude;
          longitude = location.longitude;
        }

        const imagePath = await saveReportImage(tempImageUri);
        const repository = getReportRepository();

        const report = await repository.createReport({
          imagePath,
          latitude,
          longitude,
          timestamp: new Date().toISOString(),
          category: details.category,
          description: details.description,
          aiCategory: details.aiResult?.category ?? null,
          aiConfidence: details.aiResult?.confidence ?? null,
          aiSeverity: details.aiResult?.severityEstimate ?? null,
          synced: false,
        });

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
