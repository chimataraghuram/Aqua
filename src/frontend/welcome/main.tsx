import { createRoot } from 'react-dom/client';
import { useEffect, useState } from 'react';
import { IndiaFlag, MonochromeLock } from '../components/DeveloperSignature';
import '../popup/style.css';
import './welcome.css';
import AquaBackground from '../components/AquaBackground';
import WinterEffects from '../components/winter/WinterEffects';
import {
  readSeasonalThemesLocal,
  readSeasonalThemesPreference,
  subscribeSeasonalThemesPreference,
  writeSeasonalThemesLocal,
} from '../components/winter/seasonal/preference';
import type { GitHubConnectionState } from '../../shared/types';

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
  const [visible, setVisible] = useState(
    () => typeof window !== 'undefined' && !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches,
  );

  useEffect(() => {
    if (!visible) return undefined;
    const timer = window.setTimeout(() => setVisible(false), 2800);
    return () => window.clearTimeout(timer);
  }, [visible]);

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
    badge: 'STEP 01',
    accent: 'amber',
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#ffffff" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M12 17v5" />
        <path d="M9 10.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24V16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V7a1 1 0 0 1 1-1 2 2 0 0 0 0-4H8a2 2 0 0 0 0 4 1 1 0 0 1 1 1z" />
      </svg>
    ),
    title: 'Pin Aqua to Your Toolbar',
    desc: 'Click the Extensions puzzle icon in your browser toolbar, then pin Aqua so it stays easily accessible.',
  },
  {
    badge: 'STEP 02',
    accent: 'purple',
    icon: (
      <svg width="17" height="17" viewBox="0 0 24 24" fill="#ffffff" aria-hidden="true">
        <path d="M12 .5C5.65.5.5 5.65.5 12c0 5.08 3.29 9.39 7.86 10.91.58.11.79-.25.79-.56v-2.17c-3.2.7-3.87-1.36-3.87-1.36-.53-1.33-1.28-1.69-1.28-1.69-1.05-.72.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.77 2.7 1.26 3.36.96.1-.75.4-1.26.73-1.55-2.55-.29-5.23-1.28-5.23-5.68 0-1.26.45-2.28 1.19-3.09-.12-.29-.52-1.46.11-3.05 0 0 .97-.31 3.17 1.18a11 11 0 0 1 5.78 0c2.2-1.49 3.17-1.18 3.17-1.18.63 1.59.23 2.76.11 3.05.74.81 1.19 1.83 1.19 3.09 0 4.41-2.69 5.38-5.25 5.67.41.35.78 1.04.78 2.1v3.12c0 .31.21.67.8.56A11.5 11.5 0 0 0 23.5 12C23.5 5.65 18.35.5 12 .5z" />
      </svg>
    ),
    title: 'Connect & Configure',
    desc: 'Click the Aqua icon in your browser toolbar and select Connect with GitHub. Complete verification, then choose your repository and branch on the Aqua dashboard.',
  },
  {
    badge: 'STEP 03',
    accent: 'blue',
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="#ffffff" aria-hidden="true">
        <path d="M13 2 3 14h7l-1 8 12-14h-7l1-6z" />
      </svg>
    ),
    title: 'Solve & Auto-Sync',
    desc: 'Solve problems on LeetCode, GeeksforGeeks, CodeChef or HackerRank. Aqua automatically saves accepted solutions to your selected GitHub repository.',
  },
  {
    badge: 'OUR PROMISE',
    accent: 'teal',
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#ffffff" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
        <path d="m9 12 2 2 4-4" />
      </svg>
    ),
    title: 'Privacy First',
    desc: 'Aqua detects submissions on supported coding pages and does not track your activity on unrelated websites.',
  },
];

const TRUST_ITEMS = [
  {
    label: 'Free Forever',
    tone: 'blue',
    icon: null,
  },
  {
    label: 'Ad-free',
    tone: 'amber',
    icon: (
      <svg className="welcome-trust-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <circle cx="12" cy="12" r="9" />
        <path d="m5.7 5.7 12.6 12.6" />
      </svg>
    ),
  },
  {
    label: 'Tracker-free',
    tone: 'teal',
    icon: (
      <svg className="welcome-trust-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M10.73 5.08A10.43 10.43 0 0 1 12 5c7 0 10 7 10 7a13.16 13.16 0 0 1-2.33 3.39" />
        <path d="M6.61 6.61A13.5 13.5 0 0 0 2 12s3 7 10 7a9.74 9.74 0 0 0 5.39-1.61" />
        <path d="M14.12 14.12a3 3 0 1 1-4.24-4.24" />
        <path d="m2 2 20 20" />
      </svg>
    ),
  },
];

