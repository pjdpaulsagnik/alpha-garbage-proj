import { useEffect, useState } from 'react';
import { Image, ScrollView, StyleSheet, View } from 'react-native';
import { ActivityIndicator, Button, Chip, Text, TextInput } from 'react-native-paper';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useSubmitReport } from '@/features/report/hooks/useSubmitReport';
import {
  REPORT_CATEGORIES,
  type ReportCategory,
} from '@/features/report/models/garbageReport';
import {
  classifyReportImage,
  type AiClassificationResult,
} from '@/services/aiClassificationService';
import { getCurrentCoordinates } from '@/services/locationService';
import { colors, radius, spacing, typography } from '@/theme/theme';

type Props = {
  photoUri: string;
  onCancel: () => void;
  onSuccess: (reportId: string) => void;
};

export function ReviewScreen({ photoUri, onCancel, onSuccess }: Props) {
  const insets = useSafeAreaInsets();
  const { submitReport, submitting, error } = useSubmitReport();

  const [analyzing, setAnalyzing] = useState(true);
  const [aiResult, setAiResult] = useState<AiClassificationResult | null>(null);
  const [category, setCategory] = useState<ReportCategory | null>(null);
  const [userOverrode, setUserOverrode] = useState(false);
  const [description, setDescription] = useState('');
  const [coords, setCoords] = useState<{ latitude: number; longitude: number } | null>(null);
  const [locationError, setLocationError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      const result = await classifyReportImage(photoUri);
      if (cancelled) return;
      setAiResult(result);
      setAnalyzing(false);
      setCategory((prev) => (prev && userOverrode ? prev : result.category));
    })();
    void (async () => {
      const location = await getCurrentCoordinates();
      if (cancelled) return;
      if (location.ok) {
        setCoords({ latitude: location.latitude, longitude: location.longitude });
      } else {
        // GPS denied/unavailable: fall back to the city-center anchor so the
        // report can still be filed; the officer can correct it on the map.
        setLocationError(location.error);
        setCoords({ latitude: 22.7108, longitude: 88.3746 });
      }
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [photoUri]);

  const handleSubmit = async () => {
    if (!category) return;
    try {
      const report = await submitReport(photoUri, {
        category,
        description: description.trim(),
        aiResult,
        latitude: coords?.latitude,
        longitude: coords?.longitude,
      });
      onSuccess(report.id);
    } catch {
      // error state already set by the hook
    }
  };

  return (
    <ScrollView
      style={styles.scroll}
      contentContainerStyle={[
        styles.container,
        { paddingTop: insets.top + spacing.md, paddingBottom: insets.bottom + spacing.lg },
      ]}
      keyboardShouldPersistTaps="handled"
    >
      <Text style={styles.title}>Review Report</Text>

      <View style={styles.photoWrap}>
        <Image source={{ uri: photoUri }} style={styles.photo} resizeMode="cover" />
        {analyzing ? (
          <View style={styles.analyzingOverlay}>
            <ActivityIndicator color={colors.white} />
            <Text style={styles.analyzingText}>Analyzing…</Text>
          </View>
        ) : null}
      </View>

      {aiResult && !analyzing ? (
        <View style={styles.aiCard}>
          <View style={styles.aiHeader}>
            <Text style={styles.aiBadge}>AI Suggested</Text>
            <Text style={styles.aiConfidence}>
              {Math.round(aiResult.confidence * 100)}% confident
            </Text>
          </View>
          <Text style={styles.aiCategory}>
            {aiResult.category} · Severity {aiResult.severityEstimate}
          </Text>
          <Text style={styles.aiNotes}>{aiResult.notes}</Text>
        </View>
      ) : null}

      <Text style={styles.label}>Category{userOverrode ? ' (edited)' : ''}</Text>
      <View style={styles.chips}>
        {REPORT_CATEGORIES.map((c) => (
          <Chip
            key={c}
            selected={category === c}
            onPress={() => {
              setCategory(c);
              setUserOverrode(true);
            }}
            style={styles.chip}
            compact
          >
            {c}
          </Chip>
        ))}
      </View>

      <Text style={styles.label}>Description (optional)</Text>
      <TextInput
        mode="outlined"
        placeholder="e.g. Black smoke from factory behind market"
        value={description}
        onChangeText={setDescription}
        multiline
        numberOfLines={3}
        maxLength={500}
      />

      <Text style={styles.label}>Location</Text>
      <View style={styles.locationCard}>
        {coords ? (
          <View>
            <Text style={styles.locationText}>
              📍 {coords.latitude.toFixed(5)}, {coords.longitude.toFixed(5)}
              {locationError ? ' (approximate)' : ' (auto-captured)'}
            </Text>
            {locationError ? <Text style={styles.locationError}>{locationError}</Text> : null}
          </View>
        ) : (
          <View style={styles.locationLoading}>
            <ActivityIndicator size="small" color={colors.primary} />
            <Text style={styles.locationText}>Capturing GPS…</Text>
          </View>
        )}
      </View>

      {error ? <Text style={styles.error}>{error}</Text> : null}

      <Button
        mode="contained"
        onPress={handleSubmit}
        loading={submitting}
        disabled={submitting || analyzing || !category || (!coords && !locationError)}
        style={styles.submitButton}
        contentStyle={styles.submitContent}
      >
        Submit Report
      </Button>
      <Button mode="text" onPress={onCancel} disabled={submitting}>
        Retake Photo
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
    paddingHorizontal: spacing.lg,
    gap: spacing.sm,
  },
  title: {
    ...typography.title,
    color: colors.primary,
    marginBottom: spacing.xs,
  },
  photoWrap: {
    borderRadius: radius.lg,
    overflow: 'hidden',
    backgroundColor: colors.border,
  },
  photo: {
    width: '100%',
    height: 220,
  },
  analyzingOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.45)',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
  },
  analyzingText: {
    color: colors.white,
    fontWeight: '600',
  },
  aiCard: {
    backgroundColor: '#EDE7F6',
    borderRadius: radius.md,
    padding: spacing.md,
    gap: 4,
  },
  aiHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  aiBadge: {
    backgroundColor: '#4527A0',
    color: colors.white,
    fontSize: 11,
    fontWeight: '700',
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: radius.pill,
    overflow: 'hidden',
  },
  aiConfidence: {
    fontSize: 13,
    fontWeight: '700',
    color: '#4527A0',
  },
  aiCategory: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  aiNotes: {
    fontSize: 13,
    color: colors.textSecondary,
  },
  label: {
    ...typography.label,
    marginTop: spacing.sm,
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
  },
  chip: {
    marginRight: 2,
  },
  locationCard: {
    backgroundColor: colors.offWhite,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
  },
  locationText: {
    ...typography.body,
  },
  locationLoading: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  locationError: {
    color: colors.error,
    fontSize: 13,
  },
  error: {
    color: colors.error,
    textAlign: 'center',
  },
  submitButton: {
    borderRadius: radius.md,
    marginTop: spacing.md,
  },
  submitContent: {
    minHeight: 52,
  },
});
