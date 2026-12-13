import { createRoot } from 'react-dom/client';
import { useEffect, useState } from 'react';
import '../popup/style.css';
import Particles from '../components/Particles';

const PROMISES = [
  {
    icon: '🔒',
    title: 'Zero Data Stored',
    desc: 'We never stored your data. Your GitHub token, code, and history stayed 100% in your browser.',
  },
  {
    icon: '🎓',
    title: 'Always Free & Open',
    desc: 'Built to stay free and open-source for students and developers everywhere.',
  },
  {
    icon: '🛡️',
    title: 'Privacy Zone Only',
    desc: 'Never tracks you or your browsing. Aqua only activates on coding platforms.',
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

          <h1 style={{ margin: '0 0 8px', fontSize: '26px', fontWeight: 800, letterSpacing: '-0.02em' }}>
            We&apos;re Missing You Already 🥺
          </h1>
          <p className="subtitle" style={{ margin: '0 auto 22px', maxWidth: '520px', fontSize: '13.5px', lineHeight: 1.55 }}>
            Thank you for trying <strong>Aqua</strong>. Your coding journey matters to us — hope to see you back soon! 😊
          </p>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(195px, 1fr))', gap: '12px', marginBottom: '22px', textAlign: 'left' }}>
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
                    padding: '15px',
                    borderRadius: '14px',
                    border: selected ? '1.5px solid rgba(14,165,233,0.65)' : '1px solid rgba(148,163,184,0.25)',
                    background: selected
                      ? dark ? 'rgba(14,165,233,0.14)' : 'rgba(224,242,254,0.65)'
                      : dark ? 'rgba(15,23,42,0.55)' : 'rgba(255,255,255,0.68)',
                    boxShadow: selected ? '0 8px 20px rgba(14,165,233,0.14)' : 'none',
                    transform: selected ? 'translateY(-2px)' : 'none',
                    transition: 'all 0.2s ease',
                    cursor: 'pointer',
                    textAlign: 'left',
                    color: 'inherit',
                  }}
                >
                  <div style={{ fontSize: '18px', marginBottom: '6px' }}>{item.icon}</div>
                  <div style={{ fontSize: '13px', fontWeight: 700, marginBottom: '4px' }}>{item.title}</div>
                  <div className="subtitle" style={{ fontSize: '11.5px', lineHeight: 1.45, margin: 0 }}>{item.desc}</div>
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
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
              {REASONS.map((r) => {
                const isSelected = selectedReason === r.id;
                return (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => setSelectedReason(isSelected ? null : r.id)}
                    style={{
                      padding: '6px 12px',
                      borderRadius: '9999px',
                      fontSize: '11.5px',
                      fontWeight: 600,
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
              👨‍💻 Built by an 🇮🇳 Indian student developer — A student never wants your data
            </p>
            <p className="subtitle" style={{ margin: 0, fontSize: '12px', lineHeight: 1.5 }}>
              We know we&apos;re still new in development and may not be perfect yet — we&apos;re learning every day and truly hope Aqua was useful to you.
            </p>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '10px', marginBottom: '20px' }}>
            <a
              href="https://chromewebstore.google.com/"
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
              <img src="/images/ui/chrome-web-store.png" alt="Chrome Web Store" width={18} height={18} style={{ objectFit: 'contain' }} />
              <span>Reinstall Aqua on Chrome Web Store</span>
              <span aria-hidden="true">→</span>
            </a>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px', justifyContent: 'center' }}>
              <a
                href="https://chromewebstore.google.com/"
                target="_blank"
                rel="noreferrer"
                className="dev-footer-pill"
                style={{ height: '36px', padding: '0 14px', gap: '6px', fontSize: '12px' }}
              >
                <img src="/images/ui/chrome-web-store.png" alt="" width={15} height={15} style={{ objectFit: 'contain' }} />
                <span>Star on Chrome Web Store</span>
              </a>
              <a
                href="https://github.com/chimataraghuram/Aqua"
                target="_blank"
                rel="noreferrer"
                className="dev-footer-pill"
                style={{ height: '36px', padding: '0 14px', fontSize: '12px' }}
              >
                <span>⭐ Star on GitHub</span>
              </a>
            </div>
          </div>

          <hr style={{ margin: '0 0 16px' }} />

          <div style={{ fontSize: '11px', fontWeight: 700, letterSpacing: '0.06em', textTransform: 'uppercase', color: '#64748b', marginBottom: '8px' }}>
            Connect with the Developer
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'center', gap: '12px' }}>
            <a className="dev-footer-email" href="mailto:chimataraghuram02a@gmail.com">
              ✉️ chimataraghuram02a@gmail.com
            </a>
            <a className="dev-footer-pill" href="https://github.com/chimataraghuram" target="_blank" rel="noreferrer" style={{ height: '30px', padding: '0 12px', fontSize: '11.5px' }}>
              GitHub
            </a>
            <a className="dev-footer-pill" href="https://www.linkedin.com/in/chimataraghuram" target="_blank" rel="noreferrer" style={{ height: '30px', padding: '0 12px', fontSize: '11.5px', color: '#0a66c2' }}>
              LinkedIn
            </a>
          </div>
        </section>
      </main>
    </>
  );
}

createRoot(document.getElementById('root')!).render(<UninstallApp />);
