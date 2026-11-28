import { Pressable } from 'react-native';

import { useT } from '@/lib/i18n';
import { useNavigation } from '@/navigation/navigation';

import { SettingsIcon } from './icons';
import { MIN_TOUCH, useTheme } from './theme';

/** Opens the Settings screen. Shown in the header of each tab root. */
export function SettingsButton() {
  const t = useT();
  const nav = useNavigation();
  const theme = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={t('settings.open')}
      onPress={() => nav.navigate('settings')}
      android_ripple={{ color: theme.ripple, borderless: true }}
      style={{
        width: MIN_TOUCH,
        height: MIN_TOUCH,
        borderRadius: MIN_TOUCH / 2,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <SettingsIcon color={theme.textSecondary} size={22} />
    </Pressable>
  );
}
