import { File, UploadType } from 'expo-file-system';
import { API_BASE_URL } from '@/constants/api';
import { getReportRepository } from '@/features/report/hooks/useReportRepository';
import type { GarbageReport, ReportStatus } from '@/features/report/models/garbageReport';

// RN's global fetch/FormData can't multipart-upload a local file URI directly
// (fails with "Unsupported FormDataPart implementation"), so this uses
// expo-file-system's native multipart upload instead.
async function uploadReport(report: GarbageReport): Promise<void> {
  const file = new File(report.imagePath);
  const result = await file.upload(`${API_BASE_URL}/api/reports`, {
    httpMethod: 'POST',
    uploadType: UploadType.MULTIPART,
    fieldName: 'photo',
    mimeType: 'image/jpeg',
    parameters: {
      clientId: report.id,
      trackingId: report.trackingId ?? '',
      latitude: String(report.latitude),
      longitude: String(report.longitude),
      reportedAt: report.timestamp,
      category: report.category,
      description: report.description,
    },
  });

  if (result.status < 200 || result.status >= 300) {
    throw new Error(`Upload failed with status ${result.status}: ${result.body}`);
  }
}

export async function syncReport(report: GarbageReport): Promise<boolean> {
  if (report.synced) return true;

  try {
    await uploadReport(report);
    await getReportRepository().updateReport(report.id, { synced: true });
    return true;
  } catch (err) {
    console.warn('[AirSeen] Sync failed for report', report.id, err);
    return false;
  }
}

export async function syncAllUnsyncedReports(): Promise<{ synced: number; failed: number }> {
  const reports = await getReportRepository().getAllReports();
  const unsynced = reports.filter((r) => !r.synced);

  let synced = 0;
  let failed = 0;

  for (const report of unsynced) {
    const ok = await syncReport(report);
    if (ok) synced += 1;
    else failed += 1;
  }

  return { synced, failed };
}

// Feature 9: citizen feedback loop. Pulls current officer-side statuses for
// this device's submissions and mirrors them into the local DB.
export async function refreshReportStatuses(): Promise<number> {
  const repository = getReportRepository();
  const reports = await getReportRepository().getAllReports();
  const synced = reports.filter((r) => r.synced);
  if (!synced.length) return 0;

  try {
    const ids = synced.map((r) => r.id).join(',');
    const res = await fetch(`${API_BASE_URL}/api/reports/by-client?clientIds=${encodeURIComponent(ids)}`);
    if (!res.ok) return 0;
    const remote: Array<{
      clientId: string;
      status: ReportStatus;
      impactMessage: string | null;
    }> = await res.json();

    let updated = 0;
    for (const r of remote) {
      const local = synced.find((l) => l.id === r.clientId);
      if (!local) continue;
      if (local.status !== r.status || local.impactMessage !== (r.impactMessage ?? null)) {
        await repository.updateReport(local.id, {
          status: r.status,
          impactMessage: r.impactMessage ?? null,
        });
        updated += 1;
      }
    }
    return updated;
  } catch (err) {
    console.warn('[AirSeen] Status refresh failed', err);
    return 0;
  }
}
