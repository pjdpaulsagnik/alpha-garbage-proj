import { router } from 'expo-router';
import { ReportsListScreen } from '@/features/report/screens/ReportsListScreen';

export default function ReportsRoute() {
  return <ReportsListScreen onBack={() => router.back()} />;
}
