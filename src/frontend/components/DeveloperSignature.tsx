import type { CSSProperties } from 'react';

export function IndiaFlag({ className, width = 14, height = 10 }: { className?: string; width?: number; height?: number }) {
  return (
    <svg
      className={className}
      width={width}
      height={height}
      viewBox="0 0 18 12"
      aria-label="Indian"
      role="img"
      style={{ display: 'inline-block', verticalAlign: 'middle', borderRadius: '1.5px', margin: '0 2px', flexShrink: 0 }}
    >
      <rect width="18" height="4" fill="#FF9933" />
      <rect y="4" width="18" height="4" fill="#FFFFFF" />
      <rect y="8" width="18" height="4" fill="#138808" />
      <circle cx="9" cy="6" r="1.4" fill="none" stroke="#000080" strokeWidth="0.6" />
    </svg>
  );
}

export function MonochromeLock({ className, size = 10 }: { className?: string; size?: number }) {
  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      style={{ display: 'inline-block', verticalAlign: '-1px', flexShrink: 0 }}
    >
      <rect x="4" y="11" width="16" height="10" rx="2" />
      <path d="M8 11V7a4 4 0 0 1 8 0v4" />
    </svg>
  );
}

export default function DeveloperSignature({
  className = 'popup-credit',
  lineClassName,
  style,
  multiline = true,
  flagWidth = 14,
  flagHeight = 10,
  lockSize = 10,
}: {
  className?: string;
  lineClassName?: string;
  style?: CSSProperties;
  multiline?: boolean;
  flagWidth?: number;
  flagHeight?: number;
  lockSize?: number;
}) {
  return (
    <p className={className} style={style}>
      <span className={lineClassName}>
        <span aria-hidden="true">✦</span>{' '}
        <span role="img" aria-label="Developer">👨‍💻</span>{' '}
        Built by an <IndiaFlag width={flagWidth} height={flagHeight} /> Indian student developer —
      </span>
      {multiline ? ' ' : ' '}
      <span className={lineClassName}>
        A student never wants your data.{' '}
        <MonochromeLock size={lockSize} />
      </span>
    </p>
  );
}
