import { createRoot } from 'react-dom/client';
import { useEffect, useState } from 'react';
import '../popup/style.css';
import './style.css';
import AquaBackground from '../components/AquaBackground';
import WinterEffects from '../components/winter/WinterEffects';
import {
  readSeasonalThemesLocal,
  subscribeSeasonalThemesPreference,
} from '../components/winter/seasonal/preference';
import { aquaChromeWebStoreUrl } from '../../shared/utils';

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

function readInitialDark(): boolean {
  const attr = document.documentElement.dataset.aquaUninstallTheme;
  if (attr === 'dark') return true;
  if (attr === 'light') return false;
  try {
    const saved = window.localStorage.getItem('aqua_uninstall_theme');
    if (saved === 'dark') return true;
    if (saved === 'light') return false;
  } catch {
    // Ignore storage access errors in restricted contexts.
  }
  if (typeof window.matchMedia === 'function') {
    if (window.matchMedia('(prefers-color-scheme: light)').matches) return false;
    if (window.matchMedia('(prefers-color-scheme: dark)').matches) return true;
  }
  return true;
}

function UninstallApp() {
  const [dark, setDark] = useState<boolean>(readInitialDark);
  const [seasonalThemes, setSeasonalThemes] = useState<boolean>(() => readSeasonalThemesLocal());
  const [activeCard, setActiveCard] = useState<number>(0);
  const [selectedReason, setSelectedReason] = useState<string | null>(null);

  useEffect(() => {
    if ('scrollRestoration' in window.history) {
      window.history.scrollRestoration = 'manual';
    }
    window.scrollTo(0, 0);
  }, []);

  useEffect(() => subscribeSeasonalThemesPreference(setSeasonalThemes), []);

  useEffect(() => {
    document.documentElement.dataset.aquaUninstallTheme = dark ? 'dark' : 'light';
    document.body.classList.toggle('dark', dark);
  }, [dark]);

  const chooseTheme = (nextDark: boolean) => {
    setDark(nextDark);
    try {
      window.localStorage.setItem('aqua_uninstall_theme', nextDark ? 'dark' : 'light');
    } catch {
      // Ignore storage access errors.
    }
  };

  return (
    <>
      <AquaBackground dark={dark} />

      <main className="options uninstall-main">
        <section className="card uninstall-card">
          <div className="uninstall-theme-toggle">
            <div className="theme-segmented" role="group" aria-label="Theme">
              <button
                type="button"
                className={`theme-seg-btn${!dark ? ' active' : ''}`}
                onClick={() => chooseTheme(false)}
              >
                ☀️ Light
              </button>
              <button
                type="button"
                className={`theme-seg-btn${dark ? ' active' : ''}`}
                onClick={() => chooseTheme(true)}
              >
                🌙 Dark
              </button>
            </div>
          </div>

          <div className="uninstall-logo-plate">
            <img
              src={`${import.meta.env.BASE_URL}images/brand/aqua-logo.png`}
              alt="Aqua"
              width={140}
              height={54}
            />
          </div>

          <h1 className="uninstall-title">See You Around</h1>
          <p className="subtitle uninstall-intro">
            Thank you for trying <strong>Aqua</strong>. Your coding journey matters to us — hope to see you back soon! 😊
          </p>

          <div className="uninstall-promises">
            {PROMISES.map((item, idx) => {
              const selected = activeCard === idx;
              return (
                <div
                  key={item.title}
                  className="goodbye-choice uninstall-promise"
                  role="button"
                  aria-pressed={selected}
                  tabIndex={0}
                  onClick={() => setActiveCard(idx)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setActiveCard(idx);
                    }
                  }}
                >
                  <div
                    className="uninstall-promise-icon"
                    style={{ background: item.gradient, boxShadow: item.shadow }}
                  >
                    {item.icon}
                  </div>
                  <div className="uninstall-promise-title">{item.title}</div>
                  <div className="subtitle uninstall-promise-desc">{item.desc}</div>
                </div>
              );
            })}
          </div>

          <div className="uninstall-panel">
            <div className="uninstall-panel-title">
              Mind sharing why you uninstalled? <span className="subtitle uninstall-muted">(Optional)</span>
            </div>
            <div className="uninstall-reasons-row">
              {REASONS.map((r) => {
                const isSelected = selectedReason === r.id;
                return (
                  <button
                    key={r.id}
                    type="button"
                    className="goodbye-choice uninstall-reason"
                    aria-pressed={isSelected}
                    onClick={() => setSelectedReason(isSelected ? null : r.id)}
                  >
                    {r.label}
                  </button>
                );
              })}
            </div>
            {selectedReason && (
              <div className="subtitle uninstall-feedback motion-reveal" role="status">
                Thank you for your feedback! 💙
              </div>
            )}
          </div>

          <div className="uninstall-panel uninstall-built-by">
            <p className="uninstall-built-by-title">
              👨‍💻 Built by an <svg width="14" height="10" viewBox="0 0 18 12" aria-label="Indian" role="img" style={{ display: 'inline-block', verticalAlign: 'middle', borderRadius: '1.5px', margin: '0 2px' }}><rect width="18" height="4" fill="#FF9933" /><rect y="4" width="18" height="4" fill="#FFFFFF" /><rect y="8" width="18" height="4" fill="#138808" /><circle cx="9" cy="6" r="1.4" fill="none" stroke="#000080" strokeWidth="0.6" /></svg> Indian student developer — A student never wants your data
            </p>
            <p className="subtitle uninstall-built-by-desc">
              Your feedback helps Aqua grow and improve.
            </p>
          </div>

          <div className="uninstall-actions">
            <a
              href={aquaChromeWebStoreUrl}
              target="_blank"
              rel="noreferrer"
              className="cta-sync-btn uninstall-store-btn"
            >
              <span>Get Aqua on the Chrome Web Store</span>
              <span aria-hidden="true">→</span>
            </a>

            <div className="uninstall-link-row">
              <a
                href="https://github.com/chimataraghuram/Aqua"
                target="_blank"
                rel="noreferrer"
                className="dev-footer-pill uninstall-link-pill"
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                  <path d="M12 0C5.37 0 0 5.37 0 12c0 5.31 3.435 9.795 8.205 11.385.6.105.825-.255.825-.57 0-.285-.015-1.23-.015-2.235-3.015.555-3.795-.735-4.035-1.41-.135-.345-.72-1.41-1.23-1.695-.42-.225-1.02-.78-.015-.795.945-.015 1.62.87 1.845 1.23 1.08 1.815 2.805 1.305 3.495.99.105-.78.42-1.305.765-1.605-2.67-.3-5.46-1.335-5.46-5.925 0-1.305.465-2.385 1.23-3.225-.12-.3-.54-1.53.12-3.18 0 0 1.005-.315 3.3 1.23.96-.27 1.98-.405 3-.405s2.04.135 3 .405c2.295-1.56 3.3-1.23 3.3-1.23.66 1.65.24 2.88.12 3.18.765.84 1.23 1.905 1.23 3.225 0 4.605-2.805 5.625-5.475 5.925.435.375.81 1.095.81 2.22 0 1.605-.015 2.895-.015 3.3 0 .315.225.69.825.57A12.02 12.02 0 0 0 24 12c0-6.63-5.37-12-12-12z" />
                </svg>
                <span>Star on GitHub</span>
              </a>
            </div>
          </div>

          <div className="uninstall-policy-row">
            <span className="uninstall-clear-note">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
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
              className="dev-footer-pill uninstall-link-pill uninstall-privacy-link"
            >
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                <path d="m9 12 2 2 4-4" />
              </svg>
              <span>Privacy Policy</span>
            </a>
          </div>
          <hr className="uninstall-divider" />

          <div className="subtitle uninstall-connect-label">
            Connect with the Developer
          </div>
          <div className="uninstall-socials">
            <a className="dev-footer-pill uninstall-link-pill uninstall-icon-pill" href="mailto:techboy02a@gmail.com" aria-label="Email TechBoy" title="Email TechBoy">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <rect x="2" y="4" width="20" height="16" rx="2" />
                <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
              </svg>
            </a>
            <a className="dev-footer-pill uninstall-link-pill" href="https://github.com/chimataraghuram" target="_blank" rel="noreferrer">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
                <path d="M12 0C5.37 0 0 5.37 0 12c0 5.31 3.435 9.795 8.205 11.385.6.105.825-.255.825-.57 0-.285-.015-1.23-.015-2.235-3.015.555-3.795-.735-4.035-1.41-.135-.345-.72-1.41-1.23-1.695-.42-.225-1.02-.78-.015-.795.945-.015 1.62.87 1.845 1.23 1.08 1.815 2.805 1.305 3.495.99.105-.78.42-1.305.765-1.605-2.67-.3-5.46-1.335-5.46-5.925 0-1.305.465-2.385 1.23-3.225-.12-.3-.54-1.53.12-3.18 0 0 1.005-.315 3.3 1.23.96-.27 1.98-.405 3-.405s2.04.135 3 .405c2.295-1.56 3.3-1.23 3.3-1.23.66 1.65.24 2.88.12 3.18.765.84 1.23 1.905 1.23 3.225 0 4.605-2.805 5.625-5.475 5.925.435.375.81 1.095.81 2.22 0 1.605-.015 2.895-.015 3.3 0 .315.225.69.825.57A12.02 12.02 0 0 0 24 12c0-6.63-5.37-12-12-12z" />
              </svg>
              <span>GitHub</span>
            </a>
            <a className="dev-footer-pill uninstall-link-pill" href="https://www.linkedin.com/in/chimataraghuram" target="_blank" rel="noreferrer">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
                <path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.88 8.56a1.68 1.68 0 0 0 1.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 0 0-1.69 1.69c0 .93.76 1.68 1.69 1.68m1.39 9.94v-8.37H5.5v8.37h2.77z" />
              </svg>
              <span>LinkedIn</span>
            </a>
          </div>
          <p className="uninstall-cooked">COOKED BY RAGHU ❤️</p>
        </section>
      </main>

      <WinterEffects variant="page" enabled={seasonalThemes} />
    </>
  );
}

createRoot(document.getElementById('root')!).render(<UninstallApp />);
