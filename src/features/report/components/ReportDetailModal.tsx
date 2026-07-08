import { Image, ScrollView, StyleSheet, View } from 'react-native';
import { Button, Modal, Portal, Text } from 'react-native-paper';
import { ReportDetailRow } from '@/features/report/components/ReportDetailRow';
import type { GarbageReport } from '@/features/report/models/garbageReport';
import { colors, radius, spacing, typography } from '@/theme/theme';

type Props = {
  visible: boolean;
  report: GarbageReport | null;
  onDismiss: () => void;
};

export function ReportDetailModal({ visible, report, onDismiss }: Props) {
  if (!report) {
    return null;
  }

  return (
    <Portal>
      <Modal
        visible={visible}
        onDismiss={onDismiss}
        contentContainerStyle={styles.modal}
      >
        <ScrollView showsVerticalScrollIndicator={false}>
          <Text style={styles.title}>Report Details</Text>

          <Image source={{ uri: report.imagePath }} style={styles.image} resizeMode="cover" />

          <View style={styles.card}>
            <ReportDetailRow label="Tracking ID" value={report.trackingId ?? report.id} />
            <ReportDetailRow label="Status" value={report.status.replace('_', ' ')} />
            <ReportDetailRow label="Category" value={report.category} />
            {report.aiCategory ? (
              <ReportDetailRow
                label="AI Classification"
                value={`${report.aiCategory} (${Math.round((report.aiConfidence ?? 0) * 100)}%)`}
              />
            ) : null}
            {report.description ? (
              <ReportDetailRow label="Description" value={report.description} />
            ) : null}
            {report.impactMessage ? (
              <ReportDetailRow label="Impact" value={report.impactMessage} />
            ) : null}
            <ReportDetailRow label="Latitude" value={String(report.latitude)} />
            <ReportDetailRow label="Longitude" value={String(report.longitude)} />
            <ReportDetailRow label="Timestamp" value={new Date(report.timestamp).toLocaleString()} />
            <ReportDetailRow
              label="Sync Status"
              value={report.synced ? 'Synced' : 'Pending (Offline)'}
            />
          </View>

          <Button mode="contained" onPress={onDismiss} style={styles.closeButton}>
            Close
          </Button>
        </ScrollView>
      </Modal>
    </Portal>
  );
}

const styles = StyleSheet.create({
  modal: {
    backgroundColor: colors.white,
    marginHorizontal: spacing.lg,
    marginVertical: spacing.xxl,
    borderRadius: radius.lg,
    padding: spacing.lg,
    maxHeight: '88%',
  },
  title: {
    ...typography.title,
    fontSize: 22,
    color: colors.primary,
    marginBottom: spacing.md,
    textAlign: 'center',
  },
  image: {
    width: '100%',
    height: 200,
    borderRadius: radius.md,
    backgroundColor: colors.border,
    marginBottom: spacing.md,
  },
  card: {
    backgroundColor: colors.offWhite,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: spacing.md,
  },
  closeButton: {
    borderRadius: radius.sm,
  },
});
