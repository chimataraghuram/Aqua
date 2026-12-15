import type { CSSProperties } from 'react';

const sparks = [
  [-45, -26, '#fb923c'],
  [-27, -44, '#ffcc73'],
  [-12, -51, '#f97316'],
  [12, -48, '#ffd88b'],
  [28, -39, '#38bdf8'],
  [47, -26, '#fb923c'],
  [44, 0, '#fbbf24'],
  [-47, 1, '#38bdf8'],
] as const;

export default function StreakFlame({ live }: { live: boolean }) {
  return (
    <div className="streak-flame-stage" data-live={live} aria-hidden="true">
      <span className="streak-flame-halo" />
      <svg className="streak-flame-icon" width="64" height="66" viewBox="0 0 68 72" fill="none">
        <defs>
          <linearGradient id="streakShell" x1="33" y1="7" x2="34" y2="64" gradientUnits="userSpaceOnUse">
            <stop stopColor="#fbbf24" />
            <stop offset=".44" stopColor="#fb923c" />
            <stop offset="1" stopColor="#ea580c" />
          </linearGradient>
          <linearGradient id="streakCore" x1="34" y1="31" x2="34" y2="63" gradientUnits="userSpaceOnUse">
            <stop stopColor="#fff7d6" />
            <stop offset="1" stopColor="#fbbf24" />
          </linearGradient>
        </defs>
        <ellipse className="streak-flame-shadow" cx="34" cy="65" rx="15" ry="3" fill="#f97316" />
        <g className="streak-flame-body">
          <path d="M32 5c-3 12 11 16 12 29 4-3 5-8 5-12 7 7 11 15 10 24-1 12-12 19-25 19S10 57 10 45c0-8 4-15 10-20-1 6 1 10 4 12-1-10 4-22 8-32Z" fill="url(#streakShell)" />
          <path className="streak-flame-core" d="M32 34c0 6-9 8-9 16 0 6 5 10 11 10 7 0 12-4 12-10 0-5-3-9-6-12 0 4-1 6-3 7 0-4-3-7-5-11Z" fill="url(#streakCore)" />
          <path d="M17 44c0 6 3 11 8 14" stroke="#fff3c4" strokeOpacity=".42" strokeWidth="1.5" strokeLinecap="round" />
        </g>
      </svg>
      <span className="streak-flame-seed" />
      <svg className="streak-flame-sparks" width="132" height="86" viewBox="0 0 132 86" fill="none">
        {sparks.map(([x, y, color], index) => (
          <circle
            key={x}
            cx="66"
            cy="65"
            r={index % 3 === 0 ? '2.5' : '1.5'}
            fill={color}
            style={{
              '--spark-x': `${x}px`,
              '--spark-y': `${y}px`,
              '--spark-delay': `${index % 4 * 15}ms`,
            } as CSSProperties}
          />
        ))}
      </svg>
    </div>
  );
}
