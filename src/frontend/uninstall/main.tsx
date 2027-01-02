import { createRoot } from 'react-dom/client';
import { useEffect, useState, type ReactNode } from 'react';
import { IndiaFlag, MonochromeLock } from '../components/DeveloperSignature';
import '../popup/style.css';
import './style.css';
import AquaBackground from '../components/AquaBackground';
import WinterEffects from '../components/winter/WinterEffects';
import {
  readSeasonalThemesLocal,
  subscribeSeasonalThemesPreference,
} from '../components/winter/seasonal/preference';
import { aquaChromeWebStoreUrl } from '../../shared/utils';
import { FEEDBACK_MAX_LENGTH, submitFeedback } from '../../shared/feedback';

const ASSET_BASE = import.meta.env.BASE_URL;
const FEEDBACK_EMAIL = 'techboy02a@gmail.com';
const PRIVACY_POLICY_URL = 'https://github.com/chimataraghuram/Aqua/blob/main/PRIVACY.md';
const DEVELOPER_GITHUB_URL = 'https://github.com/chimataraghuram';
const DEVELOPER_LINKEDIN_URL = 'https://www.linkedin.com/in/chimataraghuram';

type IconProps = {
  size?: number;
  className?: string;
};

function LineIcon({
  children,
  size = 16,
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
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {children}
    </svg>
  );
}

function FeedbackChatIcon({ size = 20, className }: IconProps) {
  return (
    <LineIcon size={size} className={className}>
      <path d="M21 14a2 2 0 0 1-2 2H8l-5 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2Z" />
      <path d="M12 7.1c-.8-1.4-2.7-1.1-3.2.4-.4 1.3.7 2.5 3.2 4 2.5-1.5 3.6-2.7 3.2-4-.5-1.5-2.4-1.8-3.2-.4Z" />
    </LineIcon>
  );
}

function MessageIcon({ size = 16, className }: IconProps) {
  return (
    <LineIcon size={size} className={className}>
      <path d="M21 11.5a8.4 8.4 0 0 1-8.5 8.5 8.5 8.5 0 0 1-3.8-.9L3 21l1.9-5.5A8.5 8.5 0 1 1 21 11.5Z" />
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
    default:
      return (
        <LineIcon>
          <path d="m21 8-9-5-9 5 9 5 9-5Z" />
          <path d="M3 8v8l9 5 9-5V8" />
          <path d="M12 13v8" />
        </LineIcon>
      );
  }
}

function LaptopIcon({ size = 16, className }: IconProps) {
  return (
    <LineIcon size={size} className={className}>
      <rect x="3" y="4" width="18" height="12" rx="2" />
      <path d="M2 20h20" />
    </LineIcon>
  );
}

function GitHubIcon({ size = 16, className }: IconProps) {
  return (
    <svg className={className} width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M12 0C5.37 0 0 5.37 0 12c0 5.31 3.435 9.795 8.205 11.385.6.105.825-.255.825-.57 0-.285-.015-1.23-.015-2.235-3.015.555-3.795-.735-4.035-1.41-.135-.345-.72-1.41-1.23-1.695-.42-.225-1.02-.78-.015-.795.945-.015 1.62.87 1.845 1.23 1.08 1.815 2.805 1.305 3.495.99.105-.78.42-1.305.765-1.605-2.67-.3-5.46-1.335-5.46-5.925 0-1.305.465-2.385 1.23-3.225-.12-.3-.54-1.53.12-3.18 0 0 1.005-.315 3.3 1.23.96-.27 1.98-.405 3-.405s2.04.135 3 .405c2.295-1.56 3.3-1.23 3.3-1.23.66 1.65.24 2.88.12 3.18.765.84 1.23 1.905 1.23 3.225 0 4.605-2.805 5.625-5.475 5.925.435.375.81 1.095.81 2.22 0 1.605-.015 2.895-.015 3.3 0 .315.225.69.825.57A12.02 12.02 0 0 0 24 12c0-6.63-5.37-12-12-12z" />
    </svg>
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
    <svg className={className} width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M2.01 21 23 12 2.01 3 2 10l15 2-15 2z" />
    </svg>
  );
}

