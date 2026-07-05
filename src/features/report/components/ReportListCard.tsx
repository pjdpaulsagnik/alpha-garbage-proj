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

export function ReportListCard({ report, onPress }: Props) {
  return (
    <Pressable
      onPress={() => onPress(report)}
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}
      accessibilityRole="button"
      accessibilityLabel={`Report ${formatShortId(report.id)}`}
    >
      <Image source={{ uri: report.imagePath }} style={styles.thumbnail} resizeMode="cover" />
      <View style={styles.content}>
        <Text style={styles.idLabel}>Report ID</Text>
        <Text style={styles.idValue}>{formatShortId(report.id)}</Text>
        <Text style={styles.meta} numberOfLines={1}>
          {new Date(report.timestamp).toLocaleString()}
        </Text>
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
