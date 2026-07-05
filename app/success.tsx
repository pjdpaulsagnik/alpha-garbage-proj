import { router, useLocalSearchParams } from 'expo-router';
import { SuccessScreen } from '@/features/report/screens/SuccessScreen';

export default function SuccessRoute() {
  const { id } = useLocalSearchParams<{ id?: string }>();

  return (
    <SuccessScreen
      reportId={typeof id === 'string' ? id : undefined}
      onDone={() => router.replace('/')}
    />
  );
}
