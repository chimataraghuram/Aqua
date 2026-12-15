import { useEffect, useRef, useState } from 'react';
import './greeting.css';

// Hand-drawn paths in Aqua's own lettering. Each letter advances by its own width.
const lettering = {
  H: { width: 55, strokes: ['M 5 25 C 14 11 28 14 25 29 L 14 80', 'M 54 17 C 44 40 39 62 37 81 C 42 77 47 73 52 69', 'M 13 54 C 26 49 38 55 49 49'] },
  W: { width: 88, strokes: ['M 5 25 C 14 13 24 16 22 31 C 19 50 12 70 17 81 C 24 91 42 55 50 32 C 43 53 42 78 50 82 C 63 87 82 43 86 19'] },
  e: { width: 34, strokes: ['M 2 70 C 20 63 29 51 24 46 C 19 40 8 50 5 63 C 1 77 9 83 20 79 C 27 77 30 72 34 68'] },
  l: { width: 29, strokes: ['M 1 70 C 18 51 35 27 27 19 C 18 10 9 33 6 52 C 2 70 5 84 15 80 C 21 78 25 74 29 70'] },
  c: { width: 32, strokes: ['M 24 52 C 30 40 13 42 6 57 C -2 74 4 83 16 79 C 22 77 28 73 32 68'] },
  o: { width: 38, strokes: ['M 24 46 C 13 43 4 53 3 65 C 1 80 14 85 24 76 C 32 69 36 56 29 49 C 24 44 17 48 19 55 C 21 62 28 64 37 59'] },
  m: { width: 63, strokes: ['M 2 80 C 5 68 10 56 10 46 L 7 71 C 14 59 24 43 30 48 C 35 52 29 68 26 79 C 34 65 43 44 50 49 C 56 54 49 69 51 77 C 53 83 59 75 63 70'] },
} satisfies Record<string, { width: number; strokes: string[] }>;

const colors = {
  light: ['#087c88', '#047aab', '#2162bf', '#454acf', '#6941bc'],
  dark: ['#68e0d8', '#62ccf8', '#77afff', '#98a2ff', '#c1a7ff'],
};

type Greeting = 'Hello' | 'Welcome';

export default function GreetingSplash({ word, dark, onDone }: {
  word: Greeting;
  dark: boolean;
  onDone: () => void;
}) {
  const [fading, setFading] = useState(false);
  const dismiss = useRef(onDone);
  useEffect(() => { dismiss.current = onDone; }, [onDone]);
  useEffect(() => {
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const fadeAt = reducedMotion ? 550 : 2450;
    const fade = window.setTimeout(() => setFading(true), fadeAt);
    const done = window.setTimeout(() => dismiss.current(), fadeAt + (reducedMotion ? 0 : 400));
    return () => {
      window.clearTimeout(fade);
      window.clearTimeout(done);
    };
  }, [word]);

  const letters = [...word] as Array<keyof typeof lettering>;
  const width = letters.reduce((sum, letter) => sum + lettering[letter].width, 20);
  const palette = dark ? colors.dark : colors.light;

  return (
    <button
      type="button"
      className="aqua-greeting"
      data-dark={dark}
      data-fading={fading}
      onClick={onDone}
      onKeyDown={event => { if (event.key === 'Escape') onDone(); }}
      aria-label="Skip welcome intro"
    >
      <svg
        className="aqua-greeting-lettering"
        viewBox={`0 0 ${width} 100`}
        role="img"
        aria-label={word}
        style={{ width: word === 'Hello' ? 'min(385px, 78vw)' : 'min(520px, 82vw)' }}
      >
        {letters.map((letter, index) => {
          const offset = letters.slice(0, index).reduce((sum, previous) => sum + lettering[previous].width, 10);
          const stroke = palette[Math.round(index * (palette.length - 1) / (letters.length - 1))];
          return (
            <g key={index} transform={`translate(${offset})`} stroke={stroke}>
              {lettering[letter].strokes.map((path, part) => (
                <path key={path} d={path} pathLength={1} style={{ animationDelay: `${index * 225 + part * 125}ms` }} />
              ))}
            </g>
          );
        })}
      </svg>
    </button>
  );
}
