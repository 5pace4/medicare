import { Modal, Pressable, View } from 'react-native';

import { useT } from '@/lib/i18n';
import { useInsets } from '@/lib/insets';

import { PillIcon, TaskTile } from './PillIcon';
import { MIN_TOUCH, radius, spacing, useTheme, withAlpha } from './theme';
import { Button, Text } from './ui';

/** One choice in the sheet: a tile, a title and a short hint. */
function Choice({
  icon,
  title,
  hint,
  onPress,
}: {
  icon: React.ReactNode;
  title: string;
  hint: string;
  onPress: () => void;
}) {
  const theme = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${title}. ${hint}`}
      onPress={onPress}
      android_ripple={{ color: theme.ripple }}
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.md,
        minHeight: 72,
        padding: spacing.md,
        backgroundColor: theme.surfaceAlt,
        borderRadius: radius.lg,
      }}
    >
      {icon}
      <View style={{ flex: 1, gap: 2 }}>
        <Text variant="heading">{title}</Text>
        <Text secondary>{hint}</Text>
      </View>
    </Pressable>
  );
}

/**
 * A bottom sheet that asks what to add: a medicine or an activity. It opens from the + on Today,
 * where either could be meant; the My plan tab already knows (it follows the switch).
 */
export function AddChooser({
  visible,
  onClose,
  onMedicine,
  onHabit,
}: {
  visible: boolean;
  onClose: () => void;
  onMedicine: () => void;
  onHabit: () => void;
}) {
  const t = useT();
  const theme = useTheme();
  const insets = useInsets();

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable
        accessibilityLabel={t('common.cancel')}
        onPress={onClose}
        style={{
          flex: 1,
          justifyContent: 'flex-end',
          backgroundColor: withAlpha(theme.text, 0.45),
        }}
      >
        {/* A tap on the sheet itself must not close it. */}
        <Pressable
          accessible={false}
          style={{
            backgroundColor: theme.surface,
            borderTopLeftRadius: radius.xl,
            borderTopRightRadius: radius.xl,
            padding: spacing.md,
            paddingBottom: spacing.md + insets.bottom,
            gap: spacing.sm,
            minHeight: MIN_TOUCH,
          }}
        >
          <Text
            accessibilityRole="header"
            variant="heading"
            style={{ paddingVertical: spacing.sm }}
          >
            {t('today.addTitle')}
          </Text>
          <Choice
            icon={<PillIcon size={48} form="capsule" />}
            title={t('today.addMedicine')}
            hint={t('today.addMedicineHint')}
            onPress={onMedicine}
          />
          <Choice
            icon={<TaskTile size={48} />}
            title={t('today.addHabit')}
            hint={t('today.addHabitHint')}
            onPress={onHabit}
          />
          <Button variant="ghost" label={t('common.cancel')} onPress={onClose} />
        </Pressable>
      </Pressable>
    </Modal>
  );
}
