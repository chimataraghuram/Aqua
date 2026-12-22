import { useEffect, useState } from 'react';
import type { GitHubConnectionState } from '../../shared/types';

const VERIFICATION_URL = 'https://github.com/login/device';

function formatCountdown(ms: number): string {
  const totalSeconds = Math.max(0, Math.ceil(ms / 1000));
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export default function GitHubVerificationCode({
  connection,
  onRestart,
}: {
  connection?: GitHubConnectionState;
  onRestart?: () => void;
}) {
  const expiresAt = connection?.status === 'pending' ? connection.expiresAt : undefined;
  const [totalMs, setTotalMs] = useState<number>(() =>
    expiresAt !== undefined ? Math.max(1, expiresAt - Date.now()) : 1,
  );
  const [remainingMs, setRemainingMs] = useState<number>(() =>
    expiresAt !== undefined ? Math.max(0, expiresAt - Date.now()) : 0,
  );
  const [feedback, setFeedback] = useState<{ text: string; ok: boolean } | null>(null);

  useEffect(() => {
    setFeedback(null);
    if (expiresAt === undefined) {
      setRemainingMs(0);
      return;
    }
    const initial = Math.max(1, expiresAt - Date.now());
    setTotalMs(initial);
    const tick = () => setRemainingMs(Math.max(0, expiresAt - Date.now()));
    tick();
    const timer = window.setInterval(tick, 1000);
    return () => window.clearInterval(timer);
  }, [expiresAt]);

  if (connection?.status !== 'pending') return null;

  const expired = remainingMs <= 0 || Date.now() >= connection.expiresAt;
  const deviceUrl = `${VERIFICATION_URL}?user_code=${encodeURIComponent(connection.userCode)}`;

  const copyCode = async (): Promise<boolean> => {
    if (expired) return false;
    try {
      await navigator.clipboard.writeText(connection.userCode);
      setFeedback({ text: 'Code copied!', ok: true });
      return true;
    } catch {
      setFeedback({ text: 'Could not copy automatically. Select and copy the code manually.', ok: false });
      return false;
    }
  };

  const handleCopyAndContinue = async () => {
    if (expired) return;
    const copied = await copyCode();
    if (copied) {
      setFeedback({ text: 'Code copied! Opening GitHub…', ok: true });
    }
    if (typeof chrome !== 'undefined' && chrome.tabs?.create) {
      void chrome.tabs.create({ url: deviceUrl });
    } else {
      window.open(deviceUrl, '_blank', 'noopener,noreferrer');
    }
  };

  return (
    <section className="gh-verify-card motion-reveal" aria-labelledby="gh-verify-title">
      <div className="gh-verify-logos" aria-hidden="true">
        <span className="gh-verify-logo-tile is-aqua">
          <img src="/assets/icons/icon48.png" alt="" width={28} height={28} />
        </span>
        <span className="gh-verify-link-connector">
          <i />
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
            <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
          </svg>
          <i />
        </span>
        <span className="gh-verify-logo-tile">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor">
            <path d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0 1 12 6.844a9.59 9.59 0 0 1 2.504.337c1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0 0 22 12.017C22 6.484 17.522 2 12 2Z" />
          </svg>
        </span>
      </div>

      <h3 id="gh-verify-title" className="gh-verify-heading">
        Connect <span>Aqua</span> to GitHub
      </h3>
      <p className="gh-verify-subtitle">
        One quick verification to link your GitHub account with Aqua.
      </p>

      <div className="gh-verify-notice" role="note">
        <span aria-hidden="true">ℹ️</span>
        <span>Your verification code is shown here. It is <strong>not</strong> sent by SMS or email.</span>
      </div>

      {expired ? (
        <div className="gh-verify-expired" role="alert">
          <p>This verification code has expired.</p>
          {onRestart && (
            <button type="button" className="gh-verify-primary-btn" onClick={onRestart}>
              Generate New Code
            </button>
          )}
        </div>
      ) : (
        <>
          <div className="gh-verify-code-box">
            <span className="gh-verify-code-label">YOUR GITHUB VERIFICATION CODE</span>
            <div className="gh-verify-code-row">
              <code className="gh-verify-code">{connection.userCode}</code>
              <button
                type="button"
                className="gh-verify-copy-btn"
                aria-label="Copy verification code"
                title="Copy code"
                onClick={() => void copyCode()}
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
                  <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
                </svg>
                <span>Copy</span>
              </button>
            </div>
            <div className="gh-verify-countdown" aria-live="off">
              ⏱ Expires in <strong>{formatCountdown(remainingMs)}</strong>
            </div>
            <div className="gh-verify-progress" aria-hidden="true">
              <div
                className="gh-verify-progress-bar"
                style={{ width: `${Math.min(100, Math.max(0, (remainingMs / totalMs) * 100))}%` }}
              />
            </div>
          </div>

          <button
            type="button"
            className="gh-verify-primary-btn"
            onClick={() => void handleCopyAndContinue()}
          >
            <span>Copy Code &amp; Continue to GitHub</span>
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
              <polyline points="15 3 21 3 21 9" />
              <line x1="10" y1="14" x2="21" y2="3" />
            </svg>
          </button>

          {feedback && (
            <p className={`gh-verify-feedback${feedback.ok ? ' is-ok' : ' is-err'}`} role="status">
              {feedback.text}
            </p>
          )}

          <ol className="gh-verify-steps">
            <li className="is-active">
              <span className="gh-verify-step-circle" aria-hidden="true">
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="8" y="2" width="8" height="4" rx="1" />
                  <path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2" />
                </svg>
              </span>
              <div className="gh-verify-step-text">
                <strong>STEP 1</strong>
                <small>Copy your verification code.</small>
              </div>
            </li>
            <li className="gh-verify-step-line is-active" aria-hidden="true" />
            <li>
              <span className="gh-verify-step-circle" aria-hidden="true">
                <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0 1 12 6.844a9.59 9.59 0 0 1 2.504.337c1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0 0 22 12.017C22 6.484 17.522 2 12 2Z" />
                </svg>
              </span>
              <div className="gh-verify-step-text">
                <strong>STEP 2</strong>
                <small>Continue to GitHub.</small>
              </div>
            </li>
            <li className="gh-verify-step-line" aria-hidden="true" />
            <li>
              <span className="gh-verify-step-circle" aria-hidden="true">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
                  <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
                </svg>
              </span>
              <div className="gh-verify-step-text">
                <strong>STEP 3</strong>
                <small>Paste the code &amp; authorise Aqua.</small>
              </div>
            </li>
          </ol>

          <div className="gh-verify-waiting" role="status">
            <span className="gh-verify-spinner" aria-hidden="true" />
            <span>Waiting for GitHub authorisation…</span>
          </div>
        </>
      )}
    </section>
  );
}
