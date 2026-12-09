import { ActivityIndicator, StatusBar, View } from 'react-native';

import { useScheme, useTheme } from '@/components/theme';
import { Text } from '@/components/ui';
import { db } from '@/db/client';
import { useMigratedDb } from '@/db/use-migrated-db';
import { useDoseMaintenance } from '@/features/doses';
import { useWorkoutCleanup } from '@/features/workouts/hooks';
import { NotificationRouter, useReminderSync } from '@/notifications';
import { useT } from '@/lib/i18n';
import { useLoadPreferences, usePreferences } from '@/lib/preferences';
import { WelcomeScreen } from '@/screens/WelcomeScreen';
import { Navigator } from '@/navigation/Navigator';
import { NavigationProvider } from '@/navigation/navigation';

/** Mounted only after migrations and preferences are ready. */
function Ready() {
  useDoseMaintenance();
  const { language, reminderLeadMinutes, reminderAsAlarm, profileName, keepWorkouts } =
    usePreferences();
  useWorkoutCleanup(keepWorkouts);
  useReminderSync(language, reminderLeadMinutes, reminderAsAlarm);
  // First launch: ask for a name once (skipping is remembered too) before showing the app.
  if (profileName === null) return <WelcomeScreen />;
  return (
    <NavigationProvider>
      <Navigator />
      <NotificationRouter />
    </NavigationProvider>
  );
}

/** Loads saved theme/language before the first real screen, so there is no wrong-theme flash. */
function WithPreferences() {
  const t = useT();
  const theme = useTheme();
  const loaded = useLoadPreferences(db);
  if (!loaded) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', backgroundColor: theme.background }}>
        <ActivityIndicator accessibilityLabel={t('common.loading')} />
      </View>
    );
  }
  return <Ready />;
}

export default function App() {
  const t = useT();
  const theme = useTheme();
  const scheme = useScheme();
  const { success, error } = useMigratedDb();

  const bar = <StatusBar barStyle={scheme === 'dark' ? 'light-content' : 'dark-content'} />;

  if (error) {
    return (
      <View
        style={{
          flex: 1,
          justifyContent: 'center',
          padding: 24,
          backgroundColor: theme.background,
        }}
      >
        {bar}
        <Text accessibilityRole="alert">{t('common.dbError')}</Text>
        <Text secondary>{error.message}</Text>
      </View>
    );
  }

  if (!success) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', backgroundColor: theme.background }}>
        {bar}
        <ActivityIndicator accessibilityLabel={t('common.loading')} />
      </View>
    );
  }

  return (
    <>
      {bar}
      <WithPreferences />
    </>
  );
}
