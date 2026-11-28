import { View } from 'react-native';

import { spacing, useTheme } from './theme';
import { Card, ProgressBar, Text } from './ui';

/**
 * The one number that matters on a tab, in a plain white card: it, a bar when there is progress to
 * show, and a line under it. `tone` success turns the number and the bar green for "all done".
 */
export function SummaryCard({
  title,
  subtitle,
  progress = null,
  tone = 'primary',
}: {
  title: string;
  subtitle: string;
  progress?: number | null;
  tone?: 'primary' | 'success';
}) {
  const theme = useTheme();
  const accent = tone === 'success' ? theme.success : theme.primary;
  return (
    <View style={{ paddingHorizontal: spacing.md }}>
      <Card style={{ gap: spacing.sm }}>
        <Text
          accessibilityRole="header"
          numberOfLines={1}
          style={{
            color: tone === 'success' ? theme.success : theme.text,
            fontSize: 24,
            fontWeight: '800',
          }}
        >
          {title}
        </Text>
        {progress !== null ? <ProgressBar value={progress} color={accent} height={8} /> : null}
        <Text secondary numberOfLines={2}>
          {subtitle}
        </Text>
      </Card>
    </View>
  );
}
