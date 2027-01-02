import { useEffect, useMemo, useRef, useState } from 'react';
import type { AchievementDefinition, AchievementEvent, StoredAchievement } from '../../shared/achievements';
import { ACHIEVEMENTS, achievementDefinition } from '../../shared/achievements';
import { aquaIdentity } from '../../shared/identity';
import './AchievementExperience.css';

const artwork = import.meta.glob('../../assets/achievements/*.png', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;
const faceUrl = (image: string, face: 'front' | 'back') => artwork[`../../assets/achievements/${image}-${face}.png`] || '';
const milestoneValue = (item: AchievementDefinition, value: number) => Math.min(100, Math.round(value / item.threshold * 100));
const earnedAtText = (timestamp: number | null | undefined) => timestamp && Number.isFinite(timestamp)
  ? new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric' }).format(timestamp)
  : 'Earned date unavailable';

function AchievementFace({ item, face, earnedAt, lazy = true }: { item: AchievementDefinition; face: 'front' | 'back'; earnedAt?: number | null; lazy?: boolean }) {
  const datePosition = item.dateMask === 'beginner' ? 0.695
    : item.image === 'master-streak-10-years' ? 0.71
      : item.image === 'master-problems-10000' ? 0.728
        : item.image === 'master-problems-5000' ? 0.743 : 0.77;
  return (
    <span className={`aqua-achievement-face is-${face}`}>
      <img src={faceUrl(item.image, face)} alt="" draggable={false} loading={lazy ? 'lazy' : 'eager'} />
      {face === 'back' && earnedAt && <span className={`aqua-achievement-earned-date is-${item.tier}`} style={{ top: `${datePosition * 100}%` }}>{earnedAtText(earnedAt)}</span>}
      {face === 'back' && !earnedAt && <span className="aqua-achievement-earned-date is-unavailable" style={{ top: `${datePosition * 100}%` }}>Earned date unavailable</span>}
    </span>
  );
}

function AchievementViewer({ item, earnedAt, userName, onClose }: { item: AchievementDefinition; earnedAt: number | null; userName: string; onClose: () => void }) {
  const closeRef = useRef<HTMLButtonElement>(null);
  const [reducedMotion, setReducedMotion] = useState(() => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false);
  const [hidden, setHidden] = useState(document.hidden);
  const [paused, setPaused] = useState(false);
  const [manualSide, setManualSide] = useState<'front' | 'back'>('front');
  const [status, setStatus] = useState('');
  const dialogRef = useRef<HTMLDivElement>(null);
  const autoRotate = !reducedMotion && !hidden && !paused;
  const tierLabel = item.tier === 'beginner' ? 'One Star · Beginner' : item.tier === 'advanced' ? 'Two Stars · Advanced' : 'Three Stars · Master';

  useEffect(() => {
    closeRef.current?.focus();
    const motion = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    const updateMotion = () => setReducedMotion(motion?.matches ?? false);
    const updateVisibility = () => setHidden(document.hidden);
    const keydown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') { event.preventDefault(); onClose(); return; }
      if (event.key !== 'Tab' || !dialogRef.current) return;
      const controls = Array.from(dialogRef.current.querySelectorAll<HTMLElement>('button:not([disabled]), a[href]'));
      if (!controls.length) return;
      const first = controls[0];
      const last = controls[controls.length - 1];
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    };
    motion?.addEventListener?.('change', updateMotion);
    document.addEventListener('visibilitychange', updateVisibility);
    document.addEventListener('keydown', keydown);
    return () => {
      motion?.removeEventListener?.('change', updateMotion);
      document.removeEventListener('visibilitychange', updateVisibility);
      document.removeEventListener('keydown', keydown);
    };
  }, [onClose]);

  const earnedDate = earnedAt ? new Date(earnedAt) : undefined;
  const message = useMemo(() => {
    const milestone = item.category === 'solution-milestone'
      ? `${item.threshold.toLocaleString('en-US')} unique coding problem${item.threshold === 1 ? '' : 's'}`
      : `${item.threshold.toLocaleString('en-US')} active coding day${item.threshold === 1 ? '' : 's'}`;
    const intro = item.category === 'solution-milestone'
      ? `I'm pleased to have earned the ${item.threshold.toLocaleString('en-US')} Problems Solved badge, marking another milestone in my coding and problem-solving journey.\n\nEvery challenge solved is a step towards stronger analytical thinking, consistency and technical skills.`
      : `I'm pleased to have earned the ${item.title.replace(/!$/, '')} badge, celebrating my continued commitment to learning, practising and improving my programming skills.\n\nProgress is built through consistent effort, one coding day at a time.`;
    const achievementLine = item.category === 'solution-milestone'
      ? `I've successfully solved ${item.threshold.toLocaleString('en-US')} unique coding problems and earned my Aqua achievement badge.`
      : `I've completed ${item.threshold.toLocaleString('en-US')} active coding days and earned my Aqua achievement badge.`;
    return { milestone, intro, whatsapp: `🏆 Achievement unlocked!\n\n${achievementLine}\n\nI track my coding progress with Aqua by TechBoy, a free Chrome extension that automatically syncs accepted coding solutions to GitHub.\n\nGet Aqua: ${aquaIdentity.store}` };
  }, [item]);
  const linkedinMessage = `${message.intro}\n\nI track my coding progress with Aqua by TechBoy, a free Chrome extension that automatically syncs accepted coding solutions to GitHub.\n\nGet Aqua: ${aquaIdentity.store}\n\n#CodingJourney #${item.category === 'solution-milestone' ? 'ProblemSolving #SoftwareDevelopment' : 'ContinuousLearning #Programming'} #AquaByTechBoy`;

  async function exportImage(): Promise<Blob> {
    const canvas = document.createElement('canvas');
    canvas.width = 1400;
    canvas.height = 760;
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Image export is unavailable in this browser.');
    const background = context.createLinearGradient(0, 0, 0, canvas.height);
    background.addColorStop(0, '#111b2c');
    background.addColorStop(1, '#070d17');
    context.fillStyle = background;
    context.fillRect(0, 0, canvas.width, canvas.height);
    const load = (src: string) => new Promise<HTMLImageElement>((resolve, reject) => {
      const image = new Image(); image.onload = () => resolve(image); image.onerror = reject; image.src = src;
    });
    const [front, back] = await Promise.all([load(faceUrl(item.image, 'front')), load(faceUrl(item.image, 'back'))]);
    context.drawImage(front, 62, 75, 610, 610);
    context.drawImage(back, 728, 75, 610, 610);
    context.save();
    context.textAlign = 'center';
    context.textBaseline = 'middle';
    context.font = `700 34px Arial, sans-serif`;
    context.fillStyle = item.tier === 'master' ? '#4b2b08' : '#10264a';
    context.fillText(earnedAt ? earnedAtText(earnedAt) : 'Earned date unavailable', 1033, (75 + 610 * (item.dateMask === 'beginner' ? .695 : item.image === 'master-streak-10-years' ? .71 : item.image === 'master-problems-10000' ? .728 : item.image === 'master-problems-5000' ? .743 : .77)));
    context.restore();
    return new Promise((resolve, reject) => canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error('PNG export failed.')), 'image/png'));
  }

  const createImageFile = async () => {
    try {
      const blob = await exportImage();
      return new File([blob], `aqua-${item.id}.png`, { type: 'image/png' });
    } catch (error) {
      setStatus(error instanceof Error ? error.message : 'Could not create the achievement image.');
      return undefined;
    }
  };
  const downloadFile = (file: File) => {
    const url = URL.createObjectURL(file);
    const link = document.createElement('a');
    link.href = url; link.download = file.name; link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1500);
  };
  const saveImage = async () => {
    const file = await createImageFile();
    if (file) downloadFile(file);
    return file;
  };
  const copyMessage = async (value: string) => {
    try { await navigator.clipboard.writeText(value); return true; }
    catch { setStatus('Clipboard access is unavailable. Select and copy the prepared message from the browser prompt.'); window.prompt('Copy your achievement message', value); return false; }
  };
  const share = async () => {
    try {
      const file = await createImageFile();
      if (!file) return;
      if (navigator.canShare?.({ files: [file] })) await navigator.share({ files: [file], title: item.title, text: `${item.title} I track my progress with Aqua by TechBoy: ${aquaIdentity.store}` });
      else { downloadFile(file); await copyMessage(message.whatsapp); setStatus('Image saved and message copied. Share them in your preferred app.'); }
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return;
      const file = await createImageFile();
      if (file) downloadFile(file);
      await copyMessage(message.whatsapp);
      setStatus('Image saved and message copied. Share them in your preferred app.');
    }
  };
  const shareLinkedIn = async () => {
    const file = await saveImage();
    if (!file) return;
    await copyMessage(linkedinMessage);
    window.open(`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(aquaIdentity.store)}`, '_blank', 'noopener,noreferrer');
    setStatus('Image downloaded and editable LinkedIn message copied. Attach the image before posting.');
  };
  const shareWhatsApp = async () => {
    const file = await saveImage();
    if (!file) return;
    await copyMessage(message.whatsapp);
    window.open(`https://wa.me/?text=${encodeURIComponent(message.whatsapp)}`, '_blank', 'noopener,noreferrer');
    setStatus('Image downloaded and message prepared. Attach the image in WhatsApp before sending.');
  };

  return (
    <div className={`aqua-achievement-viewer is-${item.tier} is-${item.category}`} role="presentation" onMouseDown={event => { if (event.target === event.currentTarget) onClose(); }}>
      <div ref={dialogRef} className="aqua-achievement-dialog" role="dialog" aria-modal="true" aria-labelledby="aqua-achievement-title">
        <header className="aqua-achievement-viewer-header">
          <strong>{userName || 'Aqua learner'}</strong>
          <img src="/images/brand/aqua-logo.png" alt="Aqua by TechBoy" />
          <button ref={closeRef} type="button" className="aqua-achievement-close" onClick={onClose} aria-label="Close achievement viewer">×</button>
        </header>
        <div className="aqua-achievement-viewer-content">
          <span className="aqua-achievement-tier">{tierLabel}</span>
          <h2 id="aqua-achievement-title">Congratulations!</h2>
          <p className="aqua-achievement-viewer-subtitle">{item.title}</p>
          <div className="aqua-achievement-stage">
            <div className="aqua-achievement-spotlight" aria-hidden="true" />
            <div className={`aqua-achievement-rotator${autoRotate ? ' is-rotating' : ''}${paused ? ` is-manual is-${manualSide}` : ''}`}>
              <div className="aqua-achievement-rotator-inner">
                <AchievementFace item={item} face="front" lazy={false} />
                <AchievementFace item={item} face="back" earnedAt={earnedAt} lazy={false} />
              </div>
            </div>
          </div>
          <p className="aqua-achievement-description">{item.description}</p>
          <p className="aqua-achievement-date-line">Earned {earnedDate ? earnedAtText(earnedAt) : 'date unavailable'}</p>
          <div className="aqua-achievement-controls" aria-label="Badge rotation controls">
            <button type="button" onClick={() => setPaused(value => !value)}>{paused ? 'Resume rotation' : 'Pause rotation'}</button>
            <button type="button" onClick={() => { setPaused(true); setManualSide(side => side === 'front' ? 'back' : 'front'); }}>Flip badge</button>
          </div>
          <div className="aqua-achievement-actions">
            <button type="button" onClick={() => void share()}>Share</button>
            <button type="button" onClick={() => void saveImage()}>Save as Image</button>
            <button type="button" onClick={() => void shareLinkedIn()}>Share on LinkedIn</button>
            <button type="button" onClick={() => void shareWhatsApp()}>Share on WhatsApp</button>
          </div>
          <p className="aqua-achievement-status" role="status" aria-live="polite">{status}</p>
        </div>
      </div>
    </div>
  );
}

