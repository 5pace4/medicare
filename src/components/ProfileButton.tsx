import { Pressable } from 'react-native';

import { useT } from '@/lib/i18n';
import { usePreferences } from '@/lib/preferences';
import { useNavigation } from '@/navigation/navigation';

import { Avatar } from './Avatar';
import { MIN_TOUCH, useTheme } from './theme';

/**
 * Opens the Profile (name, backup, language, theme, reminders, about). The person's avatar, shown
 * in the header of each tab root.
 */
export function ProfileButton({ onBand = false }: { onBand?: boolean }) {
  const t = useT();
  const nav = useNavigation();
  const theme = useTheme();
  const { profileName } = usePreferences();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={t('profile.open')}
      onPress={() => nav.navigate('profile')}
      android_ripple={{ color: onBand ? theme.bandAvatar : theme.ripple, borderless: true }}
      style={{
        width: MIN_TOUCH,
        height: MIN_TOUCH,
        borderRadius: MIN_TOUCH / 2,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Avatar name={profileName} size={40} onBand={onBand} />
    </Pressable>
  );
}
