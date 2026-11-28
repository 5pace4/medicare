import { useEffect, useState, type ComponentType } from 'react';
import { BackHandler, Pressable, View } from 'react-native';

import { HistoryIcon, MedicineIcon, TodayIcon, VisitIcon } from '@/components/icons';
import { spacing, useRaised, useTheme } from '@/components/theme';
import { Text } from '@/components/ui';
import { useT } from '@/lib/i18n';
import { useInsets } from '@/lib/insets';

import { HistoryScreen } from './HistoryScreen';
import { MedicinesScreen } from './MedicinesScreen';
import { TodayScreen } from './TodayScreen';
import { VisitsScreen } from './VisitsScreen';

const TABS = [
  { key: 'today', Screen: TodayScreen, Icon: TodayIcon },
  { key: 'medicines', Screen: MedicinesScreen, Icon: MedicineIcon },
  { key: 'visits', Screen: VisitsScreen, Icon: VisitIcon },
  { key: 'history', Screen: HistoryScreen, Icon: HistoryIcon },
] as const satisfies readonly {
  key: string;
  Screen: ComponentType;
  Icon: ComponentType<{ color: string; size?: number }>;
}[];

type Tab = (typeof TABS)[number]['key'];

/** Root screen: the active tab and a bottom navigation bar. */
export function MainScreen(_props: { params: undefined }) {
  const t = useT();
  const theme = useTheme();
  const insets = useInsets();
  const raised = useRaised(2);
  const [tab, setTab] = useState<Tab>('today');

  // Back from any other tab returns to Today first; from Today the OS closes the app.
  useEffect(() => {
    if (tab === 'today') return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      setTab('today');
      return true;
    });
    return () => sub.remove();
  }, [tab]);

  const Active = TABS.find((t) => t.key === tab)!.Screen;

  return (
    <View style={{ flex: 1, backgroundColor: theme.background }}>
      <View style={{ flex: 1 }}>
        <Active />
      </View>
      <View
        accessibilityRole="tablist"
        style={{
          flexDirection: 'row',
          backgroundColor: theme.surface,
          borderTopWidth: 1,
          borderTopColor: theme.border,
          borderTopLeftRadius: 24,
          borderTopRightRadius: 24,
          ...raised,
          paddingBottom: Math.max(insets.bottom, spacing.sm),
          paddingTop: spacing.sm,
        }}
      >
        {TABS.map(({ key, Icon }) => {
          const selected = key === tab;
          const color = selected ? theme.primary : theme.textSecondary;
          return (
            <Pressable
              key={key}
              accessibilityRole="tab"
              accessibilityState={{ selected }}
              accessibilityLabel={t(`tabs.${key}`)}
              onPress={() => setTab(key)}
              style={{ flex: 1, alignItems: 'center', gap: 4, minHeight: 56 }}
            >
              <View
                style={{
                  width: 64,
                  height: 32,
                  borderRadius: 16,
                  alignItems: 'center',
                  justifyContent: 'center',
                  backgroundColor: selected ? theme.primarySoft : theme.surface,
                }}
              >
                <Icon color={color} size={22} />
              </View>
              <Text variant="caption" style={{ color, fontWeight: selected ? '700' : '400' }}>
                {t(`tabs.${key}`)}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}
