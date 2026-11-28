import { useEffect, useRef, useState } from 'react';

/** How long a swiped-away item can be brought back before it is really deleted. */
const UNDO_MS = 6000;

interface Waiting {
  id: string;
  timer: ReturnType<typeof setTimeout>;
}

/** Deletes the item that is waiting for its undo window to end. */
function flush(box: { current: Waiting | null }, commit: (id: string) => unknown) {
  const waiting = box.current;
  if (!waiting) return;
  clearTimeout(waiting.timer);
  box.current = null;
  void commit(waiting.id);
}

/**
 * Swipe-to-delete with undo. `remove` hides an item at once but only deletes it when the undo
 * window ends or the screen closes, so an accidental swipe costs nothing. One item waits at a
 * time: removing a second one deletes the first for good. `commit` must be a stable function.
 */
export function useDeferredDelete(commit: (id: string) => unknown) {
  const [removed, setRemoved] = useState<{ id: string; label: string } | null>(null);
  const waiting = useRef<Waiting | null>(null);

  useEffect(() => {
    const box = waiting;
    return () => flush(box, commit);
  }, [commit]);

  const remove = (id: string, label: string) => {
    flush(waiting, commit);
    const timer = setTimeout(() => {
      flush(waiting, commit);
      setRemoved(null);
    }, UNDO_MS);
    waiting.current = { id, timer };
    setRemoved({ id, label });
  };

  const undo = () => {
    if (waiting.current) clearTimeout(waiting.current.timer);
    waiting.current = null;
    setRemoved(null);
  };

  return { removed, remove, undo };
}
