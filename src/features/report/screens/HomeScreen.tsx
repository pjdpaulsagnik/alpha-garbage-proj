import { useCallback, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { Button, Text } from 'react-native-paper';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { APP_CONSTANTS } from '@/constants/appConstants';
import { PermissionDeniedCard } from '@/features/report/components/PermissionDeniedCard';
import {
  getPermissionStatus,
  requestReportPermissions,
  type PermissionStatus,
} from '@/services/permissionService';
import { colors, spacing, typography } from '@/theme/theme';

type Props = {
  onStartCapture: () => void;
  onFindReports: () => void;
};

export function HomeScreen({ onStartCapture, onFindReports }: Props) {
  const insets = useSafeAreaInsets();
  const [checking, setChecking] = useState(false);
  const [denied, setDenied] = useState<PermissionStatus | null>(null);

  const handleReportPress = useCallback(async () => {
    setChecking(true);
    setDenied(null);

    try {
      let status = await getPermissionStatus();

      if (!status.camera || !status.location) {
        status = await requestReportPermissions();
      }

      if (!status.camera || !status.location) {
        setDenied(status);
        return;
      }

      onStartCapture();
    } finally {
      setChecking(false);
    }
  }, [onStartCapture]);

  const handleRetry = useCallback(async () => {
    setChecking(true);
    const status = await requestReportPermissions();
    setChecking(false);

    if (status.camera && status.location) {
      setDenied(null);
      onStartCapture();
      return;
    }

    setDenied(status);
  }, [onStartCapture]);

  return (
    <View style={[styles.container, { paddingTop: insets.top + spacing.xl, paddingBottom: insets.bottom + spacing.lg }]}>
      <View style={styles.header}>
        <View style={styles.tricolor}>
          <View style={[styles.stripe, styles.saffron]} />
          <View style={[styles.stripe, styles.whiteStripe]} />
          <View style={[styles.stripe, styles.green]} />
        </View>
        <Text style={styles.appName}>{APP_CONSTANTS.APP_NAME}</Text>
        <Text style={styles.tagline}>{APP_CONSTANTS.TAGLINE}</Text>
      </View>

      <View style={styles.center}>
        {denied && (!denied.camera || !denied.location) ? (
          <PermissionDeniedCard
            kind={!denied.camera ? 'camera' : 'location'}
            onRetry={handleRetry}
          />
        ) : (
          <View style={styles.actions}>
            <Button
              mode="contained"
              onPress={handleReportPress}
              loading={checking}
              disabled={checking}
              style={styles.reportButton}
              contentStyle={styles.reportButtonContent}
              labelStyle={styles.reportButtonLabel}
            >
              Report Garbage
            </Button>
            <Button
              mode="outlined"
              onPress={onFindReports}
              disabled={checking}
              style={styles.findButton}
              contentStyle={styles.findButtonContent}
              labelStyle={styles.findButtonLabel}
            >
              Find All Reports
            </Button>
          </View>
        )}
      </View>

      {checking ? (
        <View style={styles.loadingOverlay}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.white,
    paddingHorizontal: spacing.lg,
  },
  header: {
    alignItems: 'center',
    gap: spacing.sm,
  },
  tricolor: {
    flexDirection: 'row',
    width: 72,
    height: 6,
    borderRadius: 3,
    overflow: 'hidden',
    marginBottom: spacing.sm,
  },
  stripe: {
    flex: 1,
  },
  saffron: {
    backgroundColor: colors.saffron,
  },
  whiteStripe: {
    backgroundColor: colors.white,
    borderTopWidth: 0.5,
    borderBottomWidth: 0.5,
    borderColor: colors.border,
  },
  green: {
    backgroundColor: colors.green,
  },
  appName: {
    ...typography.title,
    color: colors.primary,
    textAlign: 'center',
  },
  tagline: {
    ...typography.subtitle,
    textAlign: 'center',
    maxWidth: 280,
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  actions: {
    width: '100%',
    maxWidth: 320,
    gap: spacing.md,
  },
  reportButton: {
    width: '100%',
    borderRadius: 16,
  },
  reportButtonContent: {
    minHeight: 72,
  },
  reportButtonLabel: {
    fontSize: 20,
    fontWeight: '700',
    letterSpacing: 0.3,
  },
  findButton: {
    width: '100%',
    borderRadius: 16,
    borderColor: colors.primary,
    borderWidth: 1.5,
  },
  findButtonContent: {
    minHeight: 56,
  },
  findButtonLabel: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.primary,
  },
  loadingOverlay: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.6)',
  },
});
