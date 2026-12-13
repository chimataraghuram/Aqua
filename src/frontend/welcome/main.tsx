import { createRoot } from 'react-dom/client';
import { useEffect, useState } from 'react';
import '../popup/style.css';
import Particles from '../components/Particles';

const CELEBRATION_EMOJIS = ['👋', '🎉', '✨', '🚀'];

const CELEBRATION_ITEMS = Array.from({ length: 18 }, (_, i) => {
  const angle = -75 + (i / 17) * 150;
  const rad = (angle * Math.PI) / 180;
  const distance = 180 + (i % 4) * 75;
  return {
    id: i,
    emoji: CELEBRATION_EMOJIS[i % CELEBRATION_EMOJIS.length],
    dx: `${Math.round(Math.sin(rad) * distance)}px`,
    dyPeak: `${Math.round(-Math.cos(rad) * (70 + (i % 3) * 35))}px`,
    dyEnd: `${Math.round(140 + (i % 4) * 55)}px`,
    delay: `${(i % 5) * 0.06}s`,
    duration: `${1.9 + (i % 3) * 0.3}s`,
    size: `${20 + (i % 3) * 5}px`,
    rot: `${(i % 2 === 0 ? 1 : -1) * (15 + (i % 4) * 10)}deg`,
  };
});

function EmojiCelebration() {
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    const timer = window.setTimeout(() => setVisible(false), 2800);
    return () => window.clearTimeout(timer);
  }, []);

  if (!visible) return null;

  return (
    <div
      aria-hidden="true"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 9999,
        pointerEvents: 'none',
        overflow: 'hidden',
      }}
    >
      <style>{`
        @keyframes aqua-emoji-burst {
          0% {
            opacity: 0;
            transform: translate3d(0, 0, 0) scale(0.3) rotate(0deg);
          }
          22% {
            opacity: 1;
            transform: translate3d(calc(var(--dx) * 0.55), var(--dy-peak), 0) scale(1.15) rotate(var(--rot));
          }
          70% {
            opacity: 0.95;
          }
          100% {
            opacity: 0;
            transform: translate3d(var(--dx), var(--dy-end), 0) scale(0.8) rotate(calc(var(--rot) * 1.4));
          }
        }
      `}</style>
      {CELEBRATION_ITEMS.map((item) => (
        <span
          key={item.id}
          style={{
            position: 'absolute',
            top: '18%',
            left: '50%',
            fontSize: item.size,
            lineHeight: 1,
            opacity: 0,
            ['--dx' as string]: item.dx,
            ['--dy-peak' as string]: item.dyPeak,
            ['--dy-end' as string]: item.dyEnd,
            ['--rot' as string]: item.rot,
            animation: `aqua-emoji-burst ${item.duration} cubic-bezier(0.16, 1, 0.3, 1) ${item.delay} forwards`,
            willChange: 'transform, opacity',
          }}
        >
          {item.emoji}
        </span>
      ))}
    </div>
  );
}

