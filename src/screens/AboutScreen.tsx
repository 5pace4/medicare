import { Image, ScrollView, View } from 'react-native';

import { spacing } from '@/components/theme';
import { Card, Text } from '@/components/ui';
import { localizeDigits } from '@/lib/format';
import { useT } from '@/lib/i18n';
import { useInsets } from '@/lib/insets';

import pkg from '../../package.json';

export const APP_VERSION: string = pkg.version;

export function AboutScreen(_props: { params: undefined }) {
  const t = useT();
  const insets = useInsets();
  return (
    <ScrollView
      contentContainerStyle={{
        padding: spacing.md,
        paddingBottom: spacing.xl + insets.bottom,
        gap: spacing.md,
      }}
    >
      <View style={{ alignItems: 'center', gap: spacing.sm, paddingVertical: spacing.lg }}>
        <Image
          accessibilityIgnoresInvertColors
          source={require('../../assets/images/icon.png')}
          style={{ width: 92, height: 92, borderRadius: 26 }}
        />
        <Text variant="title">Medicare</Text>
        <Text secondary>
          {t('settings.aboutVersion', { version: localizeDigits(APP_VERSION) })}
        </Text>
        <Text secondary style={{ textAlign: 'center' }}>
          {t('about.tagline')}
        </Text>
      </View>
      <Card>
        <Text variant="heading">{t('about.privacyTitle')}</Text>
        <Text secondary>{t('about.privacyBody')}</Text>
      </Card>
      <Card>
        <Text variant="heading">{t('about.disclaimerTitle')}</Text>
        <Text secondary>{t('about.disclaimerBody')}</Text>
      </Card>
    </ScrollView>
  );
}
