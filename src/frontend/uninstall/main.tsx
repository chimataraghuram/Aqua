import { createRoot } from 'react-dom/client';
import { useEffect, useState } from 'react';
import '../popup/style.css';
import Particles from '../components/Particles';

const PROMISES = [
  {
    title: 'No Aqua Backend',
    desc: 'Aqua stores your sign-in token locally and sends accepted solutions directly to your chosen GitHub repository.',
    gradient: 'linear-gradient(135deg, #fbbf24, #d97706)',
    shadow: '0 8px 18px rgba(217, 119, 6, 0.28)',
    icon: (
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#ffffff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
        <rect x="4" y="11" width="16" height="10" rx="2.5" />
        <path d="M8 11V7a4 4 0 0 1 8 0v4" />
        <circle cx="12" cy="16" r="1.2" fill="#ffffff" stroke="none" />
      </svg>
    ),
  },
  {
    title: 'Free and Source Available',
    desc: 'Free to use, with source available to inspect.',
    gradient: 'linear-gradient(135deg, #c084fc, #7c3aed)',
    shadow: '0 8px 18px rgba(124, 58, 237, 0.28)',
    icon: (
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#ffffff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M22 10v6M2 10l10-5 10 5-10 5z" />
        <path d="M6 12v5c3 3 9 3 12 0v-5" />
      </svg>
    ),
  },
  {
    title: 'No Browsing Tracking',
    desc: 'Aqua reads submission code on supported practice pages after you link a repository.',
    gradient: 'linear-gradient(135deg, #38bdf8, #2563eb)',
    shadow: '0 8px 18px rgba(37, 99, 235, 0.28)',
    icon: (
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#ffffff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
        <path d="m9 12 2 2 4-4" />
      </svg>
    ),
  },
];

const REASONS = [
  { id: 'bug', label: '🐛 Found a bug' },
  { id: 'features', label: '✨ Missing features' },
  { id: 'perf', label: '⚡ Performance issues' },
  { id: 'ux', label: '⚙️ Hard to use' },
  { id: 'trying', label: '❓ Just trying it out' },
];

