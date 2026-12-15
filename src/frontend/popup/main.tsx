import { createRoot } from 'react-dom/client';
import './style.css';
import { matchesSyncDestination, type SyncRecord } from '../../shared/types';
import { slugify } from '../../shared/utils';
import { useEffect, useRef, useState } from 'react';
import Particles from '../components/Particles';

const hasRuntime =
  typeof chrome !== 'undefined' && Boolean(chrome?.runtime?.id);

const PREVIEW_STATE = {
  auth: {
    login: 'chimataraghuram',
    token: 'preview',
  },
  settings: {
    repository: 'techboy/coding-solutions',
    branch: 'main',
    darkMode: false,
  },
  history: [
    {
      id: 'preview-1',
      status: 'success',
      timestamp: Date.now(),
      submission: {
        platform: 'leetcode',
        title: '1. Two Sum',
        slug: 'two-sum',
        difficulty: 'Easy',
      },
    },
    {
      id: 'preview-2',
      status: 'success',
      timestamp: Date.now() - 86400000,
      submission: {
        platform: 'geeksforgeeks',
        title: 'Longest Common Subsequence',
        slug: 'longest-common-subsequence',
        difficulty: 'Medium',
      },
    },
  ],
  pending: [],
};

const msg = (x: unknown) =>
  hasRuntime
    ? new Promise<any>((r) => chrome.runtime.sendMessage(x, r))
    : Promise.resolve(
        (x as { type?: string })?.type === 'GET_STATE' ? PREVIEW_STATE : { ok: true }
      );

const CODING_HOSTS = [
  'leetcode.com',
  'geeksforgeeks.org',
  'codechef.com',
  'hackerrank.com',
  'github.com',
];

const PLATFORM_META: Record<string, { color: string; icon: string }> = {
  leetcode: { color: '#f59e0b', icon: 'LC' },
  geeksforgeeks: { color: '#16a34a', icon: 'GG' },
  codechef: { color: '#92400e', icon: '</>' },
  hackerrank: { color: '#10b981', icon: 'H' },
};

const isCodingUrl = (url?: string): boolean => {
  if (!url) return false;
  try {
    const host = new URL(url).hostname;
    return CODING_HOSTS.some((d) => host === d || host.endsWith(`.${d}`));
  } catch {
    return false;
  }
};

