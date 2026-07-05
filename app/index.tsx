import { router } from 'expo-router';
import { HomeScreen } from '@/features/report/screens/HomeScreen';

export default function IndexRoute() {
  return (
    <HomeScreen
      onStartCapture={() => {
        router.push('/capture');
      }}
      onFindReports={() => {
        router.push('/reports');
      }}
    />
  );
}