const STEPS = [
  {
    badge: 'STEP 1',
    badgeBg: 'rgba(251, 191, 36, 0.16)',
    badgeColor: '#b45309',
    gradient: 'linear-gradient(135deg, #fbbf24, #d97706)',
    shadow: '0 6px 14px rgba(217, 119, 6, 0.24)',
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#ffffff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M12 17v5" />
        <path d="M9 10.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24V16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V7a1 1 0 0 1 1-1 2 2 0 0 0 0-4H8a2 2 0 0 0 0 4 1 1 0 0 1 1 1z" />
      </svg>
    ),
    title: 'Pin Aqua to Your Toolbar',
    desc: 'Click the 🧩 Extensions puzzle icon in the top-right of Chrome, then click the Pin icon next to Aqua so it stays visible.',
  },
  {
    badge: 'STEP 2',
    badgeBg: 'rgba(168, 85, 247, 0.14)',
    badgeColor: '#7e22ce',
    gradient: 'linear-gradient(135deg, #c084fc, #7c3aed)',
    shadow: '0 6px 14px rgba(124, 58, 237, 0.24)',
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#ffffff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
        <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
      </svg>
    ),
    title: 'Click Aqua — Connect GitHub',
    desc: 'Click the pinned Aqua icon in your toolbar and hit Connect GitHub (or use the button below) to link your repository.',
  },
  {
    badge: 'STEP 3',
    badgeBg: 'rgba(59, 130, 246, 0.14)',
    badgeColor: '#1d4ed8',
    gradient: 'linear-gradient(135deg, #60a5fa, #2563eb)',
    shadow: '0 6px 14px rgba(37, 99, 235, 0.24)',
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#ffffff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
        <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
      </svg>
    ),
    title: 'Solve & Submit — Auto-Sync!',
    desc: 'Submit accepted solutions on LeetCode, GeeksforGeeks, CodeChef, or HackerRank — Aqua pushes them to GitHub automatically.',
  },
  {
    badge: 'PRIVACY FIRST',
    badgeBg: 'rgba(20, 184, 166, 0.15)',
    badgeColor: '#0f766e',
    gradient: 'linear-gradient(135deg, #2dd4bf, #0284c7)',
    shadow: '0 6px 14px rgba(2, 132, 199, 0.24)',
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#ffffff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
        <path d="m9 12 2 2 4-4" />
      </svg>
    ),
    title: 'Privacy Zone Only',
    desc: 'Aqua only activates on coding platforms — zero tracking, zero logs stored, and your browsing stays 100% private.',
  },
];

function HelloSplash({ dark, onDone }: { dark: boolean; onDone: () => void }) {
  const [fading, setFading] = useState(false);

  useEffect(() => {
    const fadeTimer = window.setTimeout(() => setFading(true), 1550);
    const doneTimer = window.setTimeout(onDone, 1950);
    return () => {
      window.clearTimeout(fadeTimer);
      window.clearTimeout(doneTimer);
    };
  }, [onDone]);

  return (
    <div
      onClick={onDone}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ' || e.key === 'Escape') onDone();
      }}
      aria-label="Skip welcome intro"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 10000,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: '16px',
        cursor: 'pointer',
        background: dark
          ? 'radial-gradient(circle at 50% 42%, rgba(15, 23, 42, 0.96), #020617)'
          : 'radial-gradient(circle at 50% 42%, rgba(248, 250, 252, 0.97), #e0f2fe)',
        backdropFilter: 'blur(14px)',
        opacity: fading ? 0 : 1,
        transform: fading ? 'scale(0.985)' : 'scale(1)',
        transition: 'opacity 0.4s cubic-bezier(0.22, 1, 0.36, 1), transform 0.4s cubic-bezier(0.22, 1, 0.36, 1)',
      }}
    >
      <style>{`
        @keyframes aqua-hello-in {
          0% { opacity: 0; transform: translateY(14px) scale(0.94); filter: blur(6px); }
          100% { opacity: 1; transform: translateY(0) scale(1); filter: blur(0); }
        }
        @keyframes aqua-hello-sub {
          0% { opacity: 0; transform: translateY(8px); }
          100% { opacity: 0.72; transform: translateY(0); }
        }
      `}</style>
      <div
        style={{
          padding: '5px',
          borderRadius: '22px',
          background: 'linear-gradient(135deg, rgba(56,189,248,0.4), rgba(37,99,235,0.22))',
          boxShadow: '0 14px 36px rgba(2,132,199,0.26)',
          animation: 'aqua-hello-in 0.75s cubic-bezier(0.16, 1, 0.3, 1) forwards',
        }}
      >
        <img
          src="/icon128.png"
          alt="Aqua"
          width={116}
          height={74}
          style={{ borderRadius: '18px', objectFit: 'cover', display: 'block' }}
        />
      </div>
      <div
        style={{
          fontFamily: "'Brush Script MT', 'Segoe Script', 'Snell Roundhand', cursive",
          fontSize: '58px',
          fontWeight: 500,
          lineHeight: 1.05,
          letterSpacing: '-0.02em',
          background: dark
            ? 'linear-gradient(135deg, #f8fafc 0%, #38bdf8 100%)'
            : 'linear-gradient(135deg, #0f172a 0%, #0284c7 100%)',
          WebkitBackgroundClip: 'text',
          WebkitTextFillColor: 'transparent',
          opacity: 0,
          animation: 'aqua-hello-in 0.85s cubic-bezier(0.16, 1, 0.3, 1) 0.18s forwards',
        }}
      >
        hello
      </div>
      <div
        style={{
          fontSize: '12px',
          fontWeight: 600,
          letterSpacing: '0.04em',
          color: dark ? '#94a3b8' : '#475569',
          opacity: 0,
          animation: 'aqua-hello-sub 0.6s ease 0.45s forwards',
        }}
      >
        Welcome to Aqua
      </div>
    </div>
  );
}

