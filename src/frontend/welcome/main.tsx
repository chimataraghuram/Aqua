import { createRoot } from 'react-dom/client';
import { useEffect, useState } from 'react';
import '../popup/style.css';
import Particles from '../components/Particles';

const CELEBRATION_EMOJIS = ['👋', '🎉', '✨', '🚀'];

const CELEBRATION_ITEMS = Array.from({ length: 24 }, (_, i) => ({
  id: i,
  emoji: CELEBRATION_EMOJIS[i % CELEBRATION_EMOJIS.length],
  left: `${4 + ((i * 39) % 92)}%`,
  delay: `${(i % 6) * 0.14}s`,
  duration: `${2.3 + (i % 4) * 0.35}s`,
  size: `${20 + (i % 3) * 6}px`,
  drift: `${(i % 2 === 0 ? 1 : -1) * (18 + (i % 5) * 10)}px`,
}));

function EmojiCelebration() {
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    const timer = window.setTimeout(() => setVisible(false), 3600);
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
        @keyframes aqua-emoji-fall {
          0% {
            opacity: 0;
            transform: translate3d(0, -10vh, 0) scale(0.6) rotate(0deg);
          }
          15% {
            opacity: 1;
            transform: translate3d(calc(var(--drift) * 0.25), 12vh, 0) scale(1.1) rotate(12deg);
          }
          80% {
            opacity: 0.95;
          }
          100% {
            opacity: 0;
            transform: translate3d(var(--drift), 95vh, 0) scale(0.85) rotate(-18deg);
          }
        }
      `}</style>
      {CELEBRATION_ITEMS.map((item) => (
        <span
          key={item.id}
          style={{
            position: 'absolute',
            top: 0,
            left: item.left,
            fontSize: item.size,
            lineHeight: 1,
            opacity: 0,
            ['--drift' as string]: item.drift,
            animation: `aqua-emoji-fall ${item.duration} cubic-bezier(0.22, 1, 0.36, 1) ${item.delay} forwards`,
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
    num: '1',
    icon: '📌',
    title: 'Pin Aqua to Your Toolbar',
    desc: 'Click the 🧩 Extensions puzzle icon in the top-right of Chrome, then click the Pin icon next to Aqua so it stays visible.',
  },
  {
    num: '2',
    icon: '🔗',
    title: 'Click Aqua → Connect GitHub',
    desc: 'Click the pinned Aqua icon in your toolbar and hit Connect GitHub (or use the button below) to link your repository.',
  },
  {
    num: '3',
    icon: '⚡',
    title: 'Solve & Submit — Auto-Sync!',
    desc: 'Submit accepted solutions on LeetCode, GeeksforGeeks, CodeChef, or HackerRank — Aqua pushes them to GitHub automatically.',
  },
  {
    num: '4',
    icon: '🛡️',
    title: 'Privacy Zone Only',
    desc: 'Aqua only activates on coding platforms — zero tracking, zero logs stored, and your browsing stays 100% private.',
  },
];

function WelcomeApp() {
  const [dark, setDark] = useState(false);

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

      <EmojiCelebration />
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
        <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: '12px' }}>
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

        <section className="card" style={{ textAlign: 'center', padding: '32px 26px' }}>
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
          <p className="subtitle" style={{ margin: '0 auto 22px', maxWidth: '520px', fontSize: '13.5px', lineHeight: 1.55 }}>
            ⚡ <strong>Solve More. Code More. Manage Less</strong> ⚡ — You&apos;re 30 seconds away from automatic GitHub syncing.
          </p>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(195px, 1fr))', gap: '12px', marginBottom: '22px', textAlign: 'left' }}>
            {STEPS.map((s) => (
              <div
                key={s.num}
                style={{
                  padding: '15px',
                  borderRadius: '14px',
                  border: '1px solid rgba(148,163,184,0.25)',
                  background: dark ? 'rgba(15,23,42,0.55)' : 'rgba(255,255,255,0.72)',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
                  <span style={{ width: '24px', height: '24px', borderRadius: '9999px', background: '#0284c7', color: '#fff', fontSize: '12px', fontWeight: 800, display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}>
                    {s.num}
                  </span>
                  <span style={{ fontSize: '18px' }} aria-hidden="true">{s.icon}</span>
                </div>
                <div style={{ fontSize: '13px', fontWeight: 700, marginBottom: '4px' }}>{s.title}</div>
                <div className="subtitle" style={{ fontSize: '11.5px', lineHeight: 1.45, margin: 0 }}>{s.desc}</div>
              </div>
            ))}
          </div>

          <div
            style={{
              padding: '13px 16px',
              borderRadius: '14px',
              background: dark ? 'rgba(30,41,59,0.65)' : 'rgba(248,250,252,0.85)',
              border: '1px solid rgba(148,163,184,0.22)',
              marginBottom: '14px',
              display: 'flex',
              flexDirection: 'column',
              gap: '5px',
            }}
          >
            <p style={{ margin: 0, fontSize: '12.5px', fontWeight: 700 }}>
              🛡️ Aqua is a 100% secure extension
            </p>
            <p className="subtitle" style={{ margin: 0, fontSize: '12px' }}>
              👨‍💻 Built by an 🇮🇳 Indian student developer — A student never wants your data
            </p>
          </div>

          <p className="subtitle" style={{ margin: '0 auto', fontSize: '11.5px' }}>
            🔔 Notifications are enabled automatically for sync &amp; device-code alerts
          </p>
        </section>
      </main>
    </>
  );
}

createRoot(document.getElementById('root')!).render(<WelcomeApp />);
