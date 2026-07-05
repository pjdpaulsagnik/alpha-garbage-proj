import { router } from 'expo-router';
import { CaptureScreen } from '@/features/report/screens/CaptureScreen';

export default function CaptureRoute() {
  return (
    <CaptureScreen
      onCancel={() => router.back()}
      onSuccess={(reportId) => {
        router.replace({ pathname: '/success', params: { id: reportId } });
      }}
    />
  );
}
