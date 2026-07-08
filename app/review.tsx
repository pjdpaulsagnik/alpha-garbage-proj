import { router, useLocalSearchParams } from 'expo-router';
import { ReviewScreen } from '@/features/report/screens/ReviewScreen';

export default function ReviewRoute() {
  const { photoUri } = useLocalSearchParams<{ photoUri: string }>();

  if (!photoUri) {
    router.replace('/capture');
    return null;
  }

  return (
    <ReviewScreen
      photoUri={photoUri}
      onCancel={() => router.back()}
      onSuccess={(reportId) => {
        router.replace({ pathname: '/success', params: { id: reportId } });
      }}
    />
  );
}
