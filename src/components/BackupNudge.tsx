import { View } from 'react-native';

import { BACKUP_STALE_DAYS, daysSinceBackup } from '@/domain/backup';
import { useHasMedicines, useLastBackupAt } from '@/features/backup';
import { localizeDigits } from '@/lib/format';
import { useT } from '@/lib/i18n';
import { DAY_MS, useDismissal } from '@/lib/dismissal';
import { useNow } from '@/lib/time';
import { useNavigation } from '@/navigation/navigation';

import { SwipeToDismiss } from './SwipeToDismiss';
import { spacing, useTheme } from './theme';
import { Button, Card, Text } from './ui';

/** Swiping the reminder away hides it this long; it comes back if there is still no backup. */
const BACKUP_NUDGE_HIDE_DAYS = 7;

/** "Last backup: never / today / N days ago", and whether it is old enough to nag about. */
export function useBackupSummary(): { text: string; stale: boolean; days: number | null } {
  const t = useT();
  const now = useNow();
  const { ready, lastBackupAt } = useLastBackupAt();
  const hasMedicines = useHasMedicines();
  const days = daysSinceBackup(lastBackupAt, now);
  const text =
    days === null
      ? t('backup.lastNever')
      : days === 0
        ? t('backup.lastToday')
        : t('backup.lastDays', { count: localizeDigits(String(days)) });
  const stale = ready && hasMedicines && (days === null || days >= BACKUP_STALE_DAYS);
  return { text, stale, days };
}

/** Status card at the top of the backup screen. */
export function BackupStatus() {
  const t = useT();
  const { text } = useBackupSummary();
  return (
    <Card>
      <Text variant="heading">{text}</Text>
      <Text secondary>{t('backup.openHint')}</Text>
    </Card>
  );
}

/**
 * Gentle reminder on Today: shown only when there is data worth protecting and the last backup is
 * missing or older than BACKUP_STALE_DAYS. Offline-only means a lost phone is a lost history.
 */
export function BackupNudge({ inset = false }: { inset?: boolean }) {
  const t = useT();
  const theme = useTheme();
  const nav = useNavigation();
  const { stale, days } = useBackupSummary();
  const { hidden, dismiss } = useDismissal(
    'dismissed_backup_nudge_at',
    BACKUP_NUDGE_HIDE_DAYS * DAY_MS,
  );
  if (!stale || hidden) return null;

  const card = (
    <Card style={{ borderColor: theme.warning, borderWidth: 1.5 }}>
      <Text variant="heading">{t('backup.staleTitle')}</Text>
      <Text secondary>
        {days === null
          ? t('backup.staleNever')
          : t('backup.staleOld', { count: localizeDigits(String(days)) })}
      </Text>
      <Button label={t('backup.staleAction')} onPress={() => nav.navigate('backup')} />
    </Card>
  );
  const swipeable = <SwipeToDismiss onDismiss={dismiss}>{card}</SwipeToDismiss>;
  return inset ? <View style={{ paddingHorizontal: spacing.md }}>{swipeable}</View> : swipeable;
}
