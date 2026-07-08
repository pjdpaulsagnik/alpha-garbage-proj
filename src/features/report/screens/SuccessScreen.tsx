import { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { ActivityIndicator, Button, Text } from 'react-native-paper';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ReportDetailRow } from '@/features/report/components/ReportDetailRow';
import { getReportRepository } from '@/features/report/hooks/useReportRepository';
import type { GarbageReport } from '@/features/report/models/garbageReport';
import { useReportStore } from '@/store/reportStore';
import { colors, spacing, typography } from '@/theme/theme';

type Props = {
  reportId?: string;
  onDone: () => void;
};

export function SuccessScreen({ reportId, onDone }: Props) {
  const insets = useSafeAreaInsets();
  const cachedReport = useReportStore((state) => state.lastReport);
  const [report, setReport] = useState<GarbageReport | null>(
    cachedReport && (!reportId || cachedReport.id === reportId) ? cachedReport : null,
  );
  const [loading, setLoading] = useState(!report);

  useEffect(() => {
    if (report) {
      console.log('[AirSeen] Success screen report:', JSON.stringify(report, null, 2));
      return;
    }

    if (!reportId) {
      setLoading(false);
      return;
    }

    void (async () => {
      const found = await getReportRepository().getReportById(reportId);
      if (found) {
        console.log('[AirSeen] Success screen report:', JSON.stringify(found, null, 2));
      }
      setReport(found);
      setLoading(false);
    })();
  }, [report, reportId]);

  if (loading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  if (!report) {
    return (
      <View style={[styles.container, { paddingTop: insets.top + spacing.lg }]}>
        <Text style={styles.title}>Report Not Found</Text>
        <Button mode="contained" onPress={onDone} style={styles.doneButton}>
          Back to Home
        </Button>
      </View>
    );
  }

  return (
    <ScrollView
      style={styles.scroll}
      contentContainerStyle={[
        styles.container,
        { paddingTop: insets.top + spacing.xl, paddingBottom: insets.bottom + spacing.lg },
      ]}
    >
      <View style={styles.successBadge}>
        <Text style={styles.successIcon}>✓</Text>
      </View>
      <Text style={styles.title}>Report Submitted</Text>

      <View style={styles.trackingCard}>
        <Text style={styles.trackingLabel}>Tracking ID</Text>
        <Text style={styles.trackingValue}>{report.trackingId ?? report.id.slice(0, 8).toUpperCase()}</Text>
        <Text style={styles.trackingHint}>Use this ID to follow your report in My Reports.</Text>
      </View>

      <View style={styles.card}>
        <ReportDetailRow label="Category" value={report.category} />
        {report.aiCategory ? (
          <ReportDetailRow
            label="AI Classification"
            value={`${report.aiCategory} (${Math.round((report.aiConfidence ?? 0) * 100)}% confident)`}
          />
        ) : null}
        {report.description ? <ReportDetailRow label="Description" value={report.description} /> : null}
        <ReportDetailRow label="Latitude" value={String(report.latitude)} />
        <ReportDetailRow label="Longitude" value={String(report.longitude)} />
        <ReportDetailRow label="Timestamp" value={new Date(report.timestamp).toLocaleString()} />
        <ReportDetailRow label="Sync Status" value={report.synced ? 'Synced' : 'Pending (Offline)'} />
      </View>

      <Button mode="contained" onPress={onDone} style={styles.doneButton} contentStyle={styles.doneButtonContent}>
        Report Another
      </Button>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: {
    flex: 1,
    backgroundColor: colors.white,
  },
  container: {
    flexGrow: 1,
    paddingHorizontal: spacing.lg,
    gap: spacing.lg,
  },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.white,
  },
  successBadge: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: '#E8F5E9',
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
  },
  successIcon: {
    fontSize: 36,
    color: colors.success,
    fontWeight: '700',
  },
  title: {
    ...typography.title,
    textAlign: 'center',
    color: colors.primary,
  },
  trackingCard: {
    backgroundColor: '#E8EAF6',
    borderRadius: 16,
    padding: spacing.lg,
    alignItems: 'center',
    gap: 4,
  },
  trackingLabel: {
    ...typography.label,
  },
  trackingValue: {
    fontSize: 26,
    fontWeight: '800',
    color: colors.primary,
    letterSpacing: 1.5,
  },
  trackingHint: {
    fontSize: 12,
    color: colors.textMuted,
    textAlign: 'center',
  },
  card: {
    backgroundColor: colors.offWhite,
    borderRadius: 16,
    paddingHorizontal: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border,
  },
  doneButton: {
    borderRadius: 12,
    marginTop: spacing.sm,
  },
  doneButtonContent: {
    minHeight: 52,
  },
});
