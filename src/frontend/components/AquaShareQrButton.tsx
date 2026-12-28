import { useState } from 'react';

export const AQUA_SHARE_ENABLED = true;
const QR_DISCOVERED_KEY = 'aqua-share-qr-clicked';

export interface AquaShareQrButtonProps {
  onClick?: () => void;
  enabled?: boolean;
}

function QrGlyph({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="3" y="3" width="7.5" height="7.5" rx="1.6" />
      <rect x="5.75" y="5.75" width="2" height="2" rx="0.4" fill="currentColor" stroke="none" />
      <rect x="13.5" y="3" width="7.5" height="7.5" rx="1.6" />
      <rect x="16.25" y="5.75" width="2" height="2" rx="0.4" fill="currentColor" stroke="none" />
      <rect x="3" y="13.5" width="7.5" height="7.5" rx="1.6" />
      <rect x="5.75" y="16.25" width="2" height="2" rx="0.4" fill="currentColor" stroke="none" />
      <rect x="13.5" y="13.5" width="2.4" height="2.4" rx="0.4" fill="currentColor" stroke="none" />
      <rect x="18.6" y="13.5" width="2.4" height="2.4" rx="0.4" fill="currentColor" stroke="none" />
      <rect x="16.05" y="16.05" width="2.4" height="2.4" rx="0.4" fill="currentColor" stroke="none" />
      <rect x="13.5" y="18.6" width="2.4" height="2.4" rx="0.4" fill="currentColor" stroke="none" />
      <rect x="18.6" y="18.6" width="2.4" height="2.4" rx="0.4" fill="currentColor" stroke="none" />
    </svg>
  );
}

export default function AquaShareQrButton({
  onClick,
  enabled = AQUA_SHARE_ENABLED,
}: AquaShareQrButtonProps) {
  const [discovered, setDiscovered] = useState(() => {
    try {
      return localStorage.getItem(QR_DISCOVERED_KEY) === '1';
    } catch {
      return false;
    }
  });

  if (!enabled) return null;

  return (
    <span className={`gh-share-qr-wrap${discovered ? '' : ' is-hint-pinned'}`}>
      <button
        type="button"
        className="gh-share-qr-btn"
        aria-label="Share your coding journey"
        aria-describedby="aqua-share-qr-tooltip"
        onClick={event => {
          event.preventDefault();
          event.stopPropagation();
          if (!discovered) {
            setDiscovered(true);
            try { localStorage.setItem(QR_DISCOVERED_KEY, '1'); } catch { /* ignore */ }
          }
          onClick?.();
        }}
      >
        <QrGlyph size={18} />
      </button>
      <span id="aqua-share-qr-tooltip" role="tooltip" className="gh-share-qr-tooltip">
        <span className="gh-share-qr-tooltip-icon" aria-hidden="true">
          <QrGlyph size={20} />
        </span>
        <span className="gh-share-qr-tooltip-copy">
          <strong>Share your coding journey</strong>
          <span>Create your Aqua progress card with a QR code.</span>
        </span>
      </span>
    </span>
  );
}
