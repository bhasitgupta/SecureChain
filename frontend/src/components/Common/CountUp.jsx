import { useEffect, useRef } from 'react';
import { animate, useReducedMotion } from 'motion/react';

export default function CountUp({ value }) {
  const ref = useRef(null);
  const shown = useRef(0);
  const calm = useReducedMotion();

  useEffect(() => {
    const paint = v => {
      shown.current = v;
      if (ref.current) ref.current.textContent = Math.round(v).toLocaleString('en-IN');
    };
    if (calm) {
      paint(value);
      return undefined;
    }
    const run = animate(shown.current, value, { duration: 1.1, ease: [0.16, 1, 0.3, 1], onUpdate: paint });
    return () => run.stop();
  }, [value, calm]);

  return <span ref={ref} aria-label={String(value)}>0</span>;
}
