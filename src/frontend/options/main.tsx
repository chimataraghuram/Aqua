import { createRoot } from 'react-dom/client';
import '../popup/style.css';
import { defaults, formatRepositoryName, validRepositoryName, type GitHubConnectionState, type Platform, type Settings } from '../../shared/types';
import { aquaChromeWebStoreUrl } from '../../shared/utils';
import { aquaIdentity } from '../../shared/identity';
import { achievementCopy, type StoredAchievement } from '../../shared/achievements';
import { YourProgressCard, INTRODUCTORY_CODING_DAYS_THRESHOLD } from '../components/YourProgressCard';
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import AquaBackground from '../components/AquaBackground';
import WinterEffects from '../components/winter/WinterEffects';
import NewYearFireworkIntro from '../components/winter/NewYearFireworkIntro';
import {
  readSeasonalThemesLocal,
  subscribeSeasonalThemesPreference,
  writeSeasonalThemesLocal,
} from '../components/winter/seasonal/preference';
import WhatsNew from '../components/WhatsNew';
import PlatformMark from '../components/PlatformMark';
import AquaShareQrButton from '../components/AquaShareQrButton';
import AquaShareCard from '../components/AquaShareCard';
import { IndiaFlag, MonochromeLock } from '../components/DeveloperSignature';
import { MoreFromTechBoy } from '../components/MoreFromTechBoy';
import GitHubVerificationCode from '../components/GitHubVerificationCode';
import DashboardFeedbackModal from '../components/DashboardFeedbackModal';
import { isDedicatedVerificationState } from '../../shared/verification';

function RepositoryActivity({ label }: { label: string }) {
  return (
    <span className="repo-activity" role="status">
      <span className="repo-activity-content">
        <span className="repo-activity-mark" aria-hidden="true">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path className="repo-activity-link-a" d="M10 14a4 4 0 0 0 5.7 0l3-3A4 4 0 0 0 13 5.3l-1.7 1.8" />
            <path className="repo-activity-link-b" d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1.7-1.8" />
          </svg>
        </span>
        <span>{label}</span>
        <span className="repo-activity-dots" aria-hidden="true"><i /><i /><i /></span>
      </span>
      <span className="repo-activity-track" aria-hidden="true" />
    </span>
  );
}

const hasRuntime =
  typeof chrome !== 'undefined' && Boolean(chrome?.runtime?.id);

const msg = (x: unknown) =>
  hasRuntime
    ? new Promise<any>((resolve) => chrome.runtime.sendMessage(x, reply => {
        const error = chrome.runtime.lastError;
        resolve(error ? { error: error.message || 'Aqua could not reach its background worker.' } : reply);
      }))
    : Promise.resolve(
        (x as { type?: string })?.type === 'GET_SETUP_STATE'
          ? { settings: defaults, auth: null, lastSyncedAt: null }
          : { ok: true }
      );

const PLATFORMS: Array<{ id: Platform; label: string; url: string; color: string; tileBg: string; tileColor: string; svg: ReactNode }> = [
  {
    id: 'leetcode',
    label: 'LeetCode',
    url: 'https://leetcode.com/problemset/',
    color: '#f59e0b',
    tileBg: '#ffffff',
    tileColor: '#1e293b',
    svg: (
      <PlatformMark platform="leetcode" size={22} />
    ),
  },
  {
    id: 'geeksforgeeks',
    label: 'GeeksforGeeks',
    url: 'https://www.geeksforgeeks.org/explore',
    color: '#16a34a',
    tileBg: '#ffffff',
    tileColor: '#16a34a',
    svg: (
      <PlatformMark platform="geeksforgeeks" size={22} />
    ),
  },
  {
    id: 'codechef',
    label: 'CodeChef',
    url: 'https://www.codechef.com/practice',
    color: '#92400e',
    tileBg: '#ffffff',
    tileColor: '#92400e',
    svg: (
      <PlatformMark platform="codechef" size={25} />
    ),
  },
  {
    id: 'hackerrank',
    label: 'HackerRank',
    url: 'https://www.hackerrank.com/dashboard',
    color: '#10b981',
    tileBg: '#0e141e',
    tileColor: '#ffffff',
    svg: (
      <PlatformMark platform="hackerrank" size={22} />
    ),
  },
  {
    id: 'codeforces',
    label: 'Codeforces',
    url: 'https://codeforces.com/problemset/problem/4/A',
    color: '#3b82f6',
    tileBg: '#eff6ff',
    tileColor: '#1d4ed8',
    svg: (
      <PlatformMark platform="codeforces" size={22} />
    ),
  },
  {
    id: 'neetcode',
    label: 'NeetCode',
    url: 'https://neetcode.io/practice',
    color: '#0ea5e9',
    tileBg: '#ffffff',
    tileColor: '#0f172a',
    svg: (
      <PlatformMark platform="neetcode" size={22} />
    ),
  },
  {
    id: 'takeuforward',
    label: 'TakeUForward',
    url: 'https://takeuforward.org/',
    color: '#f97316',
    tileBg: '#000000',
    tileColor: '#ffffff',
    svg: (
      <PlatformMark platform="takeuforward" size={24} />
    ),
  },
  {
    id: 'code360',
    label: 'Code360',
    url: 'https://www.naukri.com/code360/problems',
    color: '#ea580c',
    tileBg: '#ffffff',
    tileColor: '#1e293b',
    svg: (
      <PlatformMark platform="code360" size={24} />
    ),
  },
];

const fullSyncDate = (ts: number) => new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' }).format(ts);
const formatLastSynced = (ts: number | null, now: number): string => {
  if (!ts) return 'No solutions synced yet';
  const diffMs = Math.max(0, now - ts);
  const mins = Math.floor(diffMs / 60_000);
  if (mins < 1) return 'Last synced just now';
  if (mins < 60) return `Last synced ${mins} minute${mins === 1 ? '' : 's'} ago`;
  const hours = Math.floor(mins / 60);
  const remMins = mins % 60;
  if (hours < 24) {
    const h = `${hours} hour${hours === 1 ? '' : 's'}`;
    return remMins > 0 ? `Last synced ${h} ${remMins} minute${remMins === 1 ? '' : 's'} ago` : `Last synced ${h} ago`;
  }
  const days = Math.floor(hours / 24);
  return `Last synced ${days} day${days === 1 ? '' : 's'} ago`;
};

const GitBranchIcon = ({ size = 15 }: { size?: number }) => (
  <svg
    className="repo-select-icon"
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2.1"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <circle cx="6" cy="5.5" r="2.75" />
    <circle cx="18" cy="5.5" r="2.75" />
    <circle cx="6" cy="18.5" r="2.75" />
    <path d="M6 8.25v7.5" />
    <path d="M6 15a3 3 0 0 1 3-3h5.5A3.5 3.5 0 0 0 18 8.25" />
  </svg>
);

const DocsBadgeArrow = () => (
  <span className="gh-docs-arrow-chip" aria-hidden="true">
    <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M7 17 17 7" />
      <path d="M8 7h9v9" />
    </svg>
  </span>
);

const CardStatusPill = ({ ok, label, tone }: { ok: boolean; label: string; tone?: 'ok' | 'warning' | 'error' | 'muted' }) => {
  const resolvedTone = tone ?? (ok ? 'ok' : 'error');
  return (
  <span className={`card-status-pill is-${resolvedTone}${resolvedTone === 'error' ? ' is-action' : ''}`}>
    <span className="card-status-icon" aria-hidden="true">
      {resolvedTone === 'ok' ? (
        <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="#ffffff" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
          <polyline points="20 6 9 17 4 12" />
        </svg>
      ) : (
        <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="#ffffff" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
          <line x1="12" y1="6" x2="12" y2="13" />
          <circle cx="12" cy="17.5" r="0.8" fill="#ffffff" />
        </svg>
      )}
    </span>
    <span>{label}</span>
  </span>
  );
};

function RepoMetadataChoice({ checked, disabled, onChange, children }: {
  checked: boolean;
  disabled: boolean;
  onChange: (checked: boolean) => void;
  children: ReactNode;
}) {
  return (
    <label className="repo-metadata-choice">
      <input type="checkbox" checked={checked} disabled={disabled}
        onChange={event => onChange(event.target.checked)} />
      <span className="repo-metadata-indicator" aria-hidden="true">
        <svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor"
          strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="m3.5 8 3 3 6-6" />
        </svg>
      </span>
      <span>{children}</span>
    </label>
  );
}

const DARK_MODE_STORAGE_KEY = 'aqua_dark_mode';

function readDarkModeLocal(fallback = true): boolean {
  try {
    const saved = window.localStorage.getItem(DARK_MODE_STORAGE_KEY);
    if (saved === '0' || saved === 'false') return false;
    if (saved === '1' || saved === 'true') return true;
  } catch {
    // Ignore storage access errors.
  }
  return fallback;
}

function applyTheme(dark: boolean, suppressTransitions = false): void {
  const root = document.documentElement;
  if (suppressTransitions) {
    root.classList.add('theme-switching');
  }
  root.classList.toggle('dark', dark);
  document.body?.classList.toggle('dark', dark);
  root.style.colorScheme = dark ? 'dark' : 'light';
  const bg = dark ? '#030712' : '#e0f2fe';
  root.style.backgroundColor = bg;
  if (document.body) {
    document.body.style.backgroundColor = bg;
  }
  try {
    window.localStorage.setItem(DARK_MODE_STORAGE_KEY, dark ? '1' : '0');
  } catch {
    // Ignore storage access errors.
  }
  if (suppressTransitions) {
    // Force reflow so the new theme paints in a single frame without staggered transitions.
    void root.offsetHeight;
    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => {
        root.classList.remove('theme-switching');
      });
    });
  }
}

