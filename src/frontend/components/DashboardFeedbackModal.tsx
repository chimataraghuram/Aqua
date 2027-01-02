import { useEffect, useRef, useState, type ReactNode } from 'react';
import { FEEDBACK_MAX_LENGTH, submitFeedback } from '../../shared/feedback';
import './DashboardFeedbackModal.css';

interface DashboardFeedbackModalProps {
  open: boolean;
  onClose: () => void;
}

const CATEGORIES = [
  { id: 'bug', label: 'Report a bug' },
  { id: 'feature', label: 'Suggest a feature' },
  { id: 'performance', label: 'Performance issue' },
  { id: 'sync', label: 'Sync issue' },
  { id: 'ui', label: 'UI/UX suggestion' },
  { id: 'general', label: 'General feedback' },
] as const;

const SUCCESS_RESET_MS = 10000;

function CategoryIcon({ id }: { id: string }): ReactNode {
  const props = {
    width: 20,
    height: 20,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 2,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    'aria-hidden': true,
  };
  switch (id) {
    case 'bug':
      return (
        <svg {...props}>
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
        </svg>
      );
    case 'feature':
      return (
        <svg {...props}>
          <path d="M15 14c.2-1 .7-1.7 1.5-2.5 1-.9 1.5-2.2 1.5-3.5A6 6 0 0 0 6 8c0 1 .2 2.2 1.5 3.5.7.7 1.3 1.5 1.5 2.5" />
          <path d="M9 18h6" />
          <path d="M10 22h4" />
        </svg>
      );
    case 'performance':
      return (
        <svg {...props}>
          <path d="M13 2 3 14h9l-1 8 10-12h-9l1-8Z" fill="currentColor" stroke="none" />
        </svg>
      );
    case 'sync':
      return (
        <svg {...props}>
          <path d="M3 12a9 9 0 0 1 15-6.7L21 8" />
          <path d="M21 3v5h-5" />
          <path d="M21 12a9 9 0 0 1-15 6.7L3 16" />
          <path d="M8 16H3v5" />
        </svg>
      );
    case 'ui':
      return (
        <svg {...props}>
          <circle cx="13.5" cy="6.5" r=".5" fill="currentColor" />
          <circle cx="17.5" cy="10.5" r=".5" fill="currentColor" />
          <circle cx="8.5" cy="7.5" r=".5" fill="currentColor" />
          <circle cx="6.5" cy="12.5" r=".5" fill="currentColor" />
          <path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.926 0 1.648-.746 1.648-1.688 0-.437-.18-.835-.437-1.125-.29-.289-.438-.652-.438-1.125a1.64 1.64 0 0 1 1.668-1.668h1.996c3.051 0 5.555-2.503 5.555-5.554C21.965 6.012 17.461 2 12 2z" />
        </svg>
      );
    default:
      return (
        <svg {...props}>
          <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
          <path d="M8 10h.01" />
          <path d="M12 10h.01" />
          <path d="M16 10h.01" />
        </svg>
      );
  }
}

