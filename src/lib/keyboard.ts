import { useEffect, useRef, useState, type RefObject } from 'react';
import { Keyboard, type HostInstance } from 'react-native';

/**
 * How many dp of a view the on-screen keyboard covers. On Android 15 and newer the window is
 * edge-to-edge and does not shrink for the keyboard (older versions do), so a field near the
 * bottom would be hidden. Adding this as bottom padding makes the content end above the keyboard,
 * and the scroll view then brings the focused field into sight. Measuring the actual overlap
 * (not the keyboard height) means nothing is added where the system already resized the window.
 */
export function useKeyboardOverlap(active = true): {
  ref: RefObject<HostInstance | null>;
  overlap: number;
} {
  const ref = useRef<HostInstance>(null);
  const [overlap, setOverlap] = useState(0);

  useEffect(() => {
    if (!active) return;
    const show = Keyboard.addListener('keyboardDidShow', (e) => {
      ref.current?.measureInWindow((_x, y, _w, h) => {
        setOverlap(Math.max(0, Math.round(y + h - e.endCoordinates.screenY)));
      });
    });
    const hide = Keyboard.addListener('keyboardDidHide', () => setOverlap(0));
    return () => {
      show.remove();
      hide.remove();
    };
  }, [active]);

  return { ref, overlap: active ? overlap : 0 };
}
