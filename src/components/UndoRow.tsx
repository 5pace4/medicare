import { View } from 'react-native';

import { useT } from '@/lib/i18n';

import { radius, spacing, useTheme } from './theme';
import { Button, Text } from './ui';

/** "Removed “…” · Undo", shown for a few seconds after a swipe-to-delete. */
export function UndoRow({ label, onUndo }: { label: string; onUndo: () => void }) {
  const t = useT();
  const theme = useTheme();
  return (
    <View
      accessibilityLiveRegion="polite"
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: spacing.sm,
        paddingLeft: spacing.md,
        borderRadius: radius.md,
        backgroundColor: theme.surfaceAlt,
      }}
    >
      <Text numberOfLines={1} style={{ flex: 1 }}>
        {t('common.removed', { text: label })}
      </Text>
      <Button variant="ghost" size="sm" label={t('common.undo')} onPress={onUndo} />
    </View>
  );
}
