import { router } from 'expo-router';
import { CaptureScreen } from '@/features/report/screens/CaptureScreen';

export default function CaptureRoute() {
  return (
    <CaptureScreen
      onCancel={() => router.back()}
      onPhotoCaptured={(photoUri) => {
        router.push({ pathname: '/review', params: { photoUri } });
      }}
    />
  );
}