export default function DashboardFeedbackModal({ open, onClose }: DashboardFeedbackModalProps) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [message, setMessage] = useState('');
  const [honeypot, setHoneypot] = useState('');
  const [submitState, setSubmitState] = useState<'idle' | 'submitting' | 'success' | 'error'>('idle');
  const [errorText, setErrorText] = useState<string | null>(null);
  const resetTimerRef = useRef<number | null>(null);
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  const clearResetTimer = () => {
    if (resetTimerRef.current !== null) {
      window.clearTimeout(resetTimerRef.current);
      resetTimerRef.current = null;
    }
  };

  const resetForm = () => {
    clearResetTimer();
    setSelectedId(null);
    setMessage('');
    setHoneypot('');
    setSubmitState('idle');
    setErrorText(null);
  };

  useEffect(() => {
    if (!open) {
      clearResetTimer();
      return undefined;
    }

    const prevActive = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    closeBtnRef.current?.focus();

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onCloseRef.current();
      }
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      window.removeEventListener('keydown', onKeyDown);
      clearResetTimer();
      prevActive?.focus();
    };
  }, [open]);

  if (!open) return null;

  const selectedCategory = CATEGORIES.find((c) => c.id === selectedId) ?? null;
  const requiresMessage =
    selectedCategory !== null &&
    (selectedCategory.id === 'feature' ||
      selectedCategory.id === 'ui' ||
      selectedCategory.id === 'general');
  const trimmed = message.trim();
  const canSubmit =
    submitState !== 'submitting' &&
    submitState !== 'success' &&
    selectedCategory !== null &&
    (!requiresMessage || trimmed.length > 0);

  const handleSubmit = async () => {
    if (!canSubmit || !selectedCategory) return;
    setSubmitState('submitting');
    setErrorText(null);

    const result = await submitFeedback({
      source: 'dashboard',
      reason: selectedCategory.label,
      feedback: trimmed,
      website: honeypot,
    });

    if (result.ok) {
      setSubmitState('success');
      clearResetTimer();
      resetTimerRef.current = window.setTimeout(() => {
        resetForm();
      }, SUCCESS_RESET_MS);
    } else {
      setSubmitState('error');
      setErrorText(result.message);
    }
  };

  const iconSrc =
    typeof chrome !== 'undefined' && chrome.runtime?.getURL
      ? chrome.runtime.getURL('assets/icons/icon128.png')
      : '/assets/icons/icon128.png';

  return (
    <div
      className="dfb-backdrop"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        className="dfb-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="dfb-title"
        aria-describedby="dfb-subtitle"
      >
        <button
          ref={closeBtnRef}
          type="button"
          className="dfb-close"
          aria-label="Close feedback modal"
          onClick={onClose}
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true">
            <path d="M18 6 6 18" />
            <path d="m6 6 12 12" />
          </svg>
        </button>

        <div className="dfb-icon-badge">
          <img src={iconSrc} alt="Aqua" width={36} height={36} />
        </div>

        <h2 id="dfb-title" className="dfb-title">
          <span className="dfb-title-accent">Aqua</span> Feedback
        </h2>
        <p id="dfb-subtitle" className="dfb-subtitle">
          Help us make Aqua even better! <span aria-hidden="true">💙</span>
        </p>

        <p className="dfb-section-label">What would you like to share?</p>

        <div className="dfb-grid" role="group" aria-label="Feedback categories">
          {CATEGORIES.map((cat) => {
            const isSelected = selectedId === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                className={`dfb-cat cat-${cat.id}${isSelected ? ' is-selected' : ''}`}
                aria-pressed={isSelected}
                disabled={submitState === 'submitting' || submitState === 'success'}
                onClick={() => {
                  setSelectedId((prev) => (prev === cat.id ? null : cat.id));
                  if (submitState === 'error') {
                    setSubmitState('idle');
                    setErrorText(null);
                  }
                }}
              >
                {isSelected && (
                  <span className="dfb-cat-check" aria-hidden="true">
                    <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="#ffffff" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="m20 6-11 11-5-5" />
                    </svg>
                  </span>
                )}
                <span className="dfb-cat-icon" aria-hidden="true">
                  <CategoryIcon id={cat.id} />
                </span>
                <span className="dfb-cat-label">{cat.label}</span>
              </button>
            );
          })}
        </div>

        <div className="dfb-textarea-wrap">
          <textarea
            className="dfb-textarea"
            rows={3}
            value={message}
            maxLength={FEEDBACK_MAX_LENGTH}
            disabled={submitState === 'submitting' || submitState === 'success'}
            aria-label="Feedback message"
            placeholder={
              requiresMessage
                ? 'Please share your feedback to continue...'
                : 'Share your feedback with us...'
            }
            onChange={(event) => {
              setMessage(event.target.value);
              if (submitState === 'error') {
                setSubmitState('idle');
                setErrorText(null);
              }
            }}
          />
          <span className="dfb-counter" aria-live="polite">
            {message.length.toLocaleString()} / {FEEDBACK_MAX_LENGTH.toLocaleString()}
          </span>
        </div>

        <div className="dfb-honeypot" aria-hidden="true">
          <label htmlFor="dfb-website">Website</label>
          <input
            id="dfb-website"
            name="website"
            type="text"
            tabIndex={-1}
            autoComplete="off"
            value={honeypot}
            onChange={(event) => setHoneypot(event.target.value)}
          />
        </div>

        {submitState === 'error' && errorText && (
          <p className="dfb-error" role="alert">
            {errorText}
          </p>
        )}

        {submitState === 'success' && (
          <p className="dfb-success" role="status">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <circle cx="12" cy="12" r="10" />
              <path d="m9 12 2 2 4-4" />
            </svg>
            <span>Thank you for your feedback!</span>
          </p>
        )}

        <div className="dfb-footer">
          <div className="dfb-actions">
            <button type="button" className="dfb-btn dfb-btn-cancel" onClick={onClose}>
              Cancel
            </button>
            <button
              type="button"
              className="dfb-btn dfb-btn-send"
              disabled={!canSubmit}
              aria-busy={submitState === 'submitting'}
              onClick={handleSubmit}
            >
              {submitState === 'submitting' ? (
                <>
                  <span className="dfb-spinner" aria-hidden="true" />
                  <span>Sending...</span>
                </>
              ) : (
                <>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                    <path d="M2.01 21 23 12 2.01 3 2 10l15 2-15 2z" />
                  </svg>
                  <span>Send Feedback</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