function WelcomeApp() {
  const [dark, setDark] = useState(false);
  const [showSplash, setShowSplash] = useState(true);

  useEffect(() => {
    if ('scrollRestoration' in window.history) {
      window.history.scrollRestoration = 'manual';
    }
    window.scrollTo(0, 0);
  }, []);

  useEffect(() => {
    document.body.classList.toggle('dark', dark);
  }, [dark]);

  const openOptions = () => {
    if (typeof chrome !== 'undefined' && chrome?.runtime?.openOptionsPage) {
      chrome.runtime.openOptionsPage();
    } else {
      window.location.href = '/options.html';
    }
  };

  return (
    <>
      <Particles
        particleColors={['#0284c7', '#2563eb', '#38bdf8']}
        particleCount={95}
        particleSpread={10}
        speed={0.1}
        particleBaseSize={150}
        glow={0.6}
        twinkle={0.35}
        moveParticlesOnHover
        hoverEffect="parallax"
        sizeRandomness={1}
        shape="circle"
        cameraDistance={18}
        clickBurst
        intro
        lightMode={!dark}
      />

      {showSplash && <HelloSplash dark={dark} onDone={() => setShowSplash(false)} />}
      {!showSplash && <EmojiCelebration />}
      <div
        aria-hidden="true"
        style={{
          position: 'fixed',
          top: '14px',
          right: '24px',
          zIndex: 20,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'flex-end',
          gap: '4px',
          pointerEvents: 'none',
        }}
      >
        <svg width="48" height="48" viewBox="0 0 48 48" fill="none" style={{ filter: 'drop-shadow(0 4px 10px rgba(2,132,199,0.35))' }}>
          <path d="M12 40 C22 34, 30 24, 34 8" stroke="#0284c7" strokeWidth="3" strokeLinecap="round" strokeDasharray="4 4" />
          <path d="M26 14 L34 6 L40 16" stroke="#0284c7" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        <span
          style={{
            padding: '5px 12px',
            borderRadius: '9999px',
            background: dark ? 'rgba(15,23,42,0.88)' : 'rgba(255,255,255,0.92)',
            border: '1px solid rgba(14,165,233,0.45)',
            color: dark ? '#7dd3fc' : '#0369a1',
            fontSize: '11.5px',
            fontWeight: 700,
            boxShadow: '0 6px 16px rgba(2,132,199,0.16)',
          }}
        >
          1. Click 🧩 above → 2. Pin Aqua → 3. Click Aqua!
        </span>
      </div>

      <main className="options" style={{ maxWidth: '760px', padding: '28px 18px 42px' }}>
        <section className="card" style={{ position: 'relative', textAlign: 'center', padding: '32px 26px 26px' }}>
          <div style={{ position: 'absolute', top: '20px', right: '20px' }}>
            <div className="theme-segmented" role="group" aria-label="Theme">
              <button
                type="button"
                className={`theme-seg-btn${!dark ? ' active' : ''}`}
                onClick={() => setDark(false)}
              >
                ☀️ Light
              </button>
              <button
                type="button"
                className={`theme-seg-btn${dark ? ' active' : ''}`}
                onClick={() => setDark(true)}
              >
                🌙 Dark
              </button>
            </div>
          </div>
          <div style={{ display: 'inline-flex', padding: '4px', borderRadius: '20px', background: 'linear-gradient(135deg, rgba(56,189,248,0.35), rgba(37,99,235,0.18))', boxShadow: '0 10px 26px rgba(2,132,199,0.22)', marginBottom: '14px' }}>
            <img
              src="/icon128.png"
              alt="Aqua"
              width={108}
              height={68}
              style={{ borderRadius: '16px', objectFit: 'cover', display: 'block' }}
            />
          </div>

          <h1 style={{ margin: '0 0 6px', fontSize: '26px', fontWeight: 800, letterSpacing: '-0.02em' }}>
            Welcome to Aqua! 🎉
          </h1>
          <p style={{ margin: '0 auto 4px', fontSize: '13.5px', fontWeight: 700 }}>
            ⚡ Solve More. Code More. Manage Less ⚡
          </p>
          <p className="subtitle" style={{ margin: '0 auto 20px', maxWidth: '520px', fontSize: '13px', lineHeight: 1.5 }}>
            You&apos;re 30 seconds away from automatic GitHub syncing.
          </p>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: '12px', marginBottom: '18px', textAlign: 'left' }}>
            {STEPS.map((s) => (
              <div
                key={s.badge}
                style={{
                  padding: '14px 15px',
                  borderRadius: '14px',
                  border: '1px solid rgba(148,163,184,0.25)',
                  background: dark ? 'rgba(15,23,42,0.55)' : 'rgba(255,255,255,0.75)',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '9px', marginBottom: '9px' }}>
                  <div
                    style={{
                      width: '32px',
                      height: '32px',
                      borderRadius: '9px',
                      background: s.gradient,
                      boxShadow: s.shadow,
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                    }}
                  >
                    {s.icon}
                  </div>
                  <span
                    style={{
                      padding: '3px 9px',
                      borderRadius: '9999px',
                      fontSize: '10.5px',
                      fontWeight: 800,
                      letterSpacing: '0.04em',
                      background: s.badgeBg,
                      color: s.badgeColor,
                    }}
                  >
                    {s.badge}
                  </span>
                </div>
                <div style={{ fontSize: '13.5px', fontWeight: 700, marginBottom: '4px' }}>{s.title}</div>
                <div className="subtitle" style={{ fontSize: '11.5px', lineHeight: 1.45, margin: 0 }}>{s.desc}</div>
              </div>
            ))}
          </div>

          <div
            style={{
              padding: '10px 14px',
              borderRadius: '12px',
              background: dark ? 'rgba(30,41,59,0.65)' : 'rgba(248,250,252,0.85)',
              border: '1px solid rgba(148,163,184,0.22)',
              marginBottom: '10px',
              fontSize: '12px',
            }}
          >
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <rect x="4" y="11" width="16" height="10" rx="2" />
                <path d="M8 11V7a4 4 0 0 1 8 0v4" />
                <circle cx="12" cy="16" r="1.2" fill="currentColor" stroke="none" />
              </svg>
              <strong>Aqua is a 100% secure extension</strong>
            </span>
            <span className="subtitle" style={{ margin: '0 8px' }}>•</span>
            <span className="subtitle">👨‍💻 Built by an 🇮🇳 Indian student developer — A student never wants your data</span>
          </div>

          <div
            style={{
              padding: '9px 14px',
              borderRadius: '12px',
              background: dark ? 'rgba(30,41,59,0.45)' : 'rgba(241,245,249,0.8)',
              border: '1px solid rgba(148,163,184,0.2)',
              marginBottom: '14px',
              fontSize: '11.5px',
            }}
            className="subtitle"
          >
            🚨 Notifications are enabled automatically for sync &amp; device-code alerts
          </div>

          <div style={{ fontSize: '11px', fontWeight: 800, letterSpacing: '0.05em', color: '#ef4444' }}>
            COOKED BY RAGHU ❤️
          </div>
        </section>
      </main>
    </>
  );
}

createRoot(document.getElementById('root')!).render(<WelcomeApp />);
