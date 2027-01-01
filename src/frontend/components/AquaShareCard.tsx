import { useCallback, useEffect, useMemo, useRef, useState, type ReactElement } from 'react';
import qrcode from 'qrcode-generator';
import { renderAquaSocialImage } from './aqua-share-export';
import {
  buildLinkedInCaption,
  buildLinkedInShareUrl,
  buildWhatsAppShareUrl,
  formatNextGoal,
} from '../../shared/share-messages';
import { buildAquaShareUrl } from '../../shared/share-snapshot';

export interface AquaShareCardProps {
  open: boolean;
  onClose: () => void;
  login: string;
  displayName?: string;
  avatarUrl?: string;
  solved: number;
  currentStreak: number;
  longestStreak: number;
  milestone?: number;
  firstIntro?: boolean;
}

const INTRO_VERSION = 'aqua-share-intro-v4';

function useAnimatedCount(target: number, active: boolean, duration = 620) {
  const [value, setValue] = useState(target);

  useEffect(() => {
    if (!active || target <= 0) {
      setValue(target);
      return;
    }
    let frame = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const progress = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      setValue(Math.round(target * eased));
      if (progress < 1) frame = requestAnimationFrame(tick);
    };
    setValue(0);
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [target, active, duration]);

  return value;
}

function QrCode({ value }: { value: string }) {
  const qr = useMemo(() => {
    const code = qrcode(0, 'H');
    code.addData(value);
    code.make();
    return code;
  }, [value]);
  const count = qr.getModuleCount();
  const cells: ReactElement[] = [];
  for (let row = 0; row < count; row++) {
    for (let col = 0; col < count; col++) {
      if (qr.isDark(row, col)) {
        cells.push(<rect key={`${row}-${col}`} x={col} y={row} width="1.02" height="1.02" rx="0.18" />);
      }
    }
  }
  return (
    <div className="aqua-share-qr-inner">
      <svg className="aqua-share-qr" viewBox={`0 0 ${count} ${count}`} role="img" aria-label="QR code linking to this Aqua profile">
        {cells}
      </svg>
      <span className="aqua-share-qr-emblem" aria-hidden="true">
        <img src="assets/icons/icon128.png" alt="" />
      </span>
    </div>
  );
}

function LaurelSvg({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 36 86" fill="none" aria-hidden="true">
      <path d="M26 80C10 64 8 34 22 10" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" opacity="0.6" />
      <g fill="currentColor">
        <ellipse cx="14" cy="68" rx="6" ry="2.6" transform="rotate(-48 14 68)" />
        <ellipse cx="22" cy="65" rx="5.5" ry="2.3" transform="rotate(28 22 65)" opacity="0.85" />
        <ellipse cx="10" cy="54" rx="6.2" ry="2.6" transform="rotate(-38 10 54)" />
        <ellipse cx="18" cy="51" rx="5.5" ry="2.3" transform="rotate(34 18 51)" opacity="0.85" />
        <ellipse cx="9" cy="40" rx="6.2" ry="2.6" transform="rotate(-24 9 40)" />
        <ellipse cx="17" cy="38" rx="5.5" ry="2.3" transform="rotate(42 17 38)" opacity="0.85" />
        <ellipse cx="12" cy="26" rx="5.8" ry="2.4" transform="rotate(-10 12 26)" />
        <ellipse cx="20" cy="25" rx="5" ry="2.2" transform="rotate(52 20 25)" opacity="0.85" />
        <ellipse cx="18" cy="14" rx="5.2" ry="2.2" transform="rotate(14 18 14)" />
      </g>
    </svg>
  );
}

function MiniLaurelSvg({ flip = false }: { flip?: boolean }) {
  return (
    <svg
      className={`aqua-share-mini-laurel${flip ? ' is-flipped' : ''}`}
      viewBox="0 0 22 36"
      fill="currentColor"
      aria-hidden="true"
    >
      <ellipse cx="10" cy="29" rx="4.6" ry="2" transform="rotate(-32 10 29)" />
      <ellipse cx="7" cy="21" rx="4.8" ry="2" transform="rotate(-18 7 21)" />
      <ellipse cx="8" cy="13" rx="4.6" ry="2" transform="rotate(6 8 13)" />
      <ellipse cx="12" cy="6" rx="4.2" ry="1.9" transform="rotate(26 12 6)" />
    </svg>
  );
}

