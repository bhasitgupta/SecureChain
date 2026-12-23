import { useEffect, useRef } from 'react';

/**
 * Writes how far an element has scrolled past the middle of the viewport
 * (0 to 1) into its `--progress` custom property.
 */
export default function useScrollProgress() {
  const ref = useRef(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;

    let frame = 0;
    const update = () => {
      frame = 0;
      const { top, height } = el.getBoundingClientRect();
      const progress = (window.innerHeight * 0.6 - top) / height;
      el.style.setProperty('--progress', Math.min(1, Math.max(0, progress)).toFixed(3));
    };
    const schedule = () => { if (!frame) frame = requestAnimationFrame(update); };

    update();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
    };
  }, []);

  return ref;
}
