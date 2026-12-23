import { useEffect, useRef } from 'react';

/** Calls `onEscape` when Escape is pressed while `active` is true. */
export default function useEscapeKey(active, onEscape) {
  const handler = useRef(onEscape);

  useEffect(() => { handler.current = onEscape; });

  useEffect(() => {
    if (!active) return undefined;
    const onKeyDown = (e) => { if (e.key === 'Escape') handler.current(); };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [active]);
}