function FlameSvg({ active }: { active: boolean }) {
  return (
    <svg className={`aqua-share-flame-svg${active ? ' is-active' : ' is-idle'}`} viewBox="0 0 36 42" aria-hidden="true">
      <defs>
        <linearGradient id="aquaFlameOuter" x1="18" y1="2" x2="18" y2="40" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={active ? '#fde047' : '#cbd5e1'} />
          <stop offset="45%" stopColor={active ? '#fb923c' : '#94a3b8'} />
          <stop offset="100%" stopColor={active ? '#dc2626' : '#475569'} />
        </linearGradient>
        <linearGradient id="aquaFlameInner" x1="18" y1="15" x2="18" y2="38" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={active ? '#fef9c3' : '#e2e8f0'} />
          <stop offset="65%" stopColor={active ? '#facc15' : '#94a3b8'} />
          <stop offset="100%" stopColor={active ? '#f97316' : '#64748b'} />
        </linearGradient>
      </defs>
      <path
        d="M18.6 2.5c.6 5.4-1.8 8.9-4.5 11.4-.4-2.1-1.3-3.9-2.8-5.3C7.2 13 4.5 18.4 4.5 24.4 4.5 32.6 10.6 39 18 39s13.5-6.4 13.5-14.6c0-7.2-4.7-14.2-12.9-21.9Z"
        fill="url(#aquaFlameOuter)"
      />
      <path
        d="M18.2 16.2c2.2 3.4 5.3 6.7 5.3 11.2 0 4.1-2.5 7.4-5.5 7.4s-5.5-3.3-5.5-7.4c0-3.2 1.8-5.9 3.6-8.4.4 1.3 1.2 2.2 2.1 2.7.5-1.9.3-3.8 0-5.5Z"
        fill="url(#aquaFlameInner)"
      />
    </svg>
  );
}

function TrophySvg({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M6 3h12v2h3v3a5 5 0 0 1-5 5h-.4A6 6 0 0 1 13 16.9V19h4v2H7v-2h4v-2.1A6 6 0 0 1 8.4 13H8a5 5 0 0 1-5-5V5h3V3Zm0 4H5v1a3 3 0 0 0 3 3V7H6Zm12 0h-2v4a3 3 0 0 0 3-3V7h-1Z" />
    </svg>
  );
}

function FlipIconSvg() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="m17 2 4 4-4 4" />
      <path d="M3 11V9a3 3 0 0 1 3-3h15" />
      <path d="m7 22-4-4 4-4" />
      <path d="M21 13v2a3 3 0 0 1-3 3H3" />
    </svg>
  );
}

function CodeCheckSvg({ size = 20 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <polyline points="7 8 3 12 7 16" />
      <polyline points="17 8 21 12 17 16" />
      <path d="m9.5 12.5 1.8 1.8 3.7-4.1" />
    </svg>
  );
}

function GitHubMark({ size = 14 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M12 2C6.48 2 2 6.58 2 12.23c0 4.52 2.87 8.35 6.84 9.7.5.1.68-.22.68-.49 0-.24-.01-.88-.01-1.73-2.78.62-3.37-1.36-3.37-1.36-.45-1.18-1.11-1.49-1.11-1.49-.91-.64.07-.63.07-.63 1 .07 1.53 1.05 1.53 1.05.9 1.56 2.35 1.11 2.92.85.09-.66.35-1.11.63-1.37-2.22-.26-4.56-1.13-4.56-5.04 0-1.11.39-2.02 1.03-2.73-.1-.26-.45-1.3.1-2.71 0 0 .84-.28 2.75 1.04a9.4 9.4 0 0 1 5 0c1.91-1.32 2.75-1.04 2.75-1.04.55 1.41.2 2.45.1 2.71.64.71 1.03 1.62 1.03 2.73 0 3.92-2.34 4.78-4.57 5.03.36.32.68.94.68 1.9 0 1.37-.01 2.47-.01 2.81 0 .27.18.6.69.49A10.22 10.22 0 0 0 22 12.23C22 6.58 17.52 2 12 2Z" />
    </svg>
  );
}

