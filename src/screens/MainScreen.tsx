import { useEffect, useState, type ComponentType } from 'react';
import { BackHandler, Pressable, View } from 'react-native';

import { HistoryIcon, MedicineIcon, TodayIcon, VisitIcon } from '@/components/icons';
import { TabHeader } from '@/components/TabHeader';
import { spacing, useTheme } from '@/components/theme';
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
      {/* Fixed: only the content under it scrolls. */}
      <TabHeader title={tab === 'today' ? undefined : t(`tabs.${tab}`)} />
      <View style={{ flex: 1 }}>
        <Active />
      </View>
      {/* A rounded bar set in from the edges; the active tab sits on a soft pill. */}
      <View
        style={{
          paddingHorizontal: spacing.sm + 4,
          paddingTop: spacing.xs,
          paddingBottom: Math.max(insets.bottom, spacing.sm),
          backgroundColor: theme.background,
        }}
      >
        <View
          accessibilityRole="tablist"
          style={{
            flexDirection: 'row',
            gap: 4,
            padding: 6,
            borderRadius: 26,
            backgroundColor: theme.surface,
            borderWidth: 1,
            borderColor: theme.border,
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
                android_ripple={{ color: theme.ripple }}
                style={{
                  flex: 1,
                  minHeight: 56,
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 2,
                  borderRadius: 20,
                  backgroundColor: selected ? theme.primarySoft : 'transparent',
                }}
              >
                <Icon color={color} size={22} />
                <Text variant="caption" style={{ color, fontWeight: selected ? '700' : '500' }}>
                  {t(`tabs.${key}`)}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>
    </View>
  );
}
