import { useCallback, useState } from 'react';
import { RefreshControl } from 'react-native';

import { refreshApp, useRefreshTick } from '@/lib/refresh';

import { useTheme } from './theme';

/**
 * The pull-down spinner for a scrolling list. `control` goes on the list's `refreshControl`;
 * `tick` goes into the screen's live-query dependencies so the data is read again.
 */
export function usePullRefresh() {
  const theme = useTheme();
  const tick = useRefreshTick();
  const [refreshing, setRefreshing] = useState(false);
  const onRefresh = useCallback(() => {
    setRefreshing(true);
    void refreshApp().finally(() => setRefreshing(false));
  }, []);
  const control = (
    <RefreshControl
      refreshing={refreshing}
      onRefresh={onRefresh}
      colors={[theme.primary]}
      progressBackgroundColor={theme.surface}
    />
  );
  return { control, tick };
}