function App() {
  const [s, setS] = useState<Settings>();
  const [seasonalThemes, setSeasonalThemes] = useState<boolean>(() => readSeasonalThemesLocal());
  const [authLogin, setAuthLogin] = useState<string>('');
  const [authDisplayName, setAuthDisplayName] = useState<string>('');
  const [authAvatar, setAuthAvatar] = useState<string>();
  const [githubConnection, setGitHubConnection] = useState<GitHubConnectionState>();
  const [openingGitHub, setOpeningGitHub] = useState(false);
  const [feedbackModalOpen, setFeedbackModalOpen] = useState(false);
  const [syncOrgTab, setSyncOrgTab] = useState<'overview' | 'pill' | 'structure'>('overview');
  const [syncCollapsed, setSyncCollapsed] = useState(false);
  const [showAllSplitPlatforms, setShowAllSplitPlatforms] = useState(false);
  const [progressCollapsed, setProgressCollapsed] = useState(false);
  const [progressHidden, setProgressHidden] = useState(false);
  const [difficultyCounts, setDifficultyCounts] = useState<{ easy: number; medium: number; hard: number }>({ easy: 0, medium: 0, hard: 0 });
  const [dashboardProgress, setDashboardProgress] = useState<{ activity?: Record<string, number> }>({});
  useEffect(() => {
    try { localStorage.removeItem('aqua:progress-hidden'); } catch {}
    let active = true;
    void msg({ type: 'GET_POPUP_DATA' }).then((data: any) => {
      if (!active || !Array.isArray(data?.history)) return;
      const seen = new Set<string>();
      let easy = 0;
      let medium = 0;
      let hard = 0;
      for (const r of data.history) {
        const sub = r?.submission;
        if (!sub) continue;
        const key = `${sub.platform || 'leetcode'}:${sub.slug || sub.title || ''}`;
        if (seen.has(key)) continue;
        seen.add(key);
        const diff = String(sub.difficulty || '').toLowerCase();
        if (diff.includes('easy')) easy += 1;
        else if (diff.includes('medium')) medium += 1;
        else if (diff.includes('hard')) hard += 1;
      }
      setDifficultyCounts({ easy, medium, hard });
    }).catch(() => {});
    return () => { active = false; };
  }, []);
  useEffect(() => {
    let attempts = 0;
    let timer: number | undefined;
    const scrollToProgress = () => {
      if (window.location.hash !== '#progress') return;
      const el = document.getElementById('progress');
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        el.focus?.({ preventScroll: true });
      } else if (attempts < 15) {
        attempts += 1;
        timer = window.setTimeout(scrollToProgress, 120);
      }
    };
    scrollToProgress();
    const onHashChange = () => {
      attempts = 0;
      scrollToProgress();
    };
    window.addEventListener('hashchange', onHashChange);
    return () => {
      window.removeEventListener('hashchange', onHashChange);
      if (timer) window.clearTimeout(timer);
    };
  }, []);
  const [lastSyncedAt, setLastSyncedAt] = useState<number | null>(null);
  const [achievements, setAchievements] = useState<{
    records?: StoredAchievement[];
    pending?: boolean;
    snapshot?: { solved: number; codingDays: number; longestStreak: number; currentStreak: number; dashboardUnlocked: boolean };
    next?: { solution: number; codingDays: number; streak: number };
  }>();
  const [now, setNow] = useState<number>(() => Date.now());
  const [repos, setRepos] = useState<any[]>([]);
  const [branches, setBranches] = useState<string[]>([]);
  const [repoSection, setRepoSection] = useState<'create' | 'existing' | 'both'>('both');
  const [openMenu, setOpenMenu] = useState<'repo' | 'branch' | 'vis' | null>(null);
  const [confirmRepoSwitch, setConfirmRepoSwitch] = useState<{
    repository: string; branch: string; confirmation: string; hasFiles: boolean;
    private?: boolean; previousRepository?: string; previousBranch?: string;
  } | null>(null);
  const repositoryDialog = useRef<HTMLDialogElement>(null);
  const [newRepoName, setNewRepoName] = useState('');
  const formattedRepoName = formatRepositoryName(newRepoName);
  const canCreateRepository = validRepositoryName(formattedRepoName);
  const [newRepoPrivate, setNewRepoPrivate] = useState(false);
  const [newRepoMetadata, setNewRepoMetadata] = useState(false);
  const [linkRepoMetadata, setLinkRepoMetadata] = useState(true);
  const [creatingRepo, setCreatingRepo] = useState(false);
  const creatingRepoRef = useRef(false);
  const [createdRepo, setCreatedRepo] = useState('');
  const [repoError, setRepoError] = useState('');
  const [destinationIssue, setDestinationIssue] = useState<{ error: string; recovery?: 'github' | 'repository' }>();
  const [checkingDestination, setCheckingDestination] = useState(false);
  const [validatingDestination, setValidatingDestination] = useState(false);
  const [recoveryBranch, setRecoveryBranch] = useState('');
  const [recoveryBranches, setRecoveryBranches] = useState<string[]>([]);
  const [recoverySuccess, setRecoverySuccess] = useState(false);
  const [repositorySwitched, setRepositorySwitched] = useState(false);
  const [switchingRepo, setSwitchingRepo] = useState(false);
  const [justClearedLocalData, setJustClearedLocalData] = useState(false);
  const [confirmSwitch, setConfirmSwitch] = useState<'account' | null>(null);
  const switchDialog = useRef<HTMLDialogElement>(null);
  const [candidateRepository, setCandidateRepository] = useState('');
  const [authRevision, setAuthRevision] = useState(0);
  const repositoryListRequest = useRef(0);
  const [repositoryListError, setRepositoryListError] = useState('');
  const [repositoryListStatus, setRepositoryListStatus] = useState<'loading' | 'ready' | 'failed'>('loading');
  const [setupGuideExpanded, setSetupGuideExpanded] = useState(false);
  const setupGuideInteracting = useRef(false);
  const refreshSeqRef = useRef(0);
  const refreshTimerRef = useRef<number>(0);
  const storageDebounceRef = useRef<number>(0);
  const mountedRef = useRef(true);
  const [repoRefreshStatus, setRepoRefreshStatus] = useState<'idle' | 'updating' | 'done'>('idle');

  const refreshSetupReactive = useCallback(async (_label?: string) => {
    // Cancel any queued storage-driven refresh so explicit + storage triggers coalesce into one request.
    if (storageDebounceRef.current) {
      window.clearTimeout(storageDebounceRef.current);
      storageDebounceRef.current = 0;
    }
    const seq = ++refreshSeqRef.current;
    if (mountedRef.current) setRepoRefreshStatus('updating');
    try {
      const state = await msg({ type: 'GET_SETUP_STATE', includeAchievements: true });
      if (!mountedRef.current || seq !== refreshSeqRef.current) return; // Discard stale or unmounted response.
      if (state?.settings) setS(state.settings);
      if (state?.lastSyncedAt !== undefined) setLastSyncedAt(state.lastSyncedAt);
      if (state?.achievements !== undefined) setAchievements(state.achievements);
      if (state?.progressStats) {
        setDashboardProgress(state.progressStats);
        setDifficultyCounts(state.progressStats.difficulty || { easy: 0, medium: 0, hard: 0 });
      }
      setRepoRefreshStatus('done');
      if (refreshTimerRef.current) window.clearTimeout(refreshTimerRef.current);
      refreshTimerRef.current = window.setTimeout(() => {
        if (mountedRef.current) setRepoRefreshStatus('idle');
      }, 2500);
    } catch {
      if (mountedRef.current && seq === refreshSeqRef.current) setRepoRefreshStatus('idle');
    }
  }, []);

  useEffect(() => {
    mountedRef.current = true;
    if (typeof chrome === 'undefined' || !chrome.storage?.onChanged) {
      return () => {
        mountedRef.current = false;
        if (storageDebounceRef.current) window.clearTimeout(storageDebounceRef.current);
        if (refreshTimerRef.current) window.clearTimeout(refreshTimerRef.current);
      };
    }
    const RELEVANT_KEYS = new Set(['settings', 'auth', 'history', 'progressCache', 'achievementRecords', 'lastSyncedAt', 'progress', 'queue', 'syncStatus', 'destinationIssue', 'lastError']);
    const onChanged = (changes: Record<string, chrome.storage.StorageChange>, area: string) => {
      if (area !== 'local') return;
      if (!Object.keys(changes).some(k => RELEVANT_KEYS.has(k))) return;
      if (storageDebounceRef.current) window.clearTimeout(storageDebounceRef.current);
      storageDebounceRef.current = window.setTimeout(() => {
        storageDebounceRef.current = 0;
        void refreshSetupReactive();
      }, 250);
    };
    chrome.storage.onChanged.addListener(onChanged);
    return () => {
      mountedRef.current = false;
      chrome.storage.onChanged.removeListener(onChanged);
      if (storageDebounceRef.current) window.clearTimeout(storageDebounceRef.current);
      if (refreshTimerRef.current) window.clearTimeout(refreshTimerRef.current);
    };
  }, [refreshSetupReactive]);
  useEffect(() => {
    const refresh = () => {
      if (document.visibilityState === 'visible') void refreshSetupReactive('Returning to dashboard');
    };
    document.addEventListener('visibilitychange', refresh);
    window.addEventListener('focus', refresh);
    return () => {
      document.removeEventListener('visibilitychange', refresh);
      window.removeEventListener('focus', refresh);
    };
  }, [refreshSetupReactive]);
  const [onboardingDone, setOnboardingDone] = useState<boolean>(() => {
    try {
      return window.localStorage.getItem('aqua_setup_complete_v1_4_1') === '1';
    } catch {
      return false;
    }
  });
  const [stepperCollapsing, setStepperCollapsing] = useState(false);
  const [repoSwitcherOpen, setRepoSwitcherOpen] = useState(false);
  const [repoSearch, setRepoSearch] = useState('');
  const [selectedSwitchRepo, setSelectedSwitchRepo] = useState('');

  const loadRepositoryChoices = useCallback(async () => {
    const request = ++repositoryListRequest.current;
    setRepositoryListStatus('loading');
    setRepositoryListError('');
    try {
      const choices = await msg({ type: 'GET_REPOS' });
      if (request !== repositoryListRequest.current) return;
      if (!Array.isArray(choices)) {
        setRepositoryListError(choices?.error || 'GitHub did not return a repository list.');
        setRepositoryListStatus('failed');
        if (choices?.recovery === 'github') setDestinationIssue(choices);
        return;
      }
      setRepos(choices);
      setRepositoryListStatus('ready');
    } catch {
      if (request !== repositoryListRequest.current) return;
      setRepositoryListError('Aqua could not reach GitHub. Try again.');
      setRepositoryListStatus('failed');
    }
  }, []);

  useEffect(() => {
    if (confirmSwitch) switchDialog.current?.showModal();
  }, [confirmSwitch]);
  useEffect(() => {
    if (confirmRepoSwitch) repositoryDialog.current?.showModal();
  }, [confirmRepoSwitch]);
  const [confirmDisconnect, setConfirmDisconnect] = useState<'logout' | 'disconnect' | null>(null);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [shareCopied, setShareCopied] = useState(false);
  const [shareCardOpen, setShareCardOpen] = useState(false);
  const [shareMetrics, setShareMetrics] = useState<{ solved: number; currentStreak: number; longestStreak: number }>();
  const [shareCardLoading, setShareCardLoading] = useState(false);
  const repoCardRef = useRef<HTMLElement | null>(null);
  const repositoryTrigger = useRef<HTMLButtonElement | null>(null);
  const githubCardRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!confirmDisconnect) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setConfirmDisconnect(null);
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [confirmDisconnect]);

  useEffect(() => {
    if (!openMenu) return;
    const onPointerDown = (e: MouseEvent) => {
      if (repoCardRef.current && !repoCardRef.current.contains(e.target as Node)) {
        setOpenMenu(null);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpenMenu(null);
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [openMenu]);

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 30_000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!shareCopied) return undefined;
    const timer = window.setTimeout(() => setShareCopied(false), 2200);
    return () => window.clearTimeout(timer);
  }, [shareCopied]);

  useEffect(() => subscribeSeasonalThemesPreference(setSeasonalThemes), []);

  useEffect(() => {
    if (!hasRuntime) return;
    const onStorage = (changes: Record<string, chrome.storage.StorageChange>, areaName: string) => {
      if (areaName === 'local' && (changes.history || changes.progressCache || changes.settings || changes.achievementRecords)) {
        void msg({ type: 'GET_SETUP_STATE', includeAchievements: true }).then(result => {
          setLastSyncedAt(result?.lastSyncedAt ?? null);
          if (result?.achievements !== undefined) setAchievements(result.achievements);
          if (result?.progressStats) {
            setDashboardProgress(result.progressStats);
            setDifficultyCounts(result.progressStats.difficulty || { easy: 0, medium: 0, hard: 0 });
          }
        }).catch(() => {});
        setNow(Date.now());
      }
    };
    chrome.storage?.onChanged?.addListener(onStorage);
    return () => chrome.storage?.onChanged?.removeListener(onStorage);
  }, []);

  useEffect(() => {
    let active = true;
    let timer: ReturnType<typeof setTimeout>;
    let request = 0;
    const load = async () => {
      const current = ++request;
      clearTimeout(timer);
      const d = await msg({ type: 'GET_SETUP_STATE', includeAchievements: true });
      if (!active || current !== request) return;
      if (!d || d.error || !d.settings) {
        setS(defaults);
        applyTheme(defaults.darkMode !== false);
        if (d?.error) setError(String(d.error));
        return;
      }
      setS(d.settings);
      const seasonalEnabled = d.settings.seasonalThemes !== false;
      setSeasonalThemes(seasonalEnabled);
      writeSeasonalThemesLocal(seasonalEnabled, false);
      setGitHubConnection(d.auth && d.githubConnection?.status === 'finishing' ? { status: 'idle' } : d.githubConnection);
      setLastSyncedAt(d.lastSyncedAt ?? null);
      if (d.achievements !== undefined) setAchievements(d.achievements);
      if (d.progressStats) {
        setDashboardProgress(d.progressStats);
        setDifficultyCounts(d.progressStats.difficulty || { easy: 0, medium: 0, hard: 0 });
      }
      applyTheme(d.settings?.darkMode !== false);
      if (d.auth) {
        setAuthLogin(d.auth.login || '');
        setAuthDisplayName(typeof d.auth.displayName === 'string' ? d.auth.displayName.trim() : '');
        setAuthAvatar(d.auth.avatarUrl);
        void loadRepositoryChoices();
        if (d.settings?.repository) {
          setRepoSection('existing');
          const b = await msg({
            type: 'GET_BRANCHES',
            repository: d.settings.repository,
          });
          if (active && current === request && Array.isArray(b)) setBranches(b.map((x: any) => x.name));
        }
      } else {
        ++repositoryListRequest.current;
        setAuthLogin('');
        setAuthDisplayName('');
        setAuthAvatar(undefined);
        setRepos([]);
        setBranches([]);
        if (d.githubConnection?.status === 'finishing') timer = setTimeout(() => void load(), 250);
      }
    };
    const onAuthChanged = (changes: Record<string, chrome.storage.StorageChange>, area: string) => {
      if (area === 'local' && changes.auth) {
        ++repositoryListRequest.current;
        void load().then(() => { if (active) setAuthRevision(revision => revision + 1); });
      }
    };
    if (hasRuntime) chrome.storage?.onChanged?.addListener(onAuthChanged);
    void load();
    return () => {
      active = false;
      clearTimeout(timer);
      if (hasRuntime) chrome.storage?.onChanged?.removeListener(onAuthChanged);
    };
  }, [loadRepositoryChoices]);

  const connectedFromGitHub = new URLSearchParams(location.search).get('connected') === '1';
  const needsRepository = connectedFromGitHub && Boolean(authLogin && s && !s.repository);
  const recoveryFocus = new URLSearchParams(location.search).get('focus');
  useEffect(() => {
    if (!s) return;
    const card = recoveryFocus === 'github' ? githubCardRef.current
      : recoveryFocus === 'repository' || needsRepository ? repoCardRef.current : null;
    card?.scrollIntoView({ block: 'nearest' });
    card?.focus({ preventScroll: true });
  }, [Boolean(s), needsRepository, recoveryFocus]);

  const linkedRepo = s?.repository;
  const linkedBranch = s?.branch;
  const repositoryRecovery = destinationIssue?.recovery === 'repository';
  const githubRecovery = destinationIssue?.recovery === 'github';
  useEffect(() => {
    if (!recoverySuccess && !repositorySwitched) return;
    const timer = window.setTimeout(() => {
      setRecoverySuccess(false);
      setRepositorySwitched(false);
    }, 3500);
    return () => window.clearTimeout(timer);
  }, [recoverySuccess, repositorySwitched]);

  useEffect(() => {
    if (!repositoryRecovery || !candidateRepository) return;
    let active = true;
    void msg({ type: 'GET_BRANCHES', repository: candidateRepository }).then(result => {
      if (!active) return;
      if (!Array.isArray(result) || !result.length) {
        setRepoError(result?.error || 'This repository has no available branches.');
        if (result?.recovery === 'github') setDestinationIssue(result);
        return;
      }
      const available = result.map(branch => branch.name as string);
      const preferred = candidateRepository.toLowerCase() === linkedRepo?.toLowerCase()
        ? linkedBranch : repos.find(repo => repo.full_name === candidateRepository)?.default_branch;
      setRecoveryBranches(available);
      setRecoveryBranch(preferred && available.includes(preferred) ? preferred : available[0]);
    }).catch(() => { if (active) setRepoError('Could not load branches. Select the repository again to retry.'); });
    return () => { active = false; };
  }, [candidateRepository, linkedBranch, linkedRepo, repos, repositoryRecovery]);

  useEffect(() => {
    let active = true;
    setDestinationIssue(undefined);
    const check = Boolean(linkedRepo && linkedBranch && authLogin);
    setValidatingDestination(check);
    if (check) {
      void msg({ type: 'CHECK_DESTINATION' }).then(result => {
        if (active && result?.error) setDestinationIssue(result);
      }).catch(() => {
        if (active) setDestinationIssue({ error: 'Could not check the GitHub connection. Try again.' });
      }).finally(() => { if (active) setValidatingDestination(false); });
    }
    return () => { active = false; };
  }, [linkedRepo, linkedBranch, authLogin, authRevision, githubConnection?.status]);

  const shareAqua = async () => {
    const shareData = {
      title: 'Aqua',
      text: 'Aqua — sync accepted coding solutions to GitHub automatically.',
      url: aquaChromeWebStoreUrl,
    };
    if (typeof navigator.share === 'function') {
      try {
        await navigator.share(shareData);
        return;
      } catch (shareError) {
        if (shareError instanceof DOMException && shareError.name === 'AbortError') return;
      }
    }

    let copied = false;
    try {
      await navigator.clipboard.writeText(aquaChromeWebStoreUrl);
      copied = true;
    } catch {
      try {
        const field = document.createElement('textarea');
        field.value = aquaChromeWebStoreUrl;
        field.setAttribute('readonly', '');
        field.style.position = 'fixed';
        field.style.opacity = '0';
        document.body.appendChild(field);
        field.select();
        copied = document.execCommand('copy');
        field.remove();
      } catch {
        copied = false;
      }
    }
    if (copied) setShareCopied(true);
  };

  const earnedMilestone = achievements?.records
    ?.filter(record => record.category === 'solution-milestone' && record.state === 'presented' && !record.baseline)
    .reduce((highest, record) => Math.max(highest, record.threshold), 0) || 0;
  const shareSnapshot = achievements?.snapshot;
  // Refresh before mounting the share card so its immutable URL and QR are
  // generated from current repository-backed statistics, never from the
  // previous dashboard cache.
  const openShareCard = async () => {
    if (!hasRuntime || shareCardLoading) {
      if (!hasRuntime) setShareCardOpen(true);
      return;
    }
    setShareCardLoading(true);
    try {
      await msg({ type: 'REFRESH_PROGRESS' });
      const result = await msg({ type: 'GET_STATE' });
      if (result && !result.error) {
        if (result.achievements !== undefined) setAchievements(result.achievements);
        if (result.progressStats) {
          setDashboardProgress(result.progressStats);
          setDifficultyCounts(result.progressStats.difficulty || { easy: 0, medium: 0, hard: 0 });
        }
        if (result.achievements?.snapshot) {
          const snapshot = result.achievements.snapshot;
          setShareMetrics({
            solved: Number(snapshot.solved) || 0,
            currentStreak: Number(snapshot.currentStreak) || 0,
            longestStreak: Number(snapshot.longestStreak) || 0,
          });
        }
      }
    } finally {
      setShareCardLoading(false);
      setShareCardOpen(true);
    }
  };

  const recheckDestination = async () => {
    setCheckingDestination(true);
    try {
      const result = await msg({ type: 'CHECK_DESTINATION', restore: true });
      setDestinationIssue(result?.error ? result : undefined);
    } finally {
      setCheckingDestination(false);
    }
  };
  const finishing = githubConnection?.status === 'finishing';
  const syncReady = Boolean(s && authLogin && s.repository && s.branch && !destinationIssue && !validatingDestination);
  const connectLoading = Boolean(finishing || githubConnection?.status === 'pending');
  const step1Done = Boolean(authLogin);
  const step2Done = Boolean(authLogin && s?.repository && s?.branch && !destinationIssue);
  const step2Loading = Boolean(step1Done && (checkingDestination || creatingRepo));
  const step3Done = syncReady;
  const step3Loading = Boolean(step2Done && validatingDestination);
  const step4Done = syncReady;
  const needsSetup = Boolean(s && (!authLogin || !s.repository || !s.branch || destinationIssue) && !validatingDestination);
  const showOnboardingStepper = !onboardingDone || needsSetup || stepperCollapsing;
  const showSuccessBanner = Boolean(onboardingDone && !stepperCollapsing && syncReady);
  const highlightGitHub = Boolean(!onboardingDone && !authLogin);
  const highlightRepo = Boolean(!onboardingDone && authLogin && (!s?.repository || !s?.branch || destinationIssue) && !validatingDestination);
  const highlightSyncOrg = Boolean(!onboardingDone && authLogin && s?.repository && s?.branch && !destinationIssue && validatingDestination);

  useEffect(() => {
    if (!syncReady) {
      setSetupGuideExpanded(false);
      return undefined;
    }
    if (onboardingDone) return undefined;
    setStepperCollapsing(true);
    const timer = window.setTimeout(() => {
      setOnboardingDone(true);
      setStepperCollapsing(false);
      setSetupGuideExpanded(true);
      try {
        window.localStorage.setItem('aqua_setup_complete_v1_4_1', '1');
      } catch {}
    }, 700);
    return () => window.clearTimeout(timer);
  }, [syncReady, onboardingDone]);

  useEffect(() => {
    if (!setupGuideExpanded || setupGuideInteracting.current) return undefined;
    const timer = window.setTimeout(() => setSetupGuideExpanded(false), 5_000);
    return () => window.clearTimeout(timer);
  }, [setupGuideExpanded]);
  if (!s) return <main role="status">{connectedFromGitHub ? 'Finishing sign-in…' : 'Loading Aqua…'}</main>;

  // A device-flow session is a dedicated verification surface. This must also
  // apply during reconnection/account switching, when authLogin is still the
  // previous account. Rendering it inside the dashboard actions squeezes the
  // card between the reconnect/disconnect buttons and breaks the layout.
  if (isDedicatedVerificationState(githubConnection)) {
    return (
      <>
        <AquaBackground dark={s.darkMode !== false} />
        <main
          className="options"
          style={{
            minHeight: '100vh',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '24px 16px',
          }}
        >
          <div style={{ width: '100%', maxWidth: '760px' }}>
            <GitHubVerificationCode connection={githubConnection} />
          </div>
        </main>
        <WinterEffects variant="page" />
      </>
    );
  }

  const avatarUrl = authAvatar || `https://github.com/${encodeURIComponent(authLogin)}.png?size=160`;
  const canLinkRepository = Boolean(authLogin && candidateRepository && !githubRecovery &&
    (repositoryRecovery ? recoveryBranch : candidateRepository.toLowerCase() !== s.repository?.toLowerCase()));

  const openRepositoryRecovery = () => {
    setRepoSection('existing');
    setRepoError('');
    setOpenMenu('repo');
    repositoryTrigger.current?.focus();
    void loadRepositoryChoices();
  };


  const handleConfirmDisconnect = async () => {
    const mode = confirmDisconnect;
    setConfirmDisconnect(null);
    setError('');
    const result = await msg({ type: 'DISCONNECT_GITHUB' });
    if (!result?.ok) {
      setError(result?.error || 'Could not clear local sync data. Try again.');
      return;
    }
    setAuthLogin('');
    setAuthAvatar(undefined);
    setS(previous => previous && { ...previous, repository: undefined, branch: undefined });
    setRepos([]);
    setBranches([]);
    setCandidateRepository('');
    setLinkRepoMetadata(true);
    setJustClearedLocalData(true);
    setNotice('');
  };

  const connectGitHub = async () => {
    setError('');
    setNotice('');
    setOpeningGitHub(true);
    try {
      const result = await msg({ type: 'CONNECT_GITHUB' });
      if (result?.status === 'finishing' || result?.status === 'pending') {
        setGitHubConnection(result);
        if (result.status === 'pending') setNotice('Approve Aqua on GitHub. The Aqua page opens automatically when you’re connected.');
      } else {
        setError(result?.error || 'Could not open GitHub. Try again.');
      }
    } finally {
      setOpeningGitHub(false);
    }
  };

  const switchRepository = async (repository: string, confirmation?: string, branch?: string) => {
    const failureMessage = s.repository ? 'Could not switch repositories. Try again.' : 'Could not link the repository. Try again.';
    setSwitchingRepo(true);
    setConfirmRepoSwitch(null);
    setRepoError('');
    setCreatedRepo('');
    setOpenMenu(null);
    try {
      const result = await msg({
        type: 'SELECT_REPOSITORY',
        updateMetadata: !repositoryRecovery && repository !== s.repository && linkRepoMetadata,
        login: authLogin,
        repository,
        confirmation,
        branch,
        restore: repositoryRecovery,
        defaultBranch: repos.find(repo => repo.full_name.toLowerCase() === repository.toLowerCase())?.default_branch,
      });
      let activeResult = result;
      if (activeResult?.confirmation) {
        activeResult = await msg({
          type: 'SELECT_REPOSITORY',
          updateMetadata: !repositoryRecovery && repository !== s.repository && linkRepoMetadata,
          login: authLogin,
          repository,
          confirmation: activeResult.confirmation,
          branch: activeResult.branch ?? branch,
          restore: repositoryRecovery,
          defaultBranch: repos.find(repo => repo.full_name.toLowerCase() === repository.toLowerCase())?.default_branch,
        });
      }
      if (!activeResult?.settings || !Array.isArray(activeResult.branches)) {
        if (activeResult?.recovery === 'github') setDestinationIssue(activeResult);
        else setRepoError(activeResult?.error || failureMessage);
        return;
      }
      setS(activeResult.settings);
      setBranches(activeResult.branches);
      setRepoSection('existing');
      setCandidateRepository('');
      setRecoveryBranch('');
      setRecoveryBranches([]);
      setLinkRepoMetadata(true);
      if (repositoryRecovery) {
        setDestinationIssue(undefined);
        setRecoverySuccess(true);
      } else if (s.repository) {
        setRepositorySwitched(true);
      }
      setRepoSwitcherOpen(false);
      setSelectedSwitchRepo('');
      setRepoSearch('');
      if (activeResult.warning) {
        setRepoError(activeResult.warning);
      }
      void refreshSetupReactive('Updating repository…');
    } catch {
      setRepoError(failureMessage);
    } finally {
      setSwitchingRepo(false);
    }
  };

  const handleCreateRepo = async () => {
    if (creatingRepoRef.current) return;
    setRepoError('');
    setCreatedRepo('');
    const name = formattedRepoName;
    if (!canCreateRepository) {
      setRepoError('Enter a valid repository name.');
      return;
    }
    creatingRepoRef.current = true;
    setCreatingRepo(true);
    setOpenMenu(null);
    try {
      const created = await msg({ type: 'CREATE_REPO', name, isPrivate: newRepoPrivate, updateMetadata: newRepoMetadata });
      if (!created?.full_name || !created.default_branch) {
        if (created?.recovery === 'github') setDestinationIssue(created);
        else setRepoError(created?.error || 'Could not confirm repository creation. Check your GitHub repositories before trying again.');
        return;
      }
      setRepos(previous => [created, ...previous.filter(repo => repo.full_name !== created.full_name)]);
      setBranches([created.default_branch]);
      setS(previous => previous && { ...previous, repository: created.full_name, branch: created.default_branch });
      setRepoSection('existing');
      setNewRepoName('');
      setNewRepoPrivate(false);
      setNewRepoMetadata(true);
      setCandidateRepository('');
      setRecoveryBranch('');
      setRecoveryBranches([]);
      setDestinationIssue(undefined);
      setLinkRepoMetadata(true);
      setCreatedRepo(created.full_name);
      void refreshSetupReactive('Updating repository…');
      window.setTimeout(() => window.location.reload(), 600);
    } catch {
      setRepoError('Could not confirm repository creation. Check your GitHub repositories before trying again.');
    } finally {
      creatingRepoRef.current = false;
      setCreatingRepo(false);
    }
  };

  const achievementRecords = achievements?.records ?? [];
  const latestAchievement = [...achievementRecords]
    .filter(record => record.state === 'presented' && !record.baseline)
    .sort((a, b) => (b.completedAt ?? b.earnedAt ?? 0) - (a.completedAt ?? a.earnedAt ?? 0))[0];
  const earnedAchievementCount = achievementRecords.filter(record => record.state === 'presented').length;
  const latestAchievementMessage = latestAchievement ? achievementCopy(latestAchievement).message : '';
  const nextAchievement = achievements?.next;

  return (
    <>
      <AquaBackground dark={Boolean(s.darkMode)} />
      <main className="options">
      <header className="options-topbar">
        <div className="topbar-left">
          <WhatsNew surface="aqua" />
          {(() => {
            const ready = syncReady;
            const label = finishing ? 'Finishing sign-in…' : validatingDestination ? 'Checking repository…' : ready ? 'Auto-Sync Active' : 'Setup Needed';
            const dotColor = ready ? '#16a34a' : '#d97706';
            const textColor = ready ? 'var(--accent-success, #15803d)' : 'var(--accent-warning, #b45309)';
            const bg = ready ? 'rgba(22, 163, 74, 0.1)' : 'rgba(245, 158, 11, 0.12)';
            const border = ready ? '1px solid rgba(22, 163, 74, 0.25)' : '1px solid rgba(245, 158, 11, 0.3)';
            return (
              <span
                role="status"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '4px 12px',
                  borderRadius: '9999px',
                  fontSize: '11.5px',
                  fontWeight: 700,
                  background: bg,
                  color: textColor,
                  border,
                  whiteSpace: 'nowrap',
                }}
              >
                <span style={{ width: '7px', height: '7px', borderRadius: '9999px', background: dotColor }} aria-hidden="true" />
                {label}
              </span>
            );
          })()}
        </div>
        <div className="aqua-topbar-brand">
          <h1><img src="/images/brand/aqua-logo.png" alt="Aqua" width={168} height={64} style={{ width: '168px', height: '64px', objectFit: 'contain', display: 'block' }} /></h1>
        </div>
        <div className="topbar-actions">
          <div className="theme-segmented" role="group" aria-label="Theme">
            <button
              type="button"
              className={`theme-seg-btn ${!s.darkMode ? 'active' : ''}`}
              onClick={async () => {
                if (!s.darkMode) return;
                const updated = { ...s, darkMode: false };
                setS(updated);
                applyTheme(false, true);
                await msg({ type: 'SAVE_APPEARANCE', darkMode: false });
              }}
            >
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                <svg className="theme-icon-sun" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <circle cx="12" cy="12" r="4" />
                  <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
                </svg>
                Light
              </span>
            </button>
            <button
              type="button"
              className={`theme-seg-btn ${s.darkMode ? 'active' : ''}`}
              onClick={async () => {
                if (s.darkMode) return;
                const updated = { ...s, darkMode: true };
                setS(updated);
                applyTheme(true, true);
                await msg({ type: 'SAVE_APPEARANCE', darkMode: true });
              }}
            >
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                <svg className="theme-icon-moon" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" />
                </svg>
                Dark
              </span>
            </button>
          </div>
        </div>
      </header>

      {showOnboardingStepper && (
        <div className={`stepper${stepperCollapsing ? ' is-collapsing' : ''}`} style={{ marginBottom: '22px' }}>
          <div className={`step${step1Done ? ' is-done' : connectLoading ? ' is-current is-loading' : ' is-current'}`}>
            <span className="step-num" aria-hidden="true">{step1Done ? '✓' : '1'}</span>
            <div>
              <strong>Connect</strong>
              <small>Link your account</small>
            </div>
          </div>
          <div className={`step-line${step1Done ? ' is-done' : ''}`} />
          <div className={`step${step2Done ? ' is-done' : step1Done ? (step2Loading ? ' is-current is-loading' : ' is-current') : ' is-upcoming'}`}>
            <span className="step-num" aria-hidden="true">{step2Done ? '✓' : '2'}</span>
            <div>
              <strong>Configure</strong>
              <small>Set your preferences</small>
            </div>
          </div>
          <div className={`step-line${step2Done ? ' is-done' : ''}`} />
          <div className={`step${step3Done ? ' is-done' : step2Done ? (step3Loading ? ' is-current is-loading' : ' is-current') : ' is-upcoming'}`}>
            <span className="step-num" aria-hidden="true">{step3Done ? '✓' : '3'}</span>
            <div>
              <strong>Organize</strong>
              <small>Manage files</small>
            </div>
          </div>
          <div className={`step-line${step3Done ? ' is-done' : ''}`} />
          <div className={`step${step4Done ? ' is-done' : ' is-upcoming'}`}>
            <span className="step-num" aria-hidden="true">{step4Done ? '✓' : '4'}</span>
            <div>
              <strong>Done</strong>
              <small>You&apos;re all set!</small>
            </div>
          </div>
        </div>
      )}

      {showSuccessBanner && <section
        className={`setup-success-guide${setupGuideExpanded ? ' is-expanded' : ''}`}
        aria-live="polite"
        onMouseEnter={() => { setupGuideInteracting.current = true; }}
        onMouseLeave={() => { setupGuideInteracting.current = false; }}
        onFocus={() => { setupGuideInteracting.current = true; }}
        onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setupGuideInteracting.current = false; }}
      >
        <button type="button" className="setup-success-toggle" onClick={() => setSetupGuideExpanded(value => !value)}
          aria-expanded={setupGuideExpanded} aria-controls="setup-success-content">
          <span className="setup-success-check" aria-hidden="true">✓</span>
          <span><strong>You&apos;re all set!</strong> Aqua is ready to sync.</span>
          <span className="setup-success-chevron" aria-hidden="true">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
              <path d="M6 9l6 6 6-6" />
            </svg>
          </span>
        </button>
        {setupGuideExpanded && <div id="setup-success-content" className="setup-success-content">
          <p className="setup-success-sub">No further setup required. Aqua handles everything from here.</p>
          <div className="setup-guide-grid">
            <div className="setup-guide-card">
              <div className="setup-guide-card-head">
                <span className="setup-guide-icon" aria-hidden="true" style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: '36px', height: '36px', borderRadius: '11px', background: 'rgba(14, 165, 233, 0.14)', border: '1px solid rgba(56, 189, 248, 0.32)', boxShadow: '0 4px 14px rgba(14, 165, 233, 0.18)' }}>
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#38bdf8" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
                    <path d="m8 9-3 3 3 3M16 9l3 3-3 3M13.5 6l-3 12" />
                  </svg>
                </span>
                <strong>1. Solve a problem</strong>
              </div>
              <div className="setup-guide-body">
                <ul className="setup-guide-list is-cyan">
                  <li>Choose from 8 supported coding platforms.</li>
                </ul>
                <div className="setup-guide-platforms">
                  <a href="https://leetcode.com/problemset/" target="_blank" rel="noreferrer" title="LeetCode" aria-label="Open LeetCode"><PlatformMark platform="leetcode" size={22} /></a>
                  <a href="https://www.geeksforgeeks.org/explore" target="_blank" rel="noreferrer" title="GeeksforGeeks" aria-label="Open GeeksforGeeks"><PlatformMark platform="geeksforgeeks" size={22} /></a>
                  <a href="https://www.codechef.com/practice" target="_blank" rel="noreferrer" title="CodeChef" aria-label="Open CodeChef"><PlatformMark platform="codechef" size={22} /></a>
                  <a href="https://www.hackerrank.com/dashboard" target="_blank" rel="noreferrer" title="HackerRank" aria-label="Open HackerRank"><PlatformMark platform="hackerrank" size={22} /></a>
                </div>
              </div>
              <button
                type="button"
                className="setup-guide-pill"
                onClick={() => document.querySelector('.sync-org-card')?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
              >
                View platforms →
              </button>
            </div>
            <div className="setup-guide-card">
              <div className="setup-guide-card-head">
                <span className="setup-guide-icon" aria-hidden="true" style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: '36px', height: '36px', borderRadius: '11px', background: 'rgba(245, 158, 11, 0.14)', border: '1px solid rgba(251, 191, 36, 0.3)', boxShadow: '0 4px 14px rgba(245, 158, 11, 0.18)' }}>
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#fbbf24" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M13 2 4 14h7l-1 8 9-12h-7l1-8Z" fill="rgba(251, 191, 36, 0.22)" />
                  </svg>
                </span>
                <strong>2. Submit your solution</strong>
              </div>
              <div className="setup-guide-body">
                <ul className="setup-guide-list is-amber">
                  <li>Accepted solutions sync automatically.</li>
                  <li>No manual copying or uploading.</li>
                </ul>
              </div>
              <button
                type="button"
                className="setup-guide-pill"
                onClick={() => document.querySelector('.sync-org-card')?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
              >
                Auto-sync →
              </button>
            </div>
            <div className="setup-guide-card">
              <div className="setup-guide-card-head">
                <span className="setup-guide-icon" aria-hidden="true" style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: '36px', height: '36px', borderRadius: '11px', background: 'rgba(168, 85, 247, 0.14)', border: '1px solid rgba(192, 132, 252, 0.32)', boxShadow: '0 4px 14px rgba(168, 85, 247, 0.18)' }}>
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#c084fc" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7Z" fill="rgba(192, 132, 252, 0.18)" />
                    <path d="M8 14l2.5-2.5 2 2L16 10" />
                  </svg>
                </span>
                <strong>3. Grow your portfolio</strong>
              </div>
              <div className="setup-guide-body">
                <ul className="setup-guide-list is-purple">
                  <li>Automatically organised coding solutions.</li>
                  <li>Keep README statistics up to date.</li>
                </ul>
              </div>
              {s.repository ? (
                <a className="setup-guide-pill" href={`https://github.com/${s.repository}`} target="_blank" rel="noreferrer">View repository →</a>
              ) : (
                <span className="setup-guide-pill is-static">Repository</span>
              )}
            </div>
            <div className="setup-guide-card is-highlight">
              <div className="setup-guide-card-head">
                <span className="setup-guide-icon" aria-hidden="true" style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: '36px', height: '36px', borderRadius: '11px', background: 'rgba(34, 197, 94, 0.14)', border: '1px solid rgba(74, 222, 128, 0.34)', boxShadow: '0 4px 14px rgba(34, 197, 94, 0.2)' }}>
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#4ade80" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
                    <rect x="3" y="14" width="4" height="7" rx="1" fill="rgba(74, 222, 128, 0.28)" />
                    <rect x="10" y="9" width="4" height="12" rx="1" fill="rgba(74, 222, 128, 0.45)" />
                    <rect x="17" y="4" width="4" height="17" rx="1" fill="rgba(74, 222, 128, 0.65)" />
                    <path d="m3 10 5-3 4 2 7-6" />
                  </svg>
                </span>
                <strong>4. Grow GitHub contributions</strong>
              </div>
              <div className="setup-guide-body">
                <ul className="setup-guide-list is-green">
                  <li>Build consistency with automatic commits.</li>
                  <li>Track your daily coding streak.</li>
                </ul>
              </div>
              {authLogin ? (
                <a className="setup-guide-pill is-green" href={`https://github.com/${encodeURIComponent(authLogin)}`} target="_blank" rel="noreferrer">GitHub contributions →</a>
              ) : (
                <span className="setup-guide-pill is-static">GitHub contributions →</span>
              )}
            </div>
          </div>
          <p className="setup-success-love">✨ Happy coding! ❤️ ✨</p>
        </div>}
      </section>}

      <div className="options-grid">
        <section className={`card gh-conn-card${githubRecovery ? ' auth-needs-attention' : ''}${highlightGitHub ? ' onboarding-highlight' : ''}`} ref={githubCardRef} tabIndex={-1}>
          <div className="card-head">
            <div className="card-head-left">
              <span className="card-icon-badge card-icon-badge-github" aria-hidden="true">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M12 0C5.37 0 0 5.37 0 12c0 5.31 3.435 9.795 8.205 11.385.6.105.825-.255.825-.57 0-.285-.015-1.23-.015-2.235-3.015.555-3.795-.735-4.035-1.41-.135-.345-.72-1.41-1.23-1.695-.42-.225-1.02-.78-.015-.795.945-.015 1.62.87 1.845 1.23 1.08 1.815 2.805 1.305 3.495.99.105-.78.42-1.305.765-1.605-2.67-.3-5.46-1.335-5.46-5.925 0-1.305.465-2.385 1.23-3.225-.12-.3-.54-1.53.12-3.18 0 0 1.005-.315 3.3 1.23.96-.27 1.98-.405 3-.405s2.04.135 3 .405c2.295-1.56 3.3-1.23 3.3-1.23.66 1.65.24 2.88.12 3.18.765.84 1.23 1.905 1.23 3.225 0 4.605-2.805 5.625-5.475 5.925.435.375.81 1.095.81 2.22 0 1.605-.015 2.895-.015 3.3 0 .315.225.69.825.57A12.02 12.02 0 0 0 24 12c0-6.63-5.37-12-12-12z" />
                </svg>
              </span>
              <div>
                <h2>GitHub Connection</h2>
                <p className="card-sub">
                  {authLogin
                    ? 'Manage your connected GitHub account and sync permissions.'
                    : 'Connect your GitHub account to get started'}
                </p>
              </div>
            </div>
            <CardStatusPill
              ok={Boolean(authLogin && !githubRecovery)}
              tone={authLogin && !githubRecovery ? 'ok' : 'error'}
              label={authLogin && !githubRecovery ? 'Connected' : 'Action Required'}
            />
          </div>
          {authLogin && (
            <div className="gh-profile-card">
              <a
                className="gh-profile-main"
                href={`https://github.com/${authLogin}`}
                target="_blank"
                rel="noreferrer"
              >
                <div className={`gh-profile-avatar-wrap${authLogin && !githubRecovery && !finishing ? ' is-gh-connected' : ''}`}>
                  <span className="gh-profile-avatar-fallback" aria-hidden="true">{authLogin.slice(0, 2).toUpperCase()}</span>
                  <img
                    className={`gh-profile-avatar${githubRecovery ? ' is-error-blurred' : ''}`}
                    key={avatarUrl}
                    src={avatarUrl}
                    decoding="async"
                    onError={event => { event.currentTarget.style.visibility = 'hidden'; }}
                    alt={authLogin}
                    width={90}
                    height={90}
                  />
                  {githubRecovery && (
                    <span className="gh-avatar-error-mark" aria-hidden="true">
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
                        <line x1="12" y1="7" x2="12" y2="13" />
                        <line x1="12" y1="17" x2="12.01" y2="17" />
                      </svg>
                    </span>
                  )}
                  <span className="gh-profile-gh-badge" aria-hidden="true">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
                      <path d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0 1 12 6.844a9.59 9.59 0 0 1 2.504.337c1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0 0 22 12.017C22 6.484 17.522 2 12 2Z" />
                    </svg>
                  </span>
                </div>
                <div className="gh-profile-info">
                  <div className="gh-profile-top">
                    <span className="gh-profile-name">{authDisplayName && authDisplayName.toLowerCase() !== authLogin.toLowerCase() ? authDisplayName : authLogin}</span>
                  </div>
                  <div className="gh-profile-sub">
                    {authDisplayName && authDisplayName.toLowerCase() !== authLogin.toLowerCase() && <span className="gh-profile-handle">@{authLogin}</span>}
                    {(() => {
                      const needsRepoSetup = !githubRecovery && !repositoryRecovery && (!s.repository || !s.branch);
                      const isOffline = !githubRecovery && !repositoryRecovery && !needsRepoSetup && typeof navigator !== 'undefined' && !navigator.onLine;
                      const pillReady = !githubRecovery && !repositoryRecovery && !needsRepoSetup && !isOffline && syncReady;
                      const pillLabel = needsRepoSetup ? 'Setup needed' : pillReady ? 'Sync on' : 'Sync paused';
                      return (
                        <span className={`gh-sync-pill${pillReady ? '' : ' is-paused'}`}>
                          <span className={`gh-sync-dot${pillReady ? ' is-ready' : ''}`} aria-hidden="true" />
                          <span>{pillLabel}</span>
                        </span>
                      );
                    })()}
                  </div>
                  <div className="gh-profile-ready">
                    {githubRecovery ? (
                      <>
                        <span className="gh-sync-clock" style={{ color: '#a78bfa' }} aria-hidden="true">
                          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
                            <path d="M21 12a9 9 0 1 1-2.64-6.36" />
                            <polyline points="21 3 21 9 15 9" />
                          </svg>
                        </span>
                        <span style={{ color: '#c4b5fd' }}>Reconnection required</span>
                      </>
                    ) : repositoryRecovery ? (
                      <>
                        <span className="gh-sync-clock" style={{ color: '#fbbf24' }} aria-hidden="true">
                          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
                            <path d="M4 20h16a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.93a2 2 0 0 1-1.66-.9l-.82-1.2A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13c0 1.1.9 2 2 2Z" />
                            <path d="m10 11-2 2 2 2" />
                            <path d="m14 11 2 2-2 2" />
                          </svg>
                        </span>
                        <span style={{ color: '#fde68a' }}>Repository unavailable</span>
                      </>
                    ) : (!s.repository || !s.branch) ? (
                      <>
                        <span className="gh-sync-clock" style={{ color: '#fbbf24' }} aria-hidden="true">
                          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
                            <path d="M4 20h16a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.93a2 2 0 0 1-1.66-.9l-.82-1.2A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13c0 1.1.9 2 2 2Z" />
                            <path d="m10 11-2 2 2 2" />
                            <path d="m14 11 2 2-2 2" />
                          </svg>
                        </span>
                        <span style={{ color: '#fde68a' }}>Link a repository</span>
                      </>
                    ) : (typeof navigator !== 'undefined' && !navigator.onLine) ? (
                      <>
                        <span className="gh-sync-clock" style={{ color: '#fbbf24' }} aria-hidden="true">
                          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
                            <path d="M5 12.55a11 11 0 0 1 14.08 0" />
                            <path d="M1.42 9a16 16 0 0 1 21.16 0" />
                            <path d="M8.53 16.11a6 6 0 0 1 6.95 0" />
                            <line x1="12" y1="20" x2="12.01" y2="20" />
                          </svg>
                        </span>
                        <span style={{ color: '#fde68a' }}>Waiting for connection</span>
                      </>
                    ) : lastSyncedAt && Math.max(0, now - lastSyncedAt) < 60_000 ? (
                      <>
                        <span className="gh-sync-clock" style={{ color: '#4ade80' }} aria-hidden="true">
                          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                            <circle cx="12" cy="12" r="10" />
                            <path d="m9 12 2 2 4-4" />
                          </svg>
                        </span>
                        <time dateTime={new Date(lastSyncedAt).toISOString()} title={fullSyncDate(lastSyncedAt)}
                          aria-label={'Last synced ' + fullSyncDate(lastSyncedAt)}>Last synced just now</time>
                      </>
                    ) : (
                      <>
                        <span className="gh-sync-clock" aria-hidden="true">
                          <svg width="15" height="15" viewBox="0 0 24 24" fill="none">
                            <circle cx="12" cy="12" r="10" fill="currentColor" />
                            <path d="M12 7v5.2l3.4 2.1" className="gh-sync-clock-hands" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" />
                          </svg>
                        </span>
                        {lastSyncedAt ? <time dateTime={new Date(lastSyncedAt).toISOString()} title={fullSyncDate(lastSyncedAt)}
                          aria-label={'Last synced ' + fullSyncDate(lastSyncedAt)}>{formatLastSynced(lastSyncedAt, now)}</time>
                          : <span>No solutions synced yet</span>}
                      </>
                    )}
                  </div>
                </div>
                <span className="gh-profile-actions">
                  <AquaShareQrButton onClick={() => void openShareCard()} />
                  <span className="gh-profile-ext-btn" aria-label="Open GitHub profile">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="M7 17 17 7" />
                      <path d="M8 7h9v9" />
                    </svg>
                  </span>
                </span>
              </a>
              {!githubRecovery && (<>
              <p className="card-sub" style={{ margin: '2px 16px 2px', fontSize: '11.5px', lineHeight: 1.45, display: 'flex', alignItems: 'center', gap: '6px' }}>
                <span aria-hidden="true">⭐</span>
                  <span>Your GitHub account stays connected for automatic solution syncing.</span>
              </p>
              <div className="gh-profile-footer gh-permissions-row">
                <span className="gh-oauth-key-icon" aria-hidden="true">
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none">
                    <circle cx="7.5" cy="15.5" r="4.5" fill="rgba(14, 165, 233, 0.16)" stroke="currentColor" strokeWidth="1.9" />
                    <circle cx="7.5" cy="15.5" r="1.2" fill="currentColor" />
                    <path d="M10.8 12.2 20 3" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" />
                    <path d="m16.5 6.5 2.5 2.5" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" />
                    <path d="m14 9 2 2" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" />
                  </svg>
                </span>
                <span className="gh-oauth-sep" aria-hidden="true" />
                <span className="gh-oauth-privacy">
                  <span>GitHub grants repository access for syncing your solutions. Aqua renews your connection automatically when supported.</span>
                </span>
                <a
                  className="gh-oauth-docs"
                  href="https://github.com/chimataraghuram/Aqua/blob/main/PRIVACY.md"
                  target="_blank"
                  rel="noreferrer"
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '5px',
                    padding: '5px 11px',
                    borderRadius: '9999px',
                    border: '1px solid rgba(14, 165, 233, 0.32)',
                    background: 'rgba(14, 165, 233, 0.08)',
                    fontWeight: 600,
                    whiteSpace: 'nowrap',
                    flexShrink: 0,
                  }}
                >
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                    <path d="m9 12 2 2 4-4" />
                  </svg>
                  <span>Privacy Policy</span>
                  <DocsBadgeArrow />
                </a>
              </div>
              </>)}
            </div>
          )}
          {githubRecovery && (
            <div className="auth-error-banner" role="alert">
              <span className="auth-error-icon" aria-hidden="true">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="12" cy="12" r="10" />
                  <line x1="12" y1="8" x2="12" y2="12" />
                  <line x1="12" y1="16" x2="12.01" y2="16" />
                </svg>
              </span>
              <div className="auth-error-copy">
                <strong>GitHub authorization required</strong>
                <p>{destinationIssue?.error || 'Reconnect your GitHub account to resume syncing your solutions.'}</p>
              </div>
            </div>
          )}
          {githubRecovery && (
            <button
              type="button"
              className="btn-full gh-reconnect-violet-btn"
              disabled={switchingRepo || creatingRepo || openingGitHub || finishing}
              aria-busy={openingGitHub || finishing}
              onClick={() => { void connectGitHub(); }}
            >
              <svg width="17" height="17" viewBox="0 0 24 24" fill="currentColor" style={{ transform: 'rotate(45deg)', flexShrink: 0 }} aria-hidden="true">
                <rect x="8" y="2" width="2.4" height="5.2" rx="1.2" />
                <rect x="13.6" y="2" width="2.4" height="5.2" rx="1.2" />
                <path d="M5.5 7.2h13a.8.8 0 0 1 .8.8v1.6a6.5 6.5 0 0 1-5.8 6.46V21a1.5 1.5 0 0 1-3 0v-4.94A6.5 6.5 0 0 1 4.7 9.6V8a.8.8 0 0 1 .8-.8Z" />
              </svg>
              <span>{finishing ? 'Finishing sign-in…' : openingGitHub ? 'Opening GitHub…' : 'Reconnect GitHub'}</span>
            </button>
          )}
          <div className="actions" style={{ marginTop: githubRecovery ? '2px' : '4px', marginBottom: '2px' }}>
            <button
              type="button"
              className={authLogin ? 'btn-full motion-busy' : 'btn-full gh-connect-btn motion-busy'}
              data-aqua-no-festival
              style={authLogin ? { background: 'linear-gradient(135deg, #1e293b, #0f172a)', color: '#fff', borderRadius: '9999px' } : undefined}
              disabled={switchingRepo || creatingRepo || openingGitHub || finishing}
              aria-busy={openingGitHub || finishing}
              onClick={() => {
                if (authLogin) setConfirmSwitch('account');
                else void connectGitHub();
              }}
            >
              {authLogin ? (
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '7px' }}>
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="m17 2 4 4-4 4" />
                    <path d="M3 11v-1a4 4 0 0 1 4-4h14" />
                    <path d="m7 22-4-4 4-4" />
                    <path d="M21 13v1a4 4 0 0 1-4 4H3" />
                  </svg>
                  Switch GitHub Account
                </span>
              ) : (
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '9px' }}>
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                    <path d="M12 0C5.37 0 0 5.37 0 12c0 5.31 3.435 9.795 8.205 11.385.6.105.825-.255.825-.57 0-.285-.015-1.23-.015-2.235-3.015.555-3.795-.735-4.035-1.41-.135-.345-.72-1.41-1.23-1.695-.42-.225-1.02-.78-.015-.795.945-.015 1.62.87 1.845 1.23 1.08 1.815 2.805 1.305 3.495.99.105-.78.42-1.305.765-1.605-2.67-.3-5.46-1.335-5.46-5.925 0-1.305.465-2.385 1.23-3.225-.12-.3-.54-1.53.12-3.18 0 0 1.005-.315 3.3 1.23.96-.27 1.98-.405 3-.405s2.04.135 3 .405c2.295-1.56 3.3-1.23 3.3-1.23.66 1.65.24 2.88.12 3.18.765.84 1.23 1.905 1.23 3.225 0 4.605-2.805 5.625-5.475 5.925.435.375.81 1.095.81 2.22 0 1.605-.015 2.895-.015 3.3 0 .315.225.69.825.57A12.02 12.02 0 0 0 24 12c0-6.63-5.37-12-12-12z" />
                  </svg>
                  <span>{finishing ? 'Finishing sign-in…' : openingGitHub ? 'Opening GitHub…' : 'Connect with GitHub'}</span>
                </span>
              )}
            </button>
            {!githubRecovery && githubConnection?.status === 'error' && <p className="bad motion-reveal" role="alert">{githubConnection.error}</p>}
            {authLogin && (
              <button
                type="button"
                className="btn-full btn-disconnect"
                data-aqua-no-festival
                onClick={() => setConfirmDisconnect('disconnect')}
              >
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '7px' }}>
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="m19 5 3-3" />
                    <path d="m2 22 3-3" />
                    <path d="M6.3 20.3a2.4 2.4 0 0 0 3.4 0L12 18l-6-6-2.3 2.3a2.4 2.4 0 0 0 0 3.4Z" />
                    <path d="M7.5 13.5 10 11" />
                    <path d="M10.5 16.5 13 14" />
                    <path d="m12 6 6 6 2.3-2.3a2.4 2.4 0 0 0 0-3.4l-2.6-2.6a2.4 2.4 0 0 0-3.4 0Z" />
                  </svg>
                  Disconnect
                </span>
              </button>
            )}
          </div>
          {!authLogin && (
            <div className="gh-oauth-box">
              <div className="gh-oauth-body">
                <div className="gh-oauth-title">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ color: '#38bdf8' }}>
                    <rect x="4" y="10" width="16" height="12" rx="2" />
                    <path d="M8 10V6a4 4 0 0 1 8 0v4 M12 15v3" />
                  </svg>
                  <span>Quick, secure GitHub sign-in</span>
                </div>
                <div className="aqua-guide-timeline">
                  <div className="aqua-guide-step">
                    <span className="gh-oauth-step-num">1</span>
                    <span className="aqua-guide-icon-box" aria-hidden="true">
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
                        <path d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0 1 12 6.844a9.59 9.59 0 0 1 2.504.337c1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0 0 22 12.017C22 6.484 17.522 2 12 2Z" />
                      </svg>
                    </span>
                    <div className="aqua-guide-copy">
                      <strong>Connect</strong>
                      <span>Open Aqua&apos;s verification page.</span>
                    </div>
                  </div>
                  <div className="aqua-guide-step">
                    <span className="gh-oauth-step-num">2</span>
                    <span className="aqua-guide-icon-box" aria-hidden="true">
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ color: '#38bdf8' }}>
                        <circle cx="8" cy="8" r="5" />
                        <path d="m12 12 9 9m-4-4 3-3m-6 0 3-3" />
                      </svg>
                    </span>
                    <div className="aqua-guide-copy">
                      <strong>Verify</strong>
                      <span>Copy the verification code, continue to GitHub and paste it if asked.</span>
                    </div>
                  </div>
                  <div className="aqua-guide-step">
                    <span className="gh-oauth-step-num">3</span>
                    <span className="aqua-guide-icon-box" aria-hidden="true">
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ color: '#38bdf8' }}>
                        <path d="M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11Z M9 12l2 2 4-4" />
                      </svg>
                    </span>
                    <div className="aqua-guide-copy">
                      <strong>Authorise</strong>
                      <span>Approve Aqua&apos;s access on GitHub.</span>
                    </div>
                  </div>
                </div>
              </div>
              <div className="gh-oauth-footer" style={{ flexWrap: 'wrap', gap: '8px' }}>
                <span
                  className="gh-oauth-privacy"
                  role="status"
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    color: '#16a34a',
                    background: 'rgba(34, 197, 94, 0.1)',
                    border: '1px solid rgba(34, 197, 94, 0.3)',
                    padding: '4px 10px',
                    borderRadius: '9999px',
                    fontSize: '11.5px',
                    fontWeight: 600,
                    whiteSpace: 'nowrap',
                  }}
                >
                  {justClearedLocalData ? (
                    <>
                      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <circle cx="12" cy="12" r="9" />
                        <path d="m8 12 3 3 5-6" />
                      </svg>
                      <span>Local data cleared</span>
                    </>
                  ) : (
                    <>
                      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                        <path d="m9 12 2 2 4-4" />
                      </svg>
                      <span>Your data is stored locally on your device</span>
                    </>
                  )}
                </span>
                <a
                  className="gh-oauth-docs"
                  href="https://github.com/chimataraghuram/Aqua/blob/main/PRIVACY.md"
                  target="_blank"
                  rel="noreferrer"
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '5px',
                    padding: '4px 10px',
                    borderRadius: '9999px',
                    border: '1px solid rgba(14, 165, 233, 0.28)',
                    background: 'rgba(14, 165, 233, 0.08)',
                    fontWeight: 600,
                    whiteSpace: 'nowrap',
                  }}
                >
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                    <path d="m9 12 2 2 4-4" />
                  </svg>
                  <span>Privacy Policy</span>
                  <DocsBadgeArrow />
                </a>
              </div>
            </div>
          )}
          {notice && <p className="ok" style={{ marginTop: '8px', fontSize: '12px' }}>{notice}</p>}
          {error && <p className="bad" style={{ marginTop: '8px', fontSize: '12px' }}>{error}</p>}
        </section>

        <section
          id="repository"
          ref={repoCardRef}
          className={`card${repositoryRecovery ? ' repository-recovery' : ''}${recoverySuccess || repositorySwitched ? ' repository-restored' : ''}${highlightRepo ? ' onboarding-highlight' : ''}`}
          tabIndex={-1}
          style={openMenu ? { zIndex: 25 } : undefined}
        >
          <div className="card-head">
            <div className="card-head-left">
              <span className="card-icon-badge" aria-hidden="true">
                <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M4 20h16a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.93a2 2 0 0 1-1.66-.9l-.82-1.2A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13c0 1.1.9 2 2 2Z" />
                  <path d="m10 11-2 2 2 2" />
                  <path d="m14 11 2 2-2 2" />
                </svg>
              </span>
              <div>
                <h2>Repository</h2>
              </div>
            </div>
            <CardStatusPill
              ok={syncReady}
              tone={syncReady ? 'ok' : destinationIssue ? 'error' : 'warning'}
              label={validatingDestination ? 'Checking…' : destinationIssue ? 'Needs attention' : syncReady ? 'Active' : 'Select Repository'}
            />
          </div>

          {!githubRecovery && !repoSwitcherOpen && !repositoryRecovery && <div className="theme-segmented" style={{ width: '100%', marginBottom: '14px' }}>
            <button
              type="button"
              className={`theme-seg-btn ${repoSection !== 'create' ? 'active' : ''}`}
              style={{ flex: 1, fontWeight: 600, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: '7px' }}
              disabled={creatingRepo || switchingRepo}
              onClick={() => {
                setOpenMenu(null);
                setRepoSection('existing');
              }}
            >
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M3 7V5a2 2 0 0 1 2-2h4l3 3h7a2 2 0 0 1 2 2v2M3 7v12a2 2 0 0 0 2 2h13a2 2 0 0 0 2-1.5L23 10H7L3 19" />
              </svg>
              <span>Use Existing</span>
            </button>
            <button
              type="button"
              className={`theme-seg-btn ${repoSection === 'create' ? 'active' : ''}`}
              style={{ flex: 1, fontWeight: 600, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: '7px' }}
              disabled={creatingRepo || switchingRepo}
              onClick={() => {
                setOpenMenu(null);
                setRepoError('');
                setCreatedRepo('');
                setRepoSection('create');
              }}
            >
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M12 20H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h3.5l2.5 3h8a2 2 0 0 1 2 2v2H3" />
                <path d="M18 14v8" />
                <path d="M14 18h8" />
              </svg>
              <span>Create New</span>
            </button>
          </div>}

          {repositoryRecovery && !repoSwitcherOpen && !githubRecovery ? (
            <div className="repo-compact-recovery">
              <div className="repo-field-label" style={{ marginBottom: 0 }}>
                Repository
                <div className="repo-select-pill" style={{ cursor: 'default', borderColor: 'rgba(239, 68, 68, 0.55)' }}>
                  <span className="repo-select-left">
                    <svg className="repo-select-icon" style={{ color: '#fb7185' }} width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H19a1 1 0 0 1 1 1v18a1 1 0 0 1-1 1H6.5a1 1 0 0 1 0-5H20" />
                    </svg>
                    <span className="repo-select-text">{s.repository || 'Unknown repository'}</span>
                  </span>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#f87171" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <circle cx="12" cy="12" r="10" />
                    <line x1="12" y1="8" x2="12" y2="12" />
                    <line x1="12" y1="16" x2="12.01" y2="16" />
                  </svg>
                </div>
              </div>
              <section className="repo-recovery-note is-compact" aria-labelledby="repo-recovery-title">
                <span className="repo-recovery-warn-icon" aria-hidden="true">
                  <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <circle cx="12" cy="12" r="10" />
                    <line x1="12" y1="8" x2="12" y2="12" />
                    <line x1="12" y1="16" x2="12.01" y2="16" />
                  </svg>
                </span>
                <div className="repo-recovery-copy">
                  <h3 id="repo-recovery-title" style={{ margin: 0, fontSize: '14.5px' }}>Repository unavailable</h3>
                </div>
              </section>
              {repoError && <p className="bad" role="alert" style={{ margin: 0, fontSize: '12px', color: '#f87171' }}>{repoError}</p>}
              <div className="repo-recovery-actions">
                <button
                  type="button"
                  className="repo-recovery-primary-btn"
                  disabled={switchingRepo || !s.repository}
                  aria-busy={switchingRepo}
                  onClick={() => {
                    if (s.repository) void switchRepository(s.repository, undefined, s.branch || undefined);
                  }}
                >
                  <svg className={switchingRepo ? 'repo-spin' : undefined} width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M21 12a9 9 0 1 1-2.64-6.36" />
                    <polyline points="21 3 21 9 15 9" />
                  </svg>
                  <span>{switchingRepo ? 'Reconnecting…' : 'Reconnect Repository'}</span>
                </button>
                <button
                  type="button"
                  className="repo-switch-modern-btn"
                  style={{ marginTop: 0 }}
                  disabled={switchingRepo}
                  onClick={() => {
                    setOpenMenu(null);
                    setRepoError('');
                    setRepoSearch('');
                    setSelectedSwitchRepo(s.repository || '');
                    setRepoSwitcherOpen(true);
                    if (repositoryListStatus !== 'ready' || repos.length === 0) {
                      void loadRepositoryChoices();
                    }
                  }}
                >
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="m16 3 4 4-4 4" />
                    <path d="M20 7H4" />
                    <path d="m8 21-4-4 4-4" />
                    <path d="M4 17h16" />
                  </svg>
                  <span>Switch Repository</span>
                </button>
              </div>
              <div className="repo-what-happened">
                <h4>What happened?</h4>
                <div className="repo-wh-row">
                  <svg className="repo-wh-icon is-blue" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <circle cx="12" cy="12" r="10" />
                    <line x1="12" y1="16" x2="12" y2="12" />
                    <line x1="12" y1="8" x2="12.01" y2="8" />
                  </svg>
                  <span>Your repository may have been moved, deleted or become inaccessible.</span>
                </div>
                <div className="repo-wh-row">
                  <svg className="repo-wh-icon is-amber" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <circle cx="12" cy="12" r="10" />
                    <line x1="10" y1="15" x2="10" y2="9" />
                    <line x1="14" y1="15" x2="14" y2="9" />
                  </svg>
                  <span>Syncing to this repository is temporarily paused.</span>
                </div>
                <div className="repo-wh-row">
                  <svg className="repo-wh-icon is-green" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                    <path d="m9 12 2 2 4-4" />
                  </svg>
                  <span>Pending solutions stay with their original repository and branch.</span>
                </div>
              </div>
            </div>
          ) : repoSection === 'existing' && repoSwitcherOpen && !githubRecovery ? (
            <div className="repo-switcher-panel" role="region" aria-label="Switch Repository">
              <div className="repo-switcher-head">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="m16 3 4 4-4 4" />
                      <path d="M20 7H4" />
                      <path d="m8 21-4-4 4-4" />
                      <path d="M4 17h16" />
                    </svg>
                    <span>{s.repository ? 'Switch Repository' : 'Select Repository'}</span>
                  </div>
                  <div className="repo-switcher-search">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <circle cx="11" cy="11" r="8" />
                      <path d="m21 21-4.3-4.3" />
                    </svg>
                    <input
                      type="text"
                      value={repoSearch}
                      onChange={(e) => setRepoSearch(e.target.value)}
                      placeholder="Search repositories…"
                      aria-label="Search repositories"
                    />
                  </div>
                  {repoError && <p className="err" role="alert" style={{ margin: '6px 0 0', fontSize: '12px' }}>{repoError}</p>}
                  <div className="repo-switcher-list" role="listbox" aria-label="Available repositories">
                    {(() => {
                      const query = repoSearch.trim().toLowerCase();
                      const currentLower = (s.repository || '').toLowerCase();
                      const deduped = Array.from(
                        new Map(repos.map((r) => [r.full_name.toLowerCase(), r])).values()
                      );
                      const currentEntry = s.repository
                        ? deduped.find((r) => r.full_name.toLowerCase() === currentLower) || {
                            full_name: s.repository,
                            private: false,
                          }
                        : null;
                      const others = deduped
                        .filter((r) => r.full_name.toLowerCase() !== currentLower)
                        .filter((r) => !query || r.full_name.toLowerCase().includes(query));
                      const showCurrent = currentEntry && (!query || currentEntry.full_name.toLowerCase().includes(query));

                      if (repositoryListStatus === 'loading' && deduped.length === 0) {
                        return <div className="repo-switcher-empty">Loading repositories…</div>;
                      }
                      if (repositoryListStatus === 'failed' && deduped.length === 0) {
                        return <div className="repo-switcher-empty">{repositoryListError || 'Could not load repositories.'}</div>;
                      }
                      if (!showCurrent && others.length === 0) {
                        return <div className="repo-switcher-empty">No repositories match “{repoSearch}”.</div>;
                      }

                      return (
                        <>
                          {showCurrent && currentEntry && (
                            <div
                              role="option"
                              aria-selected={selectedSwitchRepo.toLowerCase() === currentEntry.full_name.toLowerCase()}
                              tabIndex={0}
                              className={`repo-switcher-row is-current${selectedSwitchRepo.toLowerCase() === currentEntry.full_name.toLowerCase() ? ' is-selected' : ''}`}
                              onClick={() => setSelectedSwitchRepo(currentEntry.full_name)}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter' || e.key === ' ') {
                                  e.preventDefault();
                                  setSelectedSwitchRepo(currentEntry.full_name);
                                }
                              }}
                            >
                              <span className="repo-switcher-radio" aria-hidden="true" />
                              <svg className="repo-switcher-book" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                                <path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H19a1 1 0 0 1 1 1v18a1 1 0 0 1-1 1H6.5a1 1 0 0 1 0-5H20" />
                              </svg>
                              <div className="repo-switcher-row-main">
                                <span className="repo-switcher-name">{currentEntry.full_name}</span>
                                <span className="repo-switcher-current-tag">Current Repository</span>
                              </div>
                              <span className="repo-vis-badge">
                                {currentEntry.private ? (
                                  <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect width="18" height="11" x="3" y="11" rx="2" ry="2" /><path d="M7 11V7a5 5 0 0 1 10 0v4" /></svg>
                                ) : (
                                  <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10" /><path d="M2 12h20" /><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" /></svg>
                                )}
                                <span>{currentEntry.private ? 'Private' : 'Public'}</span>
                              </span>
                              <a
                                href={`https://github.com/${currentEntry.full_name}`}
                                target="_blank"
                                rel="noreferrer"
                                className="repo-switcher-gh"
                                aria-label={`Open ${currentEntry.full_name} on GitHub`}
                                onClick={(e) => e.stopPropagation()}
                              >
                                <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0 1 12 6.844a9.59 9.59 0 0 1 2.504.337c1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0 0 22 12.017C22 6.484 17.522 2 12 2Z" /></svg>
                              </a>
                            </div>
                          )}
                          {others.map((r) => {
                            const selected = selectedSwitchRepo.toLowerCase() === r.full_name.toLowerCase();
                            return (
                              <div
                                key={r.full_name}
                                role="option"
                                aria-selected={selected}
                                tabIndex={0}
                                className={`repo-switcher-row${selected ? ' is-selected' : ''}`}
                                onClick={() => setSelectedSwitchRepo(r.full_name)}
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter' || e.key === ' ') {
                                    e.preventDefault();
                                    setSelectedSwitchRepo(r.full_name);
                                  }
                                }}
                              >
                                <span className="repo-switcher-radio" aria-hidden="true" />
                                <svg className="repo-switcher-book" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                                  <path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H19a1 1 0 0 1 1 1v18a1 1 0 0 1-1 1H6.5a1 1 0 0 1 0-5H20" />
                                </svg>
                                <span className="repo-switcher-name">{r.full_name}</span>
                                <span className="repo-vis-badge">
                                  {r.private ? (
                                    <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect width="18" height="11" x="3" y="11" rx="2" ry="2" /><path d="M7 11V7a5 5 0 0 1 10 0v4" /></svg>
                                  ) : (
                                    <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10" /><path d="M2 12h20" /><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" /></svg>
                                  )}
                                  <span>{r.private ? 'Private' : 'Public'}</span>
                                </span>
                                <a
                                  href={`https://github.com/${r.full_name}`}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="repo-switcher-gh"
                                  aria-label={`Open ${r.full_name} on GitHub`}
                                  onClick={(e) => e.stopPropagation()}
                                >
                                  <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0 1 12 6.844a9.59 9.59 0 0 1 2.504.337c1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0 0 22 12.017C22 6.484 17.522 2 12 2Z" /></svg>
                                </a>
                              </div>
                            );
                          })}
                        </>
                      );
                    })()}
                  </div>
                  <div className="repo-switcher-actions" style={switchingRepo ? { gridTemplateColumns: '1fr' } : undefined}>
                    {!switchingRepo && (
                      <button
                        type="button"
                        className="repo-switcher-cancel"
                        onClick={() => {
                          setRepoSwitcherOpen(false);
                          setRepoError('');
                          setRepoSearch('');
                          setSelectedSwitchRepo('');
                        }}
                      >
                        Cancel
                      </button>
                    )}
                    <button
                      type="button"
                      className="repo-switcher-confirm"
                      disabled={
                        !selectedSwitchRepo ||
                        selectedSwitchRepo.toLowerCase() === (s.repository || '').toLowerCase() ||
                        repositoryListStatus === 'loading' ||
                        switchingRepo
                      }
                      onClick={() => void switchRepository(selectedSwitchRepo)}
                      aria-busy={switchingRepo}
                    >
                      {switchingRepo
                        ? <RepositoryActivity label={s.repository ? 'Switching repository' : 'Connecting repository'} />
                        : (s.repository ? '✓ Confirm Switch' : '✓ Connect Repository')}
                    </button>
                  </div>
            </div>
          ) : repoSection === 'create' && !githubRecovery ? (
            <div key="create" className="repo-tab-panel">
              <label className="repo-field-label">
                Repository name
                <div className="repo-select-pill">
                  <div className="repo-select-left">
                    <svg className="repo-select-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H19a1 1 0 0 1 1 1v18a1 1 0 0 1-1 1H6.5a1 1 0 0 1 0-5H20" />
                    </svg>
                    <input
                      className="repo-pill-input"
                      value={newRepoName}
                      onChange={(e) => setNewRepoName(e.target.value)}
                      placeholder="e.g. dsa-solutions"
                      aria-describedby="repo-name-preview"
                      aria-invalid={Boolean(newRepoName && !canCreateRepository)}
                    />
                  </div>
                </div>
              </label>
              <p className="card-sub" id="repo-name-preview" aria-live="polite" style={{ margin: '4px 2px 10px', fontSize: '11.5px', opacity: 0.85, display: 'flex', alignItems: 'center', gap: '5px' }}>
                <span aria-hidden="true">✦</span>
                <span>
                  {canCreateRepository ? <>GitHub name: <strong>{formattedRepoName}</strong></>
                    : 'Name your repository — spaces become hyphens.'}
                </span>
              </p>
              <div className="repo-field-label" style={!s.repository ? { display: 'none' } : undefined}>
                Repository visibility
                <div className={`repo-select-wrap${openMenu === 'vis' ? ' open' : ''}`}>
                  <button
                    type="button"
                    className={`repo-select-pill repo-select-trigger${openMenu === 'vis' ? ' open' : ''}`}
                    aria-haspopup="listbox"
                    aria-expanded={openMenu === 'vis'}
                    disabled={creatingRepo}
                    onClick={() => setOpenMenu((m) => (m === 'vis' ? null : 'vis'))}
                  >
                    <span className="repo-select-left">
                      <svg className="repo-select-icon" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        {newRepoPrivate ? (
                          <>
                            <rect width="18" height="11" x="3" y="11" rx="2" ry="2" />
                            <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                          </>
                        ) : (
                          <>
                            <circle cx="12" cy="12" r="10" />
                            <path d="M2 12h20" />
                            <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
                          </>
                        )}
                      </svg>
                      <span className="repo-select-text">{newRepoPrivate ? 'Private' : 'Public'}</span>
                      {!newRepoPrivate && (
                        <span className="repo-vis-badge" style={{ background: 'rgba(14, 165, 233, 0.12)', color: 'var(--accent-link, #0369a1)', borderColor: 'rgba(14, 165, 233, 0.28)' }}>
                          ★ Recommended
                        </span>
                      )}
                    </span>
                    <svg className={`repo-chevron${openMenu === 'vis' ? ' open' : ''}`} width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="m6 9 6 6 6-6" />
                    </svg>
                  </button>
                  {openMenu === 'vis' && (
                    <div className="repo-dropdown-menu" role="listbox" aria-label="Repository visibility">
                      {[
                        { priv: false, label: 'Public', badge: '★ Recommended' },
                        { priv: true, label: 'Private', badge: '' },
                      ].map((opt) => {
                        const active = newRepoPrivate === opt.priv;
                        return (
                          <button
                            key={opt.label}
                            type="button"
                            role="option"
                            aria-selected={active}
                            className={`repo-dropdown-item${active ? ' active' : ''}`}
                            onClick={() => {
                              setNewRepoPrivate(opt.priv);
                              setOpenMenu(null);
                            }}
                          >
                            <span className="repo-dropdown-left">
                              <svg className="repo-select-icon" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                                {opt.priv ? (
                                  <>
                                    <rect width="18" height="11" x="3" y="11" rx="2" ry="2" />
                                    <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                                  </>
                                ) : (
                                  <>
                                    <circle cx="12" cy="12" r="10" />
                                    <path d="M2 12h20" />
                                    <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
                                  </>
                                )}
                              </svg>
                              <span className="repo-dropdown-title">{opt.label}</span>
                              {opt.badge && (
                                <span className="repo-vis-badge" style={{ background: 'rgba(14, 165, 233, 0.12)', color: 'var(--accent-link, #0369a1)', borderColor: 'rgba(14, 165, 233, 0.28)' }}>
                                  {opt.badge}
                                </span>
                              )}
                            </span>
                            {active && (
                              <svg className="repo-dropdown-check" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                                <polyline points="20 6 9 17 4 12" />
                              </svg>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
              <div className="repo-visibility-info" role="note">
                <span className="repo-visibility-info-icon" aria-hidden="true">
                  {newRepoPrivate ? (
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <rect width="18" height="11" x="3" y="11" rx="2" ry="2" />
                      <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                    </svg>
                  ) : (
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <circle cx="12" cy="12" r="10" />
                      <path d="M2 12h20" />
                      <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
                    </svg>
                  )}
                </span>
                <div className="repo-visibility-info-copy">
                  <strong style={{ fontSize: '12.5px', fontWeight: 600 }}>
                    {newRepoPrivate
                      ? 'Build your GitHub contribution graph privately.'
                      : 'Showcase your coding journey & grow your GitHub contributions.'}
                  </strong>
                </div>
              </div>
              <button
                type="button"
                className="btn-full"
                style={{ borderRadius: '9999px' }}
                onClick={handleCreateRepo}
                disabled={creatingRepo || !authLogin || !canCreateRepository}
                aria-busy={creatingRepo}
                aria-describedby="repo-create-disclosure"
              >
                {creatingRepo ? <RepositoryActivity label="Creating repository" /> : (
                  <span style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}>
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="M12 20H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h3.5l2.5 3h8a2 2 0 0 1 2 2v2H3" />
                      <path d="M18 14v8" />
                      <path d="M14 18h8" />
                    </svg>
                    <span>Create &amp; Connect</span>
                  </span>
                )}
              </button>
            </div>
          ) : (
            <div key="existing" className="repo-tab-panel">
              {(() => {
                const displayedRepository = candidateRepository || s.repository;
                const selectedRepo = repos.find(
                  (r) => r.full_name?.toLowerCase() === displayedRepository?.toLowerCase()
                );
                const isPriv = selectedRepo?.private;
                const repoOptions = [
                  ...(s.repository &&
                  !repos.some((r) => r.full_name?.toLowerCase() === s.repository?.toLowerCase())
                    ? [{ full_name: s.repository, private: undefined as boolean | undefined }]
                    : []),
                  ...repos,
                ];
                return (
                  <div className="repo-field-label" style={!s.repository ? { display: 'none' } : undefined}>
                    Repository
                    <div className={`repo-select-wrap${openMenu === 'repo' ? ' open' : ''}`}>
                      <button
                        type="button"
                        ref={repositoryTrigger}
                        className={`repo-select-pill repo-select-trigger${openMenu === 'repo' ? ' open' : ''}${s.repository && !destinationIssue?.recovery ? ' is-connected' : ''}`}
                        aria-haspopup="listbox"
                        aria-expanded={openMenu === 'repo'}
                        disabled={!authLogin || switchingRepo || githubRecovery}
                        style={s.repository && !destinationIssue?.recovery ? { cursor: 'default' } : undefined}
                        onClick={() => {
                          if (!s.repository) {
                            setOpenMenu(null);
                            setRepoError('');
                            setRepoSearch('');
                            setSelectedSwitchRepo('');
                            setRepoSwitcherOpen(true);
                            if (repositoryListStatus !== 'ready' || repos.length === 0) {
                              void loadRepositoryChoices();
                            }
                            return;
                          }
                          if (s.repository && !destinationIssue?.recovery) return;
                          setOpenMenu((m) => (m === 'repo' ? null : 'repo'));
                        }}
                      >
                        <span className="repo-select-left">
                          <svg className="repo-select-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                            <path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H19a1 1 0 0 1 1 1v18a1 1 0 0 1-1 1H6.5a1 1 0 0 1 0-5H20" />
                            <path d="M8 7h6" />
                          </svg>
                          <span className={`repo-select-text${displayedRepository ? '' : ' repo-select-placeholder'}`}>
                            {displayedRepository || 'Select repository'}
                          </span>
                          {selectedRepo && (
                            <span className="repo-vis-badge">
                              {isPriv ? (
                                <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                                  <rect width="18" height="11" x="3" y="11" rx="2" ry="2" />
                                  <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                                </svg>
                              ) : (
                                <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                                  <circle cx="12" cy="12" r="10" />
                                  <path d="M2 12h20" />
                                  <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
                                </svg>
                              )}
                              <span>{isPriv ? 'Private' : 'Public'}</span>
                            </span>
                          )}
                        </span>
                        <span className="repo-select-right">
                          {s.repository && !destinationIssue?.recovery && (
                            <a
                              className="repo-inline-view-link"
                              href={`https://github.com/${s.repository}`}
                              target="_blank"
                              rel="noreferrer"
                              onClick={(e) => e.stopPropagation()}
                            >
                              <span>View repo</span>
                              <svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                                <path d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0 1 12 6.844a9.59 9.59 0 0 1 2.504.337c1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0 0 22 12.017C22 6.484 17.522 2 12 2Z" />
                              </svg>
                            </a>
                          )}
                          {(!s.repository || destinationIssue?.recovery) && (
                            <svg className={`repo-chevron${openMenu === 'repo' ? ' open' : ''}`} width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                              <path d="m6 9 6 6 6-6" />
                            </svg>
                          )}
                        </span>
                      </button>
                      {openMenu === 'repo' && (
                        <div className="repo-dropdown-menu" role="listbox" style={{ maxHeight: '190px' }}>
                          {repositoryListStatus !== 'ready' || repoOptions.length === 0 ? (
                            <div className="repo-dropdown-empty" role="status">
                              {repositoryListStatus === 'loading' ? 'Loading repositories…' : repositoryListStatus === 'failed'
                                ? repositoryListError : 'No repositories available'}
                            </div>
                          ) : (
                            repoOptions.map((r) => {
                              const active = r.full_name?.toLowerCase() === displayedRepository?.toLowerCase();
                              return (
                                <button
                                  key={r.full_name}
                                  type="button"
                                  role="option"
                                  aria-selected={active}
                                  className={`repo-dropdown-item${active ? ' active' : ''}`}
                                  onClick={() => {
                                    setOpenMenu(null);
                                    setRepoError('');
                                    if (repositoryRecovery) {
                                      if (candidateRepository !== r.full_name) {
                                        setRecoveryBranch('');
                                        setRecoveryBranches([]);
                                      }
                                      setCandidateRepository(r.full_name);
                                      return;
                                    }
                                    if (!active) setLinkRepoMetadata(true);
                                    setCandidateRepository(r.full_name.toLowerCase() === s.repository?.toLowerCase() ? '' : r.full_name);
                                  }}
                                >
                                  <span className="repo-dropdown-left">
                                    <svg className="repo-select-icon" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                                      <path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H19a1 1 0 0 1 1 1v18a1 1 0 0 1-1 1H6.5a1 1 0 0 1 0-5H20" />
                                    </svg>
                                    <span className="repo-dropdown-title">{r.full_name}</span>
                                    {typeof r.private === 'boolean' && (
                                      <span className="repo-vis-badge">
                                        <span>{r.private ? 'Private' : 'Public'}</span>
                                      </span>
                                    )}
                                  </span>
                                  {active && (
                                    <svg className="repo-dropdown-check" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                                      <polyline points="20 6 9 17 4 12" />
                                    </svg>
                                  )}
                                </button>
                              );
                            })
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })()}

              {repositoryRecovery && openMenu !== 'repo' && !candidateRepository && <section className="repo-recovery-note" aria-labelledby="repo-recovery-title">
                <span className="repo-recovery-info" aria-hidden="true">ⓘ</span>
                <div className="repo-recovery-copy">
                  <h3 id="repo-recovery-title">Repository unavailable</h3>
                  <p>GitHub is connected. Reconnect to resume syncing.</p>
                </div>
                <button type="button" className="primary repo-reconnect-action" data-aqua-no-festival onClick={openRepositoryRecovery}>Reconnect</button>
              </section>}

              {authLogin && !destinationIssue?.recovery && <>
                {repositoryListStatus === 'loading' && <p className="card-sub" role="status">Loading repositories…</p>}
                {repositoryListStatus === 'failed' && (
                  <p className="card-sub" role="alert">{repositoryListError}{' '}
                    <button type="button" className="secondary" onClick={() => void loadRepositoryChoices()}>Retry</button>
                  </p>
                )}
                {canLinkRepository && (
                  <div className="repo-link-actions">
                    <p className="card-sub" id="repo-link-disclosure">
                      ⭐ Aqua syncs accepted solutions and replaces this branch’s root README. Public repositories share synced files with anyone.
                    </p>
                    <RepoMetadataChoice checked={linkRepoMetadata} disabled={switchingRepo} onChange={setLinkRepoMetadata}>
                      Replace the repository’s About description, website link, and topics
                    </RepoMetadataChoice>
                    <button type="button" className="btn-full" disabled={switchingRepo}
                      aria-describedby="repo-link-disclosure"
                      onClick={() => {
                        void switchRepository(candidateRepository);
                      }}
                      aria-busy={switchingRepo}>{switchingRepo
                        ? <RepositoryActivity label={s.repository ? 'Switching repository' : 'Linking repository'} />
                        : (s.repository ? 'Switch repository' : 'Link repository')}</button>
                  </div>
                )}
              </>}

              {repositoryRecovery && <>
                <label className="repo-field-label" htmlFor="recovery-branch">Branch</label>
                <select id="recovery-branch" className="repo-select-pill" value={candidateRepository ? recoveryBranch : s.branch || ''}
                  disabled={!candidateRepository || !recoveryBranches.length || switchingRepo}
                  onChange={event => setRecoveryBranch(event.target.value)}>
                  {!candidateRepository && <option value={s.branch || ''}>{s.branch || 'Select a branch'}</option>}
                  {candidateRepository && !recoveryBranches.length && <option value="">{repoError ? 'No branch selected' : 'Loading branches…'}</option>}
                  {recoveryBranches.map(branch => <option key={branch}>{branch}</option>)}
                </select>
                {canLinkRepository && <div className="repo-link-actions">
                  <p className="card-sub" id="repo-recovery-disclosure">Aqua manages the selected branch’s root README. Future solutions sent to public repositories are visible to anyone.</p>
                  <button type="button" className="btn-full" aria-describedby="repo-recovery-disclosure" aria-busy={switchingRepo} disabled={switchingRepo}
                    onClick={() => {
                      void switchRepository(candidateRepository, undefined, recoveryBranch);
                    }}>{switchingRepo ? <RepositoryActivity label="Reconnecting repository" /> : 'Confirm repository and branch'}</button>
                </div>}
                <p className="card-sub repo-pending-note">ⓘ Pending solutions stay with their original repository and branch.</p>
              </>}

              {s.repository && !destinationIssue?.recovery && <div className="repo-field-label" style={{ marginBottom: 0 }}>
                Branch
                <div className={`repo-select-wrap${openMenu === 'branch' ? ' open' : ''}`}>
                  {branches.length > 0 ? (
                    <>
                      <div className="repo-select-pill" style={{ cursor: 'default' }}>
                        <span className="repo-select-left">
                          <GitBranchIcon size={15} />
                          <span className="repo-select-text">{s.branch || 'main'}</span>
                        </span>
                      </div>
                      {/* eslint-disable-next-line no-constant-binary-expression */}
                      {false && (
                        <div className="repo-dropdown-menu" role="listbox">
                          {branches.map((b) => {
                            const active = (s?.branch || '') === b;
                            return (
                              <button
                                key={b}
                                type="button"
                                role="option"
                                aria-selected={active}
                                className={`repo-dropdown-item${active ? ' active' : ''}`}
                                onClick={() => {
                                  setOpenMenu(null);
                                  if (!active && s?.repository) void switchRepository(s.repository, undefined, b);
                                }}
                              >
                                <span className="repo-dropdown-left">
                                  <GitBranchIcon size={14} />
                                  <span className="repo-dropdown-title">{b}</span>
                                </span>
                                {active && (
                                  <svg className="repo-dropdown-check" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                                    <polyline points="20 6 9 17 4 12" />
                                  </svg>
                                )}
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </>
                  ) : (
                    <div className="repo-select-pill">
                      <div className="repo-select-left">
                        <GitBranchIcon size={15} />
                        <input
                          className="repo-pill-input"
                          key={s.branch || ''}
                          defaultValue={s.branch || ''}
                          onBlur={(event) => {
                            const branch = event.currentTarget.value.trim();
                            if (branch && branch !== s.branch && s.repository) void switchRepository(s.repository, undefined, branch);
                          }}
                          placeholder="main"
                        />
                      </div>
                    </div>
                  )}
                </div>
              </div>}
              {s.repository && !canLinkRepository ? (
                <>
                  <button
                    type="button"
                    className="repo-switch-modern-btn"
                    disabled={switchingRepo || githubRecovery}
                    onClick={() => {
                      setOpenMenu(null);
                      setRepoError('');
                      setRepoSearch('');
                      setSelectedSwitchRepo(s.repository || '');
                      setRepoSwitcherOpen(true);
                      if (repositoryListStatus !== 'ready' || repos.length === 0) {
                        void loadRepositoryChoices();
                      }
                    }}
                  >
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="m16 3 4 4-4 4" />
                      <path d="M20 7H4" />
                      <path d="m8 21-4-4 4-4" />
                      <path d="M4 17h16" />
                    </svg>
                    <span>{s.repository ? 'Switch Repository' : 'Select Repository'}</span>
                  </button>
                  <div className="repo-benefits-box">
                    <div className="repo-benefit-item">
                      <span className="repo-benefit-icon is-teal" aria-hidden="true">
                        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M20 7a9 9 0 0 0-15-2L2 8m0-5v5h5 M4 17a9 9 0 0 0 15 2l3-3m0 5v-5h-5" />
                        </svg>
                      </span>
                      <span>Automatically syncs your accepted solutions.</span>
                    </div>
                    <div className="repo-benefit-item">
                      <span className="repo-benefit-icon is-violet" aria-hidden="true">
                        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z" />
                          <path d="M14 2v6h6" />
                          <line x1="8" y1="13" x2="16" y2="13" />
                          <line x1="8" y1="17" x2="13" y2="17" />
                        </svg>
                      </span>
                      <span>Keeps your coding portfolio and README up to date.</span>
                    </div>
                    <div className="repo-benefit-item">
                      <span className="repo-benefit-icon is-green" aria-hidden="true">
                        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                          <line x1="6" y1="20" x2="6" y2="14" />
                          <line x1="12" y1="20" x2="12" y2="9" />
                          <line x1="18" y1="20" x2="18" y2="4" />
                        </svg>
                      </span>
                      <span>Helps build your GitHub contribution graph.</span>
                    </div>
                  </div>
                </>
              ) : !s.repository && !canLinkRepository ? (
                <>
                  <button
                    type="button"
                    className="repo-recovery-primary-btn"
                    style={{ margin: '10px 0 18px', padding: '12px 18px', fontSize: '13.5px' }}
                    disabled={!authLogin || switchingRepo || githubRecovery}
                    onClick={() => {
                      setRepoSection('existing');
                      setOpenMenu(null);
                      setRepoError('');
                      setRepoSearch('');
                      setSelectedSwitchRepo('');
                      setRepoSwitcherOpen(true);
                      if (repositoryListStatus !== 'ready' || repos.length === 0) {
                        void loadRepositoryChoices();
                      }
                    }}
                  >
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="M3 7V5a2 2 0 0 1 2-2h4l3 3h7a2 2 0 0 1 2 2v2M3 7v12a2 2 0 0 0 2 2h13a2 2 0 0 0 2-1.5L23 10H7L3 19" />
                    </svg>
                    <span>Select Repository</span>
                  </button>
                  <div className="gh-oauth-box" style={{ marginTop: '12px' }}>
                  <div className="gh-oauth-body">
                    <div className="gh-oauth-title" style={{ display: 'flex', alignItems: 'center', gap: '7px', marginBottom: '10px' }}>
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#0284c7" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z" />
                      </svg>
                      <span>Choose your sync destination</span>
                    </div>
                    <div className="aqua-guide-timeline">
                      <div className="aqua-guide-step is-choice">
                        <span className="gh-oauth-step-num">1</span>
                        <div className="aqua-guide-choice-card">
                          <div className="aqua-guide-choice-row">
                            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#38bdf8" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                              <path d="m6 14 1.5-2.9A2 2 0 0 1 9.24 10H20a2 2 0 0 1 1.94 2.5l-1.54 6a2 2 0 0 1-1.95 1.5H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h3.9a2 2 0 0 1 1.69.9l.81 1.2a2 2 0 0 0 1.67.9H18a2 2 0 0 1 2 2v2" />
                            </svg>
                            <strong>Select an existing repository</strong>
                          </div>
                          <div className="aqua-guide-or" aria-hidden="true">
                            <span>OR</span>
                          </div>
                          <div className="aqua-guide-choice-row">
                            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ color: '#38bdf8' }}>
                              <path d="M12 20H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h3.5l2.5 3h8a2 2 0 0 1 2 2v2H3" />
                              <path d="M18 14v8" />
                              <path d="M14 18h8" />
                            </svg>
                            <strong>Create a new repository</strong>
                          </div>
                        </div>
                      </div>
                      <div className="aqua-guide-step">
                        <span className="gh-oauth-step-num">2</span>
                        <span className="aqua-guide-icon-box" aria-hidden="true">
                          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ color: '#38bdf8' }}>
                            <circle cx="6" cy="5" r="3" />
                            <circle cx="6" cy="19" r="3" />
                            <circle cx="18" cy="5" r="3" />
                            <path d="M6 8v8m12-8c0 6-12 2-12 8" />
                          </svg>
                        </span>
                        <div className="aqua-guide-copy">
                          <strong>Choose your branch</strong>
                          <span>Select the branch where Aqua will sync your solutions.</span>
                        </div>
                      </div>
                      <div className="aqua-guide-step">
                        <span className="gh-oauth-step-num">3</span>
                        <span className="aqua-guide-icon-box" aria-hidden="true">
                          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ color: '#38bdf8' }}>
                            <path d="M20 7a9 9 0 0 0-15-2L2 8m0-5v5h5 M4 17a9 9 0 0 0 15 2l3-3m0 5v-5h-5" />
                          </svg>
                        </span>
                        <div className="aqua-guide-copy">
                          <strong>Automatic sync</strong>
                          <span>Aqua syncs your accepted solutions automatically.</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
                </>
              ) : null}
            </div>
          )}

          {destinationIssue && !destinationIssue.recovery && <div className="repo-check-note" role="status">
            <p>{destinationIssue.error}</p>
            <button type="button" className="secondary" disabled={checkingDestination} onClick={() => void recheckDestination()}>
              {checkingDestination ? 'Checking…' : 'Check connection'}
            </button>
          </div>}
          {githubRecovery && <p className="card-sub" role="status">Reconnect GitHub above to resume syncing. Your repository selection and pending solutions are saved.</p>}
          {recoverySuccess && <p className="ok repo-create-success" role="status">Repository reconnected successfully!</p>}
          {repositorySwitched && <p className="ok repo-create-success" role="status">Repository switched successfully!</p>}
          {repoError && !(repositoryRecovery && !repoSwitcherOpen) && <p className="bad" role="alert">{repoError}</p>}
          {createdRepo && createdRepo === s.repository && (
            <p className="ok repo-create-success" role="status">
              <span aria-hidden="true">✅</span> Repository created and selected.
            </p>
          )}
        </section>

        {(() => {
          const isProgressQualified = Boolean(achievements?.snapshot?.dashboardUnlocked) ||
            (achievements?.snapshot?.solved ?? 0) >= INTRODUCTORY_CODING_DAYS_THRESHOLD ||
            (achievements?.snapshot?.codingDays ?? 0) >= INTRODUCTORY_CODING_DAYS_THRESHOLD;
          const showProgressCard = isProgressQualified && !progressHidden;
          const hideProgress = () => {
            setProgressHidden(true);
            try { localStorage.setItem('aqua:progress-hidden', '1'); } catch {}
          };
          const reopenProgress = () => {
            setProgressHidden(false);
            setProgressCollapsed(false);
            try { localStorage.removeItem('aqua:progress-hidden'); } catch {}
          };
          return (
            <>
              <section
                id="sync-organization"
                className={`card sync-org-card${showProgressCard ? ' is-split' : ''}${highlightSyncOrg ? ' onboarding-highlight' : ''}`}
                style={showProgressCard ? undefined : { gridColumn: '1 / -1' }}
              >
                <div className="card-head">
                  <div className="card-head-left">
                    <span className="card-icon-badge" aria-hidden="true">
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M21 12a9 9 0 0 0-9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
                        <path d="M3 3v5h5" />
                        <path d="M3 12a9 9 0 0 0 9 9 9.75 9.75 0 0 0 6.74-2.74L21 16" />
                        <path d="M16 16h5v5" />
                      </svg>
                    </span>
                    <div>
                      <h2>Sync &amp; Organization</h2>
                      {showProgressCard && <p className="card-sub">Sync, organization and in-platform indicators — everything about Aqua.</p>}
                    </div>
                  </div>
                  <div className="aqua-progress-head-actions">
                    <CardStatusPill ok={syncReady} tone={syncReady ? 'ok' : 'warning'} label={syncReady ? 'Connected' : 'Setup needed'} />
                  </div>
                </div>

                {(
                  <>
                    {showProgressCard && (
                      <div className="aqua-inner-tabs" role="tablist" aria-label="Sync and organization views">
                        <button type="button" role="tab" aria-selected={syncOrgTab === 'overview'} className={`aqua-inner-tab${syncOrgTab === 'overview' ? ' is-active' : ''}`} onClick={() => setSyncOrgTab('overview')}>
                          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                            <polygon points="12 2 2 7 12 12 22 7 12 2" />
                            <polyline points="2 17 12 22 22 17" />
                            <polyline points="2 12 12 17 22 12" />
                          </svg>
                          <span>Overview</span>
                        </button>
                        <button type="button" role="tab" aria-selected={syncOrgTab === 'pill'} className={`aqua-inner-tab${syncOrgTab === 'pill' ? ' is-active' : ''}`} onClick={() => setSyncOrgTab('pill')}>
                          <svg width="14" height="14" viewBox="0 0 24 24" fill="#facc15" aria-hidden="true">
                            <path d="M11 2.5 13.1 8.9 19.5 11l-6.4 2.1L11 19.5l-2.1-6.4L2.5 11l6.4-2.1L11 2.5Z" />
                            <path d="M19.5 2.5 20.3 4.7 22.5 5.5l-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8.8-2.2Z" />
                          </svg>
                          <span>Aqua Pill</span>
                        </button>
                        <button type="button" role="tab" aria-selected={syncOrgTab === 'structure'} className={`aqua-inner-tab${syncOrgTab === 'structure' ? ' is-active' : ''}`} onClick={() => setSyncOrgTab('structure')}>
                          <svg width="14" height="14" viewBox="0 0 24 24" fill="#fbbf24" aria-hidden="true">
                            <path d="M2 6.5A2.5 2.5 0 0 1 4.5 4h4.17a2 2 0 0 1 1.42.59L11.5 6H19.5A2.5 2.5 0 0 1 22 8.5v9A2.5 2.5 0 0 1 19.5 20h-15A2.5 2.5 0 0 1 2 17.5v-11Z" />
                          </svg>
                          <span>Repo Structure</span>
                        </button>
                      </div>
                    )}

                    {(!showProgressCard || syncOrgTab === 'overview') && (
                      <>
                        <div className={`sync-platforms-grid${showProgressCard ? ' is-split' : ''}`}>
                          {(showProgressCard && !showAllSplitPlatforms ? PLATFORMS.slice(0, 4) : PLATFORMS).map((p) => (
                            <a
                              key={p.id}
                              href={p.url}
                              target="_blank"
                              rel="noreferrer"
                              className="sync-platform-card"
                              title={`Open ${p.label}`}
                              style={{ textDecoration: 'none', color: 'inherit', cursor: 'pointer' }}
                            >
                              <div className="sync-platform-left">
                                <span
                                  style={{
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    width: '30px',
                                    height: '30px',
                                    borderRadius: '9px',
                                    background: p.tileBg,
                                    color: p.tileColor,
                                    flexShrink: 0,
                                    overflow: 'hidden',
                                    boxShadow: `0 4px 12px ${p.color}38`,
                                  }}
                                >
                                  {p.svg}
                                </span>
                                <div className="sync-platform-info">
                                  <span className="sync-platform-name">{p.label}</span>
                                  {syncReady && (
                                    <span className="sync-platform-status" title="Ready to sync accepted solutions to your linked repository">
                                      <span className="sync-platform-dot" aria-hidden="true" /> Ready to sync
                                    </span>
                                  )}
                                </div>
                              </div>
                            </a>
                          ))}
                        </div>
                        {showProgressCard && PLATFORMS.length > 4 && (
                          <div style={{ display: 'flex', justifyContent: 'center', margin: '4px 0 12px' }}>
                            <button
                              type="button"
                              className="aqua-platforms-toggle-btn"
                              onClick={() => setShowAllSplitPlatforms((v) => !v)}
                              aria-expanded={showAllSplitPlatforms}
                            >
                              <span>{showAllSplitPlatforms ? 'Show fewer platforms' : `Show all ${PLATFORMS.length} platforms`}</span>
                              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" style={{ transform: showAllSplitPlatforms ? 'rotate(180deg)' : undefined, transition: 'transform 180ms ease' }} aria-hidden="true">
                                <polyline points="6 9 12 15 18 9" />
                              </svg>
                            </button>
                          </div>
                        )}

                        <div className={`sync-auto-panel${showProgressCard ? ' is-split' : ''}`}>
                          <div>
                            <div className="sync-auto-head">
                              <span className="sync-auto-title">Handled automatically for you</span>
                              <span className="sync-automated-pill">
                                <svg className="sync-automated-sparkle" width="12" height="12" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                                  <defs>
                                    <linearGradient id="aquaAutoSpark" x1="2" y1="2" x2="22" y2="22" gradientUnits="userSpaceOnUse">
                                      <stop offset="0%" stopColor="#0ea5e9" />
                                      <stop offset="55%" stopColor="#2563eb" />
                                      <stop offset="100%" stopColor="#6366f1" />
                                    </linearGradient>
                                  </defs>
                                  <path
                                    d="M11 2.5 13.1 8.9 19.5 11l-6.4 2.1L11 19.5l-2.1-6.4L2.5 11l6.4-2.1L11 2.5Z"
                                    fill="url(#aquaAutoSpark)"
                                  />
                                  <path
                                    d="M19.5 2.5 20.3 4.7 22.5 5.5l-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8.8-2.2Z"
                                    fill="#38bdf8"
                                  />
                                </svg>
                                <span className="sync-automated-text">AUTOMATED</span>
                              </span>
                            </div>
                            <div className="sync-feature-list" style={{ gap: '12px' }}>
                              {[
                                {
                                  title: 'Automatically syncs accepted solutions',
                                  desc: 'Saves your accepted code to GitHub across supported coding platforms.',
                                  color: '#22d3ee',
                                  icon: (
                                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round">
                                      <polyline points="16.5 17.5 22 12 16.5 6.5" />
                                      <polyline points="7.5 6.5 2 12 7.5 17.5" />
                                      <line x1="14" y1="4.5" x2="10" y2="19.5" />
                                    </svg>
                                  ),
                                },
                                {
                                  title: 'Intelligently organizes your solutions',
                                  desc: 'Organizes solutions by platform, problem and programming language.',
                                  color: '#facc15',
                                  icon: (
                                    <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor">
                                      <path d="M2 6.5A2.5 2.5 0 0 1 4.5 4h4.17a2 2 0 0 1 1.42.59L11.5 6H19.5A2.5 2.5 0 0 1 22 8.5v9A2.5 2.5 0 0 1 19.5 20h-15A2.5 2.5 0 0 1 2 17.5v-11Z" />
                                    </svg>
                                  ),
                                },
                                {
                                  title: 'Prevents duplicates and preserves progress',
                                  desc: 'Avoids duplicate solutions while preserving your original solve dates.',
                                  color: '#22c55e',
                                  icon: (
                                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
                                      <path d="M12 2.2 4.5 5.3v6.1c0 5 3.2 9.4 7.5 10.8 4.3-1.4 7.5-5.8 7.5-10.8V5.3L12 2.2Z" fill="#22c55e" />
                                      <path d="m8.6 12.2 2.3 2.3 4.8-4.9" stroke="#ffffff" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
                                    </svg>
                                  ),
                                },
                                {
                                  title: 'Builds and maintains your coding portfolio',
                                  desc: 'Automatically updates your README with coding progress and organized solution links.',
                                  color: '#c084fc',
                                  icon: (
                                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                                      <path d="M2.5 5.5A2.5 2.5 0 0 1 5 3h4.5A2.5 2.5 0 0 1 12 5.5v14.8a3.2 3.2 0 0 0-2.5-1.2H5a2.5 2.5 0 0 1-2.5-2.5V5.5Z" />
                                      <path d="M21.5 5.5A2.5 2.5 0 0 0 19 3h-4.5A2.5 2.5 0 0 0 12 5.5v14.8a3.2 3.2 0 0 1 2.5-1.2H19a2.5 2.5 0 0 0 2.5-2.5V5.5Z" />
                                    </svg>
                                  ),
                                },
                              ].map(({ title, desc, color, icon }) => (
                                <div key={title} className="sync-feature-item" style={{ alignItems: 'center', gap: '12px' }}>
                                  <svg width="19" height="19" viewBox="0 0 24 24" fill="#16a34a" aria-hidden="true" style={{ flexShrink: 0 }}>
                                    <circle cx="12" cy="12" r="10" />
                                    <path d="m8.5 12.2 2.3 2.3 4.7-5" fill="none" stroke="#ffffff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
                                  </svg>
                                  <span aria-hidden="true" style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: '26px', color, flexShrink: 0 }}>
                                    {icon}
                                  </span>
                                  <div style={{ display: 'flex', flexDirection: 'column', gap: '2px', minWidth: 0 }}>
                                    <span className="sync-feature-strong" style={{ display: 'block' }}>{title}</span>
                                    <span className="sync-feature-desc" style={{ display: 'block', lineHeight: 1.4 }}>{desc}</span>
                                  </div>
                                </div>
                              ))}
                            </div>
                          </div>

                          {!showProgressCard && (
                            <div className="repo-tree-box">
                              <div className="repo-tree-head">
                                <span className="repo-tree-label">REPO STRUCTURE</span>
                                <span className="repo-tree-branch">{s.branch || 'main'}</span>
                              </div>
                              <div className="repo-tree-lines">
                                <div>📁 Repository/</div>
                                <div><span className="repo-tree-branch-dim" style={{ color: '#38bdf8' }}>{'├─ '}</span>📁 .aqua/</div>
                                <div><span className="repo-tree-branch-dim" style={{ color: '#38bdf8' }}>{'├─ '}</span>📁 LeetCode/</div>
                                <div><span className="repo-tree-branch-dim" style={{ color: '#38bdf8' }}>{'│  └─ '}</span>📁 0001-two-sum/</div>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
                                  <span className="repo-tree-branch-dim" style={{ color: '#38bdf8' }}>{'│     └─ '}</span>
                                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#38bdf8" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ flexShrink: 0 }}>
                                    <polyline points="16 18 22 12 16 6" />
                                    <polyline points="8 6 2 12 8 18" />
                                    <line x1="14" y1="4" x2="10" y2="20" />
                                  </svg>
                                  <span style={{ color: '#38bdf8' }}>solution.py</span>
                                </div>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
                                  <span className="repo-tree-branch-dim" style={{ color: '#38bdf8' }}>{'└─ '}</span>
                                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#cbd5e1" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ flexShrink: 0 }}>
                                    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                                    <polyline points="14 2 14 8 20 8" />
                                    <line x1="16" y1="13" x2="8" y2="13" />
                                    <line x1="16" y1="17" x2="8" y2="17" />
                                  </svg>
                                  <span style={{ color: '#e2e8f0' }}>README.md</span>
                                </div>
                              </div>
                            </div>
                          )}
                        </div>
                      </>
                    )}

                    {showProgressCard && syncOrgTab === 'pill' && (
                      <div className="aqua-progress-panel">
                        <div className="aqua-progress-box aqua-pill-guide-box">
                          <div className="aqua-pill-guide-head">
                            <img src="/images/brand/aqua-icon.png" alt="Aqua" width={28} height={28} style={{ borderRadius: '8px', flexShrink: 0 }} />
                            <span className="aqua-pill-head-sep" aria-hidden="true" />
                            <div>
                              <strong><span style={{ color: '#38bdf8', fontStyle: 'italic' }}>Aqua Pill</span> — In-Platform Indicators</strong>
                              <span className="aqua-progress-muted" style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                                <span aria-hidden="true">⚡</span>
                                <span>See what Aqua is doing in real time while you solve.</span>
                              </span>
                            </div>
                          </div>

                          <div className="aqua-pill-guide-list">
                            {[
                              {
                                num: 1,
                                title: 'Collapsed',
                                desc: 'Stays out of your way while you code.',
                                text: '',
                                bg: 'linear-gradient(135deg, #0c4a6e, #0f172a)',
                                border: 'rgba(186, 230, 253, 0.72)',
                                collapsed: true,
                                iconColor: '#cbd5e1',
                                icon: (
                                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
                                    <path d="M8 3H5a2 2 0 0 0-2 2v3" />
                                    <path d="M21 8V5a2 2 0 0 0-2-2h-3" />
                                    <path d="M3 16v3a2 2 0 0 0 2 2h3" />
                                    <path d="M16 21h3a2 2 0 0 0 2-2v-3" />
                                  </svg>
                                ),
                              },
                              {
                                num: 2,
                                title: 'Ready to sync',
                                desc: 'Waiting for an accepted solution.',
                                text: 'Ready when you are. 👍',
                                bg: 'linear-gradient(135deg, #0e7490, #0284c7)',
                                border: 'rgba(56, 189, 248, 0.75)',
                                iconColor: '#22c55e',
                                icon: (
                                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                                    <polygon points="6 3 20 12 6 21 6 3" />
                                  </svg>
                                ),
                              },
                              {
                                num: 3,
                                title: 'Focus on coding',
                                desc: 'Appears when you click the idle pill.',
                                text: "Focus on solving. I'll handle the sync. 🤝",
                                bg: 'linear-gradient(135deg, #6d28d9, #4f46e5)',
                                border: 'rgba(196, 181, 253, 0.75)',
                                iconColor: '#a78bfa',
                                icon: (
                                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
                                    <polyline points="16 18 22 12 16 6" />
                                    <polyline points="8 6 2 12 8 18" />
                                    <line x1="14" y1="4" x2="10" y2="20" />
                                  </svg>
                                ),
                              },
                              {
                                num: 4,
                                title: 'Previously solved',
                                desc: 'Recognises a previously solved problem.',
                                text: '✓ Already Solved',
                                bg: 'linear-gradient(135deg, #a16207, #ca8a04)',
                                border: 'rgba(250, 204, 21, 0.8)',
                                iconColor: '#facc15',
                                icon: (
                                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
                                    <polygon points="12 2 2 7 12 12 22 7 12 2" />
                                    <polyline points="2 17 12 22 22 17" />
                                    <polyline points="2 12 12 17 22 12" />
                                  </svg>
                                ),
                              },
                              {
                                num: 5,
                                title: 'Sync in progress',
                                desc: 'Saving your accepted code to GitHub.',
                                text: 'Syncing...',
                                bg: 'linear-gradient(135deg, #0369a1, #2563eb)',
                                border: 'rgba(96, 165, 250, 0.8)',
                                syncing: true,
                                iconColor: '#38bdf8',
                                icon: (
                                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                                    <path d="M21 12a9 9 0 1 1-2.64-6.36" />
                                    <polyline points="21 3 21 9 15 9" />
                                  </svg>
                                ),
                              },
                              {
                                num: 6,
                                title: 'Successfully synced',
                                desc: 'Your solution is safely saved to GitHub.',
                                text: '✓ Synced 🎉',
                                bg: 'linear-gradient(135deg, #047857, #16a34a)',
                                border: 'rgba(74, 222, 128, 0.8)',
                                iconColor: '#22c55e',
                                icon: (
                                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                                    <circle cx="12" cy="12" r="10" />
                                    <path d="m9 12 2 2 4-4" />
                                  </svg>
                                ),
                              },
                            ].map((row) => (
                              <div key={row.num} className="aqua-pill-guide-row">
                                <span className="aqua-pill-guide-num" aria-hidden="true">{row.num}</span>
                                <div className="aqua-pill-guide-preview">
                                  <span
                                    className={`aqua-pill-sample${row.collapsed ? ' is-collapsed' : ''}`}
                                    style={{ background: row.bg, borderColor: row.border }}
                                  >
                                    <img src="/images/brand/aqua-icon.png" alt="" width={18} height={18} style={{ borderRadius: '9999px', flexShrink: 0 }} />
                                    {row.syncing && (
                                      <svg className="aqua-pill-spin" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                                        <path d="M21 12a9 9 0 1 1-2.64-6.36" />
                                        <polyline points="21 3 21 9 15 9" />
                                      </svg>
                                    )}
                                    {!row.collapsed && <span>{row.text}</span>}
                                  </span>
                                </div>
                                <span className="aqua-pill-guide-sep" aria-hidden="true" />
                                <span className="aqua-pill-guide-icon" style={{ color: row.iconColor }} aria-hidden="true">{row.icon}</span>
                                <div className="aqua-pill-guide-copy">
                                  <strong>{row.title}</strong>
                                  <span>{row.desc}</span>
                                </div>
                              </div>
                            ))}
                          </div>
                          <div className="aqua-pill-festival-strip">
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="#facc15" aria-hidden="true" style={{ flexShrink: 0 }}>
                              <path d="M11 2.5 13.1 8.9 19.5 11l-6.4 2.1L11 19.5l-2.1-6.4L2.5 11l6.4-2.1L11 2.5Z" />
                            </svg>
                            <span style={{ whiteSpace: 'nowrap' }}>
                              Automatically adapts to <strong style={{ color: '#38bdf8' }}>20 festival themes</strong> (Christmas, Diwali &amp; more).
                            </span>
                          </div>
                        </div>
                      </div>
                    )}

                    {showProgressCard && syncOrgTab === 'structure' && (
                      <div className="aqua-progress-panel">
                        <div className="repo-tree-box">
                          <div className="repo-tree-head">
                            <span className="repo-tree-label" style={{ display: 'inline-flex', alignItems: 'center', gap: '7px', textTransform: 'none', letterSpacing: 'normal', fontSize: '13px', fontWeight: 700, color: '#f8fafc' }}>
                              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#facc15" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                                <rect x="9" y="2" width="6" height="5" rx="1" />
                                <rect x="2" y="17" width="6" height="5" rx="1" />
                                <rect x="16" y="17" width="6" height="5" rx="1" />
                                <path d="M12 7v5" />
                                <path d="M5 17v-3a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v3" />
                              </svg>
                              <span>Repository Structure</span>
                            </span>
                            <span className="repo-tree-branch">{s.branch || 'main'}</span>
                          </div>
                          <div className="repo-tree-lines">
                            <div>📁 {s.repository || 'Repository'}/</div>
                            <div><span className="repo-tree-branch-dim" style={{ color: '#38bdf8' }}>{'├─ '}</span>📁 .aqua/ <span className="aqua-progress-muted">(metadata &amp; catalog)</span></div>
                            <div><span className="repo-tree-branch-dim" style={{ color: '#38bdf8' }}>{'├─ '}</span>📁 LeetCode/</div>
                            <div><span className="repo-tree-branch-dim" style={{ color: '#38bdf8' }}>{'│  └─ '}</span>📁 0001-two-sum/</div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
                              <span className="repo-tree-branch-dim" style={{ color: '#38bdf8' }}>{'│     └─ '}</span>
                              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#38bdf8" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ flexShrink: 0 }}>
                                <polyline points="16 18 22 12 16 6" />
                                <polyline points="8 6 2 12 8 18" />
                                <line x1="14" y1="4" x2="10" y2="20" />
                              </svg>
                              <span style={{ color: '#38bdf8' }}>solution.py</span>
                            </div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
                              <span className="repo-tree-branch-dim" style={{ color: '#38bdf8' }}>{'└─ '}</span>
                              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#cbd5e1" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ flexShrink: 0 }}>
                                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                                <polyline points="14 2 14 8 20 8" />
                                <line x1="16" y1="13" x2="8" y2="13" />
                                <line x1="16" y1="17" x2="8" y2="17" />
                              </svg>
                              <span style={{ color: '#e2e8f0' }}>README.md</span>
                            </div>
                          </div>
                        </div>

                        <div className="aqua-progress-box aqua-repo-guide-box">
                          <div className="aqua-repo-guide-head">
                            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#facc15" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ flexShrink: 0 }}>
                              <path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z" />
                              <path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z" />
                            </svg>
                            <div>
                              <strong>Understanding Your Repository</strong>
                              <span className="aqua-progress-muted">Everything organised automatically by Aqua.</span>
                            </div>
                          </div>

                          <div className="aqua-repo-guide-list">
                            {[
                              {
                                title: '.aqua/',
                                desc: "Stores Aqua's progress metadata and problem catalogue.",
                                color: '#22d3ee',
                                bg: 'rgba(34, 211, 238, 0.14)',
                                icon: (
                                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
                                    <polygon points="12 2 2 7 12 12 22 7 12 2" />
                                    <polyline points="2 17 12 22 22 17" />
                                    <polyline points="2 12 12 17 22 12" />
                                  </svg>
                                ),
                              },
                              {
                                title: 'Platform folders',
                                desc: 'Keeps solutions organised by coding platform and problem.',
                                color: '#facc15',
                                bg: 'rgba(250, 204, 21, 0.14)',
                                icon: (
                                  <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
                                    <path d="M2 6.5A2.5 2.5 0 0 1 4.5 4h4.17a2 2 0 0 1 1.42.59L11.5 6H19.5A2.5 2.5 0 0 1 22 8.5v9A2.5 2.5 0 0 1 19.5 20h-15A2.5 2.5 0 0 1 2 17.5v-11Z" />
                                  </svg>
                                ),
                              },
                              {
                                title: 'Solution files',
                                desc: 'Preserves your accepted code in its programming language.',
                                color: '#38bdf8',
                                bg: 'rgba(56, 189, 248, 0.14)',
                                icon: (
                                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
                                    <polyline points="16 18 22 12 16 6" />
                                    <polyline points="8 6 2 12 8 18" />
                                    <line x1="14" y1="4" x2="10" y2="20" />
                                  </svg>
                                ),
                              },
                              {
                                title: 'README.md',
                                desc: 'Showcases your coding progress and organised solutions.',
                                color: '#c084fc',
                                bg: 'rgba(192, 132, 252, 0.14)',
                                icon: (
                                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
                                    <path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z" />
                                    <path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z" />
                                  </svg>
                                ),
                              },
                            ].map((item) => (
                              <div key={item.title} className="aqua-repo-guide-row">
                                <span className="aqua-repo-guide-icon" style={{ color: item.color, background: item.bg }} aria-hidden="true">
                                  {item.icon}
                                </span>
                                <div className="aqua-repo-guide-copy">
                                  <strong>{item.title}</strong>
                                  <span>{item.desc}</span>
                                </div>
                              </div>
                            ))}
                          </div>

                          <div className="aqua-repo-ownership">
                            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#22c55e" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                              <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                              <path d="m9 12 2 2 4-4" />
                            </svg>
                            <span>Your code. Your repository. Your control.</span>
                          </div>
                        </div>
                      </div>
                    )}
                  </>
                )}
              </section>

              {showProgressCard && (
                <YourProgressCard
                  snapshot={{
                    solved: achievements?.snapshot?.solved ?? 0,
                    currentStreak: achievements?.snapshot?.currentStreak ?? 0,
                    longestStreak: achievements?.snapshot?.longestStreak ?? 0,
                    easy: difficultyCounts.easy,
                    medium: difficultyCounts.medium,
                    hard: difficultyCounts.hard,
                  }}
                  activity={dashboardProgress.activity}
                  records={achievements?.records}
                  next={achievements?.next}
                  branch={s.branch || 'main'}
                  repository={s.repository}
                  userName={authDisplayName || authLogin}
                  collapsed={progressCollapsed}
                  onToggleCollapse={() => setProgressCollapsed((c) => !c)}
                  onHide={hideProgress}
                  onOpenShare={() => void openShareCard()}
                  onClaimAchievement={async () => {
                    const result = await msg({ type: 'CLAIM_ACHIEVEMENT', visible: document.visibilityState === 'visible' });
                    return result?.event;
                  }}
                  onAcknowledgeAchievement={(id) => { void msg({ type: 'ACK_ACHIEVEMENT', id }); }}
                  showNewBadge={isProgressQualified && !progressHidden}
                />
              )}
            </>
          );
        })()}
      </div>

      {(notice || error) && (
        <div className="options-footer">
          {notice && <p className="ok">{notice}</p>}
          {error && <p className="bad">{error}</p>}
        </div>
      )}

      <MoreFromTechBoy enabled={syncReady && !repositoryRecovery} />

      <footer className="dev-footer">
        <div className="dev-footer-brand">
          <div className="dev-footer-logo-wrap">
            <img
              src="/images/brand/aqua-logo.png"
              alt="Aqua"
              width={116}
              height={44}
              className="dev-footer-logo"
              style={{ objectFit: 'contain' }}
            />
          </div>
          <div className="dev-footer-info">
            <div className="dev-footer-sub dev-footer-sub-wrap">
              <span className="dev-footer-sub-icons" aria-hidden="true">
                <span className="dev-footer-star">✦</span>
                <span className="dev-footer-emoji">👨‍💻</span>
              </span>
              <span className="dev-footer-sub-lines">
                <span className="dev-footer-sub-line">
                  <span>Built by an</span>
                  <IndiaFlag className="dev-footer-flag" />
                  <span>Indian student developer —</span>
                </span>
                <span className="dev-footer-sub-line">
                  <span>A student never wants your data.</span>
                  <MonochromeLock className="dev-footer-lock" size={11} />
                </span>
              </span>
            </div>
          </div>
        </div>

        <div className="dev-footer-divider" aria-hidden="true" />

        <div className="dev-footer-col">
          <div className="dev-footer-col-label">
            <span aria-hidden="true">⭐</span>
            <span>Support Aqua</span>
          </div>
          <div className="dev-footer-btn-row">
            <a
              href={aquaChromeWebStoreUrl}
              target="_blank"
              rel="noreferrer"
              title="Aqua on the Chrome Web Store"
              className="dev-footer-pill dev-footer-pill-cws"
            >

              <img src="/images/ui/chrome-web-store.png" alt="" width="20" height="20" />
              <span className="dev-footer-cws-text">
                <span>Chrome</span>
                <span>Web Store</span>
              </span>
            </a>
            <a
              href="https://github.com/chimataraghuram/Aqua"
              target="_blank"
              rel="noreferrer"
              title="Star Aqua on GitHub"
              className="dev-footer-pill"
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <path d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0 1 12 6.844a9.59 9.59 0 0 1 2.504.337c1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0 0 22 12.017C22 6.484 17.522 2 12 2Z" />
              </svg>
              <span>GitHub</span>
            </a>
            <button
              type="button"
              className={`dev-footer-pill dev-footer-pill-share${shareCopied ? ' is-copied' : ''}`}
              onClick={() => void shareAqua()}
              title={shareCopied ? 'Aqua link copied' : 'Share Aqua'}
              aria-label={shareCopied ? 'Aqua link copied to clipboard' : 'Share Aqua'}
            >
              {shareCopied ? (
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <polyline points="20 6 9 17 4 12" />
                </svg>
              ) : (
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <circle cx="18" cy="5" r="3" />
                  <circle cx="6" cy="12" r="3" />
                  <circle cx="18" cy="19" r="3" />
                  <path d="m8.6 10.7 6.8-4" />
                  <path d="m8.6 13.3 6.8 4" />
                </svg>
              )}
              <span aria-live="polite">{shareCopied ? 'Link copied' : 'Share Aqua'}</span>
            </button>
          </div>
        </div>

        <div className="dev-footer-divider" aria-hidden="true" />

        <div className="dev-footer-col">
          <div className="dev-footer-col-label dev-footer-col-label-stack">
            <span>Everyone is welcome</span>
            <span>to contribute!</span>
          </div>
          <a
            className="dev-footer-pill dev-footer-pill-contribute"
            href="https://github.com/chimataraghuram/Aqua"
            target="_blank"
            rel="noreferrer"
          >
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#0284c7" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <circle cx="6" cy="6" r="2.5" />
              <circle cx="6" cy="18" r="2.5" />
              <circle cx="18" cy="9" r="2.5" />
              <path d="M6 8.5v7" />
              <path d="M6 12c0 0 3 0 6-1.5s4.5-1.5 3.5-1.5" />
            </svg>
            <span>Contribute</span>
          </a>
        </div>

        <div className="dev-footer-divider" aria-hidden="true" />

        <div className="dev-footer-col dev-footer-contact">
          <div className="dev-footer-contact-heading">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
              <path d="M8 10h.01" />
              <path d="M12 10h.01" />
              <path d="M16 10h.01" />
            </svg>
            <span>CONTACT ME</span>
          </div>
          <div className="dev-footer-socials">
            <a className="feedback-fab feedback-fab-gmail" href="https://mail.google.com/mail/?view=cm&amp;fs=1&amp;to=techboy02a%40gmail.com"
              target="_blank" rel="noreferrer" aria-label="Compose email in Gmail" title="Gmail">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M3 18V6" stroke="#4285f4" /><path d="M21 18V6" stroke="#34a853" />
                <path d="m3 6 9 7 9-7" stroke="#ea4335" />
              </svg>
              <span className="feedback-fab-label">Mail</span>
            </a>
            <a
              href={aquaIdentity.product}
              target="_blank"
              rel="noreferrer"
              title="Website"
              aria-label="Aqua Website"
              className="feedback-fab"
              style={{ color: '#38bdf8' }}
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <circle cx="12" cy="12" r="10" />
                <path d="M2 12h20" />
                <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
              </svg>
              <span className="feedback-fab-label">Website</span>
            </a>
            <a
              href="https://github.com/chimataraghuram"
              target="_blank"
              rel="noreferrer"
              title="GitHub"
              aria-label="GitHub"
              className="feedback-fab feedback-fab-github"
            >
              <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <path d="M12 0C5.37 0 0 5.37 0 12c0 5.31 3.435 9.795 8.205 11.385.6.105.825-.255.825-.57 0-.285-.015-1.23-.015-2.235-3.015.555-3.795-.735-4.035-1.41-.135-.345-.72-1.41-1.23-1.695-.42-.225-1.02-.78-.015-.795.945-.015 1.62.87 1.845 1.23 1.08 1.815 2.805 1.305 3.495.99.105-.78.42-1.305.765-1.605-2.67-.3-5.46-1.335-5.46-5.925 0-1.305.465-2.385 1.23-3.225-.12-.3-.54-1.53.12-3.18 0 0 1.005-.315 3.3 1.23.96-.27 1.98-.405 3-.405s2.04.135 3 .405c2.295-1.56 3.3-1.23 3.3-1.23.66 1.65.24 2.88.12 3.18.765.84 1.23 1.905 1.23 3.225 0 4.605-2.805 5.625-5.475 5.925.435.375.81 1.095.81 2.22 0 1.605-.015 2.895-.015 3.3 0 .315.225.69.825.57A12.02 12.02 0 0 0 24 12c0-6.63-5.37-12-12-12z" />
              </svg>
              <span className="feedback-fab-label">GitHub</span>
            </a>
            <a
              href="https://www.linkedin.com/in/chimataraghuram"
              target="_blank"
              rel="noreferrer"
              title="LinkedIn"
              aria-label="LinkedIn"
              className="feedback-fab feedback-fab-linkedin"
            >
              <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.88 8.56a1.68 1.68 0 0 0 1.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 0 0-1.69 1.69c0 .93.76 1.68 1.69 1.68m1.39 9.94v-8.37H5.5v8.37h2.77z" />
              </svg>
              <span className="feedback-fab-label">LinkedIn</span>
            </a>
            <button
              type="button"
              className="feedback-fab"
              aria-label="Send Feedback"
              title="Feedback"
              onClick={() => setFeedbackModalOpen(true)}
            >
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
              </svg>
              <span className="feedback-fab-label">Feedback</span>
            </button>
          </div>
        </div>
      </footer>
      <DashboardFeedbackModal open={feedbackModalOpen} onClose={() => setFeedbackModalOpen(false)} />
      <p
        style={{
          textAlign: 'center',
          color: '#ef4444',
          fontWeight: 700,
          fontSize: '12px',
          letterSpacing: '0.08em',
          margin: '10px 0 0',
        }}
      >
        COOKED BY RAGHU❤️
      </p>
    </main>
    {confirmSwitch && (
      <dialog ref={switchDialog} className="confirm-dialog switch-dialog"
        aria-labelledby="switch-title" aria-describedby="switch-description"
        onCancel={() => setConfirmSwitch(null)}
        onClick={event => { if (event.target === event.currentTarget) setConfirmSwitch(null); }}>
        <button
          type="button"
          className="switch-dialog-close"
          aria-label="Close dialog"
          onClick={() => setConfirmSwitch(null)}
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <line x1="18" y1="6" x2="6" y2="18" />
            <line x1="6" y1="6" x2="18" y2="18" />
          </svg>
        </button>
        <div className="switch-dialog-icon" aria-hidden="true">
          <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="url(#switchArrowGrad)" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
            <defs>
              <linearGradient id="switchArrowGrad" x1="0" y1="0" x2="24" y2="24" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#38bdf8" />
                <stop offset="100%" stopColor="#2563eb" />
              </linearGradient>
            </defs>
            <path d="M3 7h16m-4-4 4 4-4 4M21 17H5m4-4-4 4 4 4" />
          </svg>
        </div>
        <h3 id="switch-title" className="switch-dialog-title">
          <span className="switch-title-accent">Switch</span> GitHub Account?
        </h3>
        <p id="switch-description" className="switch-dialog-desc">
          Aqua cannot change your GitHub.com session. Choose the account you want on GitHub first, then return here and continue. If GitHub is still signed in as {authLogin}, it will reconnect that same account.
        </p>
        {authLogin && (
          <div className="switch-account-card">
            <span className="switch-avatar-wrap">
              <img
                src={avatarUrl}
                alt={authLogin}
                width={44}
                height={44}
                className="switch-avatar"
              />
              <span className="switch-avatar-gh" aria-hidden="true">
                <svg width="11" height="11" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M12 0C5.37 0 0 5.37 0 12c0 5.31 3.435 9.795 8.205 11.385.6.105.825-.255.825-.57 0-.285-.015-1.23-.015-2.235-3.015.555-3.795-.735-4.035-1.41-.135-.345-.72-1.41-1.23-1.695-.42-.225-1.02-.78-.015-.795.945-.015 1.62.87 1.845 1.23 1.08 1.815 2.805 1.305 3.495.99.105-.78.42-1.305.765-1.605-2.67-.3-5.46-1.335-5.46-5.925 0-1.305.465-2.385 1.23-3.225-.12-.3-.54-1.53.12-3.18 0 0 1.005-.315 3.3 1.23.96-.27 1.98-.405 3-.405s2.04.135 3 .405c2.295-1.56 3.3-1.23 3.3-1.23.66 1.65.24 2.88.12 3.18.765.84 1.23 1.905 1.23 3.225 0 4.605-2.805 5.625-5.475 5.925.435.375.81 1.095.81 2.22 0 1.605-.015 2.895-.015 3.3 0 .315.225.69.825.57A12.02 12.02 0 0 0 24 12c0-6.63-5.37-12-12-12z" />
                </svg>
              </span>
            </span>
            <div className="switch-account-meta">
              <strong className="switch-account-name">{authLogin}</strong>
              <span className="switch-account-status">
                <i className="switch-status-dot" aria-hidden="true" />
                <span>Currently connected</span>
              </span>
            </div>
          </div>
        )}
        <a className="switch-github-account-link" href="https://github.com/" target="_blank" rel="noreferrer">
          Open GitHub to choose another account
          <span aria-hidden="true"> ↗</span>
        </a>
        <div className="switch-dialog-actions">
          <button type="button" className="switch-btn-cancel" autoFocus
            onClick={() => setConfirmSwitch(null)}>Cancel</button>
          <button type="button" className="switch-btn-primary" onClick={() => {
            setConfirmSwitch(null);
            void connectGitHub();
          }}>Continue to verification</button>
        </div>
      </dialog>
    )}
    {confirmRepoSwitch && (
      <dialog ref={repositoryDialog} className="confirm-dialog" aria-labelledby="repo-switch-confirm-title"
        aria-describedby="repo-switch-confirm-description"
        onCancel={(event) => {
          event.preventDefault();
          setConfirmRepoSwitch(null);
          setCandidateRepository('');
          setRecoveryBranch('');
        }}>
        <h3 id="repo-switch-confirm-title" className="confirm-title">
          {confirmRepoSwitch.previousRepository ? 'Switch repository?' : 'Link this repository?'}
        </h3>
        <div id="repo-switch-confirm-description">
          <dl className="repo-switch-destinations">
            {confirmRepoSwitch.previousRepository && <>
              <dt>Current destination</dt>
              <dd>{confirmRepoSwitch.previousRepository} · {confirmRepoSwitch.previousBranch}</dd>
            </>}
            <dt>New destination</dt>
            <dd>{confirmRepoSwitch.repository} · {confirmRepoSwitch.branch}
              {typeof confirmRepoSwitch.private === 'boolean' && (confirmRepoSwitch.private ? ' · Private' : ' · Public')}
            </dd>
          </dl>
          <p>Aqua replaces the selected branch’s root README{confirmRepoSwitch.hasFiles && ' and organizes recognized older solutions'}.
            Unrelated files stay in place.
            {linkRepoMetadata && !repositoryRecovery && confirmRepoSwitch.repository !== s.repository && ' Aqua also updates the repository’s About details.'}
            {confirmRepoSwitch.private !== true && ' Anyone can see files in a public repository.'}
          </p>
          <p>Pending solutions stay with their original repository and branch.</p>
        </div>
        <div className="confirm-actions">
          <button type="button" className="secondary confirm-cancel-btn" autoFocus onClick={() => {
            setConfirmRepoSwitch(null);
            setCandidateRepository('');
            setRecoveryBranch('');
          }}>Cancel</button>
          <button type="button" className="primary"
            onClick={() => void switchRepository(confirmRepoSwitch.repository, confirmRepoSwitch.confirmation, confirmRepoSwitch.branch)}>
            {confirmRepoSwitch.previousRepository ? 'Switch repository' : 'Link repository'}
          </button>
        </div>
      </dialog>
    )}
    {confirmDisconnect && (
      <div
        className="confirm-backdrop"
        role="presentation"
        onClick={(e) => {
          if (e.target === e.currentTarget) setConfirmDisconnect(null);
        }}
      >
        <div
          className="confirm-dialog"
          role="alertdialog"
          aria-modal="true"
          aria-labelledby="confirm-disconnect-title"
          aria-describedby="confirm-disconnect-desc"
        >
          <button
            type="button"
            className="confirm-close-btn"
            aria-label="Close"
            onClick={() => setConfirmDisconnect(null)}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M18 6 6 18" />
              <path d="m6 6 12 12" />
            </svg>
          </button>

          <div className="confirm-icon-wrap is-disconnect-hero" aria-hidden="true">
            <svg width="32" height="32" viewBox="0 0 24 24" fill="currentColor">
              <path d="M12 2C6.48 2 2 6.48 2 12c0 4.42 2.87 8.17 6.84 9.49.5.09.68-.22.68-.48 0-.24-.01-1.02-.01-1.85-2.51.46-3.16-.61-3.36-1.17-.11-.29-.6-1.18-1.02-1.42-.35-.19-.85-.65-.01-.66.79-.01 1.35.72 1.54 1.02.9 1.52 2.34 1.09 2.91.83.09-.65.35-1.09.64-1.34-2.22-.25-4.55-1.11-4.55-4.94 0-1.09.39-1.98 1.03-2.68-.1-.25-.45-1.27.1-2.64 0 0 .84-.27 2.75 1.02.8-.22 1.65-.33 2.5-.33.85 0 1.7.11 2.5.33 1.91-1.29 2.75-1.02 2.75-1.02.55 1.37.2 2.39.1 2.64.64.7 1.03 1.59 1.03 2.68 0 3.84-2.34 4.69-4.57 4.94.36.31.68.92.68 1.85 0 1.34-.01 2.42-.01 2.75 0 .27.18.58.69.48A10.01 10.01 0 0 0 22 12c0-5.52-4.48-10-10-10z" />
            </svg>
            <span className="confirm-icon-arrow">
              <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
                <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                <polyline points="16 17 21 12 16 7" />
                <line x1="21" y1="12" x2="9" y2="12" />
              </svg>
            </span>
          </div>

          <h3 id="confirm-disconnect-title" className="confirm-title">
            {confirmDisconnect === 'logout' ? 'Log out of GitHub?' : 'Disconnect GitHub?'}
          </h3>

          <div className="confirm-user-pill">
            <span className="confirm-avatar-wrap">
              <img
                src={avatarUrl}
                alt={authLogin}
                width={22}
                height={22}
                className="confirm-avatar"
              />
              <span className="confirm-avatar-gh" aria-hidden="true">
                <svg width="9" height="9" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M12 0C5.37 0 0 5.37 0 12c0 5.31 3.435 9.795 8.205 11.385.6.105.825-.255.825-.57 0-.285-.015-1.23-.015-2.235-3.015.555-3.795-.735-4.035-1.41-.135-.345-.72-1.41-1.23-1.695-.42-.225-1.02-.78-.015-.795.945-.015 1.62.87 1.845 1.23 1.08 1.815 2.805 1.305 3.495.99.105-.78.42-1.305.765-1.605-2.67-.3-5.46-1.335-5.46-5.925 0-1.305.465-2.385 1.23-3.225-.12-.3-.54-1.53.12-3.18 0 0 1.005-.315 3.3 1.23.96-.27 1.98-.405 3-.405s2.04.135 3 .405c2.295-1.56 3.3-1.23 3.3-1.23.66 1.65.24 2.88.12 3.18.765.84 1.23 1.905 1.23 3.225 0 4.605-2.805 5.625-5.475 5.925.435.375.81 1.095.81 2.22 0 1.605-.015 2.895-.015 3.3 0 .315.225.69.825.57A12.02 12.02 0 0 0 24 12c0-6.63-5.37-12-12-12z" />
                </svg>
              </span>
            </span>
            <span>
              Connected as <strong>@{authLogin}</strong>
            </span>
          </div>

          <div id="confirm-disconnect-desc" className="confirm-warning-box is-divided">
            <div className="confirm-warning-row">
              <span className="confirm-row-badge is-amber" aria-hidden="true">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="12" cy="12" r="9.5" fill="rgba(250,204,21,0.16)" />
                  <line x1="10" y1="9" x2="10" y2="15" />
                  <line x1="14" y1="9" x2="14" y2="15" />
                </svg>
              </span>
              <span>Auto-sync will stop until you reconnect.</span>
            </div>
            <div className="confirm-warning-row">
              <span className="confirm-row-badge is-blue" aria-hidden="true">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
                  <path d="m6 14 1.5-2.9A2 2 0 0 1 9.24 10H20a2 2 0 0 1 1.94 2.5l-1.54 6a2 2 0 0 1-1.95 1.5H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h3.9a2 2 0 0 1 1.69.9l.81 1.2a2 2 0 0 0 1.67.9H18a2 2 0 0 1 2 2v2" fill="rgba(56,189,248,0.18)" />
                </svg>
              </span>
              <span>Aqua will disconnect from your selected repository.</span>
            </div>
            <div className="confirm-warning-row">
              <span className="confirm-row-badge is-green" aria-hidden="true">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z" fill="rgba(34,197,94,0.18)" />
                  <path d="m9 12 2 2 4-4" />
                </svg>
              </span>
              <span>Your existing GitHub files will remain unchanged.</span>
            </div>
            <div className="confirm-warning-row">
              <span className="confirm-row-badge is-purple" aria-hidden="true">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
                  <path d="m16 22-1-4" />
                  <path d="M19 13.99a1 1 0 0 0 1-1V12a2 2 0 0 0-2-2h-3a1 1 0 0 1-1-1V4a2 2 0 0 0-4 0v5a1 1 0 0 1-1 1H6a2 2 0 0 0-2 2v.99a1 1 0 0 0 1 1" />
                  <path d="M5 14h14l1.973 6.767A1 1 0 0 1 20 22H4a1 1 0 0 1-.973-1.233z" fill="rgba(192,132,252,0.22)" />
                  <path d="m8 22 1-4" />
                </svg>
              </span>
              <span>Local progress, sync history and pending solutions will be cleared.</span>
            </div>
          </div>

          <div className="confirm-actions">
            <button
              type="button"
              className="secondary confirm-cancel-btn"
              onClick={() => setConfirmDisconnect(null)}
            >
              Cancel
            </button>
            <button
              type="button"
              className="confirm-danger-btn"
              onClick={handleConfirmDisconnect}
            >
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="m19 5 3-3" />
                  <path d="m2 22 3-3" />
                  <path d="M6.3 20.3a2.4 2.4 0 0 0 3.4 0L12 18l-6-6-2.3 2.3a2.4 2.4 0 0 0 0 3.4Z" />
                  <path d="M7.5 13.5 10 11" />
                  <path d="M10.5 16.5 13 14" />
                  <path d="m12 6 6 6 2.3-2.3a2.4 2.4 0 0 0 0-3.4l-2.6-2.6a2.4 2.4 0 0 0-3.4 0Z" />
                </svg>
                <span>{confirmDisconnect === 'logout' ? 'Log out' : 'Disconnect'}</span>
              </span>
            </button>
          </div>
        </div>
      </div>
    )}
      <AquaShareCard
        open={shareCardOpen}
        onClose={() => setShareCardOpen(false)}
        login={authLogin || 'aqua-coder'}
        displayName={authDisplayName}
        avatarUrl={authAvatar || (authLogin ? `https://github.com/${encodeURIComponent(authLogin)}.png?size=160` : undefined)}
        solved={shareMetrics?.solved ?? shareSnapshot?.solved ?? 0}
        currentStreak={shareMetrics?.currentStreak ?? shareSnapshot?.currentStreak ?? 0}
        longestStreak={shareMetrics?.longestStreak ?? shareSnapshot?.longestStreak ?? 0}
        milestone={earnedMilestone}
        firstIntro={shareCardOpen}
      />
      <WinterEffects variant="page" enabled={seasonalThemes} />
      <NewYearFireworkIntro enabled={seasonalThemes} />
    </>
  );
}

createRoot(document.getElementById('root')!).render(<App />);
