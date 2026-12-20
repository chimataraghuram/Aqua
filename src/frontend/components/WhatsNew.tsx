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
    if (!popup) return;
    let active = true;
    announcement.current ??= claim('popup');
    void announcement.current.then(show => {
      if (!active || !show || interacted.current) return;
      setAutoOpened(true);
      setShowLabel(true);
      setOpen(true);
    }).catch(() => {});
    return () => { active = false; };
  }, [popup]);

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
            <h2 id={id + '-title'}>What’s New</h2>
            <span className="whats-new-version">v{aquaRelease.version}</span>
            <button type="button" className="secondary whats-new-close" aria-label="Close release notes" onClick={close}>×</button>
          </div>
          <div className="whats-new-date">
            {aquaRelease.publishedOn ? <time dateTime={aquaRelease.publishedOn}>{aquaRelease.publishedOn}</time> : 'Release date pending'}
          </div>
          <ul>{aquaRelease.highlights.slice(0, 3).map(({ icon, title, detail }) => (
            <li key={title}>
              <span className="whats-new-feature-icon" aria-hidden="true">{icon}</span>
              <div><strong>{title}</strong><p>{detail}</p></div>
            </li>
          ))}</ul>
          <button type="button" className="whats-new-okay" onClick={close}>Okay</button>
        </div>
      </section>
    </div>
  );
}
