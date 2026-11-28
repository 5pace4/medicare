import { useState } from 'react';
import { Animated } from 'react-native';

/**
 * Scroll position for a header that shrinks as a list scrolls. Give `onScroll` to the list (with
 * `scrollEventThrottle={16}`) and `scrollY` to the header. JS-driven on purpose: the header animates
 * heights and font sizes, which the native driver cannot.
 */
export function useCollapsingHeader() {
  const [scrollY] = useState(() => new Animated.Value(0));
  const [onScroll] = useState(() =>
    Animated.event([{ nativeEvent: { contentOffset: { y: scrollY } } }], {
      useNativeDriver: false,
    }),
  );
  return { scrollY, onScroll };
}
