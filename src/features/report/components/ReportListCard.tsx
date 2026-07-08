import { Image, Pressable, StyleSheet, View } from 'react-native';
import { Text } from 'react-native-paper';
import type { GarbageReport } from '@/features/report/models/garbageReport';
import { colors, radius, spacing, typography } from '@/theme/theme';

type Props = {
  report: GarbageReport;
  onPress: (report: GarbageReport) => void;
};

function formatShortId(id: string) {
  return id.slice(0, 8).toUpperCase();
}

const STATUS_STYLE = {
  pending: { label: 'Pending', bg: '#FFF3E0', fg: '#B45309' },
  in_progress: { label: 'In Progress', bg: '#E3F2FD', fg: '#1565C0' },
  resolved: { label: 'Resolved', bg: '#E8F5E9', fg: '#2E7D32' },
} as const;

export function ReportListCard({ report, onPress }: Props) {
  const status = STATUS_STYLE[report.status] ?? STATUS_STYLE.pending;

  return (
    <Pressable
      onPress={() => onPress(report)}
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}
      accessibilityRole="button"
      accessibilityLabel={`Report ${report.trackingId ?? formatShortId(report.id)}`}
    >
      <Image source={{ uri: report.imagePath }} style={styles.thumbnail} resizeMode="cover" />
      <View style={styles.content}>
        <View style={styles.topRow}>
          <Text style={styles.idValue}>{report.trackingId ?? formatShortId(report.id)}</Text>
          <View style={[styles.statusBadge, { backgroundColor: status.bg }]}>
            <Text style={[styles.statusText, { color: status.fg }]}>{status.label}</Text>
          </View>
        </View>
        <Text style={styles.meta} numberOfLines={1}>
          {report.category} · {new Date(report.timestamp).toLocaleString()}
        </Text>
        {report.impactMessage ? (
          <Text style={styles.impact} numberOfLines={2}>
            🎉 {report.impactMessage}
          </Text>
        ) : null}
      </View>
      <Text style={styles.chevron}>›</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.offWhite,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.sm,
    gap: spacing.md,
  },
  pressed: {
    opacity: 0.9,
    backgroundColor: '#F0F2F8',
  },
  thumbnail: {
    width: 64,
    height: 64,
    borderRadius: radius.sm,
    backgroundColor: colors.border,
  },
  content: {
    flex: 1,
    gap: 2,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.xs,
  },
  statusBadge: {
    borderRadius: radius.pill,
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
  },
  statusText: {
    fontSize: 11,
    fontWeight: '700',
  },
  impact: {
    fontSize: 12,
    color: colors.success,
    fontWeight: '600',
    marginTop: 2,
  },
  idLabel: {
    ...typography.label,
    fontSize: 11,
  },
  idValue: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.primary,
    letterSpacing: 0.6,
  },
  meta: {
    fontSize: 12,
    color: colors.textMuted,
    marginTop: 2,
  },
  chevron: {
    fontSize: 28,
    color: colors.textMuted,
    fontWeight: '300',
    paddingRight: spacing.xs,
  },
});
