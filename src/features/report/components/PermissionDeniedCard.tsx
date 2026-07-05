import { StyleSheet, View } from 'react-native';
import { Button, Text } from 'react-native-paper';
import { colors, spacing, typography } from '@/theme/theme';
import type { PermissionKind } from '@/services/permissionService';
import { getPermissionMessage } from '@/services/permissionService';

type Props = {
  kind: PermissionKind;
  onRetry: () => void;
  onGoBack?: () => void;
};

export function PermissionDeniedCard({ kind, onRetry, onGoBack }: Props) {
  return (
    <View style={styles.card}>
      <Text style={styles.title}>Permission Required</Text>
      <Text style={styles.message}>{getPermissionMessage(kind)}</Text>
      <Button mode="contained" onPress={onRetry} style={styles.button} contentStyle={styles.buttonContent}>
        Grant Permission
      </Button>
      {onGoBack ? (
        <Button mode="text" onPress={onGoBack}>
          Go Back
        </Button>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.white,
    borderRadius: 16,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border,
    gap: spacing.md,
  },
  title: {
    ...typography.title,
    fontSize: 22,
  },
  message: {
    ...typography.subtitle,
  },
  button: {
    borderRadius: 12,
  },
  buttonContent: {
    minHeight: 52,
  },
});
