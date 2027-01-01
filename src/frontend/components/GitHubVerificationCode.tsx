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
    const tick = () => setRemainingMs(Math.max(0, expiresAt - Date.now()));
    tick();
    const timer = window.setInterval(tick, 1000);
    return () => window.clearInterval(timer);
  }, [expiresAt]);

  if (connection?.status !== 'pending') return null;

  const expired = remainingMs <= 0 || Date.now() >= connection.expiresAt;
  const deviceUrl = `${VERIFICATION_URL}?user_code=${encodeURIComponent(connection.userCode)}`;
  const codeChars = connection.userCode.split('');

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
    <section className="gh-verify-card gh-verify-v2 motion-reveal" aria-labelledby="gh-verify-title">
      <div className="gh-verify-brand-row" aria-hidden="true">
        <span className="gh-verify-brand-aqua">
          <img src="/assets/icons/icon128.png" alt="" width={48} height={48} />
        </span>
        <span className="gh-verify-link-icon">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
            <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
            <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
          </svg>
        </span>
        <span className="gh-verify-brand-gh">
          <svg width="44" height="44" viewBox="0 0 24 24" fill="currentColor">
            <path d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0 1 12 6.844a9.59 9.59 0 0 1 2.504.337c1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0 0 22 12.017C22 6.484 17.522 2 12 2Z" />
          </svg>
        </span>
      </div>

      <h3 id="gh-verify-title" className="gh-verify-heading-v2">
        <span className="gh-verify-title-accent">Connect</span> to GitHub
      </h3>
      <p className="gh-verify-subtitle-v2">
        Use the verification code below to connect Aqua with your GitHub account.
      </p>

      <div className="gh-verify-notice-v2" role="note">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <circle cx="12" cy="12" r="10" />
          <line x1="12" y1="16" x2="12" y2="12" />
          <line x1="12" y1="8" x2="12.01" y2="8" />
        </svg>
        <span>Your GitHub connection code will not be sent to your phone or SMS.</span>
      </div>

      {expired ? (
        <div className="gh-verify-expired" role="alert">
          <p>This verification code has expired.</p>
          {onRestart && (
            <button type="button" className="gh-verify-cta-v2" onClick={onRestart}>
              Generate New Code
            </button>
          )}
        </div>
      ) : (
        <>
          <div className="gh-verify-code-panel">
            <span className="gh-verify-code-label-v2">Verification Code</span>
            <div className="gh-verify-code-row-v2">
              <div className="gh-verify-tiles" aria-label={`Verification code ${connection.userCode}`}>
                {codeChars.map((ch, idx) =>
                  ch === '-' ? (
                    <span key={idx} className="gh-verify-dash" aria-hidden="true">–</span>
                  ) : (
                    <span key={idx} className="gh-verify-tile">{ch}</span>
                  ),
                )}
              </div>
              <button
                type="button"
                className="gh-verify-copy-pill"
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
            <div className="gh-verify-countdown-v2" aria-live="off">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <circle cx="12" cy="12" r="10" />
                <polyline points="12 6 12 12 16 14" />
              </svg>
              <span>Expires in {formatCountdown(remainingMs)}</span>
            </div>
          </div>

          <button
            type="button"
            className="gh-verify-cta-v2"
            style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: '9px' }}
            onClick={() => void handleCopyAndContinue()}
          >
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
              <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
            </svg>
            <span>Copy &amp; Continue to GitHub</span>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <path d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0 1 12 6.844a9.59 9.59 0 0 1 2.504.337c1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0 0 22 12.017C22 6.484 17.522 2 12 2Z" />
            </svg>
          </button>

          {feedback && (
            <p className={`gh-verify-feedback${feedback.ok ? ' is-ok' : ' is-err'}`} role="status">
              {feedback.text}
            </p>
          )}

          <p className="gh-verify-footnote-v2">
        GitHub authorizes the account currently selected in this browser. To connect a different account, use GitHub’s profile menu to switch accounts before approving this code. Aqua does not switch or sign out of GitHub for you.
          </p>
        </>
      )}
    </section>
  );
}
