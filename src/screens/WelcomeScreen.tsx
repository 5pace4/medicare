import { useState } from 'react';
import { ScrollView, Text as RNText, View } from 'react-native';

import { PillIcon } from '@/components/PillIcon';
import { radius, spacing, useTheme, withAlpha } from '@/components/theme';
import { Button, Field, Text } from '@/components/ui';
import { db } from '@/db/client';
import { cleanProfileName } from '@/domain/profile';
import { useT } from '@/lib/i18n';
import { useInsets } from '@/lib/insets';
import { useKeyboardOverlap } from '@/lib/keyboard';
import { setProfileName } from '@/lib/preferences';

/**
 * Shown once, on the first launch: asks only for a name to greet the person with. No account, no
 * password; the name is stored on the phone. Skipping is fine and is remembered too.
 */
export function WelcomeScreen() {
  const t = useT();
  const theme = useTheme();
  const insets = useInsets();
  const [name, setName] = useState('');
  const [saving, setSaving] = useState(false);
  const { ref, overlap } = useKeyboardOverlap();

  const finish = async (value: string) => {
    setSaving(true);
    try {
      await setProfileName(db, value);
    } finally {
      setSaving(false);
    }
  };

  const ready = cleanProfileName(name) !== '';

  return (
    <View ref={ref} style={{ flex: 1, backgroundColor: theme.primary, paddingBottom: overlap }}>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ flexGrow: 1, justifyContent: 'space-between' }}
      >
        <View
          style={{
            alignItems: 'center',
            gap: spacing.md,
            paddingTop: insets.top + spacing.xl,
            paddingHorizontal: spacing.lg,
            paddingBottom: spacing.lg,
          }}
        >
          <View
            style={{
              width: 104,
              height: 104,
              borderRadius: 32,
              backgroundColor: theme.surface,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <PillIcon size={72} form="capsule" />
          </View>
          <RNText
            accessibilityRole="header"
            style={{ color: theme.onPrimary, fontSize: 30, fontWeight: '800', textAlign: 'center' }}
          >
            {t('welcome.title')}
          </RNText>
          <RNText
            style={{
              color: withAlpha(theme.onPrimary, 0.92),
              fontSize: 16,
              textAlign: 'center',
            }}
          >
            {t('welcome.tagline')}
          </RNText>
        </View>

        <View
          style={{
            backgroundColor: theme.surface,
            borderTopLeftRadius: radius.lg + 10,
            borderTopRightRadius: radius.lg + 10,
            padding: spacing.lg,
            paddingBottom: spacing.lg + insets.bottom,
            gap: spacing.md,
          }}
        >
          <Text variant="heading" style={{ fontSize: 22 }}>
            {t('welcome.ask')}
          </Text>
          <Field
            label={t('welcome.nameLabel')}
            placeholder={t('welcome.namePlaceholder')}
            value={name}
            onChangeText={setName}
            autoCapitalize="words"
            autoComplete="off"
            maxLength={60}
            returnKeyType="done"
            onSubmitEditing={() => {
              if (ready) void finish(name);
            }}
          />
          <Button
            label={t('welcome.continue')}
            disabled={!ready || saving}
            onPress={() => void finish(name)}
          />
          <Button
            variant="ghost"
            label={t('welcome.skip')}
            disabled={saving}
            onPress={() => void finish('')}
          />
          <Text secondary variant="caption" style={{ textAlign: 'center' }}>
            {t('welcome.note')}
          </Text>
        </View>
      </ScrollView>
    </View>
  );
}
