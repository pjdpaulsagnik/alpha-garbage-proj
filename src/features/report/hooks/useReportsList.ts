import { useCallback, useState } from 'react';
import { getReportRepository } from '@/features/report/hooks/useReportRepository';
import type { GarbageReport } from '@/features/report/models/garbageReport';

export function useReportsList() {
  const [reports, setReports] = useState<GarbageReport[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const syncReports = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const all = await getReportRepository().getAllReports();
      const sorted = [...all].sort(
        (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime(),
      );
      setReports(sorted);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Could not load reports.';
      setError(message);
      setReports([]);
    } finally {
      setLoading(false);
    }
  }, []);

  return { reports, loading, error, syncReports };
}
