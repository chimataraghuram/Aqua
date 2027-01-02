import PlatformMark from '../components/PlatformMark';
import AquaShareCard from '../components/AquaShareCard';
import DeveloperSignature from '../components/DeveloperSignature';
import { createRoot } from 'react-dom/client';
import './style.css';
import { matchesSyncDestination, type GitHubConnectionState, type Platform, type SyncRecord, type SyncRecovery } from '../../shared/types';
import { README_PLATFORM_REGISTRY } from '../../shared/readme-theme';
import { achievementCopy } from '../../shared/achievements';
import { slugify } from '../../shared/utils';
import { useEffect, useRef, useState } from 'react';
import AquaBackground from '../components/AquaBackground';
import WinterEffects from '../components/winter/WinterEffects';
import {
  readSeasonalThemesLocal,
  subscribeSeasonalThemesPreference,
  writeSeasonalThemesLocal,
} from '../components/winter/seasonal/preference';
import WhatsNew from '../components/WhatsNew';
import StreakFlame from './StreakFlame';
import { isSeasonalPopupContext, resolvePopupContext, type PopupContext } from '../../shared/popup-context';
import { isEndOfDayUrgency } from '../../shared/reminder';
import { recoveryActionForRecord } from '../../shared/recovery';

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

const localDateStr = (ts: number): string => {
  const d = new Date(ts);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

type StreakCelebration = { from: number; to: number };
const formatCount = new Intl.NumberFormat('en-IN').format;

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

function firstAcceptedDates(records: SyncRecord[]) {
  const first = new Map<string, SyncRecord>();
  for (const record of records) {
    if (record.status !== 'success' || !Number.isFinite(record.timestamp) || record.timestamp <= 0) continue;
    const key = (record.submission.platform || 'leetcode') + ':' + record.submission.slug.toLowerCase();
    const prior = first.get(key);
    if (!prior || prior.timestamp > record.timestamp) first.set(key, record);
  }
  return [...first.values()];
}

const fmtTime = (ts: number): string => {
  const diff = Date.now() - ts;
  if (diff < 60000) return 'just now';
  if (diff < 3600000) return `${Math.floor(diff / 60000)}m ago`;
  if (diff < 86400000) return `${Math.floor(diff / 3600000)}h ago`;
  return `${Math.floor(diff / 86400000)}d ago`;
};

function DifficultyMark({ level }: { level: 1 | 2 | 3 }) {
  return <svg width="15" height="15" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2"
    strokeLinecap="round" aria-hidden="true">
    <path d="M4 16v-5 M10 16V7 M16 16V3" opacity=".28" />
    <path d={['M4 16v-5', 'M4 16v-5 M10 16V7', 'M4 16v-5 M10 16V7 M16 16V3'][level - 1]} />
  </svg>;
}


function App() {
  const [data, setData] = useState<any>();
  const [context, setContext] = useState<PopupContext | null>(hasRuntime ? null : 'dashboard');
  const [seasonalThemes, setSeasonalThemes] = useState<boolean>(() => readSeasonalThemesLocal());
  const canRefreshProgress = context === 'coding' || context === 'dashboard';
  const [error, setError] = useState('');
  const [pendingAction, setPendingAction] = useState<'retry' | 'clear' | null>(null);
  const [connecting, setConnecting] = useState(false);
  const [progressStatus, setProgressStatus] = useState<'checking' | 'ready' | 'failed'>('checking');
  const [showProgressDetails, setShowProgressDetails] = useState(false);
  const [shareCardOpen, setShareCardOpen] = useState(false);
  const [shareCardLoading, setShareCardLoading] = useState(false);
  const [progressRecovery, setProgressRecovery] = useState<SyncRecovery>();
  const [progressError, setProgressError] = useState('');
  const [recoveryRestored, setRecoveryRestored] = useState(false);
  const recoveryWasActive = useRef(false);
  const recoveryRestoreTimer = useRef<number | undefined>(undefined);
  const loadId = useRef(0);

  const githubConnection: GitHubConnectionState | undefined = data?.githubConnection;
  const connectToGitHub = async () => {
    setConnecting(true);
    try {
      const reply = await msg({ type: 'CONNECT_GITHUB' });
      const result: GitHubConnectionState = reply?.status ? reply : {
        status: 'error', error: reply?.error || 'Could not open GitHub. Try again.',
      };
      setData((current: typeof data) => ({ ...current, githubConnection: result }));
      if (result.status === 'pending') window.close();
    } finally {
      setConnecting(false);
    }
  };

  const load = async () => {
    const request = ++loadId.current;
    const state = await msg({ type: 'GET_STATE' });
    if (loadId.current !== request) return;
    if (!state || state.error) {
      setProgressRecovery(undefined);
      setProgressStatus('failed');
      return;
    }
    const isDark = state.settings?.darkMode !== false;
    document.documentElement.classList.toggle('dark', isDark);
    document.body.classList.toggle('dark', isDark);
    try {
      localStorage.setItem('aqua_dark_mode', isDark ? '1' : '0');
    } catch {
      // Ignore storage errors.
    }
    document.body.classList.toggle('no-glass', state.settings?.liquidGlass === false);
    const seasonalEnabled = state.settings?.seasonalThemes !== false;
    setSeasonalThemes(seasonalEnabled);
    writeSeasonalThemesLocal(seasonalEnabled, false);
    setData(state);
    if (!canRefreshProgress || !state.progressKey) {
      setProgressStatus('ready');
      return;
    }
    const verifiedAt = Number(state.progressVerifiedAt);
    const recentProgress = Number.isFinite(verifiedAt) && verifiedAt <= Date.now()
      && Date.now() - verifiedAt < 5 * 60_000
      && dayKey(verifiedAt) === dayKey(Date.now());
    setProgressStatus(recentProgress ? 'ready' : 'checking');
    setProgressRecovery(undefined);
    const result = await msg({ type: 'REFRESH_PROGRESS' });
    if (loadId.current !== request) return;
    if (result?.key !== state.progressKey) {
      setProgressRecovery(result?.recovery);
      setProgressError(result?.error || '');
      setProgressStatus('failed');
      return;
    }
    setData({ ...state, progress: result.progress, progressStats: result.progressStats || state.progressStats });
    setProgressStatus('ready');
  };

  // Build the share snapshot from a bounded repository refresh before the
  // card is mounted.  Opening the QR face must never briefly expose the
  // previous cached totals; the refresh response is the authoritative input
  // for this opening.
  const openShareCard = async () => {
    if (!hasRuntime || shareCardLoading) {
      if (!hasRuntime) setShareCardOpen(true);
      return;
    }
    setShareCardLoading(true);
    try {
      const refreshed = await msg({ type: 'REFRESH_PROGRESS' });
      const state = await msg({ type: 'GET_STATE' });
      if (state && !state.error) {
        const next = refreshed?.key && refreshed.key === state.progressKey
          ? { ...state, progress: refreshed.progress, progressStats: refreshed.progressStats || state.progressStats }
          : state;
        setData(next);
      }
    } finally {
      setShareCardLoading(false);
      setShareCardOpen(true);
    }
  };

  const history = (data?.progress ?? data?.history ?? []) as SyncRecord[];
  const datedSolves = firstAcceptedDates(history);
  const todayKey = dayKey(Date.now());
  const todayDate = localDateStr(Date.now());
  const hasTodaySolved = progressStatus === 'ready' && datedSolves.some(record => dayKey(record.timestamp) === todayKey);
  const showSolveReminder = !hasTodaySolved && progressStatus === 'ready';
  const streak = computeStreak(datedSolves);
  const achievementSummary = data?.achievements as {
    records?: Array<{ id: string; category: 'solution-milestone' | 'coding-days-milestone' | 'streak-milestone'; threshold: number; state: string; earnedAt: number | null; completedAt?: number; baseline?: boolean }>;
    next?: { solution: number; codingDays: number; streak: number };
  } | undefined;
  const latestAchievement = [...(achievementSummary?.records ?? [])]
    .filter(record => record.state === 'presented' && !record.baseline)
    .sort((a, b) => (b.completedAt ?? b.earnedAt ?? 0) - (a.completedAt ?? a.earnedAt ?? 0))[0];
  const milestoneHint = latestAchievement
    ? achievementCopy(latestAchievement).message
    : achievementSummary?.next
      ? `Next: ${formatCount(achievementSummary.next.solution)} problems · ${formatCount(achievementSummary.next.codingDays ?? achievementSummary.next.streak)} coding days`
      : '';
  const [celebration, setCelebration] = useState<StreakCelebration | null>(null);
  const [celebratedDay, setCelebratedDay] = useState<string | null>();
  const [playedHere, setPlayedHere] = useState(false);
  const celebrationTimer = useRef<number | undefined>(undefined);
  const celebrationChecked = useRef(false);
  const shouldCelebrate = Boolean(hasRuntime && canRefreshProgress && data?.auth && hasTodaySolved && streak > 0 && celebratedDay !== todayDate);
  const waitingToCelebrate = shouldCelebrate && !celebrationChecked.current;

  const skipStreakAnimation = () => {
    window.clearTimeout(celebrationTimer.current);
    setCelebration(null);
  };

  const startStreakAnimation = (from: number, to: number) => {
    window.clearTimeout(celebrationTimer.current);
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    setCelebration({ from, to });
    celebrationTimer.current = window.setTimeout(() => setCelebration(null), 1480);
  };

  useEffect(() => {
    let mounted = true;
    getCelebratedDate().then(day => {
      if (mounted) setCelebratedDay(day);
    });
    return () => {
      mounted = false;
      window.clearTimeout(celebrationTimer.current);
    };
  }, []);

  useEffect(() => {
    if (hasRuntime) return;
    const preview = window as Window & { replayStreakAnimation?: () => void };
    preview.replayStreakAnimation = () => startStreakAnimation(Math.max(1, streak - 1), Math.max(2, streak));
    return () => { delete preview.replayStreakAnimation; };
  }, [streak]);


  useEffect(() => {
    if (!hasRuntime) return;
    let request = 0;
    let contextRetry: ReturnType<typeof setTimeout> | undefined;
    const updateContext = (retry = 0) => {
      clearTimeout(contextRetry);
      const current = ++request;
      chrome.tabs.query({ active: true, currentWindow: true }, async tabs => {
        const queryFailed = Boolean(chrome.runtime.lastError);
        if (current !== request) return;
        // Use the committed page. A pending navigation does not change Privacy Zone.
        const tab = queryFailed ? undefined : tabs?.[0];
        const context = await resolvePopupContext(tab);
        if (current !== request) return;
        // Edge can grant activeTab access just after opening the popup.
        if (context === 'unavailable' && tab?.id !== undefined && retry < 2) {
          contextRetry = setTimeout(() => updateContext(retry + 1), 125);
          return;
        }
        setContext(context);
        if (tab?.id !== undefined) void msg({ type: 'REFRESH_TOOLBAR', tabId: tab.id });
      });
    };
    const onUpdated: Parameters<typeof chrome.tabs.onUpdated.addListener>[0] = (_tabId, change, tab) => {
      if (tab.active && (change.url || change.status === 'complete')) updateContext();
    };
    const onActivated = () => updateContext();
    chrome.tabs.onActivated.addListener(onActivated);
    chrome.tabs.onUpdated.addListener(onUpdated);
    updateContext();
    return () => {
      request++;
      clearTimeout(contextRetry);
      chrome.tabs.onActivated.removeListener(onActivated);
      chrome.tabs.onUpdated.removeListener(onUpdated);
    };
  }, []);

  useEffect(() => {
    if (context !== null) void load();
    const onStorageChanged: Parameters<typeof chrome.storage.onChanged.addListener>[0] = (changes, area) => {
      if (context !== null && context !== 'privacy' && area === 'local' && (changes.settings || changes.auth || changes.pending || changes.history || changes.progressCache || changes.achievementRecords)) void load();
    };
    if (hasRuntime) chrome.storage.onChanged.addListener(onStorageChanged);
    return () => {
      loadId.current++;
      if (hasRuntime) chrome.storage.onChanged.removeListener(onStorageChanged);
    };
  }, [context]);

  useEffect(() => subscribeSeasonalThemesPreference(setSeasonalThemes), []);

  const linkedProgressKey = data?.progressKey;
  useEffect(() => {
    if (!hasRuntime || !canRefreshProgress || !linkedProgressKey) return;
    let stopped = false;
    let refreshing = false;
    const refresh = async () => {
      if (refreshing || document.visibilityState !== 'visible') return;
      refreshing = true;
      const currentLoad = loadId.current;
      try {
        const result = await msg({ type: 'REFRESH_PROGRESS' });
        if (stopped || currentLoad !== loadId.current) return;
        if (result?.key !== linkedProgressKey) {
          setProgressRecovery(result?.recovery);
          setProgressError(result?.error || '');
          setProgressStatus('failed');
          return;
        }
        setData((current: typeof data) => current?.progressKey === result.key
          ? { ...current, progress: result.progress }
          : current);
        setProgressStatus('ready');
        setProgressRecovery(undefined);
      } finally {
        refreshing = false;
      }
    };
    document.addEventListener('visibilitychange', refresh);
    window.addEventListener('focus', refresh);
    return () => {
      stopped = true;
      document.removeEventListener('visibilitychange', refresh);
      window.removeEventListener('focus', refresh);
    };
  }, [canRefreshProgress, linkedProgressKey]);

  useEffect(() => {
    if (progressStatus === 'failed' || progressRecovery) {
      recoveryWasActive.current = true;
      setRecoveryRestored(false);
      return;
    }
    if (progressStatus !== 'ready' || !recoveryWasActive.current) return;
    recoveryWasActive.current = false;
    setRecoveryRestored(true);
    window.clearTimeout(recoveryRestoreTimer.current);
    recoveryRestoreTimer.current = window.setTimeout(() => setRecoveryRestored(false), 2600);
    return () => window.clearTimeout(recoveryRestoreTimer.current);
  }, [progressStatus, progressRecovery]);

  useEffect(() => {
    if (!shouldCelebrate || celebrationChecked.current || celebratedDay === undefined || progressStatus === 'checking') return;
    celebrationChecked.current = true;
    setCelebratedDate(todayDate);
    setCelebratedDay(todayDate);
    setPlayedHere(true);
    startStreakAnimation(streak - 1, streak);
  }, [shouldCelebrate, celebratedDay, progressStatus, todayDate, streak]);

  // Browser-managed tabs can withhold their URL and resolve to `unavailable`.
  // They are still eligible Aqua surfaces; treating that state like dashboard
  // removes the cold-start dependency on first opening aqua.html. Privacy and
  // supported coding pages remain explicitly excluded.
  const seasonalLayer = (
    <WinterEffects variant="popup" enabled={seasonalThemes && isSeasonalPopupContext(context)} />
  );

  if (context === 'privacy') {
    const PRIVACY_ORDER: readonly Platform[] = [
      'leetcode',
      'geeksforgeeks',
      'codechef',
      'hackerrank',
      'codeforces',
      'neetcode',
      'takeuforward',
      'code360',
    ];
    const PLATFORM_META: Record<Platform, { url: string; color: string; label?: string }> = {
      leetcode: { url: 'https://leetcode.com', color: '#ffffff' },
      geeksforgeeks: { url: 'https://www.geeksforgeeks.org', color: '#ffffff' },
      codechef: { url: 'https://www.codechef.com', color: '#ffffff' },
      hackerrank: { url: 'https://www.hackerrank.com', color: '#0e141e' },
      codeforces: { url: 'https://codeforces.com/problemset/problem/4/A', color: '#ffffff' },
      neetcode: { url: 'https://neetcode.io/practice', color: '#ffffff' },
      takeuforward: { url: 'https://takeuforward.org/', color: '#000000', label: 'TakeUForward' },
      code360: { url: 'https://www.naukri.com/code360/problems', color: '#ffffff' },
    };
    const SITES = PRIVACY_ORDER.flatMap((id) => {
      const entry = README_PLATFORM_REGISTRY.find((p) => p.id === id);
      if (!entry?.supported) return [];
      const meta = PLATFORM_META[id];
      return [{
        name: meta.label ?? entry.name,
        url: meta.url,
        color: meta.color,
        svg: <PlatformMark platform={id} size={18} />,
      }];
    });
    return (
      <main className="popup-privacy-shell">
        <AquaBackground dark={data?.settings ? Boolean(data.settings.darkMode) : document.documentElement.classList.contains('dark')} compact />
        <div className="pz-hero-card" style={{ position: 'relative' }}>
          <img
            src="/images/brand/aqua-logo.png"
            alt="Aqua"
            width={74}
            height={28}
            style={{ position: 'absolute', top: '14px', left: '14px', height: '28px', width: 'auto', objectFit: 'contain' }}
          />
          <button
            type="button"
            className="icon-circle-btn"
            title="Settings"
            style={{ position: 'absolute', top: '12px', right: '12px', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}
            onClick={() => chrome.runtime.openOptionsPage()}
          >
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z" />
              <circle cx="12" cy="12" r="3" />
            </svg>
          </button>
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', marginBottom: '6px' }}>
          <div className="pz-shield-wrap" style={{ margin: '0 auto', width: '102px', height: '96px', borderRadius: '18px', overflow: 'hidden' }}>
            <svg width="102" height="96" viewBox="0 0 124 116" aria-hidden="true">
              <rect className="pz-shield-tile" x="5" y="4" width="114" height="108" rx="24" fill="#e7f5ff" />
              <path className="pz-shield-outline" d="M62 16c15 10 28 13 36 14v24c0 21-12 37-36 47-24-10-36-26-36-47V30c8-1 21-4 36-14Z" fill="#d0eaff" stroke="#77b9df" strokeWidth="2" />
              <path d="M50 55V45a12 12 0 0 1 24 0v10" fill="none" stroke="#1472a3" strokeWidth="4" strokeLinecap="round" />
              <rect x="44" y="53" width="36" height="29" rx="8" fill="#1472a3" />
              <path d="M62 64v7" stroke="#ebf8ff" strokeWidth="4" strokeLinecap="round" />
            </svg>
          </div>
          </div>

          <h1 className="pz-title" style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}>
            <span>Privacy Zone</span>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <path d="M17 10h-1V7a4 4 0 0 0-8 0v3H7a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-8a2 2 0 0 0-2-2Zm-7-3a2 2 0 1 1 4 0v3h-4V7Zm3 9.73V18a1 1 0 1 1-2 0v-1.27a2 2 0 1 1 2 0Z" />
            </svg>
          </h1>
          <p className="pz-desc">
            Aqua does not track activity on this page.
          </p>
          <div className="pz-status-pill">
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <rect x="3" y="11" width="18" height="11" rx="2" />
              <path d="M7 11V7a5 5 0 0 1 10 0v4" />
            </svg>
            <span>No activity logged on this page</span>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="#10b981" aria-hidden="true">
              <circle cx="12" cy="12" r="10" />
              <path d="m8.5 12.2 2.3 2.3 4.7-5" fill="none" stroke="#ffffff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>

          <hr style={{ margin: '12px 0 10px' }} />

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
        </div>
        <DeveloperSignature className="popup-credit pz-credit" lineClassName="pz-credit-line" />

      </main>
    );
  }

  if (context === null || !data)
    return (
      <>
        <main>
          <div className="glass-loader">
            {progressStatus !== 'failed' && <div className="loader-ring" />}
            <p className="subtitle" style={{ marginTop: '12px' }}>
              {progressStatus === 'failed' ? 'Could not load Aqua.' : 'Loading Aqua…'}
            </p>
            {progressStatus === 'failed' && <>
              <button className="secondary" data-aqua-no-festival onClick={load}>Retry</button>
                  </>}
          </div>
        </main>
      {seasonalLayer}
      </>
    );

  if (data.auth && !data.settings?.repository) {
    return (
      <>
        <main>
          <div className="whats-new-setup"><WhatsNew surface="popup" /></div>
          <div className="glass-panel" style={{ margin: '12px', padding: '20px', textAlign: 'center' }}>
            <h2 className="welcome-title">GitHub connected</h2>
            <p className="subtitle">Choose a repository and branch in the Aqua page to start syncing solutions.</p>
            <button type="button" className="secondary" onClick={() => chrome.runtime.openOptionsPage()}>Open the Aqua page</button>
              </div>
        </main>
      {seasonalLayer}
      </>
    );
  }

  /* ── Stats ─────────────────────────────────────────────── */
  const pending = (data.pending || []) as SyncRecord[];
  const blockedSync = pending.find(record => record.recovery && record.destination &&
    JSON.stringify([record.destination.login.toLowerCase(), record.destination.repository.toLowerCase(), record.destination.branch]) === data.progressKey);
  const activeRecovery = progressStatus === 'failed' ? progressRecovery || blockedSync?.recovery : blockedSync?.recovery;
  const repositoryAlert = <div className="repository-alert-slot" data-open={activeRecovery === 'repository'} inert={activeRecovery !== 'repository'}>
    <div className="repository-alert-inner">
      <section className="repository-alert" aria-label="Action Required" role="status">
        <svg className="repository-alert-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M10.3 4.7 2.6 18a1.8 1.8 0 0 0 1.6 2.7h15.6a1.8 1.8 0 0 0 1.6-2.7L13.7 4.7a2 2 0 0 0-3.4 0Z" />
          <path d="M12 9v4m0 4h.01" />
        </svg>
        <div className="repository-alert-copy">
          <span>Action Required</span>
          <h2>Repository Disconnected</h2>
          <p>Your repository is unavailable. Reconnect it to resume automatic syncing.</p>
          <button type="button" onClick={() => void msg({ type: 'OPEN_SYNC_RECOVERY', target: 'repository' })}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M14 4h6v6" /><path d="m20 4-9 9" /><path d="M18 13v5a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h5" />
            </svg>
            <span>Open Aqua Page</span>
          </button>
        </div>
      </section>
    </div>
  </div>;
  const recoveryMode = recoveryRestored
    ? 'restored'
    : progressStatus === 'checking' && data.auth && activeRecovery === 'github'
      ? (pending.length > 0 ? 'syncing' : 'restoring')
      : activeRecovery === 'github'
        ? 'interrupted'
        : progressStatus === 'failed'
          ? 'failed'
          : null;
  const recoveryTitle = recoveryMode === 'restored'
    ? 'Connection restored'
    : recoveryMode === 'syncing'
      ? 'Syncing pending solutions…'
      : recoveryMode === 'restoring'
        ? 'Restoring GitHub connection…'
        : recoveryMode === 'interrupted'
          ? 'GitHub connection interrupted'
          : 'Connection temporarily unavailable';
  const recoveryDescription = recoveryMode === 'restored'
    ? 'Auto-sync is active again.'
    : recoveryMode === 'syncing'
      ? 'Aqua is processing your saved solutions.'
      : recoveryMode === 'restoring'
        ? 'Auto-sync is checking your saved connection.'
        : recoveryMode === 'interrupted'
          ? 'Auto-sync is temporarily paused.'
          : 'Aqua couldn’t refresh progress. Try again.';
  const showRecoveryAction = recoveryMode === 'interrupted' && activeRecovery === 'github';
  const repoHeaderCard = activeRecovery === 'repository' && recoveryMode !== 'interrupted' && (
    <section className="popup-recovery-card popup-repo-error-card" aria-label="Repository unavailable" role="status">
      <div className="popup-repo-error-top">
        <span className="popup-repo-error-icon" aria-hidden="true">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
            <path d="M4 20h16a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.93a2 2 0 0 1-1.66-.9l-.82-1.2A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13c0 1.1.9 2 2 2Z" />
            <path d="m10 11-2 2 2 2" />
            <path d="m14 11 2 2-2 2" />
          </svg>
          <span className="recovery-warning-mark">!</span>
        </span>
        <span className="popup-repo-error-sep" aria-hidden="true" />
        <div className="popup-recovery-copy" style={{ textAlign: 'left' }}>
          <strong style={{ display: 'flex', alignItems: 'center', gap: '5px', fontSize: '13.5px', whiteSpace: 'nowrap' }}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#f87171" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0 }} aria-hidden="true">
              <circle cx="12" cy="12" r="10" />
              <line x1="12" y1="8" x2="12" y2="12" />
              <line x1="12" y1="16" x2="12.01" y2="16" />
            </svg>
            <span>Repository unavailable</span>
          </strong>
          <p style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0 }} aria-hidden="true">
              <circle cx="12" cy="12" r="10" />
              <line x1="10" y1="15" x2="10" y2="9" />
              <line x1="14" y1="15" x2="14" y2="9" />
            </svg>
            <span>Auto-sync is temporarily paused.</span>
          </p>
          {pending.length > 0 && (
            <p className="recovery-saved" style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0 }} aria-hidden="true">
                <circle cx="12" cy="12" r="10" />
                <path d="m9 12 2 2 4-4" />
              </svg>
              <span>Your pending solutions are saved.</span>
            </p>
          )}
        </div>
      </div>
      <button
        type="button"
        className="popup-repo-open-btn"
        data-aqua-no-festival
        onClick={() => void msg({ type: 'OPEN_SYNC_RECOVERY', target: 'repository' })}
      >
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0 }} aria-hidden="true">
          <path d="M13 3H7a4 4 0 0 0-4 4v10a4 4 0 0 0 4 4h10a4 4 0 0 0 4-4v-6" />
          <path d="M12 12 21 3" />
          <path d="M16 3h5v5" />
        </svg>
        <span>Open Aqua Page</span>
      </button>
    </section>
  );
  const recoveryCard = recoveryMode && activeRecovery !== 'repository' && (
    <section className="popup-recovery-card" aria-label={recoveryTitle}>
      <span className="popup-recovery-icon" aria-hidden="true">
        <svg className="recovery-github-mark" width="36" height="36" viewBox="0 0 24 24" fill="currentColor"><path d="M12 .7a11.5 11.5 0 0 0-3.6 22.4c.6.1.8-.2.8-.6v-2.2c-3.2.7-3.9-1.4-3.9-1.4-.5-1.3-1.3-1.6-1.3-1.6-1.1-.7.1-.7.1-.7 1.2.1 1.8 1.2 1.8 1.2 1.1 1.8 2.7 1.3 3.4 1 .1-.8.4-1.3.7-1.6-2.6-.3-5.3-1.3-5.3-5.7 0-1.3.5-2.3 1.2-3.1-.1-.3-.5-1.5.1-3.1 0 0 1-.3 3.2 1.2a11 11 0 0 1 5.8 0c2.2-1.5 3.2-1.2 3.2-1.2.6 1.6.2 2.8.1 3.1.8.8 1.2 1.8 1.2 3.1 0 4.4-2.7 5.4-5.3 5.7.4.4.8 1.1.8 2.2v3.3c0 .4.2.7.8.6A11.5 11.5 0 0 0 12 .7Z" /></svg>
        {recoveryMode === 'interrupted' && <span className="recovery-warning-mark">!</span>}
      </span>
      <div className="popup-recovery-copy" role="status" style={{ textAlign: 'left' }}>
        <strong style={{ display: 'flex', alignItems: 'center', gap: '5px', fontSize: '13.5px', whiteSpace: 'nowrap' }}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#f87171" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0 }} aria-hidden="true">
            <circle cx="12" cy="12" r="10" />
            <line x1="12" y1="8" x2="12" y2="12" />
            <line x1="12" y1="16" x2="12.01" y2="16" />
          </svg>
          <span>{recoveryTitle}</span>
        </strong>
        <p style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0 }} aria-hidden="true">
            <circle cx="12" cy="12" r="10" />
            <line x1="10" y1="15" x2="10" y2="9" />
            <line x1="14" y1="15" x2="14" y2="9" />
          </svg>
          <span>{recoveryDescription}</span>
        </p>
        {pending.length > 0 && recoveryMode !== 'syncing' && (
          <p className="recovery-saved" style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0 }} aria-hidden="true">
              <circle cx="12" cy="12" r="10" />
              <path d="m9 12 2 2 4-4" />
            </svg>
            <span>Your pending solutions are saved.</span>
          </p>
        )}
      </div>
      <div className="popup-recovery-actions" style={{ gridTemplateColumns: '1fr' }}>
        {showRecoveryAction && (
          <button
            type="button"
            className="popup-recovery-action gh-reconnect-violet-btn"
            style={{ width: '100%', marginTop: 0, padding: '9px 14px', fontSize: '13px', fontWeight: 700 }}
            data-aqua-no-festival
            onClick={() => void msg({ type: 'OPEN_SYNC_RECOVERY', target: 'github' })}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" style={{ transform: 'rotate(45deg)', flexShrink: 0 }} aria-hidden="true">
              <rect x="8" y="2" width="2.4" height="5.2" rx="1.2" />
              <rect x="13.6" y="2" width="2.4" height="5.2" rx="1.2" />
              <path d="M5.5 7.2h13a.8.8 0 0 1 .8.8v1.6a6.5 6.5 0 0 1-5.8 6.46V21a1.5 1.5 0 0 1-3 0v-4.94A6.5 6.5 0 0 1 4.7 9.6V8a.8.8 0 0 1 .8-.8Z" />
            </svg>
            <span>Reconnect GitHub</span>
          </button>
        )}
      </div>
    </section>
  );
  if (data.progressKey && !history.length && !pending.length && progressStatus !== 'ready') {
    if (progressStatus === 'failed') return (
      <>
        <main className="popup-shell">
          <div className="whats-new-setup"><WhatsNew surface="popup" /></div>
          {repositoryAlert}{recoveryCard}
        </main>
      {seasonalLayer}
      </>
    );
    if (data.auth) return (
      <>
        <main className="popup-shell" aria-live="polite">
          <div className="whats-new-setup"><WhatsNew surface="popup" /></div>
          {recoveryCard}
        </main>
      {seasonalLayer}
      </>
    );
    return (
      <>
        <main aria-live="polite">
          <div className="glass-loader">
            {progressStatus === 'checking' && <div className="loader-ring" />}
            <p className="subtitle" style={{ marginTop: '12px' }}>
              Checking GitHub…
            </p>
          </div>
        </main>
      {seasonalLayer}
      </>
    );
  }
  const matchedPending = pending.filter(record => matchesSyncDestination(record.destination, data.auth?.login, data.settings));
  const nextRetry = !activeRecovery && matchedPending.find(record => recoveryActionForRecord(record) === 'retry-sync');
  const waitingRateLimit = matchedPending.find(record => (record.rateLimitedUntil ?? 0) > Date.now());
  const waitingDestination = pending.find(record => record.destination)?.destination;
  const manualRecovery = matchedPending.find(record => ['reconnect-github', 'fix-repository', 'open-problem'].includes(recoveryActionForRecord(record)));
  const manualRecoveryAction = manualRecovery && recoveryActionForRecord(manualRecovery);
  const manualRecoveryTarget = manualRecoveryAction === 'reconnect-github' ? 'github' : manualRecoveryAction === 'fix-repository' ? 'repository' : undefined;
  const sourceRecovery = manualRecoveryAction === 'open-problem';
  const solved = new Map<string, SyncRecord>();

  for (const rec of history) {
    if (rec.status === 'success') {
      const key = `${rec.submission.platform || 'leetcode'}:${slugify(rec.submission.slug)}`;
      if (!solved.has(key)) solved.set(key, rec);
    }
  }

  const solvedList = Array.from(solved.values());
  const solvedDays = new Set(
    datedSolves.map((r) => dayKey(r.timestamp))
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
  const showUrgencyWarning = showSolveReminder && !celebration && isEndOfDayUrgency(now);
  const showStreakSub = Boolean(celebration) || playedHere || hasTodaySolved
    || progressStatus === 'checking' || progressStatus === 'failed';
  const sharedDifficulty = (data as any)?.progressStats?.difficulty;
  const countDiff = (d: string) =>
    solvedList.filter((r) => (r.submission.difficulty || '').toLowerCase().includes(d)).length;
  const easyCount = Number.isFinite(sharedDifficulty?.easy) ? sharedDifficulty.easy : countDiff('easy');
  const mediumCount = Number.isFinite(sharedDifficulty?.medium) ? sharedDifficulty.medium : countDiff('medium');
  const hardCount = Number.isFinite(sharedDifficulty?.hard) ? sharedDifficulty.hard : countDiff('hard');
  const wideDifficultyCounts = Math.max(easyCount, mediumCount, hardCount) >= 1000;
  const countPlat = (p: string) =>
    solvedList.filter((r) => (r.submission.platform || 'leetcode') === p).length;
  const repo = data.settings?.repository as string | undefined;

  return (
    <>
      <AquaBackground dark={data?.settings ? Boolean(data.settings.darkMode) : document.documentElement.classList.contains('dark')} compact />
      {!data.auth ? (
        <main className="popup-shell" style={{ paddingTop: '62px', paddingBottom: '10px' }}>

          <div className="glass-panel" style={{ padding: '62px 16px 20px', textAlign: 'center', position: 'relative' }}>
            <svg aria-hidden="true" width="220" height="70" viewBox="0 0 220 70" style={{ position: 'absolute', top: '-18px', left: '50%', transform: 'translateX(-50%)', pointerEvents: 'none', zIndex: 1 }}>
              <line x1="42" y1="22" x2="78" y2="30" stroke="#38bdf8" strokeWidth="1.8" strokeLinecap="round" strokeDasharray="3 4" />
              <line x1="42" y1="56" x2="78" y2="44" stroke="#38bdf8" strokeWidth="1.8" strokeLinecap="round" strokeDasharray="3 4" />
              <line x1="178" y1="22" x2="142" y2="30" stroke="#38bdf8" strokeWidth="1.8" strokeLinecap="round" strokeDasharray="3 4" />
              <line x1="178" y1="56" x2="142" y2="44" stroke="#38bdf8" strokeWidth="1.8" strokeLinecap="round" strokeDasharray="3 4" />
            </svg>
            <div className="welcome-logo-plate" style={{ position: 'absolute', top: '-36px', left: '50%', transform: 'translateX(-50%)', width: '116px', height: '56px', borderRadius: '18px', padding: '6px 10px', boxShadow: '0 10px 24px rgba(2,132,199,0.22)', border: '1px solid rgba(148,163,184,0.2)', zIndex: 2, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <img src="/images/brand/aqua-logo.png" alt="Aqua" width={96} height={37} style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
            </div>
            <span className="welcome-plat-badge" aria-hidden="true" title="LeetCode" style={{ position: 'absolute', top: '-4px', left: 'calc(50% - 134px)', width: '30px', height: '30px', borderRadius: '9999px', background: '#fff', border: '1px solid rgba(245,158,11,0.45)', boxShadow: '0 3px 12px rgba(245,158,11,0.18)', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden', zIndex: 2 }}>
              <PlatformMark platform="leetcode" />
            </span>
            <span className="welcome-plat-badge" aria-hidden="true" title="GeeksforGeeks" style={{ position: 'absolute', top: '-4px', left: 'calc(50% - 98px)', width: '30px', height: '30px', borderRadius: '9999px', background: '#fff', border: '1px solid rgba(47,141,70,0.45)', boxShadow: '0 3px 12px rgba(47,141,70,0.18)', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden', zIndex: 2 }}>
              <PlatformMark platform="geeksforgeeks" />
            </span>
            <span className="welcome-plat-badge" aria-hidden="true" title="CodeChef" style={{ position: 'absolute', top: '30px', left: 'calc(50% - 134px)', width: '30px', height: '30px', borderRadius: '9999px', background: '#fff', border: '1px solid rgba(251,191,36,0.38)', boxShadow: '0 3px 12px rgba(146,64,14,0.2)', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden', zIndex: 2 }}>
              <PlatformMark platform="codechef" />
            </span>
            <span className="welcome-plat-badge" aria-hidden="true" title="HackerRank" style={{ position: 'absolute', top: '30px', left: 'calc(50% - 98px)', width: '30px', height: '30px', borderRadius: '9999px', background: '#0e141e', border: '1px solid rgba(16,185,129,0.48)', boxShadow: '0 3px 12px rgba(16,185,129,0.2)', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden', zIndex: 2 }}>
              <PlatformMark platform="hackerrank" />
            </span>
            <span className="welcome-plat-badge" aria-hidden="true" title="Codeforces" style={{ position: 'absolute', top: '-4px', left: 'calc(50% + 68px)', width: '30px', height: '30px', borderRadius: '9999px', background: '#fff', border: '1px solid rgba(56,189,248,0.42)', boxShadow: '0 3px 12px rgba(56,189,248,0.18)', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden', zIndex: 2 }}>
              <PlatformMark platform="codeforces" />
            </span>
            <span className="welcome-plat-badge" aria-hidden="true" title="NeetCode" style={{ position: 'absolute', top: '-4px', left: 'calc(50% + 104px)', width: '30px', height: '30px', borderRadius: '9999px', background: '#fff', border: '1px solid rgba(168,85,247,0.48)', boxShadow: '0 3px 12px rgba(168,85,247,0.2)', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden', zIndex: 2 }}>
              <PlatformMark platform="neetcode" />
            </span>
            <span className="welcome-plat-badge" aria-hidden="true" title="TakeUForward" style={{ position: 'absolute', top: '30px', left: 'calc(50% + 68px)', width: '30px', height: '30px', borderRadius: '9999px', background: '#0f172a', border: '1px solid rgba(251,146,60,0.45)', boxShadow: '0 3px 12px rgba(251,146,60,0.18)', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden', zIndex: 2 }}>
              <PlatformMark platform="takeuforward" />
            </span>
            <span className="welcome-plat-badge" aria-hidden="true" title="Code360" style={{ position: 'absolute', top: '30px', left: 'calc(50% + 104px)', width: '30px', height: '30px', borderRadius: '9999px', background: '#fff', border: '1px solid rgba(14,165,233,0.48)', boxShadow: '0 3px 12px rgba(14,165,233,0.2)', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden', zIndex: 2 }}>
              <PlatformMark platform="code360" />
            </span>
            <h2 className="welcome-title" style={{ margin: '0 0 4px', fontSize: '19px', fontWeight: 800 }}>Welcome to Aqua</h2>
            <p className="subtitle" style={{ margin: '0 0 14px', fontSize: '10px', letterSpacing: '0.03em', whiteSpace: 'nowrap' }}>
              ⚡ Solve More. Code More. Manage Less ⚡
            </p>
            <div className="welcome-steps-box" style={{ position: 'relative', textAlign: 'left', display: 'flex', flexDirection: 'column', gap: '11px', marginBottom: '16px', padding: '14px 12px', borderRadius: '14px' }}>
              <span aria-hidden="true" style={{ position: 'absolute', left: '22px', top: '28px', bottom: '28px', width: '2px', background: '#0ea5e9', boxShadow: '0 0 8px rgba(56,189,248,0.45)', zIndex: 0 }} />
              <div style={{ position: 'relative', zIndex: 1, display: 'flex', alignItems: 'center', gap: '10px' }}>
                <span className="welcome-step-number" style={{ width: '22px', height: '22px', borderRadius: '9999px', fontSize: '11px', fontWeight: 800, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>1</span>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" className="welcome-step-icon" aria-hidden="true" style={{ flexShrink: 0 }}>
                  <path d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0 1 12 6.844a9.59 9.59 0 0 1 2.504.337c1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0 0 22 12.017C22 6.484 17.522 2 12 2Z" />
                </svg>
                <div style={{ minWidth: 0 }}>
                  <div className="welcome-step-title" style={{ fontSize: '12.5px', fontWeight: 700 }}>Connect your GitHub account</div>
                  <div className="welcome-step-sub" style={{ fontSize: '11px', marginTop: '1px' }}>Link your GitHub to enable auto-sync.</div>
                </div>
              </div>
              <div style={{ height: '1px', marginLeft: '62px', background: 'rgba(148,163,184,0.18)' }} aria-hidden="true" />
              <div style={{ position: 'relative', zIndex: 1, display: 'flex', alignItems: 'center', gap: '10px' }}>
                <span className="welcome-step-number" style={{ width: '22px', height: '22px', borderRadius: '9999px', fontSize: '11px', fontWeight: 800, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>2</span>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" className="welcome-step-icon" aria-hidden="true" style={{ flexShrink: 0 }}>
                  <path d="M4 20h16a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.93a2 2 0 0 1-1.66-.9l-.82-1.2A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13c0 1.1.9 2 2 2Z" />
                </svg>
                <div style={{ minWidth: 0 }}>
                  <div className="welcome-step-title" style={{ fontSize: '12.5px', fontWeight: 700 }}>Pick or create a repository</div>
                  <div className="welcome-step-sub" style={{ fontSize: '11px', marginTop: '1px' }}>Choose where your solutions are saved.</div>
                </div>
              </div>
              <div style={{ height: '1px', marginLeft: '62px', background: 'rgba(148,163,184,0.18)' }} aria-hidden="true" />
              <div style={{ position: 'relative', zIndex: 1, display: 'flex', alignItems: 'center', gap: '10px' }}>
                <span className="welcome-step-number" style={{ width: '22px', height: '22px', borderRadius: '9999px', fontSize: '11px', fontWeight: 800, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>3</span>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="#fbbf24" stroke="#f59e0b" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ flexShrink: 0 }}>
                  <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
                </svg>
                <div style={{ minWidth: 0 }}>
                  <div className="welcome-step-title" style={{ fontSize: '12.5px', fontWeight: 700 }}>Solve &amp; Submit — Aqua does the rest</div>
                  <div className="welcome-step-sub" style={{ fontSize: '11px', marginTop: '1px', lineHeight: 1.35 }}>Sit back and let Aqua automatically sync your accepted solutions to GitHub.</div>
                </div>
              </div>
            </div>
            <button
              type="button"
              className="cta-sync-btn gh-connect-btn motion-busy"
              style={{ width: '100%', padding: '11px 18px', borderRadius: '9999px', justifyContent: 'center', gap: '8px' }}
              onClick={connectToGitHub}
              disabled={connecting || githubConnection?.status === 'finishing'}
              aria-busy={connecting || githubConnection?.status === 'finishing'}
            >
              <svg width="17" height="17" viewBox="0 0 24 24" fill="#fff" aria-hidden="true">
                <path d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0 1 12 6.844a9.59 9.59 0 0 1 2.504.337c1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0 0 22 12.017C22 6.484 17.522 2 12 2Z" />
              </svg>
              <span>{githubConnection?.status === 'finishing' ? 'Finishing sign-in…' : connecting ? 'Opening GitHub…' : githubConnection?.status === 'pending' ? 'Return to GitHub' : 'Connect with GitHub'}</span>
              <span aria-hidden="true">→</span>
            </button>
            {githubConnection?.status === 'error' && <p role="status" className="bad">{githubConnection.error}</p>}
            <DeveloperSignature className="popup-credit" lineClassName="popup-credit-line" style={{ margin: '12px 0 0', fontSize: '10px', fontWeight: 500 }} />
          </div>
        </main>
      ) : (
      <main className="popup-shell" style={{ padding: '12px 16px 10px' }}>
      {/* ── Top Utility Bar + Centered Brand Header (replaced by recovery card when needed) ── */}
      {recoveryMode === 'interrupted' ? recoveryCard : activeRecovery === 'repository' ? repoHeaderCard : (
      <div className="popup-header-wrap">
        <div className="popup-header-actions">
          <WhatsNew surface="popup" />
        </div>
        <div style={{ position: 'absolute', top: 0, right: 0, display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
          <button
            type="button"
            className="icon-circle-btn popup-qr-btn"
            title="Share My Coding Journey"
            aria-label="Share My Coding Journey"
            onClick={() => void openShareCard()}
            disabled={shareCardLoading}
            aria-busy={shareCardLoading}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <rect x="3" y="3" width="7.5" height="7.5" rx="1.6" />
              <rect x="5.75" y="5.75" width="2" height="2" rx="0.4" fill="currentColor" stroke="none" />
              <rect x="13.5" y="3" width="7.5" height="7.5" rx="1.6" />
              <rect x="16.25" y="5.75" width="2" height="2" rx="0.4" fill="currentColor" stroke="none" />
              <rect x="3" y="13.5" width="7.5" height="7.5" rx="1.6" />
              <rect x="5.75" y="16.25" width="2" height="2" rx="0.4" fill="currentColor" stroke="none" />
              <rect x="13.5" y="13.5" width="2.4" height="2.4" rx="0.4" fill="currentColor" stroke="none" />
              <rect x="18.6" y="13.5" width="2.4" height="2.4" rx="0.4" fill="currentColor" stroke="none" />
              <rect x="16.05" y="16.05" width="2.4" height="2.4" rx="0.4" fill="currentColor" stroke="none" />
              <rect x="13.5" y="18.6" width="2.4" height="2.4" rx="0.4" fill="currentColor" stroke="none" />
              <rect x="18.6" y="18.6" width="2.4" height="2.4" rx="0.4" fill="currentColor" stroke="none" />
            </svg>
          </button>
          <button
            type="button"
            className="icon-circle-btn popup-settings-btn"
            style={{ position: 'static' }}
            title="Settings"
            onClick={() => chrome.runtime.openOptionsPage()}
          >
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z" />
              <circle cx="12" cy="12" r="3" />
            </svg>
          </button>
        </div>
        <div className="popup-header-brand">
          <img src="/images/brand/aqua-logo.png" alt="Aqua" width={124} height={47} className="popup-logo" style={{ width: '124px', height: '47px', objectFit: 'contain', margin: '0 auto 6px', display: 'block', filter: 'drop-shadow(0 4px 12px rgba(2,132,199,0.22))' }} />
          <p className="subtitle popup-brand-tagline">
            ⚡ SOLVE MORE • CODE MORE • MANAGE LESS ⚡
          </p>
        </div>
      </div>
      )}

      {recoveryMode === 'interrupted' || activeRecovery === 'repository' ? null : recoveryCard}
      {/* ── Centered Hero Streak + Weekly Tracker + Stats Card ── */}
      <div
        className="glass-panel"
        onClick={skipStreakAnimation}
        style={{ padding: '12px 14px 12px', marginBottom: 0, overflow: 'hidden', border: showSolveReminder ? '1.5px solid rgba(249,115,22,0.55)' : undefined }}
      >
        {showSolveReminder && (
          <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '8px' }}>
            <div
              className="streak-reminder-banner"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                padding: '4px 12px',
                borderRadius: '9999px',
                background: 'rgba(245, 158, 11, 0.14)',
                border: '1px solid rgba(249, 115, 22, 0.55)',
                boxShadow: '0 0 12px rgba(249, 115, 22, 0.22)',
                color: '#fdba74',
                fontSize: '11px',
                fontWeight: 700,
                letterSpacing: '0.02em',
                whiteSpace: 'nowrap',
              }}
            >
              <span aria-hidden="true">🔔</span>
              <span>Daily Streak Reminder</span>
            </div>
          </div>
        )}
        <div className="hero-streak" style={{ padding: '0 0 8px' }} data-celebrating={Boolean(celebration)}>
          {progressStatus === 'checking' ? (
            <div className="streak-checking" role="status" aria-live="polite">
              <span className="loader-ring" aria-hidden="true" />
              <p>Checking today’s progress…</p>
            </div>
          ) : <>
          <StreakFlame live={streak > 0 && !waitingToCelebrate} />

          {showUrgencyWarning && (
            <div
              className="streak-urgency-warning"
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

          <div className="streak-title-row" data-streak={streak}>
            <span className="hero-streak-num streak-num-window">
              {celebration ? (
                <>
                  <span className="streak-count-announcement" role="status">{formatCount(celebration.to)}-Day Streak</span>
                  <span className="streak-num-ticker" aria-hidden="true">
                    <span>{formatCount(celebration.from)}</span>
                    <span>{formatCount(celebration.to)}</span>
                  </span>
                </>
              ) : (
                <span>{formatCount(waitingToCelebrate ? Math.max(0, streak - 1) : streak)}</span>
              )}
            </span>
            <span className="hero-streak-title" style={{ fontSize: '19px', fontWeight: 800 }}>-Day Streak</span>
          </div>

          <p className="hero-streak-sub popup-streak-msg">
            {celebration ? (
              <span className="streak-message-reveal">Streak extended!</span>
            ) : playedHere ? 'Streak extended! Keep coding, keep growing! 🚀'
              : hasTodaySolved ? (streak === 1 ? 'Great start! Keep the flame alive. 🔥' : 'Keep coding, keep growing! 🚀')
                : streak > 0 ? 'Keep your flame alive. Solve a problem today!'
                  : progressStatus === 'failed' ? 'Could not verify today’s progress.'
                    : 'Your coding journey starts here.'}
          </p>

          {/* 7-Day Weekly Streak Tracker */}
          <div style={{ position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '10px', margin: '8px 0 6px' }}>
            {weekDays.map((d, i) => {
              const effDone = d.done && !(d.isToday && waitingToCelebrate);
              const showTodayPop = d.isToday && d.done && Boolean(celebration);
              return (
                <div key={i} style={{ position: 'relative', zIndex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '4px' }}>
                  <span className={d.isToday ? 'week-day-lbl is-today' : 'week-day-lbl'}>{d.lbl}</span>
                  <span
                    className={showTodayPop ? 'today-dot-pop' : undefined}
                    style={{
                      position: 'relative',
                      width: '18px',
                      height: '18px',
                      borderRadius: '9999px',
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: '9px',
                      fontWeight: 800,
                      color: effDone ? '#ffffff' : d.isToday ? '#fbbf24' : '#94a3b8',
                      background: effDone ? '#16a34a' : d.isToday ? 'rgba(245, 158, 11, 0.16)' : d.isPast ? 'rgba(148, 163, 184, 0.16)' : 'transparent',
                      border: effDone ? '1.5px solid #4ade80' : d.isToday ? '1.5px solid #f59e0b' : d.isPast ? '1px solid rgba(148, 163, 184, 0.34)' : '1px solid rgba(148, 163, 184, 0.45)',
                      boxShadow: d.isToday
                        ? effDone
                          ? '0 0 0 2.5px rgba(22, 163, 74, 0.28)'
                          : '0 0 10px rgba(245, 158, 11, 0.38)'
                        : 'none',
                    }}
                  >
                    {showTodayPop && <span className="today-dot-ripple" aria-hidden="true" />}
                    {effDone ? (
                      '✓'
                    ) : d.isToday ? (
                      <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="#fbbf24" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <polyline points="12 7 12 12 15.5 14.5" />
                      </svg>
                    ) : d.isPast ? (
                      '–'
                    ) : (
                      ''
                    )}
                  </span>
                </div>
              );
            })}
          </div>
          </>}
        </div>

        {/* ── Unified 3-column Glass Stats Bar + Total Row ── */}
        <div className="unified-stats-bar" style={{ display: 'flex', flexDirection: 'column', gap: '8px', padding: '10px 12px' }}>
          <div className="popup-total-row">
            <span className="total-solved-label">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <circle cx="12" cy="12" r="9" fill="rgba(139,92,246,0.16)" stroke="#a78bfa" />
                <circle cx="12" cy="12" r="5" stroke="#a78bfa" />
                <circle cx="12" cy="12" r="1.5" fill="#facc15" stroke="none" />
                <line x1="12" y1="12" x2="20" y2="4" stroke="#facc15" />
                <polyline points="16.5 4 20 4 20 7.5" stroke="#facc15" />
              </svg>
              Total Problems Solved
            </span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
              <span className="total-solved-val">{formatCount(solvedList.length)}</span>
              <button
                type="button"
                className="popup-progress-chevron popup-total-arrow"
                onClick={() => {
                  const url = typeof chrome !== 'undefined' && chrome.runtime?.getURL
                    ? chrome.runtime.getURL('aqua.html#progress')
                    : 'aqua.html#progress';
                  if (typeof chrome !== 'undefined' && chrome.tabs?.create) {
                    chrome.tabs.create({ url });
                  } else {
                    window.open(url, '_blank');
                  }
                }}
                aria-label="Open Your Progress dashboard"
                title="Open Your Progress dashboard"
              >
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <line x1="5" y1="12" x2="19" y2="12" />
                  <polyline points="12 5 19 12 12 19" />
                </svg>
              </button>
            </span>
          </div>

          <div className="popup-diff-grid">
            <div className="unified-stat is-easy">
              <span className="ustat-icon" aria-hidden="true" style={{ background: 'rgba(16,185,129,0.14)', border: '1px solid rgba(16,185,129,0.32)', color: 'var(--accent-success, #10b981)' }}><DifficultyMark level={1} />
              </span>
              <div className="ustat-value-group">
                <div className="ustat-lbl">Easy</div>
                <div className="ustat-val" style={{ color: 'var(--accent-success, #10b981)' }}>{formatCount(easyCount)}</div>
              </div>
            </div>
            <div className="unified-stat is-medium">
              <span className="ustat-icon" aria-hidden="true" style={{ background: 'rgba(245,158,11,0.14)', border: '1px solid rgba(245,158,11,0.32)', color: 'var(--accent-warning, #f59e0b)' }}><DifficultyMark level={2} />
              </span>
              <div className="ustat-value-group">
                <div className="ustat-lbl">Medium</div>
                <div className="ustat-val" style={{ color: 'var(--accent-warning, #f59e0b)' }}>{formatCount(mediumCount)}</div>
              </div>
            </div>
            <div className="unified-stat is-hard">
              <span className="ustat-icon" aria-hidden="true" style={{ background: 'rgba(239,68,68,0.14)', border: '1px solid rgba(239,68,68,0.32)', color: 'var(--accent-danger, #ef4444)' }}><DifficultyMark level={3} />
              </span>
              <div className="ustat-value-group">
                <div className="ustat-lbl">Hard</div>
                <div className="ustat-val" style={{ color: 'var(--accent-danger, #ef4444)' }}>{formatCount(hardCount)}</div>
              </div>
            </div>
          </div>

          {showProgressDetails && (() => {
            const totalSolved = Math.max(1, solvedList.length);
            const platforms: Array<[string, Platform]> = [
              ['LeetCode', 'leetcode'], ['GeeksforGeeks', 'geeksforgeeks'], ['CodeChef', 'codechef'], ['HackerRank', 'hackerrank'],
              ['Codeforces', 'codeforces'], ['NeetCode', 'neetcode'], ['TakeUForward', 'takeuforward'], ['Code360', 'code360'],
            ];
            const activePlatforms = platforms
              .map(([name, id]) => ({ name, id, count: countPlat(id) }))
              .filter(p => p.count > 0);
            return (
              <div id="popup-inline-progress-details" className="popup-inline-progress">
                <div className="popup-inline-platforms">
                  <span className="popup-inline-platforms-title">Platform-wise Progress</span>
                  {activePlatforms.length === 0 ? (
                    <span className="popup-inline-empty">No platform activity yet</span>
                  ) : (
                    activePlatforms.map(p => (
                      <div key={p.id} className="popup-inline-plat-item">
                        <div className="popup-inline-plat-row">
                          <span className="popup-inline-plat-name">
                            <PlatformMark platform={p.id} />
                            <span>{p.name}</span>
                          </span>
                          <span className="popup-inline-plat-count">{formatCount(p.count)}</span>
                        </div>
                        <div className="popup-inline-bar-track" aria-hidden="true">
                          <span
                            className="popup-inline-bar-fill"
                            style={{ width: `${Math.min(100, Math.max(8, Math.round((p.count / Math.max(10, totalSolved)) * 100)))}%` }}
                          />
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            );
          })()}

          {milestoneHint && (
            <div
              className="popup-milestones-row"
              style={{ cursor: hasTodaySolved ? 'default' : 'pointer' }}
              onClick={hasTodaySolved ? undefined : () => chrome.runtime.openOptionsPage()}
              role={hasTodaySolved ? undefined : 'button'}
              tabIndex={hasTodaySolved ? undefined : 0}
              onKeyDown={hasTodaySolved ? undefined : (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); chrome.runtime.openOptionsPage(); } }}
            >
              <span className="popup-milestones-icon" aria-hidden="true">🏆</span>
              <div className="popup-milestones-text" style={{ flex: 1 }}>
                <strong>Next Milestones</strong>
                <span>{milestoneHint.replace(/^Next:\s*/i, '')}</span>
              </div>
              <span className="popup-milestones-end" aria-hidden="true" style={{ marginLeft: 'auto', fontSize: hasTodaySolved ? '16px' : '18px', opacity: hasTodaySolved ? 1 : 0.72, lineHeight: 1 }}>
                {hasTodaySolved ? '🎉' : '›'}
              </span>
            </div>
          )}
        </div>
      </div>

      {data.auth && (hasTodaySolved || progressStatus === 'ready') && (
        <div className="actions" style={{ marginTop: '8px', marginBottom: 0, display: 'flex', justifyContent: 'center', position: 'relative', zIndex: 2 }}>
          <button
            type="button"
            className="cta-sync-btn"
            title={hasTodaySolved ? "Today's Goal Completed — open LeetCode Problems" : "Solve Today's Problem — open LeetCode Problems"}
            aria-label={hasTodaySolved ? "Today's Goal Completed — open LeetCode Problems" : "Solve Today's Problem — open LeetCode Problems"}
            style={{
              width: 'auto',
              padding: '10px 22px',
              borderRadius: '9999px',
              justifyContent: 'center',
              gap: '8px',
              background: hasTodaySolved
                ? 'linear-gradient(135deg, #10b981, #16a34a)'
                : 'linear-gradient(135deg, #f43f5e, #f97316)',
              boxShadow: hasTodaySolved
                ? '0 8px 20px rgba(16, 185, 129, 0.36)'
                : '0 6px 16px rgba(249, 115, 22, 0.28)',
            }}
            onClick={() => {
              if (celebration) {
                skipStreakAnimation();
                return;
              }
              chrome.tabs.create({ url: 'https://leetcode.com/problemset/' });
            }}
          >
            {hasTodaySolved ? (
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
                <span>Today&apos;s Goal Completed</span>
                <svg width="19" height="19" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                  <circle cx="12" cy="12" r="10" fill="rgba(255, 255, 255, 0.22)" stroke="rgba(255, 255, 255, 0.72)" strokeWidth="1.6" />
                  <path d="m8 12.4 2.7 2.7 5.3-5.6" stroke="#ffffff" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </span>
            ) : (
              <>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '7px' }}>
                  <span className="bell-ring-always" aria-hidden="true">🔔</span>
                  Solve Today&apos;s Problem
                </span>
                <span aria-hidden="true">→</span>
              </>
            )}
          </button>
        </div>
      )}

      {!data.auth && (
        <div className="actions" style={{ marginTop: '14px' }}>
          <button
            className="cta-sync-btn"
            data-aqua-no-festival
            onClick={() => chrome.runtime.openOptionsPage()}
          >
            <span>Get Started - Setup GitHub</span>
            <span aria-hidden="true">›</span>
          </button>
        </div>
      )}

      {!hasRuntime && (
        <div style={{ marginTop: '8px', display: 'flex', justifyContent: 'center' }}>
          <button
            type="button"
            className="secondary"
            style={{ fontSize: '10.5px', padding: '5px 12px', borderRadius: '9999px', cursor: 'pointer' }}
            onClick={() => startStreakAnimation(Math.max(1, streak - 1), Math.max(2, streak))}
          >
            ▶ Replay Streak Animation (Local Test)
          </button>
        </div>
      )}

      {/* eslint-disable-next-line no-constant-binary-expression */}
      {false && data.auth && pending.length > 0 && (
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
                {waitingRateLimit ? 'GitHub rate-limited this sync. Aqua will retry after the limit resets.'
                  : blockedSync ? 'Your pending solutions are saved.'
                  : waitingDestination
                  ? `Select ${waitingDestination?.repository} (${waitingDestination?.branch}) as ${waitingDestination?.login} to retry.`
                  : 'Resubmit older pending solutions on the coding site.'}
              </small>
            )}
          </span>
          <div style={{ display: 'flex', gap: '6px' }}>
            {!activeRecovery && nextRetry && <button
              type="button"
              className="secondary motion-busy"
              data-aqua-no-festival
              style={{ padding: '4px 10px', fontSize: '11px' }}
              disabled={!nextRetry || pendingAction !== null}
              aria-busy={pendingAction === 'retry'}
              onClick={async () => {
                if (!nextRetry) return;
                setError('');
                setPendingAction('retry');
                try {
                  const res = await msg({ type: 'RETRY', id: nextRetry.id });
                  if (res?.error) setError(res.error);
                  await load();
                } finally {
                  setPendingAction(null);
                }
              }}
            >
              {pendingAction === 'retry' ? 'Retrying…' : 'Retry Sync'}
            </button>}
            {!activeRecovery && manualRecoveryTarget && <button type="button" className="secondary" data-aqua-no-festival style={{ padding: '4px 10px', fontSize: '11px' }} onClick={() => void msg({ type: 'OPEN_SYNC_RECOVERY', target: manualRecoveryTarget })}>
              {manualRecoveryTarget === 'github' ? 'Reconnect GitHub' : 'Fix Repository'}
            </button>}
            {!activeRecovery && sourceRecovery && manualRecovery?.submission.url && <button type="button" className="secondary" data-aqua-no-festival style={{ padding: '4px 10px', fontSize: '11px' }} onClick={() => chrome.tabs.create({ url: manualRecovery?.submission.url })}>
              Open Problem
            </button>}
            <button
              type="button"
              className="secondary motion-busy"
              title="Clear pending syncs"
              data-aqua-no-festival
              style={{ padding: '4px 8px', fontSize: '11px' }}
              disabled={pendingAction !== null}
              aria-busy={pendingAction === 'clear'}
              onClick={async () => {
                setError('');
                setPendingAction('clear');
                try {
                  const res = await msg({ type: 'CLEAR_PENDING' });
                  if (res?.error) setError(res.error);
                  await load();
                } finally {
                  setPendingAction(null);
                }
              }}
            >
              ✕
            </button>
          </div>
        </div>
      )}

      {error && <p className="bad" style={{ marginTop: '8px', textAlign: 'center' }}>{error}</p>}
      <DeveloperSignature className="popup-credit popup-credit-balanced" lineClassName="popup-credit-line" />
    </main>
      )}
      <div className="popup-share-overlay">
        <AquaShareCard
          open={shareCardOpen}
          onClose={() => setShareCardOpen(false)}
          login={data?.auth?.login || 'aqua-coder'}
          displayName={data?.auth?.name}
          avatarUrl={data?.auth?.avatar_url || (data?.auth?.login ? `https://github.com/${encodeURIComponent(data.auth.login)}.png?size=160` : undefined)}
          solved={solvedList.length}
          currentStreak={streak}
          longestStreak={streak}
          firstIntro={shareCardOpen}
        />
      </div>

      {seasonalLayer}
    </>
  );
}

createRoot(document.getElementById('root')!).render(<App />);
