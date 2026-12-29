import { Pressable, View } from 'react-native';

import { searchCatalog, type CatalogEntry } from '@/domain/medicine-catalog';
import type { MedicationForm } from '@/domain/types';
import { useT } from '@/lib/i18n';
import catalog from '@/lib/medicine-catalog.json';

import { MIN_TOUCH, radius, spacing, useTheme } from './theme';
import { Text } from './ui';

const entries = catalog as CatalogEntry[];

/**
 * Suggestions under the medicine name while typing: tap one to fill in the name and the form.
 * Shows nothing for a short text, for no match, or once the name and form already equal a suggestion.
 */
export function MedicineSuggestions({
  name,
  form,
  onPick,
}: {
  name: string;
  form: MedicationForm;
  onPick: (entry: CatalogEntry) => void;
}) {
  const t = useT();
  const theme = useTheme();
  const found = searchCatalog(entries, name, 5, { name, form });
  if (found.length === 0) return null;
  return (
    <View
      style={{
        borderWidth: 1,
        borderColor: theme.border,
        borderRadius: radius.md,
        backgroundColor: theme.surface,
        overflow: 'hidden',
      }}
    >
      <Text secondary variant="caption" style={{ padding: spacing.sm, fontWeight: '600' }}>
        {t('form.suggestions')}
      </Text>
      {found.map((e) => {
        const formName = t(`form.forms.${e.form}`);
        const detail = e.generic ? `${e.generic} · ${formName}` : formName;
        return (
          <Pressable
            key={`${e.name}|${e.form}`}
            accessibilityRole="button"
            accessibilityLabel={`${e.name}, ${detail}`}
            onPress={() => onPick(e)}
            style={({ pressed }) => ({
              minHeight: MIN_TOUCH,
              justifyContent: 'center',
              paddingHorizontal: spacing.md,
              paddingVertical: spacing.xs,
              borderTopWidth: 1,
              borderTopColor: theme.border,
              backgroundColor: pressed ? theme.primarySoft : theme.surface,
            })}
          >
            <Text style={{ fontWeight: '700' }}>{e.name}</Text>
            <Text secondary variant="caption">
              {detail}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}
