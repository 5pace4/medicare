import { useEffect, useState } from 'react';
import { Alert, ScrollView, View } from 'react-native';

import { Button, Card, Chip, Field, Text } from '@/components/ui';
import { spacing } from '@/components/theme';
import { db } from '@/db/client';
import type { Backup, BackupParseFailure } from '@/domain/backup';
import {
  MIN_PASSPHRASE_LENGTH,
  type DecryptFailure,
  type EncryptedBackup,
} from '@/domain/backup-crypto';
import { unlockBackup } from '@/domain/backup-open';
import {
  applyBackup,
  exportBackup,
  pickBackupFile,
  previewImport,
  purgeBackupCache,
  type ImportMode,
  type ImportPreview,
} from '@/features/backup';
import { runMaintenance } from '@/features/doses';
import { localizeDigits } from '@/lib/format';
import { useT } from '@/lib/i18n';
import { useInsets } from '@/lib/insets';
import { loadPreferences } from '@/lib/preferences';

import { BackupStatus } from '@/components/BackupNudge';

type Step =
  | { name: 'home' }
  | { name: 'export' }
  | { name: 'exported' }
  | { name: 'unlock'; file: EncryptedBackup }
  | { name: 'preview'; backup: Backup; preview: ImportPreview }
  | { name: 'restored' };

const n = (value: number) => localizeDigits(String(value));

