import { useEffect, useState, type ReactNode } from 'react';
import {
  Alert,
  Animated,
  PanResponder,
  useWindowDimensions,
  View,
  type LayoutChangeEvent,
} from 'react-native';

import { useT } from '@/lib/i18n';

/** Drag farther than this fraction of the width, or flick faster than FLICK, to dismiss. */
const DISTANCE = 0.3;
const FLICK = 0.8;

/**
 * Wraps a card so it can be swiped away to the left or right. Uses only React Native's own
 * PanResponder and Animated. Vertical drags pass through to the list. For screen readers there is
 * a "Dismiss" accessibility action, since swiping is not available to them.
 */
export function SwipeToDismiss({
  children,
  onDismiss,
  actionLabel,
  backdrop,
  backdropRadius = 0,
  confirm,
}: {
  children: ReactNode;
  onDismiss: () => void;
  /** Spoken name of the screen-reader action; defaults to "Dismiss". Use "Delete" for deletions. */
  actionLabel?: string;
  /** Color shown behind the item as it slides away (e.g. red for a deletion). The item needs its own background. */
  backdrop?: string;
  /** Corner radius of the backdrop, to match a rounded item. */
  backdropRadius?: number;
  /** Asks before dismissing (use for deletions). Cancelling slides the item back. */
  confirm?: { title: string; message?: string };
}) {
  // PanResponder callbacks read mutable values outside of rendering; keep this component out of
  // the React Compiler, which cannot model that.
  'use no memo';
  const t = useT();
  const screenWidth = useWindowDimensions().width;
  const [x] = useState(() => new Animated.Value(0));
  // Once swiped away the card is removed here too, so the space closes at once instead of
  // waiting for the parent to notice that it was dismissed.
  const [gone, setGone] = useState(false);
  // Plain mutable box read by the gesture callbacks, which run outside of rendering. It is
  // refreshed after every render so the callbacks see the latest props and translations.
  const [live] = useState(() => ({ width: 1, finish: (_direction: number) => {} }));
  useEffect(() => {
    const springBack = () =>
      Animated.spring(x, { toValue: 0, useNativeDriver: false, bounciness: 6 }).start();
    const slideOut = (direction: number) => {
      Animated.timing(x, {
        toValue: direction * live.width * 1.1,
        duration: 160,
        useNativeDriver: false,
      }).start(() => {
        setGone(true);
        onDismiss();
      });
    };
    // eslint-disable-next-line react-hooks/immutability -- box read by gesture callbacks
    live.finish = (direction) => {
      if (!confirm) {
        slideOut(direction);
        return;
      }
      // The card stays where the finger left it while the question is open.
      Alert.alert(
        confirm.title,
        confirm.message,
        [
          { text: t('common.cancel'), style: 'cancel', onPress: springBack },
          { text: t('common.delete'), style: 'destructive', onPress: () => slideOut(direction) },
        ],
        { cancelable: true, onDismiss: springBack },
      );
    };
  }, [live, x, onDismiss, confirm, t]);

  const [responder] = useState(() => {
    const springBack = () =>
      Animated.spring(x, { toValue: 0, useNativeDriver: false, bounciness: 6 }).start();
    return PanResponder.create({
      onMoveShouldSetPanResponder: (_, g) =>
        Math.abs(g.dx) > 12 && Math.abs(g.dx) > Math.abs(g.dy) * 1.5,
      onPanResponderMove: Animated.event([null, { dx: x }], { useNativeDriver: false }),
      onPanResponderRelease: (_, g) => {
        if (Math.abs(g.dx) > live.width * DISTANCE || Math.abs(g.vx) > FLICK) {
          live.finish(g.dx === 0 ? 1 : Math.sign(g.dx));
        } else {
          springBack();
        }
      },
      onPanResponderTerminate: springBack,
    });
  });

  const onLayout = (e: LayoutChangeEvent) => {
    // eslint-disable-next-line react-hooks/immutability -- box read by gesture callbacks
    live.width = e.nativeEvent.layout.width || 1;
  };

  if (gone) return null;

  return (
    <View
      onLayout={onLayout}
      style={backdrop ? { backgroundColor: backdrop, borderRadius: backdropRadius } : undefined}
    >
      <Animated.View
        {...responder.panHandlers}
        accessibilityActions={[{ name: 'dismiss', label: actionLabel ?? t('common.dismiss') }]}
        onAccessibilityAction={(e) => {
          if (e.nativeEvent.actionName === 'dismiss') live.finish(1);
        }}
        style={{
          transform: [{ translateX: x }],
          opacity: x.interpolate({
            inputRange: [-screenWidth, 0, screenWidth],
            outputRange: [0.2, 1, 0.2],
            extrapolate: 'clamp',
          }),
        }}
      >
        {children}
      </Animated.View>
    </View>
  );
}