function ExternalArrowIcon({ size = 13, className }: IconProps) {
  return (
    <LineIcon size={size} className={className}>
      <path d="M7 17 17 7" />
      <path d="M8 7h9v9" />
    </LineIcon>
  );
}

function CheckIcon() {
  return (
    <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="#ffffff" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="m20 6-11 11-5-5" />
    </svg>
  );
}

const FEEDBACK_OPTIONS = [
  { id: 'bug', label: 'Found a bug' },
  { id: 'features', label: 'Missing features' },
  { id: 'perf', label: 'Performance issues' },
  { id: 'ux', label: 'Hard to use' },
  { id: 'trying', label: 'Just trying it out' },
  { id: 'no-longer', label: 'No longer needed' },
] as const;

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

function CheckCircleIcon({ size = 16, className }: IconProps) {
  return (
    <LineIcon size={size} className={className}>
      <circle cx="12" cy="12" r="10" />
      <path d="m9 12 2 2 4-4" />
    </LineIcon>
  );
}

function UninstallApp() {
  const [dark] = useState<boolean>(readInitialDark);
  const [seasonalThemes, setSeasonalThemes] = useState<boolean>(() => readSeasonalThemesLocal());
  const [selectedReason, setSelectedReason] = useState<string | null>(null);
  const [details, setDetails] = useState('');
  const [honeypot, setHoneypot] = useState('');
  const [submitState, setSubmitState] = useState<'idle' | 'submitting' | 'success' | 'error'>('idle');
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  useEffect(() => {
    if ('scrollRestoration' in window.history) {
      window.history.scrollRestoration = 'manual';
    }
    window.scrollTo(0, 0);
  }, []);

  useEffect(() => subscribeSeasonalThemesPreference(setSeasonalThemes), []);

  useEffect(() => {
    const root = document.documentElement;
    root.dataset.aquaUninstallTheme = dark ? 'dark' : 'light';
    root.classList.toggle('dark', dark);
    document.body.classList.toggle('dark', dark);
  }, [dark]);

  const isOtherSelected = selectedReason === 'other';
  const selectedPreset = FEEDBACK_OPTIONS.find((option) => option.id === selectedReason) ?? null;
  const trimmedDetails = details.trim();
  const canSendFeedback =
    submitState !== 'submitting' &&
    submitState !== 'success' &&
    (Boolean(selectedPreset) || (isOtherSelected && trimmedDetails.length > 0));

  const toggleReason = (id: string) => {
    if (submitState === 'submitting' || submitState === 'success') return;
    setSelectedReason((current) => (current === id ? null : id));
    if (submitState === 'error') {
      setSubmitState('idle');
      setStatusMessage(null);
    }
  };

  const handleSubmitFeedback = async () => {
    if (!canSendFeedback) return;
    const reasonLabel = selectedPreset?.label ?? 'Other';

    setSubmitState('submitting');
    setStatusMessage(null);

    const result = await submitFeedback({
      source: 'uninstall',
      reason: reasonLabel,
      feedback: trimmedDetails,
      website: honeypot,
    });

    if (result.ok) {
      setSubmitState('success');
      setStatusMessage(result.message);
    } else {
      setSubmitState('error');
      setStatusMessage(result.message);
    }
  };

  return (
    <>
      <AquaBackground dark={dark} />

      <main className="options uninstall-main">
        <div className="uninstall-shell">
          <header className="uninstall-header">
            <div className="uninstall-logo-wrap">
              <img
                src={`${ASSET_BASE}images/brand/aqua-logo.png`}
                alt="Aqua"
                className="uninstall-logo"
                width={126}
                height={48}
              />
            </div>
            <h1 className="uninstall-title">
              See You Around! <span role="img" aria-label="waving hand">👋</span>
            </h1>
            <p className="uninstall-lede">
              Thank you for being part of Aqua&apos;s journey. Wishing you the best in yours.
            </p>
          </header>

          <section className="uninstall-feedback-card" aria-labelledby="uninstall-feedback-title">
            <div className="uninstall-feedback-head">
              <span className="uninstall-feedback-badge" aria-hidden="true">
                <FeedbackChatIcon size={20} />
              </span>
              <div className="uninstall-feedback-copy">
                <h2 id="uninstall-feedback-title" className="uninstall-feedback-title">
                  Help us improve Aqua
                </h2>
                <p className="uninstall-feedback-sub">
                  We&apos;d love to know why you&apos;re leaving. Completely optional.
                </p>
              </div>
            </div>

            <div className="uninstall-reasons-grid" role="group" aria-label="Feedback reasons">
              {FEEDBACK_OPTIONS.map((option) => {
                const isSelected = selectedReason === option.id;
                return (
                  <button
                    key={option.id}
                    type="button"
                    className={`uninstall-reason${isSelected ? ' is-selected' : ''}`}
                    aria-pressed={isSelected}
                    onClick={() => toggleReason(option.id)}
                  >
                    <span className={`uninstall-reason-icon icon-${option.id}`} aria-hidden="true">
                      <FeedbackOptionIcon id={option.id} />
                    </span>
                    <span className="uninstall-reason-label">{option.label}</span>
                    <span className={`uninstall-reason-check${isSelected ? ' is-checked' : ''}`} aria-hidden="true">
                      {isSelected && <CheckIcon />}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className={`uninstall-other-box${isOtherSelected ? ' is-selected' : ''}`}>
              <button
                type="button"
                className="uninstall-other-header"
                aria-pressed={isOtherSelected}
                onClick={() => toggleReason('other')}
              >
                <span className="uninstall-reason-icon icon-other" aria-hidden="true">
                  <MessageIcon size={16} />
                </span>
                <span className="uninstall-reason-label">Other</span>
                <span className={`uninstall-reason-check${isOtherSelected ? ' is-checked' : ''}`} aria-hidden="true">
                  {isOtherSelected && <CheckIcon />}
                </span>
              </button>
              <textarea
                id="uninstall-feedback-details"
                className="uninstall-other-textarea"
                rows={2}
                value={details}
                maxLength={FEEDBACK_MAX_LENGTH}
                disabled={submitState === 'submitting' || submitState === 'success'}
                aria-label="Other feedback reason"
                placeholder={
                  isOtherSelected
                    ? 'Please tell us your reason...'
                    : 'Tell us your reason...'
                }
                onChange={(event) => {
                  const nextValue = event.target.value;
                  setDetails(nextValue);
                  if (submitState === 'error') {
                    setSubmitState('idle');
                    setStatusMessage(null);
                  }
                  if (nextValue.trim().length > 0 && selectedReason === null) {
                    setSelectedReason('other');
                  }
                }}
              />
            </div>

            <div className="uninstall-honeypot" aria-hidden="true">
              <label htmlFor="uninstall-feedback-website">Website</label>
              <input
                id="uninstall-feedback-website"
                name="website"
                type="text"
                tabIndex={-1}
                autoComplete="off"
                value={honeypot}
                onChange={(event) => setHoneypot(event.target.value)}
              />
            </div>

            <div className="uninstall-feedback-actions">
              <button
                type="button"
                className={`uninstall-send-btn${
                  submitState === 'success' ? ' is-success' : !canSendFeedback ? ' is-disabled' : ''
                }`}
                disabled={!canSendFeedback}
                aria-busy={submitState === 'submitting'}
                onClick={handleSubmitFeedback}
              >
                {submitState === 'submitting' ? (
                  <>
                    <span className="uninstall-send-spinner" aria-hidden="true" />
                    <span>Sending...</span>
                  </>
                ) : submitState === 'success' ? (
                  <>
                    <CheckCircleIcon size={16} />
                    <span>Thank you for your feedback!</span>
                  </>
                ) : (
                  <>
                    <span>Send Feedback</span>
                    <SendIcon size={15} />
                  </>
                )}
              </button>
            </div>

            {submitState === 'error' && statusMessage && (
              <p className="uninstall-feedback-error" role="alert">
                {statusMessage}
              </p>
            )}
          </section>

          <nav className="uninstall-privacy-pills" aria-label="Privacy and data information">
            <a
              href={PRIVACY_POLICY_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="uninstall-privacy-pill pill-green"
            >
              <LaptopIcon size={16} />
              <span>Local Data Cleared</span>
              <ExternalArrowIcon size={13} />
            </a>
            <a
              href={PRIVACY_POLICY_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="uninstall-privacy-pill pill-blue"
            >
              <GitHubIcon size={16} />
              <span>GitHub Files Preserved</span>
              <ExternalArrowIcon size={13} />
            </a>
            <a
              href={PRIVACY_POLICY_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="uninstall-privacy-pill pill-violet"
            >
              <ShieldCheckIcon size={16} />
              <span>Privacy Policy</span>
              <ExternalArrowIcon size={13} />
            </a>
          </nav>

          <a
            href={aquaChromeWebStoreUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="uninstall-reinstall-btn"
            title="Reinstall Aqua from the Chrome Web Store"
          >
            <img
              src={`${ASSET_BASE}images/ui/chrome-web-store.png`}
              alt=""
              width={20}
              height={20}
              aria-hidden="true"
            />
            <span>Reinstall Aqua</span>
            <span className="uninstall-reinstall-arrow" aria-hidden="true">→</span>
          </a>

          <div className="uninstall-dev-banner">
            <span aria-hidden="true">✦ <span role="img" aria-label="Developer">👨‍💻</span></span>
            <span>
              Built by an <IndiaFlag width={15} height={10} /> Indian student developer — A student never wants your data.{' '}
              <MonochromeLock size={11} />
            </span>
          </div>

          <footer className="uninstall-footer">
            <h2 className="uninstall-connect-label">CONNECT WITH THE DEVELOPER</h2>
            <div className="uninstall-socials">
              <a
                className="uninstall-social-pill"
                href={`mailto:${FEEDBACK_EMAIL}`}
                aria-label="Email TechBoy at techboy02a@gmail.com"
                title="Email TechBoy — opens your email app"
              >
                <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
                  <path fill="#4285F4" d="M22 6.5V18a2 2 0 0 1-2 2h-2V10.6l-6 4.5-6-4.5V20H4a2 2 0 0 1-2-2V6.5a2 2 0 0 1 3.2-1.6L12 10l6.8-5.1A2 2 0 0 1 22 6.5Z" />
                  <path fill="#34A853" d="M18 10.6V20h2a2 2 0 0 0 2-2V7.6l-4 3Z" />
                  <path fill="#FBBC05" d="M2 7.6V18a2 2 0 0 0 2 2h2v-9.4l-4-3Z" />
                  <path fill="#EA4335" d="M18.8 4.9 12 10 5.2 4.9A2 2 0 0 0 2 6.5v1.1l10 7.5 10-7.5V6.5a2 2 0 0 0-3.2-1.6Z" />
                  <path fill="#C5221F" d="M2 6.5v1.1l4 3V4.9A2 2 0 0 0 2 6.5Z" />
                </svg>
                <span>Gmail</span>
              </a>
              <a
                className="uninstall-social-pill"
                href={DEVELOPER_GITHUB_URL}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Visit the developer's GitHub profile"
                title="GitHub — github.com/chimataraghuram"
              >
                <GitHubIcon size={14} />
                <span>GitHub</span>
              </a>
              <a
                className="uninstall-social-pill"
                href={DEVELOPER_LINKEDIN_URL}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Visit the developer's LinkedIn profile"
                title="LinkedIn — linkedin.com/in/chimataraghuram"
              >
                <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
                  <rect width="24" height="24" rx="4" fill="#0A66C2" />
                  <path fill="#FFFFFF" d="M7.6 9.6H4.9v8.8h2.7V9.6ZM6.25 5.4a1.57 1.57 0 1 0 0 3.14 1.57 1.57 0 0 0 0-3.14ZM19.1 18.4h-2.7v-4.6c0-1.1-.02-2.5-1.52-2.5-1.52 0-1.76 1.19-1.76 2.42v4.68H10.4V9.6h2.6v1.2h.04c.36-.69 1.24-1.42 2.56-1.42 2.74 0 3.5 1.8 3.5 4.14v4.88Z" />
                </svg>
                <span>LinkedIn</span>
              </a>
            </div>
            <p className="uninstall-cooked">
              <span className="uninstall-cooked-line" aria-hidden="true" />
              <span>COOKED BY RAGHU <span aria-hidden="true">❤️</span></span>
              <span className="uninstall-cooked-line right" aria-hidden="true" />
            </p>
          </footer>
        </div>
      </main>

      <WinterEffects variant="page" enabled={seasonalThemes} />
    </>
  );
}

createRoot(document.getElementById('root')!).render(<UninstallApp />);