export function BackupScreen(_props: { params: undefined }) {
  const t = useT();
  const insets = useInsets();

  const [step, setStep] = useState<Step>({ name: 'home' });
  const [error, setError] = useState<string | null>(null);
  /** null = idle, 0..1 = working (progress when known). */
  const [busy, setBusy] = useState<number | null>(null);
  const [protect, setProtect] = useState(false);
  const [passphrase, setPassphrase] = useState('');
  const [confirm, setConfirm] = useState('');
  const [mode, setMode] = useState<ImportMode>('merge');

  // The share sheet needs a plaintext copy in the cache; clear leftovers when leaving.
  useEffect(() => {
    purgeBackupCache();
    return purgeBackupCache;
  }, []);

  const failure = (reason: DecryptFailure | BackupParseFailure | 'too_large' | 'unreadable') =>
    t(
      {
        too_large: 'backup.errTooLarge',
        unreadable: 'backup.errUnreadable',
        not_a_backup: 'backup.errNotBackup',
        invalid_json: 'backup.errNotBackup',
        unsupported_version: 'backup.errVersion',
        invalid_data: 'backup.errInvalid',
        unsupported: 'backup.errUnsupported',
        not_encrypted: 'backup.errNotBackup',
        wrong_passphrase: 'backup.wrongPassphrase',
      }[reason],
    );

  const reset = () => {
    setStep({ name: 'home' });
    setError(null);
    setBusy(null);
    setPassphrase('');
    setConfirm('');
    setProtect(false);
  };

  const passphraseError = (): string | null => {
    if (!protect) return null;
    if (passphrase.length < MIN_PASSPHRASE_LENGTH) return t('backup.passphraseShort');
    if (passphrase !== confirm) return t('backup.passphraseMismatch');
    return null;
  };

  const runExport = async () => {
    const problem = passphraseError();
    if (problem) return setError(problem);
    setError(null);
    setBusy(0);
    try {
      const outcome = await exportBackup(
        db,
        protect ? passphrase : null,
        t('backup.exportTitle'),
        setBusy,
      );
      if (outcome === 'unavailable') setError(t('backup.shareUnavailable'));
      else setStep({ name: 'exported' });
    } catch {
      setError(t('common.error'));
    } finally {
      setBusy(null);
    }
  };

  const chooseFile = async () => {
    setError(null);
    setBusy(0);
    try {
      const picked = await pickBackupFile();
      if (picked.status === 'canceled') return;
      if (picked.status !== 'opened') return setError(failure(picked.status));
      const { opened } = picked;
      if (opened.kind === 'encrypted') {
        setPassphrase('');
        return setStep({ name: 'unlock', file: opened.file });
      }
      if (!opened.result.ok) return setError(failure(opened.result.reason));
      const { backup } = opened.result;
      setStep({ name: 'preview', backup, preview: await previewImport(db, backup) });
    } catch {
      setError(t('backup.errUnreadable'));
    } finally {
      setBusy(null);
    }
  };

  const unlock = async (file: EncryptedBackup) => {
    setError(null);
    setBusy(0);
    try {
      const result = await unlockBackup(file, passphrase, setBusy);
      if (!result.ok) return setError(failure(result.reason));
      setStep({
        name: 'preview',
        backup: result.backup,
        preview: await previewImport(db, result.backup),
      });
      setPassphrase('');
    } catch {
      setError(t('backup.errUnreadable'));
    } finally {
      setBusy(null);
    }
  };

  const restore = async (backup: Backup) => {
    setError(null);
    setBusy(0);
    try {
      await applyBackup(db, backup, mode);
      if (mode === 'replace') await loadPreferences(db);
      await runMaintenance();
      setStep({ name: 'restored' });
    } catch {
      setError(t('backup.errRestore'));
    } finally {
      setBusy(null);
    }
  };

  const confirmRestore = (backup: Backup) => {
    if (mode === 'merge') return void restore(backup);
    Alert.alert(t('backup.confirmReplaceTitle'), t('backup.confirmReplaceBody'), [
      { text: t('backup.cancel'), style: 'cancel' },
      {
        text: t('backup.confirmReplaceAction'),
        style: 'destructive',
        onPress: () => void restore(backup),
      },
    ]);
  };

  const percent = (key: string) => t(key, { percent: n(Math.round((busy ?? 0) * 100)) });
  const working = busy !== null;

  return (
    <ScrollView
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={{
        padding: spacing.md,
        paddingBottom: spacing.md + insets.bottom,
        gap: spacing.md,
      }}
    >
      {step.name === 'home' && (
        <>
          <BackupStatus />
          <Card>
            <Text variant="heading">{t('backup.exportTitle')}</Text>
            <Text secondary>{t('backup.exportBody')}</Text>
            <Button label={t('backup.exportTitle')} onPress={() => setStep({ name: 'export' })} />
          </Card>
          <Card>
            <Text variant="heading">{t('backup.importTitle')}</Text>
            <Text secondary>{t('backup.importBody')}</Text>
            <Button
              variant="secondary"
              label={t('backup.importAction')}
              disabled={working}
              onPress={() => void chooseFile()}
            />
            {error ? <ErrorText message={error} /> : null}
          </Card>
        </>
      )}

      {step.name === 'export' && (
        <Card>
          <Text variant="heading">{t('backup.exportTitle')}</Text>
          <View style={{ flexDirection: 'row', gap: spacing.sm, flexWrap: 'wrap' }}>
            <Chip
              label={t('backup.noProtect')}
              selected={!protect}
              onPress={() => setProtect(false)}
            />
            <Chip label={t('backup.protect')} selected={protect} onPress={() => setProtect(true)} />
          </View>
          {protect ? (
            <>
              <Field
                label={t('backup.passphrase')}
                value={passphrase}
                onChangeText={setPassphrase}
                secureTextEntry
                autoCapitalize="none"
                autoCorrect={false}
              />
              <Field
                label={t('backup.passphraseConfirm')}
                value={confirm}
                onChangeText={setConfirm}
                secureTextEntry
                autoCapitalize="none"
                autoCorrect={false}
              />
              <Text secondary variant="caption">
                {t('backup.passphraseRule', { min: n(MIN_PASSPHRASE_LENGTH) })}
              </Text>
            </>
          ) : null}
          {error ? <ErrorText message={error} /> : null}
          <Button
            label={working && protect ? percent('backup.exporting') : t('backup.exportAction')}
            disabled={working}
            onPress={() => void runExport()}
          />
          <Button variant="ghost" label={t('backup.cancel')} onPress={reset} disabled={working} />
        </Card>
      )}

      {step.name === 'exported' && (
        <Card>
          <Text variant="heading">{t('backup.exported')}</Text>
          <Text secondary>{t('backup.exportedBody')}</Text>
          <Button label={t('backup.done')} onPress={reset} />
        </Card>
      )}

      {step.name === 'unlock' && (
        <Card>
          <Text variant="heading">{t('backup.unlockTitle')}</Text>
          <Text secondary>{t('backup.unlockBody')}</Text>
          <Field
            label={t('backup.passphrase')}
            value={passphrase}
            onChangeText={setPassphrase}
            secureTextEntry
            autoCapitalize="none"
            autoCorrect={false}
          />
          {error ? <ErrorText message={error} /> : null}
          <Button
            label={working ? percent('backup.unlocking') : t('backup.unlockAction')}
            disabled={working || passphrase.length === 0}
            onPress={() => void unlock(step.file)}
          />
          <Button variant="ghost" label={t('backup.cancel')} onPress={reset} disabled={working} />
        </Card>
      )}

      {step.name === 'preview' && (
        <>
          <Card>
            <Text variant="heading">{t('backup.previewTitle')}</Text>
            <Text>
              {t('backup.counts', {
                medications: n(step.preview.file.medications),
                doses: n(step.preview.file.doseEvents),
              })}
            </Text>
          </Card>
          <Card>
            <Text variant="heading">{t('backup.modeTitle')}</Text>
            <View style={{ flexDirection: 'row', gap: spacing.sm }}>
              <Chip
                label={t('backup.modeMerge')}
                selected={mode === 'merge'}
                onPress={() => setMode('merge')}
              />
              <Chip
                label={t('backup.modeReplace')}
                selected={mode === 'replace'}
                onPress={() => setMode('replace')}
              />
            </View>
            {mode === 'merge' ? (
              <>
                <Text secondary>{t('backup.modeMergeBody')}</Text>
                <Text>
                  {t('backup.modeMergeAdds', {
                    medications: n(step.preview.added.medications),
                    doses: n(step.preview.added.doseEvents),
                  })}
                </Text>
              </>
            ) : (
              <>
                <Text secondary>{t('backup.modeReplaceBody')}</Text>
                <Text>
                  {t('backup.modeReplaceDeletes', {
                    medications: n(step.preview.current.medications),
                    doses: n(step.preview.current.doseEvents),
                  })}
                </Text>
              </>
            )}
            {error ? <ErrorText message={error} /> : null}
            <Button
              variant={mode === 'replace' ? 'danger' : 'primary'}
              label={t('backup.restoreAction')}
              disabled={working}
              onPress={() => confirmRestore(step.backup)}
            />
            <Button variant="ghost" label={t('backup.cancel')} onPress={reset} disabled={working} />
          </Card>
        </>
      )}

      {step.name === 'restored' && (
        <Card>
          <Text variant="heading">{t('backup.restored')}</Text>
          <Text secondary>{t('backup.restoredBody')}</Text>
          <Button label={t('backup.done')} onPress={reset} />
        </Card>
      )}
    </ScrollView>
  );
}

function ErrorText({ message }: { message: string }) {
  return (
    <Text accessibilityRole="alert" style={{ fontWeight: '600' }}>
      {message}
    </Text>
  );
}
