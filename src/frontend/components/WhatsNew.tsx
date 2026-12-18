import { useEffect, useId, useRef, useState } from 'react';
import { aquaRelease } from '../../shared/release';

function claim(surface: 'aqua' | 'popup'): Promise<boolean> {
  if (typeof chrome === 'undefined' || !chrome.runtime?.id) return Promise.resolve(false);
  return chrome.runtime.sendMessage({ type: 'CLAIM_RELEASE', surface }).then(result => Boolean(result?.show));
}

export default function WhatsNew({ surface, auto = true }: { surface: 'aqua' | 'popup'; auto?: boolean }) {
  const [open, setOpen] = useState(false);
  const [compact, setCompact] = useState(false);
  const [hover, setHover] = useState(false);
  const [focus, setFocus] = useState(false);
  const id = useId();
  const trigger = useRef<HTMLButtonElement>(null);
  const autoOpened = useRef(false);
  useEffect(() => {
    const timer = setTimeout(() => setCompact(true), 3000);
    return () => clearTimeout(timer);
  }, []);
  useEffect(() => {
    if (!auto) return;
    let active = true;
    void claim(surface).then(show => {
      if (active && show) {
        autoOpened.current = true;
        setOpen(true);
      }
    }).catch(() => {});
    return () => { active = false; };
  }, [surface, auto]);
  useEffect(() => {
    if (!open || !autoOpened.current || surface !== 'popup' || hover || focus) return;
    const timer = setTimeout(() => setOpen(false), 8000);
    return () => clearTimeout(timer);
  }, [open, surface, hover, focus]);
  function close() {
    setOpen(false);
    trigger.current?.focus();
  }
  return (
    <div className={'whats-new whats-new-' + surface} data-compact={compact}
      onKeyDown={event => { if (event.key === 'Escape' && open) { event.stopPropagation(); close(); } }}>
      <button ref={trigger} type="button" className="secondary whats-new-trigger" aria-label="What’s New"
        aria-expanded={open} aria-controls={open ? id : undefined}
        onClick={() => { autoOpened.current = false; setOpen(!open); }}>
        <span aria-hidden="true">✨</span><span className="whats-new-label">What’s New</span>
      </button>
      {open && <section id={id} className="whats-new-panel" aria-labelledby={id + '-title'}
        onPointerEnter={() => setHover(true)} onPointerLeave={() => setHover(false)}
        onFocus={() => setFocus(true)} onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) setFocus(false); }}>
        <div className="whats-new-heading">
          <h2 id={id + '-title'}>What’s New <small>v{aquaRelease.version}</small></h2>
          <button type="button" className="secondary" aria-label="Close release notes" onClick={close}>×</button>
        </div>
        {aquaRelease.publishedOn ? <time dateTime={aquaRelease.publishedOn}>{aquaRelease.publishedOn}</time> : <small>Release date pending</small>}
        <ul>{aquaRelease.highlights.map(({ icon, title, detail }) => (
          <li key={title}><span aria-hidden="true">{icon}</span><div><strong>{title}</strong><div>{detail}</div></div></li>
        ))}</ul>
        <button type="button" className="secondary whats-new-okay" onClick={close}>Okay</button>
      </section>}
    </div>
  );
}
