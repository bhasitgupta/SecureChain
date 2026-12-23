import { useMemo } from 'react';

const TONES = ['#0F172A', '#17213A', '#1E293B', '#27364D', '#334155', '#475569'];
const LIGHT = ['#BBD5DA', '#DFF1F1', '#94A3B8'];
const COLS = 10;
const ROWS = 6;
const SIZE = 40;

// Small seeded generator so the same asset always gets the same picture.
function seeded(text) {
  let h = 2166136261;
  for (const ch of String(text)) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    h ^= h >>> 16;
    return (h >>> 0) / 4294967296;
  };
}

export default function AssetArt({ seed, className = '' }) {
  const shapes = useMemo(() => {
    const next = seeded(seed);
    const list = [];
    const hotX = 2 + Math.floor(next() * (COLS - 4));
    const hotY = 1 + Math.floor(next() * (ROWS - 2));
    for (let y = 0; y < ROWS; y++) {
      for (let x = 0; x < COLS; x++) {
        const [l, t, r, b] = [x * SIZE, y * SIZE, (x + 1) * SIZE, (y + 1) * SIZE];
        const falling = next() > 0.5;
        const near = Math.hypot(x - hotX, y - hotY);
        const pick = () => (next() < Math.max(0.03, 0.42 - near * 0.12) ? LIGHT : TONES)[Math.floor(next() * 3)];
        const hot = x === hotX && y === hotY;
        list.push(
          { d: falling ? `M${l} ${t}H${r}L${l} ${b}Z` : `M${l} ${t}H${r}V${b}Z`, fill: hot ? '#FF0000' : pick() },
          { d: falling ? `M${r} ${t}V${b}H${l}Z` : `M${l} ${t}V${b}H${r}Z`, fill: pick() },
        );
      }
    }
    return list;
  }, [seed]);

  return (
    <svg className={className} viewBox={`0 0 ${COLS * SIZE} ${ROWS * SIZE}`} preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      {shapes.map((shape, i) => <path key={i} d={shape.d} fill={shape.fill} stroke={shape.fill} strokeWidth="0.6" />)}
    </svg>
  );
}
