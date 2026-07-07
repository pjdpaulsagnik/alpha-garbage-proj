import { File, UploadType } from 'expo-file-system';
import { API_BASE_URL } from '@/constants/api';
import { getReportRepository } from '@/features/report/hooks/useReportRepository';
import type { GarbageReport } from '@/features/report/models/garbageReport';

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
      latitude: String(report.latitude),
      longitude: String(report.longitude),
      reportedAt: report.timestamp,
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
    console.warn('[Clean Bharat] Sync failed for report', report.id, err);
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