function UninstallApp() {
  const [dark, setDark] = useState(false);
  const [activeCard, setActiveCard] = useState<number>(0);
  const [selectedReason, setSelectedReason] = useState<string | null>(null);

  useEffect(() => {
    if ('scrollRestoration' in window.history) {
      window.history.scrollRestoration = 'manual';
    }
    window.scrollTo(0, 0);
  }, []);

  useEffect(() => {
    document.body.classList.toggle('dark', dark);
  }, [dark]);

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

      <main className="options" style={{ maxWidth: '760px', padding: '28px 18px 42px' }}>
        <section className="card" style={{ position: 'relative', textAlign: 'center', padding: '32px 26px' }}>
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
          <div style={{ display: 'inline-flex', padding: '8px 16px', borderRadius: '18px', background: dark ? 'rgba(15,23,42,0.7)' : 'rgba(255,255,255,0.85)', boxShadow: '0 10px 26px rgba(2,132,199,0.18)', border: '1px solid rgba(56,189,248,0.28)', marginBottom: '14px' }}>
            <img
              src={`${import.meta.env.BASE_URL}images/brand/aqua-logo.png`}
              alt="Aqua"
              width={136}
              height={52}
              style={{ objectFit: 'contain', display: 'block' }}
            />
          </div>

          <h1 style={{ margin: '0 0 8px', fontSize: '26px', fontWeight: 800, letterSpacing: '-0.02em' }}>
            See You Around
          </h1>
          <p className="subtitle" style={{ margin: '0 auto 22px', maxWidth: '520px', fontSize: '13.5px', lineHeight: 1.55 }}>
            Thank you for trying <strong>Aqua</strong>. Your coding journey matters to us — hope to see you back soon! 😊
          </p>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(185px, 1fr))', gap: '10px', marginBottom: '16px', textAlign: 'left' }}>
            {PROMISES.map((item, idx) => {
              const selected = activeCard === idx;
              return (
                <div
                  key={item.title}
                  role="button"
                  tabIndex={0}
                  onClick={() => setActiveCard(idx)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setActiveCard(idx);
                    }
                  }}
                  style={{
                    padding: '12px 12px',
                    borderRadius: '12px',
                    border: selected ? '1.5px solid rgba(14,165,233,0.65)' : '1px solid rgba(148,163,184,0.25)',
                    background: selected
                      ? dark ? 'rgba(14,165,233,0.14)' : 'rgba(224,242,254,0.65)'
                      : dark ? 'rgba(15,23,42,0.55)' : 'rgba(255,255,255,0.68)',
                    boxShadow: selected ? '0 8px 20px rgba(14,165,233,0.14)' : 'none',
                    transform: selected ? 'translateY(-2px)' : 'none',
                    transition: 'all 0.2s ease',
                    cursor: 'pointer',
                    textAlign: 'center',
                    color: 'inherit',
                  }}
                >
                  <div
                    style={{
                      width: '38px',
                      height: '38px',
                      margin: '0 auto 8px',
                      borderRadius: '10px',
                      background: item.gradient,
                      boxShadow: item.shadow,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    {item.icon}
                  </div>
                  <div style={{ fontSize: '12.5px', fontWeight: 700, marginBottom: '4px' }}>{item.title}</div>
                  <div className="subtitle" style={{ fontSize: '11px', lineHeight: 1.4, margin: 0 }}>{item.desc}</div>
                </div>
              );
            })}
          </div>

          <div
            style={{
              padding: '12px 14px',
              borderRadius: '14px',
              background: dark ? 'rgba(15,23,42,0.55)' : 'rgba(255,255,255,0.72)',
              border: '1px solid rgba(148,163,184,0.22)',
              marginBottom: '14px',
              textAlign: 'left',
            }}
          >
            <div style={{ fontSize: '12px', fontWeight: 700, marginBottom: '8px' }}>
              Mind sharing why you uninstalled? <span className="subtitle" style={{ fontWeight: 500 }}>(Optional)</span>
            </div>
            <div style={{ display: 'flex', flexWrap: 'nowrap', gap: '6px', overflowX: 'auto', paddingBottom: '2px' }}>
              {REASONS.map((r) => {
                const isSelected = selectedReason === r.id;
                return (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => setSelectedReason(isSelected ? null : r.id)}
                    style={{
                      padding: '5px 10px',
                      borderRadius: '9999px',
                      fontSize: '11px',
                      fontWeight: 600,
                      whiteSpace: 'nowrap',
                      flexShrink: 0,
                      cursor: 'pointer',
                      border: isSelected ? '1.5px solid #0ea5e9' : '1px solid rgba(148,163,184,0.32)',
                      background: isSelected
                        ? dark ? 'rgba(14,165,233,0.22)' : 'rgba(224,242,254,0.85)'
                        : dark ? 'rgba(30,41,59,0.75)' : '#ffffff',
                      color: 'inherit',
                      transition: 'all 0.15s ease',
                    }}
                  >
                    {r.label}
                  </button>
                );
              })}
            </div>
            {selectedReason && (
              <div className="subtitle" style={{ marginTop: '8px', fontSize: '11.5px' }}>
                Thank you for your feedback! 💙
              </div>
            )}
          </div>

          <div
            style={{
              padding: '14px 16px',
              borderRadius: '14px',
              background: dark ? 'rgba(30,41,59,0.65)' : 'rgba(248,250,252,0.85)',
              border: '1px solid rgba(148,163,184,0.22)',
              marginBottom: '20px',
            }}
          >
            <p style={{ margin: '0 0 6px', fontSize: '12.5px', fontWeight: 700 }}>
              👨‍💻 Built by an <svg width="14" height="10" viewBox="0 0 18 12" aria-label="Indian" role="img" style={{ display: 'inline-block', verticalAlign: 'middle', borderRadius: '1.5px', margin: '0 2px' }}><rect width="18" height="4" fill="#FF9933" /><rect y="4" width="18" height="4" fill="#FFFFFF" /><rect y="8" width="18" height="4" fill="#138808" /><circle cx="9" cy="6" r="1.4" fill="none" stroke="#000080" strokeWidth="0.6" /></svg> Indian student developer — A student never wants your data
            </p>
            <p className="subtitle" style={{ margin: 0, fontSize: '12px', lineHeight: 1.5 }}>
              ⭐ We know we&apos;re still new in development and may not be perfect yet — we&apos;re learning every day and truly hope Aqua was useful to you.
            </p>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '10px', marginBottom: '20px' }}>
            <a
              href="https://github.com/chimataraghuram/Aqua/blob/main/docs/installation.md"
              target="_blank"
              rel="noreferrer"
              className="cta-sync-btn"
              style={{
                width: 'auto',
                padding: '11px 24px',
                borderRadius: '9999px',
                textDecoration: 'none',
                gap: '8px',
                background: 'linear-gradient(135deg, #0ea5e9, #2563eb)',
                color: '#ffffff',
                fontWeight: 700,
                fontSize: '13px',
                boxShadow: '0 8px 20px rgba(37, 99, 235, 0.35)',
              }}
            >

              <img src={`${import.meta.env.BASE_URL}images/ui/chrome-web-store.png`} alt="Chrome Web Store" width="18" height="18" style={{ objectFit: 'contain' }} />
              <span>Reinstall Aqua from Chrome Web Store</span>
              <span aria-hidden="true">→</span>
            </a>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px', justifyContent: 'center' }}>
              <a
                href="https://github.com/chimataraghuram/Aqua/blob/main/docs/installation.md"
                target="_blank"
                rel="noreferrer"
                className="dev-footer-pill"
                style={{ height: '36px', padding: '0 14px', gap: '6px', fontSize: '12px' }}
              >
                <img src={`${import.meta.env.BASE_URL}images/ui/chrome-web-store.png`} alt="" width="15" height="15" style={{ objectFit: 'contain' }} />
                <span>Star Aqua on Chrome Web Store</span>
              </a>
              <a
                href="https://github.com/chimataraghuram/Aqua"
                target="_blank"
                rel="noreferrer"
                className="dev-footer-pill"
                style={{ height: '36px', padding: '0 14px', gap: '6px', fontSize: '12px' }}
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                  <path d="M12 0C5.37 0 0 5.37 0 12c0 5.31 3.435 9.795 8.205 11.385.6.105.825-.255.825-.57 0-.285-.015-1.23-.015-2.235-3.015.555-3.795-.735-4.035-1.41-.135-.345-.72-1.41-1.23-1.695-.42-.225-1.02-.78-.015-.795.945-.015 1.62.87 1.845 1.23 1.08 1.815 2.805 1.305 3.495.99.105-.78.42-1.305.765-1.605-2.67-.3-5.46-1.335-5.46-5.925 0-1.305.465-2.385 1.23-3.225-.12-.3-.54-1.53.12-3.18 0 0 1.005-.315 3.3 1.23.96-.27 1.98-.405 3-.405s2.04.135 3 .405c2.295-1.56 3.3-1.23 3.3-1.23.66 1.65.24 2.88.12 3.18.765.84 1.23 1.905 1.23 3.225 0 4.605-2.805 5.625-5.475 5.925.435.375.81 1.095.81 2.22 0 1.605-.015 2.895-.015 3.3 0 .315.225.69.825.57A12.02 12.02 0 0 0 24 12c0-6.63-5.37-12-12-12z" />
                </svg>
                <span>Star on GitHub</span>
              </a>
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '10px', marginBottom: '14px' }}>
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                padding: '6px 14px',
                borderRadius: '9999px',
                background: 'rgba(239, 68, 68, 0.08)',
                border: '1px solid rgba(239, 68, 68, 0.25)',
                color: '#dc2626',
                fontSize: '11.5px',
                fontWeight: 600,
              }}
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#dc2626" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ flexShrink: 0 }}>
                <circle cx="12" cy="12" r="10" />
                <line x1="12" y1="8" x2="12" y2="12" />
                <line x1="12" y1="16" x2="12.01" y2="16" />
              </svg>
              <span>Uninstalling automatically clears Aqua data from this browser. Files already synced to GitHub stay there.</span>
            </span>
            <a
              href="https://github.com/chimataraghuram/Aqua/blob/main/PRIVACY.md"
              target="_blank"
              rel="noreferrer"
              className="dev-footer-pill"
              style={{
                height: '32px',
                padding: '0 14px',
                gap: '6px',
                fontSize: '12px',
                fontWeight: 600,
                border: '1px solid rgba(14, 165, 233, 0.28)',
                background: 'rgba(14, 165, 233, 0.08)',
              }}
            >
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                <path d="m9 12 2 2 4-4" />
              </svg>
              <span>Privacy Policy</span>
            </a>
          </div>
          <hr style={{ margin: '0 0 16px' }} />

          <div style={{ fontSize: '11px', fontWeight: 700, letterSpacing: '0.06em', textTransform: 'uppercase', color: '#64748b', marginBottom: '8px' }}>
            Connect with the Developer
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'center', gap: '10px' }}>
            <a className="dev-footer-pill" href="mailto:chimataraghuram02a@gmail.com" style={{ height: '34px', padding: '0 14px', gap: '7px', fontSize: '12px', fontWeight: 600 }}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <rect x="2" y="4" width="20" height="16" rx="2" />
                <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
              </svg>
              <span>chimataraghuram02a@gmail.com</span>
            </a>
            <a className="dev-footer-pill" href="https://github.com/chimataraghuram" target="_blank" rel="noreferrer" style={{ height: '34px', padding: '0 14px', gap: '7px', fontSize: '12px', fontWeight: 600 }}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
                <path d="M12 0C5.37 0 0 5.37 0 12c0 5.31 3.435 9.795 8.205 11.385.6.105.825-.255.825-.57 0-.285-.015-1.23-.015-2.235-3.015.555-3.795-.735-4.035-1.41-.135-.345-.72-1.41-1.23-1.695-.42-.225-1.02-.78-.015-.795.945-.015 1.62.87 1.845 1.23 1.08 1.815 2.805 1.305 3.495.99.105-.78.42-1.305.765-1.605-2.67-.3-5.46-1.335-5.46-5.925 0-1.305.465-2.385 1.23-3.225-.12-.3-.54-1.53.12-3.18 0 0 1.005-.315 3.3 1.23.96-.27 1.98-.405 3-.405s2.04.135 3 .405c2.295-1.56 3.3-1.23 3.3-1.23.66 1.65.24 2.88.12 3.18.765.84 1.23 1.905 1.23 3.225 0 4.605-2.805 5.625-5.475 5.925.435.375.81 1.095.81 2.22 0 1.605-.015 2.895-.015 3.3 0 .315.225.69.825.57A12.02 12.02 0 0 0 24 12c0-6.63-5.37-12-12-12z" />
              </svg>
              <span>GitHub</span>
            </a>
            <a className="dev-footer-pill" href="https://www.linkedin.com/in/chimataraghuram" target="_blank" rel="noreferrer" style={{ height: '34px', padding: '0 14px', gap: '7px', fontSize: '12px', fontWeight: 600 }}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
                <path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.88 8.56a1.68 1.68 0 0 0 1.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 0 0-1.69 1.69c0 .93.76 1.68 1.69 1.68m1.39 9.94v-8.37H5.5v8.37h2.77z" />
              </svg>
              <span>LinkedIn</span>
            </a>
          </div>
        </section>
      </main>
    </>
  );
}

createRoot(document.getElementById('root')!).render(<UninstallApp />);
