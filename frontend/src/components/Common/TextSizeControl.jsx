import { useEffect, useState } from 'react';
import './TextSizeControl.css';

const STORAGE_KEY = 'sc_text_size';
const SIZES = [
  { id: 'small', label: 'A-', name: 'Smaller text' },
  { id: 'normal', label: 'A', name: 'Default text size' },
  { id: 'large', label: 'A+', name: 'Larger text' },
];

function readSize() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    return SIZES.some(s => s.id === saved) ? saved : 'normal';
  } catch {
    return 'normal';
  }
}

/** Lets the reader scale all text. The choice is kept for the next visit. */
export default function TextSizeControl({ inverse = false }) {
  const [size, setSize] = useState(readSize);

  useEffect(() => {
    document.documentElement.dataset.textSize = size;
    try { localStorage.setItem(STORAGE_KEY, size); } catch { /* storage may be blocked */ }
  }, [size]);

  return (
    <div className={`text-size ${inverse ? 'text-size-inverse' : ''}`} role="group" aria-label="Text size">
      {SIZES.map(s => (
        <button
          key={s.id}
          type="button"
          aria-label={s.name}
          title={s.name}
          aria-pressed={size === s.id}
          onClick={() => setSize(s.id)}
        >
          {s.label}
        </button>
      ))}
    </div>
  );
}