function BottomWavesSvg() {
  return (
    <svg className="aqua-share-bottom-waves" viewBox="0 0 380 86" preserveAspectRatio="none" aria-hidden="true">
      <path d="M0 54c48-22 96-22 146 0s98 22 148-4 62-12 86-6v42H0Z" fill="rgba(14, 165, 233, 0.14)" />
      <path d="M0 64c56-18 112-18 168 4s112 16 212-14v32H0Z" fill="rgba(34, 211, 238, 0.18)" />
      <path d="M0 72c64-14 128-14 192 4s128 10 188-8v18H0Z" fill="rgba(56, 189, 248, 0.22)" />
    </svg>
  );
}

function AquaBrandWordmark() {
  return <img className="aqua-share-logo" src="images/brand/aqua-logo.png" alt="Aqua" />;
}

export default function AquaShareCard({
  open,
  onClose,
  login,
  displayName,
  avatarUrl,
  solved,
  currentStreak,
  longestStreak,
  milestone,
  firstIntro = false,
}: AquaShareCardProps) {
  const [flipped, setFlipped] = useState(false);
  const [phase, setPhase] = useState<'idle' | 'emerge' | 'reveal' | 'milestone' | 'qr'>('idle');
  const [introRunning, setIntroRunning] = useState(false);
  const [copied, setCopied] = useState(false);
  const [saved, setSaved] = useState(false);
  const [shareNotice, setShareNotice] = useState('');
  const [linkedinFallback, setLinkedinFallback] = useState('');
  const [flameFlare, setFlameFlare] = useState(false);
  const [countKey, setCountKey] = useState(0);
  const [showPrivacy, setShowPrivacy] = useState(false);
  const [includeIdentity, setIncludeIdentity] = useState(true);
  const [includeStats, setIncludeStats] = useState(true);
  const [tilt, setTilt] = useState({ x: 0, y: 0 });
  const touchX = useRef<number | null>(null);
  const introTimers = useRef<number[]>([]);
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);

  const shareUrl = useMemo(() => buildAquaShareUrl({ login, solved, currentStreak, longestStreak, milestone }), [login, solved, currentStreak, longestStreak, milestone]);
  const profileUrl = `https://github.com/${encodeURIComponent(login)}`;
  const reducedMotion = typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const shouldCount = open && !reducedMotion && countKey >= 0;
  const displaySolved = useAnimatedCount(solved, shouldCount && countKey > 0, 560);
  const displayStreak = useAnimatedCount(currentStreak, shouldCount && countKey > 0, 520);
  const displayLongest = useAnimatedCount(longestStreak, shouldCount && countKey > 0, 560);
  const resolvedName = displayName && displayName.toLowerCase() !== login.toLowerCase() ? displayName : login;
  const snapshotDate = useMemo(
    () => new Date().toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' }),
    [],
  );

  const clearTimers = useCallback(() => {
    introTimers.current.forEach(timer => window.clearTimeout(timer));
    introTimers.current = [];
  }, []);

  const finishIntro = useCallback(() => {
    clearTimers();
    setIntroRunning(false);
    setPhase('idle');
    try { localStorage.setItem(INTRO_VERSION, '1'); } catch { /* ignore */ }
  }, [clearTimers]);

  useEffect(() => {
    if (!open) return;
    const prevHtmlOverflow = document.documentElement.style.overflow;
    const prevBodyOverflow = document.body.style.overflow;
    document.documentElement.style.overflow = 'hidden';
    document.body.style.overflow = 'hidden';
    return () => {
      document.documentElement.style.overflow = prevHtmlOverflow;
      document.body.style.overflow = prevBodyOverflow;
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    setFlipped(false);
    setCopied(false);
    setSaved(false);
    setShowPrivacy(false);
    setTilt({ x: 0, y: 0 });
    clearTimers();

    if (firstIntro && !reducedMotion) {
      setIntroRunning(true);
      setPhase('emerge');
      setCountKey(0);
      introTimers.current = [
        window.setTimeout(() => setPhase('reveal'), 150),
        window.setTimeout(() => { setFlipped(true); setPhase('qr'); }, 700),
        window.setTimeout(() => { setFlipped(false); }, 1850),
        window.setTimeout(() => {
          setCountKey(k => k + 1);
          finishIntro();
        }, 2200),
      ];
    } else {
      setIntroRunning(false);
      setPhase(reducedMotion ? 'idle' : 'reveal');
      if (!reducedMotion) {
        introTimers.current = [window.setTimeout(() => setPhase('idle'), 700)];
      }
    }

    const focusTimer = window.setTimeout(() => closeButtonRef.current?.focus(), 60);
    return () => {
      window.clearTimeout(focusTimer);
      clearTimers();
    };
  }, [open, firstIntro, reducedMotion, clearTimers, finishIntro]);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        finishIntro();
        onClose();
      } else if (event.key === 'ArrowRight') {
        finishIntro();
        setFlipped(true);
      } else if (event.key === 'ArrowLeft') {
        finishIntro();
        setFlipped(false);
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, onClose, finishIntro]);

  if (!open) return null;

  const toggleFlip = (next?: boolean) => {
    finishIntro();
    setFlipped(prev => (typeof next === 'boolean' ? next : !prev));
  };

  const shareSnapshot = { login, solved, currentStreak, longestStreak, milestone, shareUrl };
  const triggerDownload = (exported: { filename: string; dataUrl: string }) => {
    const link = document.createElement('a');
    link.download = exported.filename;
    link.href = exported.dataUrl;
    link.click();
  };

  const getSocialImage = () => renderAquaSocialImage({
    login,
    avatarUrl: includeIdentity ? avatarUrl : undefined,
    solved,
    currentStreak,
    longestStreak,
    qrUrl: shareUrl,
    snapshotDate,
  });

  const handleLinkedInShare = async () => {
    finishIntro();
    const caption = buildLinkedInCaption(shareSnapshot);
    let exported: Awaited<ReturnType<typeof getSocialImage>> | null = null;
    try {
      exported = await getSocialImage();
      triggerDownload(exported);
    } catch {
      exported = null;
    }

    const targetUrl = buildLinkedInShareUrl(caption);
    try {
      await navigator.clipboard.writeText(caption);
      setShareNotice(exported
        ? 'Your image is ready and caption copied. Attach the image to your LinkedIn post.'
        : 'Caption copied! Paste it into your LinkedIn post.');
      window.setTimeout(() => setShareNotice(''), 4200);
      window.open(targetUrl, '_blank', 'noopener,noreferrer');
    } catch {
      setLinkedinFallback(caption);
    }
  };

  const handleWhatsAppShare = async () => {
    finishIntro();
    let exported: Awaited<ReturnType<typeof getSocialImage>> | null = null;
    try {
      exported = await getSocialImage();
      triggerDownload(exported);
      setShareNotice('Your image is ready. Attach it to your WhatsApp message.');
      window.setTimeout(() => setShareNotice(''), 4200);
    } catch {
      exported = null;
    }
    window.open(buildWhatsAppShareUrl(shareSnapshot), '_blank', 'noopener,noreferrer');
  };

  const copyLink = async () => {
    finishIntro();
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch { /* ignore */ }
  };

  const nativeShare = async () => {
    finishIntro();
    if (typeof navigator.share !== 'function') {
      await copyLink();
      return;
    }
    try {
      await navigator.share({
        title: 'My Aqua coding journey',
        text: includeIdentity ? `${resolvedName}'s Aqua coding progress` : 'Check out my Aqua coding progress',
        url: shareUrl,
      });
    } catch { /* user cancelled */ }
  };

  const saveImage = async () => {
    finishIntro();
    try {
      const exported = await renderAquaSocialImage({
        login,
        avatarUrl: includeIdentity ? avatarUrl : undefined,
        solved,
        currentStreak,
        longestStreak,
        qrUrl: shareUrl,
        snapshotDate,
      });
      const link = document.createElement('a');
      link.download = exported.filename;
      link.href = exported.dataUrl;
      link.click();
      setSaved(true);
      setShareNotice('Social image saved (1080×1080 PNG).');
      window.setTimeout(() => { setSaved(false); setShareNotice(''); }, 2200);
    } catch {
      setShareNotice('Could not generate the social image.');
      window.setTimeout(() => setShareNotice(''), 2600);
    }
  };

  const cardStyle = reducedMotion || introRunning ? undefined : { transform: `rotateX(${tilt.x}deg) rotateY(${tilt.y}deg)` };

  return (
    <div
      className={`aqua-share-backdrop${introRunning ? ' is-intro' : ''}`}
      role="dialog"
      aria-modal="true"
      aria-label="Share your Aqua coding journey"
      onClick={() => { finishIntro(); onClose(); }}
    >
      <div className="aqua-share-ripple" aria-hidden="true" />
      <div className={`aqua-share-shell phase-${phase}`} onClick={event => event.stopPropagation()}>
        <div
          className="aqua-share-card-stage"
          onMouseMove={event => {
            if (reducedMotion || introRunning) return;
            const rect = event.currentTarget.getBoundingClientRect();
            setTilt({
              x: ((event.clientY - rect.top) / rect.height - 0.5) * -6,
              y: ((event.clientX - rect.left) / rect.width - 0.5) * 6,
            });
          }}
          onMouseLeave={() => setTilt({ x: 0, y: 0 })}
          onTouchStart={event => { touchX.current = event.touches[0]?.clientX ?? null; }}
          onTouchEnd={event => {
            if (touchX.current === null) return;
            const delta = (event.changedTouches[0]?.clientX ?? 0) - touchX.current;
            touchX.current = null;
            if (Math.abs(delta) > 42) toggleFlip();
          }}
        >
          <div className="aqua-share-tilt" style={cardStyle}>
            <div className={`aqua-share-card${flipped ? ' is-flipped' : ''}`}>
              {/* FRONT SIDE */}
              <section className="aqua-share-face aqua-share-front" aria-hidden={flipped} inert={flipped}>
                <div className="aqua-share-edge-sweep" aria-hidden="true" />
                <div className="aqua-share-top-bar">
                  <AquaBrandWordmark />
                  <button
                    ref={closeButtonRef}
                    type="button"
                    className="aqua-share-icon-btn aqua-share-close-btn"
                    onClick={event => { event.stopPropagation(); finishIntro(); onClose(); }}
                    onPointerDown={event => event.stopPropagation()}
                    aria-label="Close Aqua Share"
                    title="Close Aqua Share"
                  >
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <line x1="18" y1="6" x2="6" y2="18" />
                      <line x1="6" y1="6" x2="18" y2="18" />
                    </svg>
                  </button>
                </div>

                <div className="aqua-share-profile-stage">
                  <LaurelSvg className="aqua-share-laurel is-left" />
                  <div className="aqua-share-avatar-ring">
                    {currentStreak > 0 && (
                      <span className="aqua-share-crown" aria-hidden="true">👑</span>
                    )}
                    {includeIdentity && avatarUrl ? (
                      <img src={avatarUrl} alt={resolvedName} className="aqua-share-avatar" />
                    ) : (
                      <span className="aqua-share-avatar-fallback" aria-hidden="true">
                        {(includeIdentity ? resolvedName : 'AQ').slice(0, 2).toUpperCase()}
                      </span>
                    )}
                    <span className="aqua-share-gh-badge" aria-hidden="true">
                      <GitHubMark size={13} />
                    </span>
                  </div>
                  <LaurelSvg className="aqua-share-laurel is-right" />
                </div>

                {includeIdentity ? (
                  <div className="aqua-share-identity">
                    <GitHubMark size={15} />
                    <span>@{login}</span>
                    <a
                      className="aqua-share-ext-btn"
                      href={profileUrl}
                      target="_blank"
                      rel="noreferrer"
                      title="View GitHub profile"
                      aria-label="View GitHub profile"
                      onClick={event => event.stopPropagation()}
                    >
                      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <path d="M7 17 17 7" />
                        <path d="M8 7h9v9" />
                      </svg>
                    </a>
                  </div>
                ) : (
                  <div className="aqua-share-identity">
                    <GitHubMark size={15} />
                    <span>Aqua Developer</span>
                  </div>
                )}

                <button
                  type="button"
                  className={`aqua-share-streak-pill${currentStreak > 0 ? ' is-active' : ' is-zero'}${flameFlare ? ' is-flaring' : ''}`}
                  onClick={() => {
                    finishIntro();
                    setFlameFlare(false);
                    window.requestAnimationFrame(() => setFlameFlare(true));
                    window.setTimeout(() => setFlameFlare(false), 540);
                  }}
                  title="Tap the flame!"
                >
                  <FlameSvg active={currentStreak > 0} />
                  <strong>{currentStreak > 0 ? `${displayStreak}-Day Streak` : '0-Day Streak'}</strong>
                  {currentStreak > 0 && <span className="aqua-share-sparkles" aria-hidden="true">✦</span>}
                </button>

                <p className="aqua-share-streak-note">
                  {currentStreak > 0
                    ? 'Building consistency, one problem at a time.'
                    : 'Every great streak starts with one problem.'}
                </p>

                <div className="aqua-share-stats">
                  <div className="aqua-share-stat is-cyan">
                    <span className="aqua-share-stat-value">
                      <span className="aqua-share-code-glyph" aria-hidden="true"><CodeCheckSvg size={20} /></span>
                      <b>{includeStats ? displaySolved.toLocaleString() : '—'}</b>
                    </span>
                    <span className="aqua-share-stat-label">Problems Solved</span>
                  </div>
                  <div className="aqua-share-stat is-gold">
                    <span className="aqua-share-stat-value">
                      <TrophySvg className="aqua-share-stat-trophy" />
                      <b>{includeStats ? `${displayLongest} days` : '—'}</b>
                    </span>
                    <span className="aqua-share-stat-label">Best Streak</span>
                  </div>
                </div>

                <div className={`aqua-share-milestone${includeStats && milestone ? (phase === 'milestone' ? ' is-shimmer' : '') : ' is-next-goal'}`}>
                  {includeStats && milestone ? (
                    <>
                      <MiniLaurelSvg />
                      <TrophySvg className="aqua-share-ms-trophy" />
                      <span>{`${milestone.toLocaleString()} Problems Milestone`}</span>
                      <MiniLaurelSvg flip />
                    </>
                  ) : (
                    <>
                      <svg className="aqua-share-target-icon" width="18" height="18" viewBox="0 0 24 24" fill="none" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <circle cx="11" cy="13" r="8.5" stroke="#c4b5fd" strokeWidth="1.9" />
                        <circle cx="11" cy="13" r="5.3" stroke="#a78bfa" strokeWidth="1.9" />
                        <circle cx="11" cy="13" r="2.2" stroke="#ede9fe" strokeWidth="1.8" />
                        <path d="M21 3 11 13" stroke="#facc15" strokeWidth="2.2" />
                        <path d="M21 3v4.5L16.5 3H21Z" fill="#fde047" />
                        <circle cx="11" cy="13" r="1.2" fill="#fde047" />
                      </svg>
                      <span className="aqua-share-next-goal-text">
                        <span className="aqua-share-next-goal-label">Next goal:</span>{' '}
                        <span className="aqua-share-next-goal-value">{formatNextGoal(solved, currentStreak)}</span>
                      </span>
                    </>
                  )}
                </div>

                <p className="aqua-share-message">
                  My effort. My progress. My journey.
                </p>

                <span className="aqua-share-date">
                  <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <rect x="3" y="4" width="18" height="18" rx="2" />
                    <line x1="16" y1="2" x2="16" y2="6" />
                    <line x1="8" y1="2" x2="8" y2="6" />
                    <line x1="3" y1="10" x2="21" y2="10" />
                  </svg>
                  <span>{snapshotDate}</span>
                </span>
                <BottomWavesSvg />
              </section>

              {/* BACK SIDE */}
              <section className="aqua-share-face aqua-share-back" aria-hidden={!flipped} inert={!flipped}>
                <div className="aqua-share-top-bar">
                  <AquaBrandWordmark />
                  <button
                    type="button"
                    className="aqua-share-icon-btn aqua-share-close-btn"
                    onClick={event => { event.stopPropagation(); finishIntro(); onClose(); }}
                    onPointerDown={event => event.stopPropagation()}
                    aria-label="Close Aqua Share"
                    title="Close Aqua Share"
                  >
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <line x1="18" y1="6" x2="6" y2="18" />
                      <line x1="6" y1="6" x2="18" y2="18" />
                    </svg>
                  </button>
                </div>

                <div className="aqua-share-back-head">
                  <span className="aqua-share-burst" aria-hidden="true">彡</span>
                  <h2>Let&apos;s Code Together!</h2>
                  <span className="aqua-share-burst is-right" aria-hidden="true">彡</span>
                </div>
                <p className="aqua-share-back-sub">Great journeys are better together.</p>

                <div className="aqua-share-qr-stage">
                  <div className={`aqua-share-qr-card${phase === 'qr' ? ' is-glow' : ''}`}>
                    <QrCode value={shareUrl} />
                  </div>
                  <div className="aqua-share-qr-ripple" aria-hidden="true" />
                </div>

                <p className="aqua-share-qr-caption">Scan to discover my journey</p>

                {includeIdentity && (
                  <p className="aqua-share-qr-identity">
                    <GitHubMark size={13} />
                    <span>@{login}</span>
                  </p>
                )}

                <div className="aqua-share-feature-strip">
                  <div className="aqua-share-feature-item">
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
                    </svg>
                    <span>Sync Solutions</span>
                  </div>
                  <span className="aqua-share-feature-sep" aria-hidden="true" />
                  <div className="aqua-share-feature-item">
                    <GitHubMark size={15} />
                    <span>Save to GitHub</span>
                  </div>
                  <span className="aqua-share-feature-sep" aria-hidden="true" />
                  <div className="aqua-share-feature-item">
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <polygon points="12 2 2 7 12 12 22 7 12 2" />
                      <polyline points="2 17 12 22 22 17" />
                      <polyline points="2 12 12 17 22 12" />
                    </svg>
                    <span>Track Progress</span>
                  </div>
                </div>

                <div className="aqua-share-wave-rule" aria-hidden="true">
                  <span />
                  <svg viewBox="0 0 36 14" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
                    <path d="M2 5c5-4 11-4 16 0s11 4 16 0" />
                    <path d="M2 10c5-4 11-4 16 0s11 4 16 0" opacity="0.65" />
                  </svg>
                  <span />
                </div>

                <strong className="aqua-share-tagline">Solve More. Code More. Manage Less.</strong>
                <div className="aqua-share-trust-row">
                  <span>
                    <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" /><path d="m9 12 2 2 4-4" /></svg>
                    Free
                  </span>
                  <span>
                    <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10" /><line x1="4.93" y1="4.93" x2="19.07" y2="19.07" /></svg>
                    Ad-free
                  </span>
                  <span>
                    <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94" /><path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19" /><path d="M14.12 14.12a3 3 0 1 1-4.24-4.24" /><line x1="1" y1="1" x2="23" y2="23" /></svg>
                    Tracker-free
                  </span>
                </div>
                <BottomWavesSvg />
              </section>
            </div>
          </div>
          <div className="aqua-share-floor-ripple" aria-hidden="true" />
        </div>

        {/* Bottom side switcher */}
        <div className="aqua-share-side-nav">
          <div className="aqua-share-dots" aria-hidden="true">
            <span className={!flipped ? 'is-active' : ''} />
            <span className={flipped ? 'is-active' : ''} />
          </div>
          <button
            type="button"
            className="aqua-share-side-toggle"
            onClick={() => toggleFlip()}
            aria-label={flipped ? 'Flip to front side' : 'Flip to back side'}
          >
            <FlipIconSvg />
            <span>{flipped ? 'Back Side' : 'Front Side'}</span>
          </button>
        </div>

        {/* Actions */}
        <div className="aqua-share-actions">
          <button
            type="button"
            className="aqua-share-save-pill"
            onClick={saveImage}
            aria-label={saved ? 'Image saved' : 'Save image'}
            title={saved ? 'Image saved' : 'Save image'}
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
              <polyline points="7 10 12 15 17 10" />
              <line x1="12" y1="15" x2="12" y2="3" />
            </svg>
            <span>{saved ? 'Saved!' : 'Save Image'}</span>
          </button>
          <button
            type="button"
            className="aqua-share-social-pill is-linkedin"
            aria-label="Share with LinkedIn"
            title="Share with LinkedIn"
            onClick={() => { void handleLinkedInShare(); }}
          >
            <span>Share with</span>
            <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <path d="M6.94 8.5H3.56V19.5H6.94V8.5ZM5.25 3.5C4.14 3.5 3.25 4.39 3.25 5.5C3.25 6.61 4.14 7.5 5.25 7.5C6.36 7.5 7.25 6.61 7.25 5.5C7.25 4.39 6.36 3.5 5.25 3.5ZM20.44 12.92C20.44 9.75 18.75 8.27 16.5 8.27C14.68 8.27 13.86 9.27 13.41 9.97V8.5H10.04C10.08 9.48 10.04 19.5 10.04 19.5H13.41V13.36C13.41 13.02 13.44 12.69 13.54 12.45C13.81 11.78 14.42 11.09 15.46 11.09C16.81 11.09 17.35 12.12 17.35 13.63V19.5H20.72L20.44 12.92Z" />
            </svg>
          </button>
          <button
            type="button"
            className="aqua-share-social-pill is-whatsapp"
            aria-label="Share with WhatsApp"
            title="Share with WhatsApp"
            onClick={() => { void handleWhatsAppShare(); }}
          >
            <span>Share with</span>
            <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <path d="M12 2C6.48 2 2 6.48 2 12c0 1.85.5 3.58 1.38 5.07L2 22l5.09-1.34A9.93 9.93 0 0 0 12 22c5.52 0 10-4.48 10-10S17.52 2 12 2Zm0 18.2c-1.63 0-3.15-.48-4.43-1.3l-.32-.2-3.02.79.81-2.94-.21-.31A8.17 8.17 0 0 1 3.8 12c0-4.52 3.68-8.2 8.2-8.2 4.52 0 8.2 3.68 8.2 8.2 0 4.52-3.68 8.2-8.2 8.2Zm4.5-6.14c-.25-.12-1.46-.72-1.69-.8-.23-.08-.39-.12-.55.12-.16.25-.64.8-.78.97-.14.16-.29.19-.54.06-.25-.12-1.05-.39-2-1.23-.74-.66-1.24-1.47-1.38-1.72-.14-.25-.02-.38.11-.5.11-.11.25-.29.37-.43.12-.14.16-.25.25-.41.08-.16.04-.31-.02-.43-.06-.12-.55-1.33-.76-1.82-.2-.48-.4-.41-.55-.42h-.47c-.16 0-.43.06-.65.31-.23.25-.86.84-.86 2.05 0 1.21.88 2.38 1 2.54.12.16 1.73 2.64 4.19 3.7.59.25 1.04.4 1.4.51.59.19 1.12.16 1.54.1.47-.07 1.46-.6 1.66-1.18.21-.58.21-1.07.15-1.18-.06-.1-.23-.16-.48-.29Z" />
            </svg>
          </button>
          <span className="aqua-share-actions-sep" aria-hidden="true" />
          <button type="button" className="aqua-share-copy-pill" onClick={copyLink}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
              <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
            </svg>
            <span>{copied ? 'Copied!' : 'Copy Link'}</span>
          </button>
        </div>

        {shareNotice && (
          <p className="aqua-share-notice" role="status" aria-live="polite">
            {shareNotice}
          </p>
        )}

        {linkedinFallback && (
          <div className="aqua-share-fallback" role="dialog" aria-label="Copy LinkedIn caption">
            <textarea readOnly value={linkedinFallback} rows={5} onFocus={event => event.currentTarget.select()} />
            <div className="aqua-share-fallback-actions">
              <button
                type="button"
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(linkedinFallback);
                    setShareNotice('Caption copied! Paste it into your LinkedIn post.');
                    setLinkedinFallback('');
                    window.setTimeout(() => setShareNotice(''), 3400);
                  } catch { /* user can copy manually */ }
                }}
              >
                Copy Caption
              </button>
              <a href={buildLinkedInShareUrl(linkedinFallback)} target="_blank" rel="noreferrer">Open LinkedIn</a>
              <button type="button" onClick={() => setLinkedinFallback('')}>Close</button>
            </div>
          </div>
        )}

        {showPrivacy && (
          <div className="aqua-share-privacy-panel">
            <label>
              <input type="checkbox" checked={includeIdentity} onChange={e => setIncludeIdentity(e.target.checked)} />
              <span>Show GitHub name, avatar &amp; handle</span>
            </label>
            <label>
              <input type="checkbox" checked={includeStats} onChange={e => setIncludeStats(e.target.checked)} />
              <span>Show problem &amp; streak stats</span>
            </label>
            <small>No tokens, emails, private repos, or source code are ever shared.</small>
          </div>
        )}
      </div>
    </div>
  );
}
