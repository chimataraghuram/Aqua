import { useEffect, useId, useRef, useState } from 'react';
import { aquaRelease } from '../../shared/release';

const announcementDuration = 8000;

function claim(surface: 'aqua' | 'popup'): Promise<boolean> {
  if (typeof chrome === 'undefined' || !chrome.runtime?.id) return Promise.resolve(false);
  return chrome.runtime.sendMessage({ type: 'CLAIM_RELEASE', surface }).then(result => Boolean(result?.show));
}

export default function WhatsNew({ surface, forceCompact = false }: { surface: 'aqua' | 'popup'; forceCompact?: boolean }) {
  const [open, setOpen] = useState(false);
  const [showLabel, setShowLabel] = useState(false);
  const [autoOpened, setAutoOpened] = useState(false);
  const [hover, setHover] = useState(false);
  const [focus, setFocus] = useState(false);
  const id = useId();
  const trigger = useRef<HTMLButtonElement>(null);
  const interacted = useRef(false);
  const announcement = useRef<Promise<boolean>>(null);
  const popup = surface === 'popup';
  const compact = popup && (forceCompact || !showLabel);

  useEffect(() => {
    let active = true;
    announcement.current ??= claim(surface);
    void announcement.current.then(show => {
      if (!active || !show || interacted.current) return;
      setAutoOpened(true);
      setShowLabel(true);
      setOpen(true);
    }).catch(() => {});
    return () => { active = false; };
  }, [surface]);

  useEffect(() => {
    if (!popup || !showLabel) return;
    const timer = setTimeout(() => setShowLabel(false), announcementDuration);
    return () => clearTimeout(timer);
  }, [popup, showLabel]);

  useEffect(() => {
    if (!popup || !open || !autoOpened || hover || focus) return;
    const timer = setTimeout(() => setOpen(false), announcementDuration);
    return () => clearTimeout(timer);
  }, [popup, open, autoOpened, hover, focus]);

  function close() {
    setOpen(false);
    setAutoOpened(false);
    trigger.current?.focus();
  }

  return (
    <div className={'whats-new whats-new-' + surface} data-compact={compact} data-open={open} data-fresh={autoOpened}
      onKeyDown={event => { if (event.key === 'Escape' && open) { event.stopPropagation(); close(); } }}>
      <button ref={trigger} type="button" className="secondary whats-new-trigger" aria-label="What’s New"
        data-release={/^\d+\.(?:0|5)\.0$/.test(aquaRelease.version) ? 'major' : 'standard'}
        aria-expanded={open} aria-controls={id}
        onClick={() => {
          interacted.current = true;
          if (open) close();
          else {
            setAutoOpened(false);
            setOpen(true);
          }
        }}>
        <span aria-hidden="true">✨</span><span className="whats-new-label">What’s New</span>
      </button>
      <section id={id} className="whats-new-panel" aria-labelledby={id + '-title'} inert={!open}
        onPointerEnter={() => setHover(true)} onPointerLeave={() => setHover(false)}
        onFocus={() => setFocus(true)} onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) setFocus(false); }}>
        <div className="whats-new-panel-content">
          <div className="whats-new-heading">
            <span className="whats-new-header-icon" aria-hidden="true" style={{ fontSize: '18px', lineHeight: 1 }}>✨</span>
            <div className="whats-new-title-group">
              <h2 id={id + '-title'}>What’s new in Aqua</h2>
              <span
                className="whats-new-version"
                data-category={/^\d+\.0\.0$/.test(aquaRelease.version) ? 'major' : /\.0$/.test(aquaRelease.version) ? 'milestone' : 'patch'}
                data-fresh={autoOpened}
              >
                v{aquaRelease.version}
              </span>
            </div>
            <button type="button" className="secondary whats-new-close" aria-label="Close release notes" onClick={close}>×</button>
          </div>
          <ul className="whats-new-features">{aquaRelease.highlights.slice(0, 3).map(({ title, detail }, index) => (
            <li key={title}>
              <span className={`whats-new-feature-icon is-${index === 0 ? 'blue' : index === 1 ? 'green' : 'purple'}`} aria-hidden="true">
                {index === 0 ? (
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M21 12a9 9 0 1 1-2.64-6.36L21 8" />
                    <path d="M21 3v5h-5" />
                  </svg>
                ) : index === 1 ? (
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z" />
                    <path d="m9 12 2 2 4-4" />
                  </svg>
                ) : (
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M12 3l1.9 5.8a2 2 0 0 0 1.3 1.3L21 12l-5.8 1.9a2 2 0 0 0-1.3 1.3L12 21l-1.9-5.8a2 2 0 0 0-1.3-1.3L3 12l5.8-1.9a2 2 0 0 0 1.3-1.3L12 3Z" />
                  </svg>
                )}
              </span>
              <div className="whats-new-feature-text"><strong>{title}</strong><p>{detail}</p></div>
            </li>
          ))}</ul>
          <div className="whats-new-footer">
            <button type="button" className="whats-new-okay" onClick={close}>Got it!</button>
          </div>
        </div>
      </section>
    </div>
  );
}
