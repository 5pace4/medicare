import { View } from 'react-native';

import { profileInitials } from '@/domain/profile';

import { PersonIcon } from './icons';
import { useTheme } from './theme';
import { Text } from './ui';

/** The round picture of the person: their initials, or a person glyph when there is no name yet. */
export function Avatar({
  name,
  size = 44,
  onBand = false,
}: {
  name: string | null;
  size?: number;
  /** Draw for the colored header band instead of a plain surface. */
  onBand?: boolean;
}) {
  const theme = useTheme();
  const initials = name ? profileInitials(name) : '';
  const ink = onBand ? theme.onBand : theme.primary;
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
        backgroundColor: onBand ? theme.bandAvatar : theme.primarySoft,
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
