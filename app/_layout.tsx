import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { PaperProvider } from 'react-native-paper';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { SQLiteProvider } from 'expo-sqlite';
import { useEffect } from 'react';
import { useMigrations } from 'drizzle-orm/expo-sqlite/migrator';
import { ErrorBoundary } from '@/components/ErrorBoundary';
import { DATABASE_NAME, getDatabase } from '@/database/client';
import { paperTheme } from '@/theme/theme';
import migrations from '@/database/migrations';

SplashScreen.preventAutoHideAsync().catch(() => undefined);

function MigrationGate({ children }: { children: React.ReactNode }) {
  const db = getDatabase();
  const { success, error } = useMigrations(db, migrations);

  useEffect(() => {
    if (success) {
      void SplashScreen.hideAsync();
    }
  }, [success]);

  if (error) {
    throw error;
  }

  if (!success) {
    return (
      <View style={styles.boot}>
        <ActivityIndicator size="large" color={paperTheme.colors.primary} />
      </View>
    );
  }

  return <>{children}</>;
}

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <ErrorBoundary>
        <PaperProvider theme={paperTheme}>
          <SQLiteProvider databaseName={DATABASE_NAME} options={{ enableChangeListener: true }}>
            <MigrationGate>
              <StatusBar style="dark" />
              <Stack screenOptions={{ headerShown: false, animation: 'fade' }}>
                <Stack.Screen name="index" />
                <Stack.Screen name="capture" options={{ animation: 'slide_from_bottom' }} />
                <Stack.Screen name="review" />
                <Stack.Screen name="success" />
                <Stack.Screen name="reports" />
              </Stack>
            </MigrationGate>
          </SQLiteProvider>
        </PaperProvider>
      </ErrorBoundary>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  boot: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
  },
});
