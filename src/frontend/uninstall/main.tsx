import { createRoot } from 'react-dom/client';
import { useEffect, useState, type ReactNode } from 'react';
import '../popup/style.css';
import './style.css';
import AquaBackground from '../components/AquaBackground';
import WinterEffects from '../components/winter/WinterEffects';
import {
  readSeasonalThemesLocal,
  subscribeSeasonalThemesPreference,
} from '../components/winter/seasonal/preference';
import { aquaChromeWebStoreUrl } from '../../shared/utils';

const ASSET_BASE = import.meta.env.BASE_URL;
const FEEDBACK_EMAIL = 'techboy02a@gmail.com';
const PRIVACY_POLICY_URL = 'https://github.com/chimataraghuram/Aqua/blob/main/PRIVACY.md';
const GITHUB_OAUTH_APPS_URL = 'https://github.com/settings/applications';
const DEVELOPER_GITHUB_URL = 'https://github.com/chimataraghuram';
const DEVELOPER_LINKEDIN_URL = 'https://www.linkedin.com/in/chimataraghuram';

type IconProps = {
  size?: number;
  className?: string;
};

function LineIcon({
  children,
  size = 18,
  className,
}: IconProps & { children: ReactNode }) {
  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {children}
    </svg>
  );
}

function LayersIcon({ size = 22, className }: IconProps) {
  return (
    <LineIcon size={size} className={className}>
      <path d="m12 2 9 5-9 5-9-5 9-5Z" />
      <path d="m3 12 9 5 9-5" />
      <path d="m3 17 9 5 9-5" />
    </LineIcon>
  );
}

function FeedbackChatIcon({ size = 22, className }: IconProps) {
  return (
    <LineIcon size={size} className={className}>
      <path d="M21 14a2 2 0 0 1-2 2H8l-5 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2Z" />
      <path d="M12 7.1c-.8-1.4-2.7-1.1-3.2.4-.4 1.3.7 2.5 3.2 4 2.5-1.5 3.6-2.7 3.2-4-.5-1.5-2.4-1.8-3.2-.4Z" />
    </LineIcon>
  );
}

function FeedbackOptionIcon({ id }: { id: string }) {
  switch (id) {
    case 'bug':
      return (
        <LineIcon>
          <path d="m8 2 1.9 1.9" />
          <path d="M14.1 3.9 16 2" />
          <path d="M9 7.1V6a3 3 0 1 1 6 0v1.1" />
          <path d="M12 20a6 6 0 0 0 6-6v-3a4 4 0 0 0-4-4h-4a4 4 0 0 0-4 4v3a6 6 0 0 0 6 6Z" />
          <path d="M12 20v-9" />
          <path d="M6.5 9A4 4 0 0 1 3 5" />
          <path d="M6 13H2" />
          <path d="M3 21c0-2.1 1.7-3.9 3.8-4" />
          <path d="M17.5 9A4 4 0 0 0 21 5" />
          <path d="M22 13h-4" />
          <path d="M17.2 17c2.1.1 3.8 1.9 3.8 4" />
        </LineIcon>
      );
    case 'features':
      return (
        <LineIcon>
          <path d="m12 3-1.9 5.1L5 10l5.1 1.9L12 17l1.9-5.1L19 10l-5.1-1.9Z" />
          <path d="M5 3v4" />
          <path d="M3 5h4" />
          <path d="M19 17v4" />
          <path d="M17 19h4" />
        </LineIcon>
      );
    case 'perf':
      return (
        <LineIcon>
          <path d="M13 2 3 14h9l-1 8 10-12h-9l1-8Z" />
        </LineIcon>
      );
    case 'ux':
      return (
        <LineIcon>
          <path d="M12.2 2h-.4a2 2 0 0 0-2 2v.2a2 2 0 0 1-1 1.7l-.4.3a2 2 0 0 1-2 0l-.2-.1a2 2 0 0 0-2.7.7l-.2.4a2 2 0 0 0 .7 2.7l.2.1a2 2 0 0 1 1 1.7v.6a2 2 0 0 1-1 1.7l-.2.1a2 2 0 0 0-.7 2.7l.2.4a2 2 0 0 0 2.7.7l.2-.1a2 2 0 0 1 2 0l.4.3a2 2 0 0 1 1 1.7V20a2 2 0 0 0 2 2h.4a2 2 0 0 0 2-2v-.2a2 2 0 0 1 1-1.7l.4-.3a2 2 0 0 1 2 0l.2.1a2 2 0 0 0 2.7-.7l.2-.4a2 2 0 0 0-.7-2.7l-.2-.1a2 2 0 0 1-1-1.7v-.6a2 2 0 0 1 1-1.7l.2-.1a2 2 0 0 0 .7-2.7l-.2-.4a2 2 0 0 0-2.7-.7l-.2.1a2 2 0 0 1-2 0l-.4-.3a2 2 0 0 1-1-1.7V4a2 2 0 0 0-2-2Z" />
          <circle cx="12" cy="12" r="3" />
        </LineIcon>
      );
    case 'trying':
      return (
        <LineIcon>
          <path d="M9 3h6" />
          <path d="M10 3v6l-5 8.5A2 2 0 0 0 6.7 21h10.6a2 2 0 0 0 1.7-3.5L14 9V3" />
          <path d="M7.5 15h9" />
        </LineIcon>
      );
    case 'no-longer':
      return (
        <LineIcon>
          <path d="m21 8-9-5-9 5 9 5 9-5Z" />
          <path d="M3 8v8l9 5 9-5V8" />
          <path d="M12 13v8" />
        </LineIcon>
      );
    default:
      return (
        <LineIcon>
          <path d="M21 11.5a8.4 8.4 0 0 1-8.5 8.5 8.5 8.5 0 0 1-3.8-.9L3 21l1.9-5.5A8.5 8.5 0 1 1 21 11.5Z" />
        </LineIcon>
      );
  }
}