export function AchievementGallery({ solved, codingDays, records = [], userName = 'Aqua learner', onClaimAchievement, onAcknowledgeAchievement }: {
  solved: number; codingDays: number; records?: StoredAchievement[]; userName?: string;
  onClaimAchievement?: () => Promise<Pick<AchievementEvent, 'id' | 'category' | 'threshold' | 'earnedAt'> | undefined>;
  onAcknowledgeAchievement?: (id: string) => void;
}) {
  const [selected, setSelected] = useState<{ item: AchievementDefinition; earnedAt: number | null; automaticId?: string }>();
  const earned = useMemo(() => new Map(records.map(record => [`${record.category}:${record.threshold}`, record])), [records]);
  const categories = [
    { id: 'solution-milestone', label: 'Problems Solved', value: solved, items: ACHIEVEMENTS.filter(item => item.category === 'solution-milestone') },
    { id: 'coding-days-milestone', label: 'Coding Days', value: codingDays, items: ACHIEVEMENTS.filter(item => item.category === 'coding-days-milestone') },
  ] as const;
  const previouslyFocused = useRef<HTMLElement | null>(null);
  const open = (item: AchievementDefinition, earnedAt: number | null) => { previouslyFocused.current = document.activeElement as HTMLElement; setSelected({ item, earnedAt }); };
  useEffect(() => { if (!selected) previouslyFocused.current?.focus(); }, [selected]);
  const claimRef = useRef(onClaimAchievement);
  const acknowledgeRef = useRef(onAcknowledgeAchievement);
  claimRef.current = onClaimAchievement;
  acknowledgeRef.current = onAcknowledgeAchievement;
  const queuedKey = records.filter(record => record.state === 'queued').map(record => record.id).join('|');
  useEffect(() => {
    if (!queuedKey || selected || !claimRef.current || document.hidden) return;
    let active = true;
    void claimRef.current().then(event => {
      if (!active || !event) return;
      const item = achievementDefinition(event.category, event.threshold);
      if (item) setSelected({ item, earnedAt: event.earnedAt, automaticId: event.id });
      else acknowledgeRef.current?.(event.id);
    }).catch(() => {});
    return () => { active = false; };
  }, [queuedKey, Boolean(selected)]);
  const closeViewer = () => {
    const active = selected;
    if (active?.automaticId) acknowledgeRef.current?.(active.automaticId);
    setSelected(undefined);
  };

  return (
    <>
      <div className="aqua-achievement-categories">
        {categories.map(category => {
          const firstLocked = category.items.find(item => !earned.has(`${item.category}:${item.threshold}`));
          const visibleEarned = category.items.filter(item => earned.has(`${item.category}:${item.threshold}`));
          const visible = [...visibleEarned, ...(firstLocked ? [firstLocked] : [])];
          return (
            <section key={category.id} className="aqua-achievement-category" aria-label={`${category.label} achievements`}>
              <div className="aqua-achievement-category-head"><h3>{category.label}</h3><span>{visibleEarned.length} / {category.items.length} earned</span></div>
              <div className="aqua-achievement-grid">
                {visible.map(item => {
                  const record = earned.get(`${item.category}:${item.threshold}`);
                  const isEarned = Boolean(record);
                  const pct = milestoneValue(item, category.value);
                  return isEarned ? (
                    <button key={item.id} type="button" className={`aqua-achievement-tile is-earned is-${item.tier}`} onClick={() => open(item, record?.earnedAt ?? null)} aria-label={`Open ${item.title}${record?.earnedAt ? `, earned ${earnedAtText(record.earnedAt)}` : ', earned date unavailable'}`}>
                      <AchievementFace item={item} face="front" />
                      <span className="aqua-achievement-tile-label">{item.title.replace(/!$/, '')}</span>
                    </button>
                  ) : (
                    <div key={item.id} className={`aqua-achievement-tile is-locked is-${item.tier}`} aria-label={`Locked: ${item.title.replace(/!$/, '')}, ${pct}% complete`}>
                      <AchievementFace item={item} face="front" />
                      <span className="aqua-achievement-lock" aria-hidden="true">🔒</span>
                      <span className="aqua-achievement-progress">{pct}%</span>
                      <span className="aqua-achievement-tile-label">{item.title.replace(/!$/, '')}</span>
                      <span className="aqua-achievement-meter"><i style={{ width: `${pct}%` }} /></span>
                    </div>
                  );
                })}
              </div>
              {!firstLocked && <p className="aqua-achievement-complete">Every {category.label.toLowerCase()} badge earned.</p>}
            </section>
          );
        })}
      </div>
      <p className="aqua-achievement-keep-going">Keep going to unlock more achievements.</p>
      {selected && <AchievementViewer item={selected.item} earnedAt={selected.earnedAt} userName={userName} onClose={closeViewer} />}
    </>
  );
}