function WelcomeApp() {
  const [dark, setDark] = useState(true);
  const [seasonalThemes, setSeasonalThemes] = useState<boolean>(() => readSeasonalThemesLocal());
  const [popupFallback, setPopupFallback] = useState(false);
  const [alertOpen, setAlertOpen] = useState(false);
  const [githubConnection, setGithubConnection] = useState<GitHubConnectionState>({ status: 'idle' });
  const [connecting, setConnecting] = useState(false);

  const connectToGitHub = async () => {
    if (connecting || githubConnection.status === 'finishing') return;
    if (typeof chrome === 'undefined' || !chrome.runtime?.sendMessage) {
      setGithubConnection({ status: 'error', error: 'Open Aqua from your browser toolbar to connect GitHub.' });
      return;
    }
    setConnecting(true);
    setGithubConnection({ status: 'idle' });
    try {
      const reply = await new Promise<unknown>((resolve) => {
        chrome.runtime.sendMessage({ type: 'CONNECT_GITHUB' }, (response: unknown) => {
          if (chrome.runtime.lastError) {
            resolve({ error: chrome.runtime.lastError.message || 'Could not open GitHub. Try again.' });
            return;
          }
          resolve(response);
        });
      });
      if (reply && typeof reply === 'object' && 'status' in reply &&
          typeof (reply as { status?: unknown }).status === 'string') {
        setGithubConnection(reply as GitHubConnectionState);
      } else {
        const message = reply && typeof reply === 'object' && 'error' in reply &&
          typeof (reply as { error?: unknown }).error === 'string'
          ? (reply as { error: string }).error
          : 'Could not open GitHub. Try again.';
        setGithubConnection({ status: 'error', error: message });
      }
    } catch {
      setGithubConnection({ status: 'error', error: 'Could not open GitHub. Try again.' });
    } finally {
      setConnecting(false);
    }
  };

  useEffect(() => {
    let mounted = true;
    void readSeasonalThemesPreference().then(enabled => {
      if (!mounted) return;
      setSeasonalThemes(enabled);
      writeSeasonalThemesLocal(enabled, false);
    });
    const unsubscribe = subscribeSeasonalThemesPreference(setSeasonalThemes);
    return () => {
      mounted = false;
      unsubscribe();
    };
  }, []);

  useEffect(() => {
    if ('scrollRestoration' in window.history) {
      window.history.scrollRestoration = 'manual';
    }
    window.scrollTo(0, 0);
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    root.classList.add('theme-switching');
    root.classList.toggle('dark', dark);
    document.body.classList.toggle('dark', dark);
    root.style.colorScheme = dark ? 'dark' : 'light';
    root.style.backgroundColor = dark ? '#0b1120' : '#e0f2fe';
    try {
      window.localStorage.setItem('aqua_dark_mode', dark ? '1' : '0');
    } catch {
      // Ignore storage access errors.
    }
    void root.offsetHeight;
    window.requestAnimationFrame(() => {
      root.classList.remove('theme-switching');
    });
  }, [dark]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      if (typeof chrome === 'undefined' || !chrome.runtime?.sendMessage) return;
      chrome.runtime.sendMessage({ type: 'OPEN_WELCOME_POPUP' }, response => {
        if (chrome.runtime.lastError || !response?.ok) setPopupFallback(true);
      });
    }, 2000);
    return () => window.clearTimeout(timer);
  }, []);

  return (
    <>
      <AquaBackground dark={dark} />

      <EmojiCelebration />

      <main className="options welcome-main">
        <section className="card welcome-card">
          <header className="welcome-header">
            <button
              type="button"
              className={`welcome-notification-help${alertOpen ? ' open' : ''}`}
              aria-label="Notifications are enabled automatically for sync and device-code alerts"
              aria-expanded={alertOpen}
              onClick={() => setAlertOpen((v) => !v)}
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
                <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" />
              </svg>
              <span>Notifications are enabled automatically for sync &amp; device-code alerts.</span>
            </button>

            <div className="welcome-brand">
              <div className="welcome-logo-plate">
                <img
                  src="/images/brand/aqua-logo.png"
                  alt="Aqua"
                  width={136}
                  height={52}
                />
              </div>
            </div>

            <div className="welcome-theme theme-segmented" role="group" aria-label="Theme">
              <button
                type="button"
                className={`theme-seg-btn${!dark ? ' active' : ''}`}
                aria-pressed={!dark}
                onClick={() => setDark(false)}
              >
                ☀️ Light
              </button>
              <button
                type="button"
                className={`theme-seg-btn${dark ? ' active' : ''}`}
                aria-pressed={dark}
                onClick={() => setDark(true)}
              >
                🌙 Dark
              </button>
            </div>
          </header>

          <div className="welcome-intro">
            <h1 className="welcome-title">Welcome to Aqua! 🎉</h1>
            <p className="welcome-tagline">⚡ Solve More. Code More. Manage Less. ⚡</p>
            <p className="subtitle welcome-lede">Your coding journey, automatically organised on GitHub.</p>
            <button
              type="button"
              className="welcome-connect-btn"
              onClick={connectToGitHub}
              disabled={connecting || githubConnection.status === 'finishing'}
              aria-busy={connecting || githubConnection.status === 'finishing'}
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <path d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0 1 12 6.844a9.59 9.59 0 0 1 2.504.337c1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0 0 22 12.017C22 6.484 17.522 2 12 2Z" />
              </svg>
              <span>
                {githubConnection.status === 'finishing'
                  ? 'Finishing sign-in…'
                  : connecting
                    ? 'Opening GitHub…'
                    : githubConnection.status === 'pending'
                      ? 'Return to GitHub'
                      : 'Connect with GitHub'}
              </span>
              <svg className="welcome-connect-arrow" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M5 12h14" />
                <path d="m13 6 6 6-6 6" />
              </svg>
            </button>
            {githubConnection.status === 'error' && (
              <p className="welcome-connect-error" role="status">{githubConnection.error}</p>
            )}
            <ul className="welcome-trust" aria-label="Aqua highlights">
              {TRUST_ITEMS.map((item) => (
                <li key={item.label} className={`welcome-trust-item trust-${item.tone}`}>
                  {item.icon ? (
                    <>
                      {item.icon}
                      <span>{item.label}</span>
                    </>
                  ) : (
                    <span className="welcome-trust-inline">
                      <span className="welcome-trust-infinity" aria-hidden="true">∞</span>{' '}{item.label}
                    </span>
                  )}
                </li>
              ))}
            </ul>
          </div>

          <div className="welcome-steps">
            {STEPS.map((step) => (
              <article key={step.title} className={`welcome-step-card accent-${step.accent}`}>
                <div className="welcome-step-head">
                  <span className="welcome-step-icon" aria-hidden="true">{step.icon}</span>
                  <span className="welcome-step-badge">{step.badge}</span>
                </div>
                <h2 className="welcome-step-title">{step.title}</h2>
                <p className="welcome-step-desc">{step.desc}</p>
              </article>
            ))}
          </div>

          <div className="welcome-developer-banner">
            <span className="welcome-dev-icon" aria-hidden="true">✦ <span role="img" aria-label="Developer">👨‍💻</span></span>
            <span>
              Built by an <IndiaFlag /> Indian student developer — A student never wants your data. <MonochromeLock size={11} />
            </span>
          </div>

          {popupFallback && (
            <p className="subtitle welcome-popup-fallback" role="status">
              Automatic popup didn&apos;t open — click the pinned Aqua icon in your browser toolbar, then choose Connect with GitHub.
            </p>
          )}

          <p className="welcome-credit">COOKED BY RAGHU ❤️</p>
        </section>

        <aside className="welcome-pin-guide" aria-label="Pin Aqua to your toolbar">
          <svg className="welcome-pin-arrow" width="40" height="40" viewBox="0 0 48 48" fill="none" aria-hidden="true">
            <path d="M12 40 C22 34, 30 24, 34 8" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeDasharray="4 4" />
            <path d="M26 14 L34 6 L40 16" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          <ol className="welcome-pin-steps">
            <li>Click the Extensions icon.</li>
            <li>Pin Aqua.</li>
            <li>Click Aqua to get started.</li>
          </ol>
        </aside>
      </main>

      <WinterEffects variant="page" enabled={seasonalThemes} />
    </>
  );
}

createRoot(document.getElementById('root')!).render(<WelcomeApp />);