function CheckCircleIcon({ size = 22, className }: IconProps) {
  return (
    <svg className={className} width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle cx="12" cy="12" r="10" fill="currentColor" />
      <path d="m7.7 12.2 2.8 2.8 5.8-6" fill="none" stroke="#ffffff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function GitHubIcon({ size = 18, className }: IconProps) {
  return (
    <svg className={className} width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M12 0C5.37 0 0 5.37 0 12c0 5.31 3.435 9.795 8.205 11.385.6.105.825-.255.825-.57 0-.285-.015-1.23-.015-2.235-3.015.555-3.795-.735-4.035-1.41-.135-.345-.72-1.41-1.23-1.695-.42-.225-1.02-.78-.015-.795.945-.015 1.62.87 1.845 1.23 1.08 1.815 2.805 1.305 3.495.99.105-.78.42-1.305.765-1.605-2.67-.3-5.46-1.335-5.46-5.925 0-1.305.465-2.385 1.23-3.225-.12-.3-.54-1.53.12-3.18 0 0 1.005-.315 3.3 1.23.96-.27 1.98-.405 3-.405s2.04.135 3 .405c2.295-1.56 3.3-1.23 3.3-1.23.66 1.65.24 2.88.12 3.18.765.84 1.23 1.905 1.23 3.225 0 4.605-2.805 5.625-5.475 5.925.435.375.81 1.095.81 2.22 0 1.605-.015 2.895-.015 3.3 0 .315.225.69.825.57A12.02 12.02 0 0 0 24 12c0-6.63-5.37-12-12-12z" />
    </svg>
  );
}

function KeyIcon({ size = 21, className }: IconProps) {
  return (
    <LineIcon size={size} className={className}>
      <circle cx="7.5" cy="15.5" r="3.5" />
      <path d="m10 13 8-8" />
      <path d="m15 8 2.5 2.5" />
      <path d="m18 5 2 2" />
    </LineIcon>
  );
}

function LockIcon({ size = 14, className }: IconProps) {
  return (
    <LineIcon size={size} className={className}>
      <rect x="5" y="11" width="14" height="10" rx="2" />
      <path d="M8 11V8a4 4 0 0 1 8 0v3" />
    </LineIcon>
  );
}

function ShieldCheckIcon({ size = 16, className }: IconProps) {
  return (
    <LineIcon size={size} className={className}>
      <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
      <path d="m9 12 2 2 4-4" />
    </LineIcon>
  );
}

function SendIcon({ size = 16, className }: IconProps) {
  return (
    <LineIcon size={size} className={className}>
      <path d="m22 2-7 20-4-9-9-4Z" />
      <path d="M22 2 11 13" />
    </LineIcon>
  );
}

function ExternalIcon({ size = 13, className }: IconProps) {
  return (
    <LineIcon size={size} className={className}>
      <path d="M15 3h6v6" />
      <path d="M10 14 21 3" />
      <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
    </LineIcon>
  );
}

const PRIVACY_POINTS = [
  {
    title: 'Privacy by Design',
    desc: 'Local sign-in storage. No Aqua backend.',
    tone: 'amber',
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#ffffff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
        <rect x="4" y="11" width="16" height="10" rx="2.5" />
        <path d="M8 11V7a4 4 0 0 1 8 0v4" />
        <circle cx="12" cy="16" r="1.2" fill="#ffffff" stroke="none" />
      </svg>
    ),
  },
  {
    title: 'Free & Transparent',
    desc: 'Free, ad-free and source available.',
    tone: 'purple',
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#ffffff" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
        <path d="m8 7-5 5 5 5" />
        <path d="m16 7 5 5-5 5" />
        <path d="m13.5 4-3 16" />
      </svg>
    ),
  },
  {
    title: 'No Browsing Tracking',
    desc: 'No activity tracking on unrelated websites.',
    tone: 'blue',
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#ffffff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
        <path d="m9 12 2 2 4-4" />
      </svg>
    ),
  },
];

