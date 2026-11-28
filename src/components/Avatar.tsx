import { View } from 'react-native';

import { profileInitials } from '@/domain/profile';

import { PersonIcon } from './icons';
import { Text } from './ui';
import { useTheme, withAlpha } from './theme';

/**
 * The round picture of the person: their initials, or a person glyph when there is no name yet.
 * `onColor` draws it for use on the colored header band (translucent white); otherwise it is a
 * soft tint of the main color.
 */
export function Avatar({
  name,
  size = 44,
  onColor = false,
}: {
  name: string | null;
  size?: number;
  onColor?: boolean;
}) {
  const theme = useTheme();
  const initials = name ? profileInitials(name) : '';
  const ink = onColor ? theme.onPrimary : theme.primary;
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: onColor ? withAlpha(theme.onPrimary, 0.22) : theme.primarySoft,
      }}
    >
      {initials ? (
        <Text style={{ color: ink, fontSize: size * 0.38, fontWeight: '800' }}>{initials}</Text>
      ) : (
        <PersonIcon color={ink} size={size * 0.5} />
      )}
    </View>
  );
}
