import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  RefreshControl,
  StyleSheet,
  View,
} from 'react-native';
import { IconButton, Text } from 'react-native-paper';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ReportDetailModal } from '@/features/report/components/ReportDetailModal';
import { ReportListCard } from '@/features/report/components/ReportListCard';
import { useReportsList } from '@/features/report/hooks/useReportsList';
import type { GarbageReport } from '@/features/report/models/garbageReport';
import { refreshReportStatuses, syncAllUnsyncedReports } from '@/services/syncService';
import { colors, spacing, typography } from '@/theme/theme';

type Props = {
  onBack: () => void;
};

export function ReportsListScreen({ onBack }: Props) {
  const insets = useSafeAreaInsets();
  const { reports, loading, error, syncReports } = useReportsList();
  const [selectedReport, setSelectedReport] = useState<GarbageReport | null>(null);
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    void (async () => {
      await syncReports();
      // pull officer-side status changes (feedback loop), then re-render
      const updated = await refreshReportStatuses();
      if (updated > 0) await syncReports();
    })();
  }, [syncReports]);

  const handleRefresh = useCallback(() => {
    void (async () => {
      await refreshReportStatuses();
      await syncReports();
    })();
  }, [syncReports]);

  const handleUploadToServer = useCallback(async () => {
    setUploading(true);
    try {
      await syncAllUnsyncedReports();
    } finally {
      setUploading(false);
      void syncReports();
    }
  }, [syncReports]);

  const unsyncedCount = reports.filter((r) => !r.synced).length;

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <View style={styles.header}>
        <IconButton icon="arrow-left" onPress={onBack} />
        <View style={styles.headerText}>
          <Text style={styles.title}>All Reports</Text>
          <Text style={styles.subtitle}>
            {loading ? 'Syncing local database…' : `${reports.length} record${reports.length === 1 ? '' : 's'}`}
          </Text>
        </View>
        <IconButton
          icon="cloud-upload"
          disabled={uploading || unsyncedCount === 0}
          onPress={handleUploadToServer}
        />
      </View>

      {loading && reports.length === 0 ? (
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      ) : error ? (
        <View style={styles.centered}>
          <Text style={styles.error}>{error}</Text>
        </View>
      ) : reports.length === 0 ? (
        <View style={styles.centered}>
          <Text style={styles.emptyTitle}>No reports yet</Text>
          <Text style={styles.emptyText}>Capture a garbage report to see it here.</Text>
        </View>
      ) : (
        <FlatList
          data={reports}
          keyExtractor={(item) => item.id}
          contentContainerStyle={[
            styles.list,
            { paddingBottom: insets.bottom + spacing.lg },
          ]}
          refreshControl={
            <RefreshControl refreshing={loading} onRefresh={handleRefresh} colors={[colors.primary]} />
          }
          renderItem={({ item }) => (
            <ReportListCard report={item} onPress={setSelectedReport} />
          )}
          ItemSeparatorComponent={() => <View style={styles.separator} />}
        />
      )}

      <ReportDetailModal
        visible={Boolean(selectedReport)}
        report={selectedReport}
        onDismiss={() => setSelectedReport(null)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.white,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingRight: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  headerText: {
    flex: 1,
  },
  title: {
    ...typography.title,
    fontSize: 22,
    color: colors.primary,
  },
  subtitle: {
    ...typography.subtitle,
    fontSize: 13,
    marginTop: 2,
  },
  list: {
    padding: spacing.md,
  },
  separator: {
    height: spacing.sm,
  },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.xl,
    gap: spacing.sm,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  emptyText: {
    ...typography.subtitle,
    textAlign: 'center',
  },
  error: {
    color: colors.error,
    textAlign: 'center',
  },
});
