import { useEffect, useRef, useState, type ComponentType } from 'react';
import {
  AccessibilityInfo,
  Animated,
  Easing,
  StatusBar,
  StyleSheet,
  useWindowDimensions,
  View,
} from 'react-native';

import { Header } from '@/components/Header';
import { useScheme, useTheme } from '@/components/theme';
import { useT } from '@/lib/i18n';
import { useInsets } from '@/lib/insets';
import { useKeyboardOverlap } from '@/lib/keyboard';

import { useNavigation, useStackEntries } from './navigation';
import type { RouteName, RouteParams } from './routes';
import { screens } from './screens';
import type { StackEntry } from './stack';

type Entry = StackEntry<RouteName, RouteParams[RouteName]>;

const ENTER_MS = 280;
const EXIT_MS = 220;

/** Honors the system "remove animations" setting. Read once; refreshed on change. */
function useReduceMotion() {
  const ref = useRef(false);
  useEffect(() => {
    void AccessibilityInfo.isReduceMotionEnabled().then((v) => {
      ref.current = v;
    });
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', (v) => {
      ref.current = v;
    });
    return () => sub.remove();
  }, []);
  return ref;
}

/**
 * Renders the stack with slide + fade transitions (React Native core `Animated`, native driver,
 * no library). Screens below the top stay mounted so they keep their state; a screen that was
 * popped stays on screen until its exit animation finishes.
 */
export function Navigator() {
  const entries = useStackEntries();
  const nav = useNavigation();
  const theme = useTheme();
  const scheme = useScheme();
  const insets = useInsets();
  const reduceMotion = useReduceMotion();

  // Entries removed from the stack are kept in `leaving` until their exit animation ends.
  // (Derived during render from the previous entries - the React-sanctioned pattern.)
  const [prevEntries, setPrevEntries] = useState(entries);
  const [leaving, setLeaving] = useState<Entry[]>([]);
  if (entries !== prevEntries) {
    setPrevEntries(entries);
    const removed = prevEntries.filter((p) => !entries.some((e) => e.key === p.key));
    if (removed.length > 0) setLeaving((cur) => [...cur, ...removed]);
  }

  const rendered: { entry: Entry; leaving: boolean; index: number }[] = [
    ...entries.map((entry, index) => ({ entry, leaving: false, index })),
    ...leaving.map((entry) => ({ entry, leaving: true, index: entries.length })),
  ];

  return (
    <View style={{ flex: 1, backgroundColor: theme.background }}>
      {/* The tabs start with a blue band, so their status bar icons are light. */}
      <StatusBar
        barStyle={entries.length === 1 || scheme === 'dark' ? 'light-content' : 'dark-content'}
      />
      {rendered.map(({ entry, leaving: isLeaving, index }) => {
        const top = entries.length - 1;
        const active = !isLeaving && index === top;
        // Keep the screen directly below the top visible so it shows during transitions.
        const visible = isLeaving || index >= top - 1;
        return (
          <ScreenFrame
            key={entry.key}
            entry={entry}
            isRoot={index === 0 && !isLeaving}
            leaving={isLeaving}
            active={active}
            visible={visible}
            reduceMotion={reduceMotion}
            onExited={() => setLeaving((cur) => cur.filter((e) => e.key !== entry.key))}
            insets={insets}
            background={theme.background}
            canGoBack={index > 0}
            onBack={nav.goBack}
          />
        );
      })}
    </View>
  );
}

function ScreenFrame({
  entry,
  isRoot,
  leaving,
  active,
  visible,
  reduceMotion,
  onExited,
  insets,
  background,
  canGoBack,
  onBack,
}: {
  entry: Entry;
  isRoot: boolean;
  leaving: boolean;
  active: boolean;
  visible: boolean;
  reduceMotion: { current: boolean };
  onExited: () => void;
  insets: { top: number; left: number; right: number };
  background: string;
  canGoBack: boolean;
  onBack: () => void;
}) {
  const t = useT();
  const { width } = useWindowDimensions();
  const [progress] = useState(() => new Animated.Value(isRoot ? 1 : 0));
  const exited = useRef(false);
  // Keeps fields above the keyboard on Android versions whose window does not resize for it.
  const { ref: frameRef, overlap } = useKeyboardOverlap(active);

  // Enter: the root appears instantly, pushed screens slide in.
  useEffect(() => {
    if (isRoot) return;
    Animated.timing(progress, {
      toValue: 1,
      duration: reduceMotion.current ? 0 : ENTER_MS,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  }, [isRoot, progress, reduceMotion]);

  // Exit: slide out, then tell the navigator to drop this frame.
  useEffect(() => {
    if (!leaving || exited.current) return;
    exited.current = true;
    Animated.timing(progress, {
      toValue: 0,
      duration: reduceMotion.current ? 0 : EXIT_MS,
      easing: Easing.in(Easing.cubic),
      useNativeDriver: true,
    }).start(() => onExited());
  }, [leaving, progress, reduceMotion, onExited]);

  const def = screens[entry.name];
  const Component = def.Component as ComponentType<{ params: RouteParams[RouteName] }>;

  return (
    <Animated.View
      pointerEvents={leaving ? 'none' : 'auto'}
      ref={frameRef}
      importantForAccessibility={active ? 'auto' : 'no-hide-descendants'}
      style={[
        StyleSheet.absoluteFill,
        {
          display: visible ? 'flex' : 'none',
          backgroundColor: background,
          paddingTop: isRoot ? 0 : insets.top,
          paddingLeft: insets.left,
          paddingRight: insets.right,
          paddingBottom: overlap,
          opacity: progress,
          transform: [
            {
              translateX: progress.interpolate({
                inputRange: [0, 1],
                outputRange: [width * 0.3, 0],
              }),
            },
          ],
        },
      ]}
    >
      {def.titleKey ? (
        <Header
          title={t(def.titleKey)}
          onBack={canGoBack ? onBack : undefined}
          backLabel={t('common.back')}
        />
      ) : null}
      <Component params={entry.params} />
    </Animated.View>
  );
}
