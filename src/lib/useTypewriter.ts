import { useEffect, useState } from 'react';
import { sfx } from './sound';
import { CHAR_MS } from './textSpeed';
import { useTextSpeed } from './useTextSpeed';

/** Reveals `text` one character at a time at the player's text speed. `skip` shows the rest at once. */
export function useTypewriter(text: string, blip = true): { shown: number; done: boolean; skip: () => void } {
  const speed = useTextSpeed();
  const [shown, setShown] = useState(speed === 'instant' ? text.length : 0);

  useEffect(() => {
    if (speed === 'instant') {
      setShown(text.length);
      return;
    }
    setShown(0);
    let n = 0;
    const id = window.setInterval(() => {
      n += 1;
      setShown(n);
      if (blip && n % 2 === 0) sfx('text');
      if (n >= text.length) window.clearInterval(id);
    }, CHAR_MS[speed]);
    return () => window.clearInterval(id);
  }, [text, speed, blip]);

  return { shown, done: shown >= text.length, skip: () => setShown(text.length) };
}