const localDateStr = (ts: number): string => {
  const d = new Date(ts);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

type StreakAnimPhase = 'idle' | 'stage1' | 'stage2' | 'stage3' | 'stage4' | 'settled';

const getCelebratedDate = (): Promise<string | null> => {
  if (typeof chrome !== 'undefined' && chrome?.storage?.local) {
    return new Promise((resolve) => {
      chrome.storage.local.get(['lastCelebratedDate'], (res) => {
        resolve(typeof res?.lastCelebratedDate === 'string' ? res.lastCelebratedDate : null);
      });
    });
  }
  try {
    return Promise.resolve(localStorage.getItem('aqua_lastCelebratedDate'));
  } catch {
    return Promise.resolve(null);
  }
};

const setCelebratedDate = (dateStr: string): void => {
  if (typeof chrome !== 'undefined' && chrome?.storage?.local) {
    chrome.storage.local.set({ lastCelebratedDate: dateStr });
    return;
  }
  try {
    localStorage.setItem('aqua_lastCelebratedDate', dateStr);
  } catch {}
};

const dayKey = (ts: number): string => {
  const d = new Date(ts);
  return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
};

const computeStreak = (records: SyncRecord[]): number => {
  const days = new Set(
    records.filter((r) => r.status === 'success' && r.timestamp > 0).map((r) => dayKey(r.timestamp))
  );
  if (days.size === 0) return 0;
  let streak = 0;
  const cursor = new Date();
  if (!days.has(dayKey(cursor.getTime()))) {
    cursor.setDate(cursor.getDate() - 1);
  }
  while (days.has(dayKey(cursor.getTime()))) {
    streak++;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
};

const fmtTime = (ts: number): string => {
  const diff = Date.now() - ts;
  if (diff < 60000) return 'just now';
  if (diff < 3600000) return `${Math.floor(diff / 60000)}m ago`;
  if (diff < 86400000) return `${Math.floor(diff / 3600000)}h ago`;
  return `${Math.floor(diff / 86400000)}d ago`;
};

const StarLinksRow = ({ margin = '8px 0 0' }: { margin?: string }) => (
  <div className="star-links-row" style={{ margin, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '5px', fontSize: '9.5px', fontWeight: 600 }}>
    <span aria-hidden="true">⭐</span>
    <span>Give us a star on:</span>
    <a
      href="https://chromewebstore.google.com/"
      target="_blank"
      rel="noreferrer"
      className="star-link-item"
    >
      <img src="/images/ui/chrome-web-store.png" alt="Chrome Web Store" width={12} height={12} style={{ objectFit: 'contain' }} />
      <span>Chrome Web Store</span>
    </a>
    <span aria-hidden="true" style={{ color: '#94a3b8' }}>•</span>
    <a
      href="https://github.com/chimataraghuram/Aqua"
      target="_blank"
      rel="noreferrer"
      className="star-link-item"
    >
      <svg width="11" height="11" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <path d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0 1 12 6.844a9.59 9.59 0 0 1 2.504.337c1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0 0 22 12.017C22 6.484 17.522 2 12 2Z" />
      </svg>
      <span>GitHub</span>
    </a>
  </div>
);

function App() {
  const [data, setData] = useState<any>();
  const [onCodingSite, setOnCodingSite] = useState<boolean>(true);
  const [error, setError] = useState('');
  const [pendingAction, setPendingAction] = useState(false);
  const [progressStatus, setProgressStatus] = useState<'checking' | 'ready' | 'failed'>('checking');
  const loadId = useRef(0);

  const load = async () => {
    const request = ++loadId.current;
    const state = await msg({ type: 'GET_STATE' });
    if (loadId.current !== request) return;
    if (!state || state.error) {
      setProgressStatus('failed');
      return;
    }
    document.body.classList.toggle('dark', Boolean(state.settings?.darkMode));
    document.body.classList.toggle('no-glass', state.settings?.liquidGlass === false);
    setData(state);
    if (!state.progressKey) {
      setProgressStatus('ready');
      return;
    }
    setProgressStatus('checking');
    const result = await msg({ type: 'REFRESH_PROGRESS' });
    if (loadId.current !== request) return;
    if (result?.key !== state.progressKey) {
      setProgressStatus('failed');
      return;
    }
    setData({ ...state, progress: result.progress });
    setProgressStatus('ready');
  };

  const [alertExpanded, setAlertExpanded] = useState(true);
  const [animPhase, setAnimPhase] = useState<StreakAnimPhase>('idle');
  const [animIsReplay, setAnimIsReplay] = useState(false);
  const animTimersRef = useRef<number[]>([]);
  const celebrationCheckedRef = useRef(false);

  const clearAnimTimers = () => {
    for (const id of animTimersRef.current) window.clearTimeout(id);
    animTimersRef.current = [];
  };

  const skipStreakAnimation = () => {
    if (animPhase === 'idle' || animPhase === 'settled') return;
    clearAnimTimers();
    setAnimPhase('idle');
    setAnimIsReplay(false);
  };

  const startStreakAnimation = (replay = false) => {
    clearAnimTimers();
    setAnimIsReplay(replay);
    if (typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      setAnimPhase('settled');
      return;
    }
    setAnimPhase('stage1');
    animTimersRef.current = [
      window.setTimeout(() => setAnimPhase('stage2'), 350),
      window.setTimeout(() => setAnimPhase('stage3'), 850),
      window.setTimeout(() => setAnimPhase('stage4'), 1300),
      window.setTimeout(() => {
        setAnimPhase(replay ? 'idle' : 'settled');
        if (replay) setAnimIsReplay(false);
      }, 2200),
    ];
  };

  useEffect(() => {
    const w = window as unknown as { replayStreakAnimation?: () => void };
    w.replayStreakAnimation = () => startStreakAnimation(true);
    return () => {
      delete w.replayStreakAnimation;
      clearAnimTimers();
    };
  }, []);

  useEffect(() => {
    const t = setTimeout(() => setAlertExpanded(false), 3800);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    load();
    if (typeof chrome !== 'undefined' && chrome?.tabs?.query) {
      chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
        setOnCodingSite(isCodingUrl(tabs[0]?.url));
      });
    } else {
      setOnCodingSite(true);
    }
  }, []);

  useEffect(() => {
    if (!data?.auth || celebrationCheckedRef.current) return;
    const hist = (data.progress ?? data.history ?? []) as SyncRecord[];
    const todayK = dayKey(Date.now());
    const hasTodaySync = hist.some((r) => r.status === 'success' && r.timestamp > 0 && dayKey(r.timestamp) === todayK);
    const curStreak = computeStreak(hist);
    if (!hasTodaySync || curStreak < 1) return;
    celebrationCheckedRef.current = true;

    const todayStr = localDateStr(Date.now());
    getCelebratedDate().then((lastDate) => {
      if (lastDate !== todayStr) {
        setCelebratedDate(todayStr);
        startStreakAnimation(false);
      }
    });
  }, [data]);

  if (!data)
    return (
      <main>
        <div className="glass-loader">
          <div className="loader-ring" />
          <p className="subtitle" style={{ marginTop: '12px' }}>
            {progressStatus === 'failed' ? 'Could not load Aqua.' : 'Loading Aqua…'}
          </p>
          {progressStatus === 'failed' && <button className="secondary" onClick={load}>Retry</button>}
        </div>
      </main>
    );

  /* ── Not on a coding site ───────────────────────────────── */
  if (!onCodingSite && !data.progressKey) {
    const SITES = [
      {
        name: 'LeetCode',
        url: 'https://leetcode.com',
        color: '#ffffff',
        svg: (
          <img src="/images/platforms/leetcode.png" alt="LeetCode" width={20} height={20} style={{ borderRadius: '4px', objectFit: 'contain' }} />
        ),
      },
      {
        name: 'GeeksforGeeks',
        url: 'https://www.geeksforgeeks.org',
        color: '#ffffff',
        svg: (
          <img src="/images/platforms/gfg.png" alt="GeeksforGeeks" width={20} height={20} style={{ borderRadius: '4px', objectFit: 'contain' }} />
        ),
      },
      {
        name: 'CodeChef',
        url: 'https://www.codechef.com',
        color: '#ffffff',
        svg: (
          <img src="/images/platforms/codechef.png" alt="CodeChef" width={20} height={20} style={{ borderRadius: '4px', objectFit: 'contain' }} />
        ),
      },
      {
        name: 'HackerRank',
        url: 'https://www.hackerrank.com',
        color: '#0e141e',
        svg: (
          <img src="/images/platforms/hackerrank.png" alt="HackerRank" width={20} height={20} style={{ borderRadius: '4px', objectFit: 'cover' }} />
        ),
      },
    ];
    return (
      <main>
        <div className="pz-hero-card" style={{ position: 'relative' }}>
          <button
            type="button"
            className="icon-circle-btn"
            title="Settings"
            style={{ position: 'absolute', top: '12px', right: '12px', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}
            onClick={() => chrome.runtime.openOptionsPage()}
          >
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="#475569" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z" />
              <circle cx="12" cy="12" r="3" />
            </svg>
          </button>
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', marginBottom: '6px' }}>
          <div className="pz-shield-wrap" style={{ margin: '0 auto', width: '124px', height: '116px', borderRadius: '20px', overflow: 'hidden' }}>
            <img src="/images/ui/privacy-lock.png" alt="Aqua Privacy Lock" width={124} height={116} style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
          </div>
          </div>

          <h1 className="pz-title" style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}>
            <span>Privacy Zone</span>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="#0f172a" aria-hidden="true">
              <path d="M17 10h-1V7a4 4 0 0 0-8 0v3H7a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-8a2 2 0 0 0-2-2Zm-7-3a2 2 0 1 1 4 0v3h-4V7Zm3 9.73V18a1 1 0 1 1-2 0v-1.27a2 2 0 1 1 2 0Z" />
            </svg>
          </h1>
          <p className="pz-desc">
            Aqua only runs on coding sites — your browsing stays private.
          </p>
          <p style={{ margin: '6px 0 0', fontSize: '11px', fontWeight: 600, color: '#64748b', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: '5px' }}>
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <rect x="3" y="11" width="18" height="11" rx="2" />
              <path d="M7 11V7a5 5 0 0 1 10 0v4" />
            </svg>
            <span>Zero logs stored • 100% Private</span>
          </p>

          <hr style={{ margin: '14px 0 12px' }} />

          <p className="pz-section-label">Supported Platforms</p>
          <div className="pz-grid">
            {SITES.map((site) => (
              <a
                key={site.name}
                href={site.url}
                target="_blank"
                rel="noreferrer"
                className="pz-site-card"
              >
                <span className="pz-site-badge" style={{ background: site.color, boxShadow: `0 3px 10px ${site.color}44` }}>
                  {site.svg}
                </span>
                <span className="pz-site-name">{site.name}</span>
              </a>
            ))}
          </div>
          <p style={{ margin: '12px 0 0', fontSize: '8px', color: '#64748b', fontWeight: 500, letterSpacing: '-0.01em' }}>
            👩‍💻 • Built by an <svg width="14" height="10" viewBox="0 0 18 12" aria-label="Indian" role="img" style={{ display: 'inline-block', verticalAlign: 'middle', borderRadius: '1.5px', margin: '0 2px' }}><rect width="18" height="4" fill="#FF9933" /><rect y="4" width="18" height="4" fill="#FFFFFF" /><rect y="8" width="18" height="4" fill="#138808" /><circle cx="9" cy="6" r="1.4" fill="none" stroke="#000080" strokeWidth="0.6" /></svg> Indian student developer — A student never wants your data{' '}
            <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ display: 'inline-block', verticalAlign: '-1px' }}>
              <rect x="4" y="11" width="16" height="10" rx="2" />
              <path d="M8 11V7a4 4 0 0 1 8 0v4" />
            </svg>
          </p>
        </div>

        <StarLinksRow />
      </main>
    );
  }

  /* ── Stats ─────────────────────────────────────────────── */
  const history = (data.progress ?? data.history ?? []) as SyncRecord[];
  const pending = (data.pending || []) as SyncRecord[];
  if (data.progressKey && !history.length && !pending.length && progressStatus !== 'ready') {
    return (
      <main aria-live="polite">
        <div className="glass-loader">
          {progressStatus === 'checking' && <div className="loader-ring" />}
          <p className="subtitle" style={{ marginTop: '12px' }}>
            {progressStatus === 'checking' ? 'Checking GitHub…' : 'Could not refresh progress from GitHub.'}
          </p>
          {progressStatus === 'failed' && <button className="secondary" onClick={load}>Retry</button>}
        </div>
      </main>
    );
  }
  const nextRetry = pending.find(record => matchesSyncDestination(record.destination, data.auth?.login, data.settings));
  const waitingDestination = pending.find(record => record.destination)?.destination;
  const solved = new Map<string, SyncRecord>();
  const todaySolved = new Set<string>();
  const today = dayKey(Date.now());

  for (const rec of history) {
    if (rec.status === 'success') {
      const key = `${rec.submission.platform || 'leetcode'}:${slugify(rec.submission.slug)}`;
      if (!solved.has(key)) solved.set(key, rec);
      if (rec.timestamp > 0 && dayKey(rec.timestamp) === today) todaySolved.add(key);
    }
  }

  const solvedList = Array.from(solved.values());
  const hasTodaySolved = todaySolved.size > 0;
  const streak = computeStreak(history);
  const solvedDays = new Set(
    history.filter((r) => r.status === 'success' && r.timestamp > 0).map((r) => dayKey(r.timestamp))
  );
  const now = new Date();
  const mondayOffset = (now.getDay() + 6) % 7;
  const weekDays = ['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((lbl, idx) => {
    const d = new Date(now);
    d.setDate(now.getDate() - mondayOffset + idx);
    const key = dayKey(d.getTime());
    const done = solvedDays.has(key);
    const isToday = idx === mondayOffset;
    const isPast = idx < mondayOffset;
    return { lbl, done, isToday, isPast };
  });
  const countDiff = (d: string) =>
    solvedList.filter((r) => (r.submission.difficulty || '').toLowerCase().includes(d)).length;
  const countPlat = (p: string) =>
    solvedList.filter((r) => (r.submission.platform || 'leetcode') === p).length;
  const repo = data.settings?.repository as string | undefined;

  return (
    <>
      <Particles
        particleColors={['#0284c7', '#2563eb', '#38bdf8']}
        particleCount={110}
        particleSpread={10}
        speed={0.12}
        particleBaseSize={160}
        glow={0.65}
        twinkle={0.3}
        moveParticlesOnHover
        hoverEffect="parallax"
        sizeRandomness={1}
        shape="circle"
        cameraDistance={18}
        clickBurst
        intro
        lightMode={false}
      />
      {!data.auth ? (
        <main className="popup-shell" style={{ paddingTop: '62px', paddingBottom: '14px' }}>
          <div className="glass-panel" style={{ padding: '62px 16px 20px', textAlign: 'center', position: 'relative' }}>
            <svg aria-hidden="true" width="220" height="70" viewBox="0 0 220 70" style={{ position: 'absolute', top: '-18px', left: '50%', transform: 'translateX(-50%)', pointerEvents: 'none', zIndex: 1 }}>
              <line x1="46" y1="18" x2="78" y2="28" stroke="rgba(148,163,184,0.55)" strokeWidth="1.4" strokeDasharray="3 3" />
              <line x1="36" y1="50" x2="76" y2="42" stroke="rgba(148,163,184,0.55)" strokeWidth="1.4" strokeDasharray="3 3" />
              <line x1="174" y1="18" x2="142" y2="28" stroke="rgba(148,163,184,0.55)" strokeWidth="1.4" strokeDasharray="3 3" />
              <line x1="184" y1="50" x2="144" y2="42" stroke="rgba(148,163,184,0.55)" strokeWidth="1.4" strokeDasharray="3 3" />
            </svg>
            <div style={{ position: 'absolute', top: '-40px', left: '50%', transform: 'translateX(-50%)', width: '104px', height: '80px', borderRadius: '22px', background: '#fff', padding: '5px', boxShadow: '0 10px 24px rgba(2,132,199,0.22)', border: '1px solid rgba(148,163,184,0.2)', zIndex: 2 }}>
              <img src="/icon128.png" alt="Aqua" width={94} height={70} style={{ width: '100%', height: '100%', borderRadius: '17px', objectFit: 'cover' }} />
            </div>
            <span aria-hidden="true" title="LeetCode" style={{ position: 'absolute', top: '-14px', left: 'calc(50% - 90px)', width: '28px', height: '28px', borderRadius: '9999px', background: '#fff', border: '1px solid rgba(245,158,11,0.35)', boxShadow: '0 3px 10px rgba(15,23,42,0.08)', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
              <img src="/images/platforms/leetcode.png" alt="LeetCode" width={19} height={19} style={{ objectFit: 'contain' }} />
            </span>
            <span aria-hidden="true" title="GitHub" style={{ position: 'absolute', top: '20px', left: 'calc(50% - 100px)', width: '26px', height: '26px', borderRadius: '9999px', background: '#fff', border: '1px solid rgba(15,23,42,0.18)', boxShadow: '0 3px 10px rgba(15,23,42,0.08)', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="#0f172a"><path d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0 1 12 6.844a9.59 9.59 0 0 1 2.504.337c1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0 0 22 12.017C22 6.484 17.522 2 12 2Z" /></svg>
            </span>
            <span aria-hidden="true" title="GeeksforGeeks" style={{ position: 'absolute', top: '-22px', left: 'calc(50% + 66px)', width: '28px', height: '28px', borderRadius: '9999px', background: '#fff', border: '1px solid rgba(47,141,70,0.35)', boxShadow: '0 3px 10px rgba(15,23,42,0.08)', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
              <img src="/images/platforms/gfg.png" alt="GeeksforGeeks" width={20} height={20} style={{ objectFit: 'contain' }} />
            </span>
            <span aria-hidden="true" title="CodeChef" style={{ position: 'absolute', top: '4px', left: 'calc(50% + 90px)', width: '26px', height: '26px', borderRadius: '9999px', background: '#fff', border: '1px solid rgba(146,64,14,0.35)', boxShadow: '0 3px 10px rgba(15,23,42,0.08)', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
              <img src="/images/platforms/codechef.png" alt="CodeChef" width={20} height={20} style={{ objectFit: 'contain' }} />
            </span>
            <span aria-hidden="true" title="HackerRank" style={{ position: 'absolute', top: '30px', left: 'calc(50% + 72px)', width: '26px', height: '26px', borderRadius: '9999px', background: '#0e141e', border: '1px solid rgba(16,185,129,0.4)', boxShadow: '0 3px 10px rgba(15,23,42,0.08)', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
              <img src="/images/platforms/hackerrank.png" alt="HackerRank" width={20} height={20} style={{ objectFit: 'cover' }} />
            </span>
            <h2 className="welcome-title" style={{ margin: '0 0 4px', fontSize: '19px', fontWeight: 800 }}>Welcome to Aqua</h2>
            <p className="subtitle" style={{ margin: '0 0 14px', fontSize: '10px', letterSpacing: '0.03em', whiteSpace: 'nowrap' }}>
              ⚡ Solve More. Code More. Manage Less ⚡
            </p>
            <div className="welcome-steps-box" style={{ position: 'relative', textAlign: 'left', display: 'flex', flexDirection: 'column', gap: '12px', marginBottom: '16px', padding: '14px 12px', borderRadius: '14px' }}>
              <span aria-hidden="true" style={{ position: 'absolute', left: '22.5px', top: '28px', bottom: '28px', width: '1.5px', background: 'rgba(148,163,184,0.28)', zIndex: 0 }} />
              <div style={{ position: 'relative', zIndex: 1, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px' }}>
                <div style={{ display: 'flex', alignItems: 'flex-start', gap: '10px' }}>
                  <span style={{ width: '22px', height: '22px', borderRadius: '9999px', background: '#e0f2fe', color: '#0284c7', fontSize: '11px', fontWeight: 800, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>1</span>
                  <div className="welcome-step-title" style={{ fontSize: '12.5px', fontWeight: 700, paddingTop: '2px' }}>Connect your GitHub account</div>
                </div>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="#64748b" aria-hidden="true" style={{ flexShrink: 0 }}>
                  <path d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0 1 12 6.844a9.59 9.59 0 0 1 2.504.337c1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0 0 22 12.017C22 6.484 17.522 2 12 2Z" />
                </svg>
              </div>
              <div style={{ position: 'relative', zIndex: 1, display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '10px' }}>
                <div style={{ display: 'flex', alignItems: 'flex-start', gap: '10px' }}>
                  <span style={{ width: '22px', height: '22px', borderRadius: '9999px', background: '#e0f2fe', color: '#0284c7', fontSize: '11px', fontWeight: 800, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>2</span>
                  <div>
                    <div className="welcome-step-title" style={{ fontSize: '12.5px', fontWeight: 700 }}>Pick or create a repository</div>
                    <div className="welcome-step-sub" style={{ fontSize: '11px', marginTop: '2px' }}>Choose where your solutions are saved.</div>
                  </div>
                </div>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#94a3b8" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ flexShrink: 0, marginTop: '2px' }}>
                  <path d="M4 20h16a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.93a2 2 0 0 1-1.66-.9l-.82-1.2A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13c0 1.1.9 2 2 2Z" />
                </svg>
              </div>
              <div style={{ position: 'relative', zIndex: 1, display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '10px' }}>
                <div style={{ display: 'flex', alignItems: 'flex-start', gap: '10px' }}>
                  <span style={{ width: '22px', height: '22px', borderRadius: '9999px', background: '#e0f2fe', color: '#0284c7', fontSize: '11px', fontWeight: 800, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>3</span>
                  <div>
                    <div className="welcome-step-title" style={{ fontSize: '12.5px', fontWeight: 700 }}>Solve &amp; Submit — Aqua does the rest</div>
                    <div className="welcome-step-sub" style={{ fontSize: '11px', marginTop: '2px', lineHeight: 1.35 }}>Sit back and let Aqua automatically sync your accepted solutions to GitHub.</div>
                  </div>
                </div>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#94a3b8" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ flexShrink: 0, marginTop: '2px' }}>
                  <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
                </svg>
              </div>
            </div>
            <button
              type="button"
              className="cta-sync-btn"
              style={{ width: '100%', padding: '11px 18px', borderRadius: '9999px', justifyContent: 'center', gap: '8px', background: 'linear-gradient(135deg, #0ea5e9, #2563eb)', boxShadow: '0 8px 20px rgba(37, 99, 235, 0.3)' }}
              onClick={() => chrome.runtime.openOptionsPage()}
            >
              <svg width="17" height="17" viewBox="0 0 24 24" fill="#fff" aria-hidden="true">
                <path d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0 1 12 6.844a9.59 9.59 0 0 1 2.504.337c1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0 0 22 12.017C22 6.484 17.522 2 12 2Z" />
              </svg>
              <span>Connect GitHub</span>
              <span aria-hidden="true">→</span>
            </button>
            <p style={{ margin: '12px 0 0', fontSize: '10px', color: '#64748b', fontWeight: 500 }}>
              👩‍💻 • Built by an <svg width="14" height="10" viewBox="0 0 18 12" aria-label="Indian" role="img" style={{ display: 'inline-block', verticalAlign: 'middle', borderRadius: '1.5px', margin: '0 2px' }}><rect width="18" height="4" fill="#FF9933" /><rect y="4" width="18" height="4" fill="#FFFFFF" /><rect y="8" width="18" height="4" fill="#138808" /><circle cx="9" cy="6" r="1.4" fill="none" stroke="#000080" strokeWidth="0.6" /></svg> Indian student developer — A student never wants your data{' '}
            <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ display: 'inline-block', verticalAlign: '-1px' }}>
              <rect x="4" y="11" width="16" height="10" rx="2" />
              <path d="M8 11V7a4 4 0 0 1 8 0v4" />
            </svg>
            </p>
            <StarLinksRow margin="6px 0 0" />
          </div>
        </main>
      ) : (
      <main className="popup-shell" style={{ padding: '12px 16px 10px' }}>
      {!onCodingSite && <p className="subtitle" style={{ textAlign: 'center' }}>Privacy Zone · GitHub progress only</p>}
      {progressStatus === 'failed' && (
        <p className="subtitle" role="status" style={{ textAlign: 'center' }}>
          Showing saved progress. GitHub could not be reached.{' '}
          <button className="secondary" onClick={load}>Retry</button>
        </p>
      )}
      {/* ── Top Utility Bar + Centered Brand Header ── */}
      <div className="popup-header-wrap">
        <button
          type="button"
          className="icon-circle-btn popup-settings-btn"
          title="Settings"
          onClick={() => chrome.runtime.openOptionsPage()}
        >
          <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z" />
            <circle cx="12" cy="12" r="3" />
          </svg>
        </button>
        {!hasTodaySolved && (
          <div className="popup-topbar" style={{ position: 'absolute', top: 0, left: 0, zIndex: 3, margin: 0 }}>
            <div className={`pending-alert-pill${alertExpanded ? '' : ' compact'}`} title="1 Pending Alert">
              <span className="pending-alert-bell bell-ring-always">
                🔔
                <span className="pending-alert-badge">1</span>
              </span>
              <span className="pending-alert-text">1 Pending Alert</span>
            </div>
          </div>
        )}
        <img src="/icon128.png" alt="Aqua" width={104} height={54} className="popup-logo" style={{ width: '104px', height: '54px', objectFit: 'cover', borderRadius: '15px', margin: '0 auto 6px', display: 'block', boxShadow: '0 6px 18px rgba(2,132,199,0.22)' }} />
        <p className="subtitle popup-brand-tagline">
          ⚡ SOLVE MORE • CODE MORE • MANAGE LESS ⚡
        </p>
      </div>

      {/* ── Centered Hero Streak + Weekly Tracker + Stats Card ── */}
      <div
        className="glass-panel"
        onClick={skipStreakAnimation}
        style={{ padding: !hasTodaySolved ? '0 14px 22px' : '14px 14px 22px', marginBottom: '10px', overflow: 'hidden', border: !hasTodaySolved ? '1.5px solid rgba(249,115,22,0.55)' : undefined }}
      >
        {!hasTodaySolved && (
          <div
            style={{
              margin: '0 -14px 8px',
              padding: '6px 10px',
              background: 'linear-gradient(90deg, #f97316, #f59e0b)',
              color: '#fff',
              fontSize: '10.5px',
              fontWeight: 800,
              letterSpacing: '0.02em',
              textAlign: 'center',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '6px',
            }}
          >
            <span aria-hidden="true">🔔</span>
            <span>REMINDER: ACTION REQUIRED • Solve Today&apos;s Problem!</span>
          </div>
        )}
        {(() => {
          const isAnimating = animPhase !== 'idle' && animPhase !== 'settled';
          const isUnlit = animPhase === 'stage1';
          const isIgniting = animPhase === 'stage2';
          const isTicked = animPhase === 'stage3' || animPhase === 'stage4' || animPhase === 'settled';
          const isConfetti = animPhase === 'stage4';
          const prevVal = animIsReplay ? (streak >= 2 ? streak - 1 : 1) : Math.max(0, streak - 1);
          const nextVal = animIsReplay ? (streak >= 2 ? streak : 2) : streak;
          const subtext =
            animPhase === 'stage4' || animPhase === 'settled'
              ? 'Streak extended! Keep coding, keep growing! 🚀'
              : !hasTodaySolved && !animIsReplay
                ? "⏰ Solve today's problem to maintain your streak!"
                : 'Keep coding, keep growing! 🚀';

          return (
            <div className="hero-streak" style={{ padding: '0 0 8px' }}>
              <div className={`streak-flame-stage${isUnlit ? ' is-unlit' : ''}${isIgniting ? ' is-igniting' : ''}${isTicked ? ' is-lit' : ''}`}>
                {(isIgniting || isTicked || isConfetti) && (
                  <span className={`streak-flame-glow${isIgniting ? ' is-warming' : ''}`} aria-hidden="true" />
                )}

                {isConfetti && (
                  <svg className="streak-confetti-svg" width="156" height="88" viewBox="0 0 156 88" fill="none" aria-hidden="true">
                    <path className="cf-ribbon r-left" d="M52 50 C40 43, 33 33, 38 22" stroke="url(#cfGold)" strokeWidth="2" strokeLinecap="round" />
                    <path className="cf-ribbon r-right" d="M104 50 C116 43, 123 33, 118 22" stroke="url(#cfCoral)" strokeWidth="2" strokeLinecap="round" />
                    <path className="cf-ribbon r-top-l" d="M58 30 C51 20, 42 15, 32 14" stroke="url(#cfSky)" strokeWidth="1.6" strokeLinecap="round" />
                    <path className="cf-ribbon r-top-r" d="M98 30 C105 20, 114 15, 124 14" stroke="url(#cfGold)" strokeWidth="1.6" strokeLinecap="round" />
                    <defs>
                      <linearGradient id="cfGold" x1="0" y1="0" x2="1" y2="1">
                        <stop offset="0%" stopColor="#fde047" />
                        <stop offset="100%" stopColor="#f97316" />
                      </linearGradient>
                      <linearGradient id="cfCoral" x1="0" y1="0" x2="1" y2="1">
                        <stop offset="0%" stopColor="#fb7185" />
                        <stop offset="100%" stopColor="#f59e0b" />
                      </linearGradient>
                      <linearGradient id="cfSky" x1="0" y1="0" x2="1" y2="1">
                        <stop offset="0%" stopColor="#38bdf8" />
                        <stop offset="100%" stopColor="#818cf8" />
                      </linearGradient>
                    </defs>
                    <g className="cf-shard-group">
                      <rect className="cf-shard sh1" x="30" y="20" width="5" height="2.6" rx="1" fill="#fbbf24" />
                      <rect className="cf-shard sh2" x="121" y="20" width="5" height="2.6" rx="1" fill="#fb7185" />
                      <rect className="cf-shard sh3" x="22" y="42" width="4.5" height="2.4" rx="1" fill="#38bdf8" />
                      <rect className="cf-shard sh4" x="129" y="42" width="4.5" height="2.4" rx="1" fill="#f97316" />
                      <circle className="cf-shard sh5" cx="44" cy="14" r="1.8" fill="#fde047" />
                      <circle className="cf-shard sh6" cx="112" cy="14" r="1.8" fill="#34d399" />
                      <circle className="cf-shard sh7" cx="34" cy="58" r="1.6" fill="#fb923c" />
                      <circle className="cf-shard sh8" cx="122" cy="58" r="1.6" fill="#38bdf8" />
                    </g>
                  </svg>
                )}

                {/* Layer 1: Matte Slate Unlit Flame (fades smoothly during Stage 2) */}
                {(isUnlit || isIgniting) && (
                  <div className={`streak-layer streak-layer-unlit${isIgniting ? ' is-fading' : ''}`}>
                    <svg
                      width="58"
                      height="62"
                      viewBox="0 0 64 72"
                      fill="none"
                      style={{ display: 'block', filter: 'drop-shadow(0 5px 10px rgba(15,23,42,0.16))' }}
                    >
                      <ellipse cx="32" cy="63" rx="15" ry="3.8" fill="#1e293b" opacity="0.88" />
                      <path
                        d="M32 6 C32 6, 45 17, 44 31 C47 28 49 23 49 23 C49 23, 55 32, 54 44 C53.5 55.5, 44 63, 32 63 C20 63, 10.5 55.5, 10 44 C9.5 32, 18 20, 18 20 C18 20, 19 26, 22 28 C21 18, 32 6, 32 6 Z"
                        fill="#475569"
                      />
                      <path
                        d="M32 29 C32 29, 38 36, 38 45 C38 51.5, 35.2 56.5, 32 56.5 C28.8 56.5, 26 51.5, 26 45 C26 38, 29 33, 32 29 Z"
                        fill="#334155"
                      />
                    </svg>
                  </div>
                )}

                {/* Layer 2: Sleek Luminous Ignition (Stage 2) */}
                {isIgniting && (
                  <div className="streak-layer streak-layer-ignition">
                    <svg
                      width="62"
                      height="66"
                      viewBox="0 0 64 72"
                      fill="none"
                      style={{ display: 'block' }}
                    >
                      <defs>
                        <radialGradient id="igniteGlowGrad" cx="50%" cy="75%" r="55%">
                          <stop offset="0%" stopColor="#fef08a" />
                          <stop offset="55%" stopColor="#f97316" />
                          <stop offset="100%" stopColor="rgba(234,88,12,0)" />
                        </radialGradient>
                      </defs>
                      <ellipse cx="32" cy="63" rx="14" ry="3.6" fill="#78350f" opacity="0.55" />
                      <g className="ignite-base-fire">
                        <path d="M32 42 C35 47, 40 52, 39 58 C38.5 62, 35 64, 32 64 C28 64, 25 61, 25.5 57 C26 52, 29.5 47, 32 42 Z" fill="url(#igniteGlowGrad)" />
                        <path d="M32 48 C33.8 51.5, 36 55, 35.5 58.5 C35 61, 33.5 62.5, 32 62.5 C30 62.5, 28.8 60.5, 29 58 C29.2 55, 30.8 51.5, 32 48 Z" fill="#fef9c3" />
                      </g>
                      <g className="ignite-floating-ember">
                        <path d="M32 14 C35 19, 38 23, 37.5 27.5 C37 31, 34.5 33, 32 33 C29.5 33, 27 31, 26.5 27.5 C26 23, 29 19, 32 14 Z" fill="#fb923c" />
                        <path d="M32 20 C33.5 23, 34.8 25, 34.5 27.5 C34.2 29.5, 33.2 30.5, 32 30.5 C30.8 30.5, 29.8 29.5, 29.5 27.5 C29.2 25, 30.5 23, 32 20 Z" fill="#fffbeb" />
                      </g>
                      <line className="ignite-streak st1" x1="34" y1="54" x2="43" y2="34" stroke="#fde047" strokeWidth="1.8" strokeLinecap="round" />
                      <line className="ignite-streak st2" x1="30" y1="52" x2="21" y2="34" stroke="#fb923c" strokeWidth="1.5" strokeLinecap="round" />
                      <line className="ignite-streak st3" x1="39" y1="32" x2="44" y2="18" stroke="#fde047" strokeWidth="1.4" strokeLinecap="round" />
                      <circle className="ignite-streak st4" cx="45" cy="14" r="1.4" fill="#fef08a" />
                      <circle className="ignite-streak st5" cx="20" cy="22" r="1.3" fill="#fb923c" />
                    </svg>
                  </div>
                )}

                {/* Layer 3: Sleek Lit Gradient Flame (Stage 3, Stage 4, and Static Idle) */}
                {!isUnlit && !isIgniting && (
                  <div className={`streak-layer${animPhase === 'stage3' ? ' streak-svg-pop' : ''}${!isAnimating ? ' streak-svg-alive' : ''}`}>
                    <svg
                      className={!isAnimating ? 'streak-svg' : undefined}
                      width="58"
                      height="62"
                      viewBox="0 0 64 72"
                      fill="none"
                      style={{ display: 'block', filter: 'drop-shadow(0 8px 16px rgba(249,115,22,0.38))' }}
                    >
                      <defs>
                        <radialGradient id="aquaFlameRadial" cx="50%" cy="68%" r="60%">
                          <stop offset="0%" stopColor="#fef9c3" />
                          <stop offset="35%" stopColor="#fde047" />
                          <stop offset="68%" stopColor="#f97316" />
                          <stop offset="100%" stopColor="#ea580c" />
                        </radialGradient>
                        <linearGradient id="aquaFlameGloss" x1="20" y1="12" x2="40" y2="56" gradientUnits="userSpaceOnUse">
                          <stop offset="0%" stopColor="rgba(255,255,255,0.55)" />
                          <stop offset="50%" stopColor="rgba(255,255,255,0.1)" />
                          <stop offset="100%" stopColor="rgba(255,255,255,0)" />
                        </linearGradient>
                      </defs>
                      <ellipse cx="32" cy="64" rx="15" ry="3.5" fill="rgba(234,88,12,0.22)" />
                      <path
                        d="M30 4C30 4 42 15 41 29C44 26 47 21 47 21C47 21 54 31 54 43C54 56 44 65 32 65C20 65 10 56 10 43C10 31 18 19 18 19C18 19 19 25 22 27C21 17 30 4 30 4Z"
                        fill="url(#aquaFlameRadial)"
                      />
                      <path
                        className={isTicked ? 'flame-inner-breathe' : undefined}
                        d="M31 28C31 28 38 35 38 45C38 51.5 35.5 57 32 57C28.5 57 26 51.5 26 45C26 38 28.5 32 31 28Z"
                        fill="#fef9c3"
                        opacity="0.88"
                      />
                      <path
                        d="M18 22C14.5 29 13 37 15 45C13.5 37 15.5 29.5 19.5 24C19 23 18.5 22.4 18 22Z"
                        fill="url(#aquaFlameGloss)"
                      />
                    </svg>
                  </div>
                )}
              </div>

              {!hasTodaySolved && !isAnimating && (
                <div
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    padding: '4px 10px',
                    margin: '2px auto 4px',
                    borderRadius: '9999px',
                    background: '#fef3c7',
                    border: '1px solid #fcd34d',
                    color: '#92400e',
                    fontSize: '10.5px',
                    fontWeight: 700,
                    boxShadow: '0 2px 8px rgba(245,158,11,0.18)',
                  }}
                >
                  <span aria-hidden="true">⚠️</span>
                  <span>Day ending soon! Don&apos;t lose your streak!</span>
                </div>
              )}

              <div className="streak-title-row">
                {isConfetti && (
                  <span className="streak-num-sparkles" aria-hidden="true">
                    <span className="num-spark ns1">✦</span>
                    <span className="num-spark ns2">✦</span>
                    <span className="num-spark ns3">✦</span>
                  </span>
                )}
                <span className="hero-streak-num streak-num-window" style={{ fontSize: '30px', lineHeight: 1 }}>
                  {isAnimating ? (
                    animPhase === 'stage1' || animPhase === 'stage2' ? (
                      <span>{prevVal}</span>
                    ) : (
                      <span className="streak-num-ticker">
                        <span className="streak-num-old">{prevVal}</span>
                        <span className="streak-num-new">{nextVal}</span>
                      </span>
                    )
                  ) : (
                    <span>{streak}</span>
                  )}
                </span>
                <span className="hero-streak-title" style={{ fontSize: '19px', fontWeight: 800 }}>Day Streak</span>
              </div>

              {/* 7-Day Weekly Streak Tracker */}
              <div style={{ position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '10px', margin: '8px 0 6px' }}>
                <span aria-hidden="true" style={{ position: 'absolute', bottom: '7px', left: '50%', transform: 'translateX(-50%)', width: '150px', height: '2px', background: 'rgba(148,163,184,0.28)', zIndex: 0 }} />
                {weekDays.map((d, i) => {
                  const effDone =
                    d.isToday && isAnimating
                      ? animPhase === 'stage3' || animPhase === 'stage4'
                      : d.done;
                  const showTodayPop = d.isToday && (animPhase === 'stage3' || animPhase === 'stage4');
                  return (
                    <div key={i} style={{ position: 'relative', zIndex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '4px' }}>
                      <span className={d.isToday ? 'week-day-lbl is-today' : 'week-day-lbl'}>{d.lbl}</span>
                      <span
                        className={showTodayPop ? 'today-dot-pop' : undefined}
                        style={{
                          position: 'relative',
                          width: '17px',
                          height: '17px',
                          borderRadius: '9999px',
                          display: 'inline-flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          fontSize: '9px',
                          fontWeight: 800,
                          color: '#fff',
                          background: effDone ? '#16a34a' : d.isToday ? '#0ea5e9' : d.isPast ? '#ef4444' : '#cbd5e1',
                          border: !effDone && d.isToday ? '1.5px solid #ffffff' : undefined,
                          boxShadow: d.isToday
                            ? effDone
                              ? '0 0 0 2.5px rgba(22, 163, 74, 0.28)'
                              : '0 0 0 2.5px rgba(56, 189, 248, 0.45)'
                            : 'none',
                        }}
                      >
                        {showTodayPop && <span className="today-dot-ripple" aria-hidden="true" />}
                        {effDone ? (
                          '✓'
                        ) : d.isToday ? (
                          <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="#ffffff" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                            <polyline points="12 7 12 12 15.5 14.5" />
                          </svg>
                        ) : d.isPast ? (
                          '✕'
                        ) : (
                          ''
                        )}
                      </span>
                    </div>
                  );
                })}
              </div>

              <p
                className={`hero-streak-sub${animPhase === 'stage4' ? ' hero-streak-sub-fade' : ''}`}
                style={{
                  margin: 0,
                  color: !hasTodaySolved && !isAnimating && animPhase !== 'settled' ? '#475569' : undefined,
                  fontWeight: !hasTodaySolved && !isAnimating && animPhase !== 'settled' ? 600 : undefined,
                }}
              >
                {subtext}
              </p>
            </div>
          );
        })()}

        {/* ── Unified 3-column Glass Stats Bar + Total Row ── */}
        <div className="unified-stats-bar" style={{ display: 'flex', flexDirection: 'column', gap: '8px', padding: '10px 12px' }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '8px', width: '100%' }}>
            <div className="unified-stat" style={{ borderRight: '1px solid rgba(148,163,184,0.2)', paddingRight: '6px' }}>
              <span className="ustat-icon" style={{ width: '30px', height: '30px', borderRadius: '9px', background: 'rgba(16,185,129,0.12)', border: '1px solid rgba(16,185,129,0.28)', color: '#16a34a', fontWeight: 800, fontSize: '11px' }}>&lt;/&gt;</span>
              <div>
                <div className="ustat-lbl">Easy</div>
                <div className="ustat-val" style={{ color: '#16a34a' }}>{countDiff('easy')}</div>
              </div>
            </div>
            <div className="unified-stat" style={{ borderRight: '1px solid rgba(148,163,184,0.2)', paddingRight: '6px' }}>
              <span className="ustat-icon" style={{ width: '30px', height: '30px', borderRadius: '9px', background: 'rgba(245,158,11,0.12)', border: '1px solid rgba(245,158,11,0.28)', color: '#d97706' }}>
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                  <line x1="18" y1="20" x2="18" y2="10" />
                  <line x1="12" y1="20" x2="12" y2="4" />
                  <line x1="6" y1="20" x2="6" y2="14" />
                </svg>
              </span>
              <div>
                <div className="ustat-lbl">Medium</div>
                <div className="ustat-val" style={{ color: '#d97706' }}>{countDiff('medium')}</div>
              </div>
            </div>
            <div className="unified-stat">
              <span className="ustat-icon" style={{ width: '30px', height: '30px', borderRadius: '9px', background: 'rgba(239,68,68,0.12)', border: '1px solid rgba(239,68,68,0.28)', color: '#dc2626' }}>
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6" />
                  <path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18" />
                  <path d="M4 22h16" />
                  <path d="M18 2H6v7a6 6 0 0 0 12 0V2Z" />
                </svg>
              </span>
              <div>
                <div className="ustat-lbl">Hard</div>
                <div className="ustat-val" style={{ color: '#dc2626' }}>{countDiff('hard')}</div>
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%', paddingTop: '6px', borderTop: '1px solid rgba(148,163,184,0.2)' }}>
            <span className="total-solved-label">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#0284c7" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <circle cx="12" cy="12" r="9" fill="rgba(2,132,199,0.12)" />
                <path d="m9 12 2 2 4-4" />
              </svg>
              Total Problems Solved
            </span>
            <span className="total-solved-val">{solvedList.length}</span>
          </div>
        </div>
      </div>

      {data.auth && (
        <div className="actions" style={{ marginTop: '-20px', marginBottom: 0, display: 'flex', justifyContent: 'center', position: 'relative', zIndex: 2 }}>
          <button
            type="button"
            className="cta-sync-btn"
            style={{
              width: 'auto',
              padding: '10px 22px',
              borderRadius: '9999px',
              justifyContent: 'center',
              gap: '8px',
              background: hasTodaySolved
                ? 'linear-gradient(135deg, #0ea5e9, #2563eb)'
                : 'linear-gradient(135deg, #f43f5e, #f97316)',
              boxShadow: hasTodaySolved
                ? '0 8px 20px rgba(37, 99, 235, 0.35)'
                : '0 8px 20px rgba(249, 115, 22, 0.38)',
            }}
            onClick={() => {
              if (animPhase !== 'idle' && animPhase !== 'settled') {
                skipStreakAnimation();
                return;
              }
              chrome.tabs.create({ url: 'https://leetcode.com/problemset/' });
            }}
          >
            <span>
              {hasTodaySolved ? (
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#34d399" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <circle cx="12" cy="12" r="9.5" />
                    <path d="m8.5 12.5 2.5 2.5 4.5-5" />
                  </svg>
                  Solved Today&apos;s Problem
                </span>
              ) : (
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '7px' }}>
                  <span className="bell-ring-always" aria-hidden="true">🔔</span>
                  Solve Today&apos;s Problem Now!
                </span>
              )}
            </span>
            <span aria-hidden="true">→</span>
          </button>
        </div>
      )}

      {!data.auth && (
        <div className="actions" style={{ marginTop: '14px' }}>
          <button
            className="cta-sync-btn"
            onClick={() => chrome.runtime.openOptionsPage()}
          >
            <span>Get Started — Setup GitHub</span>
            <span aria-hidden="true">›</span>
          </button>
        </div>
      )}

      <p style={{ margin: '8px 0 0', textAlign: 'center', fontSize: '9px', color: '#64748b', fontWeight: 500 }}>
        👩‍💻 • Built by an <svg width="14" height="10" viewBox="0 0 18 12" aria-label="Indian" role="img" style={{ display: 'inline-block', verticalAlign: 'middle', borderRadius: '1.5px', margin: '0 2px' }}><rect width="18" height="4" fill="#FF9933" /><rect y="4" width="18" height="4" fill="#FFFFFF" /><rect y="8" width="18" height="4" fill="#138808" /><circle cx="9" cy="6" r="1.4" fill="none" stroke="#000080" strokeWidth="0.6" /></svg> Indian student developer — A student never wants your data{' '}
            <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ display: 'inline-block', verticalAlign: '-1px' }}>
              <rect x="4" y="11" width="16" height="10" rx="2" />
              <path d="M8 11V7a4 4 0 0 1 8 0v4" />
            </svg>
      </p>

      <StarLinksRow margin="4px 0 0" />

      {!hasRuntime && (
        <div style={{ marginTop: '8px', display: 'flex', justifyContent: 'center' }}>
          <button
            type="button"
            className="secondary"
            style={{ fontSize: '10.5px', padding: '5px 12px', borderRadius: '9999px', cursor: 'pointer' }}
            onClick={() => startStreakAnimation(true)}
          >
            ▶ Replay Streak Animation (Local Test)
          </button>
        </div>
      )}

      {data.auth && pending.length > 0 && (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '8px',
            marginTop: '10px',
            padding: '8px 12px',
            borderRadius: '12px',
            background: 'rgba(245, 158, 11, 0.14)',
            border: '1px solid rgba(245, 158, 11, 0.3)',
            fontSize: '12px',
          }}
        >
          <span>
            ⚠ {pending.length} pending sync(s)
            {!nextRetry && (
              <small style={{ display: 'block' }}>
                {waitingDestination
                  ? `Select ${waitingDestination.repository} (${waitingDestination.branch}) as ${waitingDestination.login} to retry.`
                  : 'Resubmit older pending solutions on the coding site.'}
              </small>
            )}
          </span>
          <div style={{ display: 'flex', gap: '6px' }}>
            <button
              type="button"
              className="secondary"
              style={{ padding: '4px 10px', fontSize: '11px' }}
              disabled={!nextRetry || pendingAction}
              onClick={async () => {
                if (!nextRetry) return;
                setError('');
                setPendingAction(true);
                try {
                  const res = await msg({ type: 'RETRY', id: nextRetry.id });
                  if (res?.error) setError(res.error);
                  await load();
                } finally {
                  setPendingAction(false);
                }
              }}
            >
              ↻ Retry
            </button>
            <button
              type="button"
              className="secondary"
              title="Clear pending syncs"
              style={{ padding: '4px 8px', fontSize: '11px' }}
              disabled={pendingAction}
              onClick={async () => {
                setError('');
                setPendingAction(true);
                try {
                  const res = await msg({ type: 'CLEAR_PENDING' });
                  if (res?.error) setError(res.error);
                  await load();
                } finally {
                  setPendingAction(false);
                }
              }}
            >
              ✕
            </button>
          </div>
        </div>
      )}

      {error && <p className="bad" style={{ marginTop: '8px', textAlign: 'center' }}>{error}</p>}
    </main>
      )}
    </>
  );
}

createRoot(document.getElementById('root')!).render(<App />);