const FEEDBACK_OPTIONS = [
  { id: 'bug', label: 'Found a bug' },
  { id: 'features', label: 'Missing features' },
  { id: 'perf', label: 'Performance issues' },
  { id: 'ux', label: 'Hard to use' },
  { id: 'trying', label: 'Just trying it out' },
  { id: 'no-longer', label: 'No longer needed' },
  { id: 'other', label: 'Other' },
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
  const [selectedReason, setSelectedReason] = useState<string | null>(null);
  const [details, setDetails] = useState('');
  const [feedbackHandedOff, setFeedbackHandedOff] = useState(false);

  useEffect(() => {
    if ('scrollRestoration' in window.history) {
      window.history.scrollRestoration = 'manual';
    }
    window.scrollTo(0, 0);
  }, []);

  useEffect(() => subscribeSeasonalThemesPreference(setSeasonalThemes), []);

  useEffect(() => {
    const root = document.documentElement;
    root.classList.add('theme-switching');
    root.dataset.aquaUninstallTheme = dark ? 'dark' : 'light';
    root.classList.toggle('dark', dark);
    document.body.classList.toggle('dark', dark);
    void root.offsetHeight;
    window.requestAnimationFrame(() => {
      root.classList.remove('theme-switching');
    });
  }, [dark]);

  const chooseTheme = (nextDark: boolean) => {
    setDark(nextDark);
    try {
      window.localStorage.setItem('aqua_uninstall_theme', nextDark ? 'dark' : 'light');
    } catch {
      // Ignore storage access errors.
    }
  };

  const selectedOption = FEEDBACK_OPTIONS.find((option) => option.id === selectedReason) ?? null;
  const trimmedDetails = details.trim();
  const canSendFeedback =
    Boolean(selectedOption) && (selectedOption?.id !== 'other' || trimmedDetails.length > 0);

  const toggleReason = (id: string) => {
    setSelectedReason((current) => (current === id ? null : id));
    setFeedbackHandedOff(false);
  };

  const feedbackBody = selectedOption
    ? [
        `Reason: ${selectedOption.label}`,
        trimmedDetails ? `Details: ${trimmedDetails}` : '',
      ]
        .filter(Boolean)
        .join('\n')
    : '';
  const feedbackMailto = `mailto:${FEEDBACK_EMAIL}?subject=${encodeURIComponent(
    `Aqua feedback: ${selectedOption?.label ?? 'Feedback'}`,
  )}&body=${encodeURIComponent(feedbackBody)}`;

  return (
    <>
      <AquaBackground dark={dark} />

      <main className="options uninstall-main">
        <section className="card uninstall-card">
          <header className="uninstall-header">
            <div className="uninstall-brand">
              <div className="uninstall-logo-plate">
                <img
                  src={`${ASSET_BASE}images/brand/aqua-logo.png`}
                  alt="Aqua"
                  width={128}
                  height={50}
                />
              </div>
            </div>

            <div className="uninstall-theme-toggle">
              <div className="theme-segmented" role="group" aria-label="Theme">
                <button
                  type="button"
                  className={`theme-seg-btn${!dark ? ' active' : ''}`}
                  aria-pressed={!dark}
                  onClick={() => chooseTheme(false)}
                >
                  ☀️ Light
                </button>
                <button
                  type="button"
                  className={`theme-seg-btn${dark ? ' active' : ''}`}
                  aria-pressed={dark}
                  onClick={() => chooseTheme(true)}
                >
                  🌙 Dark
                </button>
              </div>
            </div>
          </header>

          <div className="uninstall-intro">
            <h1 className="uninstall-title">See You Around! 👋</h1>
            <p className="uninstall-lede">
              Thank you for being part of Aqua&apos;s journey. Wishing you the best in yours.
            </p>
          </div>

          <div className="uninstall-promises">
            {PRIVACY_POINTS.map((item) => (
              <article key={item.title} className={`uninstall-promise tone-${item.tone}`}>
                <div className="uninstall-promise-icon" aria-hidden="true">
                  {item.icon}
                </div>
                <div className="uninstall-promise-copy">
                  <h2 className="uninstall-promise-title">{item.title}</h2>
                  <p className="uninstall-promise-desc">{item.desc}</p>
                </div>
              </article>
            ))}
          </div>

          <section className="uninstall-panel uninstall-feedback-panel" aria-labelledby="uninstall-feedback-title">
            <div className="uninstall-section-head">
              <span className="uninstall-section-icon uninstall-feedback-icon" aria-hidden="true">
                <FeedbackChatIcon />
              </span>
              <div className="uninstall-section-copy">
                <h2 id="uninstall-feedback-title" className="uninstall-panel-title">
                  Help us improve Aqua
                </h2>
                <p className="uninstall-panel-sub">
                  We&apos;d love to know why you&apos;re leaving. Completely optional.
                </p>
              </div>
            </div>

            <div className="uninstall-reasons-grid" role="group" aria-label="Feedback topics">
              {FEEDBACK_OPTIONS.map((option) => {
                const isSelected = selectedReason === option.id;
                return (
                  <button
                    key={option.id}
                    type="button"
                    className={`uninstall-reason${option.id === 'other' ? ' uninstall-reason-wide' : ''}`}
                    aria-pressed={isSelected}
                    onClick={() => toggleReason(option.id)}
                  >
                    <span className="uninstall-reason-icon" aria-hidden="true">
                      <FeedbackOptionIcon id={option.id} />
                    </span>
                    <span className="uninstall-reason-label">{option.label}</span>
                    <span className="uninstall-reason-radio" aria-hidden="true" />
                  </button>
                );
              })}
            </div>

            <div className="uninstall-feedback-details">
              <label className="uninstall-feedback-label" htmlFor="uninstall-feedback-details">
                {selectedOption?.id === 'other'
                  ? 'Tell us a little more (required)'
                  : 'Additional feedback (optional)'}
              </label>
              <textarea
                id="uninstall-feedback-details"
                className="uninstall-feedback-textarea"
                rows={3}
                value={details}
                maxLength={1200}
                placeholder={
                  selectedOption?.id === 'other'
                    ? 'Tell us a little more...'
                    : 'Tell us what we could improve...'
                }
                onChange={(event) => {
                  setDetails(event.target.value);
                  setFeedbackHandedOff(false);
                }}
              />
            </div>

            <div className="uninstall-feedback-actions">
              <a
                className={`uninstall-feedback-send${canSendFeedback ? '' : ' is-disabled'}`}
                href={canSendFeedback ? feedbackMailto : undefined}
                aria-disabled={!canSendFeedback}
                tabIndex={canSendFeedback ? 0 : -1}
                onClick={(event) => {
                  if (!canSendFeedback) {
                    event.preventDefault();
                    return;
                  }
                  setFeedbackHandedOff(true);
                }}
              >
                <span>Send Feedback</span>
                <SendIcon />
              </a>
            </div>

            {feedbackHandedOff && (
              <p className="uninstall-feedback-status" role="status">
                Opening your email app — review and send it there. Nothing is sent automatically.
              </p>
            )}

            <div className="uninstall-feedback-foot">
              <p className="uninstall-feedback-note">
                <LockIcon />
                <span>Opens your email app. Nothing is collected automatically.</span>
              </p>
              <p className="uninstall-feedback-explain">
                Only your selected reason and anything you type here are included in the email to{' '}
                <a href={`mailto:${FEEDBACK_EMAIL}`}>{FEEDBACK_EMAIL}</a>.
              </p>
            </div>
          </section>

          <section className="uninstall-developer" aria-label="About the developer">
            <p className="uninstall-built-by-title">
              <span role="img" aria-label="Developer">👨‍💻</span> Built by an{' '}
              <svg
                className="uninstall-flag"
                width="15"
                height="10"
                viewBox="0 0 18 12"
                role="img"
                aria-label="Indian flag"
              >
                <rect width="18" height="4" fill="#FF9933" />
                <rect y="4" width="18" height="4" fill="#FFFFFF" />
                <rect y="8" width="18" height="4" fill="#138808" />
                <circle cx="9" cy="6" r="1.4" fill="none" stroke="#000080" strokeWidth="0.6" />
              </svg>{' '}
              Indian student developer — A student never wants your data.{' '}
              <span role="img" aria-label="Privacy lock">🔒</span>
            </p>
            <p className="uninstall-built-by-desc">Your feedback helps Aqua grow and improve.</p>
          </section>

          <section className="uninstall-reinstall" aria-label="Reinstall Aqua">
            <a
              href={aquaChromeWebStoreUrl}
              target="_blank"
              rel="noreferrer"
              className="uninstall-store-btn"
              title="Reinstall Aqua from the Chrome Web Store"
            >
              <img
                src={`${ASSET_BASE}images/ui/chrome-web-store.png`}
                alt=""
                width={22}
                height={22}
                aria-hidden="true"
              />
              <span>Reinstall Aqua</span>
              <span className="uninstall-store-arrow" aria-hidden="true">→</span>
            </a>
            <p className="uninstall-reinstall-note">You&apos;re always welcome back.</p>
          </section>

          <section className="uninstall-panel uninstall-data-card" aria-labelledby="uninstall-data-title">
            <div className="uninstall-data-head">
              <span className="uninstall-section-icon uninstall-data-icon" aria-hidden="true">
                <LayersIcon />
              </span>
              <div className="uninstall-data-copy">
                <h2 id="uninstall-data-title" className="uninstall-data-title">
                  Your data. Your control.
                </h2>
                <p className="uninstall-data-text">
                  Here&apos;s what happens when you uninstall Aqua.
                </p>
              </div>
            </div>

            <div className="uninstall-data-status-grid">
              <div className="uninstall-data-status is-cleared">
                <span className="uninstall-data-status-icon is-cleared" aria-hidden="true">
                  <CheckCircleIcon />
                </span>
                <div className="uninstall-data-status-copy">
                  <h3 className="uninstall-data-status-title">Local data cleared</h3>
                  <p className="uninstall-data-status-desc">
                    Aqua&apos;s local extension data is removed from your browser.
                  </p>
                </div>
              </div>
              <div className="uninstall-data-status is-preserved">
                <span className="uninstall-data-status-icon is-github" aria-hidden="true">
                  <GitHubIcon size={23} />
                </span>
                <div className="uninstall-data-status-copy">
                  <h3 className="uninstall-data-status-title">GitHub files preserved</h3>
                  <p className="uninstall-data-status-desc">
                    Your synced solutions and repositories remain untouched.
                  </p>
                </div>
              </div>
            </div>

            <div className="uninstall-disconnect-row">
              <div className="uninstall-disconnect-info">
                <span className="uninstall-key-icon" aria-hidden="true">
                  <KeyIcon />
                </span>
                <div className="uninstall-disconnect-copy">
                  <div className="uninstall-disconnect-heading">
                    <h3 className="uninstall-disconnect-title">Completely disconnect Aqua</h3>
                    <span className="uninstall-optional-badge">
                      <LockIcon size={11} />
                      Optional
                    </span>
                  </div>
                  <p className="uninstall-disconnect-text">
                    Uninstalling does not automatically revoke Aqua&apos;s GitHub authorization.
                    You can remove Aqua&apos;s access any time via GitHub Settings → Applications →
                    Authorized OAuth Apps. This does not delete your synced files.
                  </p>
                </div>
              </div>
              <a
                href={GITHUB_OAUTH_APPS_URL}
                target="_blank"
                rel="noreferrer"
                className="uninstall-revoke-btn"
                title="Open GitHub Settings → Applications → Authorized OAuth Apps"
                aria-label="Revoke GitHub access — open GitHub Settings, Applications, Authorized OAuth Apps"
              >
                <GitHubIcon size={17} />
                <span>Revoke GitHub access</span>
                <ExternalIcon />
              </a>
            </div>

            <div className="uninstall-data-footer">
              <a
                href={PRIVACY_POLICY_URL}
                target="_blank"
                rel="noreferrer"
                className="uninstall-privacy-link"
                title="Read the Privacy Policy on GitHub"
              >
                <ShieldCheckIcon />
                <span>Read our Privacy Policy</span>
              </a>
            </div>
          </section>

          <hr className="uninstall-divider" />

          <footer className="uninstall-connect">
            <h2 className="uninstall-connect-label">CONNECT WITH THE DEVELOPER</h2>
            <div className="uninstall-socials">
              <a
                className="uninstall-link-pill uninstall-social-pill"
                href={`mailto:${FEEDBACK_EMAIL}`}
                aria-label="Email TechBoy at techboy02a@gmail.com"
                title="Email TechBoy — opens your email app"
              >
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <rect x="2" y="4" width="20" height="16" rx="2" />
                  <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
                </svg>
                <span>Gmail</span>
              </a>
              <a
                className="uninstall-link-pill uninstall-social-pill"
                href={DEVELOPER_GITHUB_URL}
                target="_blank"
                rel="noreferrer"
                aria-label="Visit the developer's GitHub profile"
                title="GitHub — github.com/chimataraghuram"
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                  <path d="M12 0C5.37 0 0 5.37 0 12c0 5.31 3.435 9.795 8.205 11.385.6.105.825-.255.825-.57 0-.285-.015-1.23-.015-2.235-3.015.555-3.795-.735-4.035-1.41-.135-.345-.72-1.41-1.23-1.695-.42-.225-1.02-.78-.015-.795.945-.015 1.62.87 1.845 1.23 1.08 1.815 2.805 1.305 3.495.99.105-.78.42-1.305.765-1.605-2.67-.3-5.46-1.335-5.46-5.925 0-1.305.465-2.385 1.23-3.225-.12-.3-.54-1.53.12-3.18 0 0 1.005-.315 3.3 1.23.96-.27 1.98-.405 3-.405s2.04.135 3 .405c2.295-1.56 3.3-1.23 3.3-1.23.66 1.65.24 2.88.12 3.18.765.84 1.23 1.905 1.23 3.225 0 4.605-2.805 5.625-5.475 5.925.435.375.81 1.095.81 2.22 0 1.605-.015 2.895-.015 3.3 0 .315.225.69.825.57A12.02 12.02 0 0 0 24 12c0-6.63-5.37-12-12-12z" />
                </svg>
                <span>GitHub</span>
              </a>
              <a
                className="uninstall-link-pill uninstall-social-pill"
                href={DEVELOPER_LINKEDIN_URL}
                target="_blank"
                rel="noreferrer"
                aria-label="Visit the developer's LinkedIn profile"
                title="LinkedIn — linkedin.com/in/chimataraghuram"
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                  <path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.88 8.56a1.68 1.68 0 0 0 1.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 0 0-1.69 1.69c0 .93.76 1.68 1.69 1.68m1.39 9.94v-8.37H5.5v8.37h2.77z" />
                </svg>
                <span>LinkedIn</span>
              </a>
            </div>
            <p className="uninstall-cooked">COOKED BY RAGHU ❤️</p>
          </footer>
        </section>
      </main>

      <WinterEffects variant="page" enabled={seasonalThemes} decorationsOnly />
    </>
  );
}

createRoot(document.getElementById('root')!).render(<UninstallApp />);
