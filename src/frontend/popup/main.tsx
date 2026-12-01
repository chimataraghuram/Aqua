import { createRoot } from 'react-dom/client';
import './style.css';
import type { SyncRecord } from '../../shared/types';
import { useEffect, useState } from 'react';

const hasRuntime =
  typeof chrome !== 'undefined' && Boolean(chrome?.runtime?.id);

const PREVIEW_STATE = {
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

const dayKey = (ts: number): string => {
  const d = new Date(ts);
  return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
};

const computeStreak = (records: SyncRecord[]): number => {
  const days = new Set(
    records.filter((r) => r.status === 'success').map((r) => dayKey(r.timestamp))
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

function App() {
  const [data, setData] = useState<any>();
  const [onCodingSite, setOnCodingSite] = useState<boolean>(true);
  const [error, setError] = useState('');
  const [syncing, setSyncing] = useState(false);

  const load = () =>
    msg({ type: 'GET_STATE' }).then((d) => {
      document.body.classList.toggle('dark', Boolean(d?.settings?.darkMode));
      setData(d);
    });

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

  if (!data)
    return (
      <main>
        <div className="glass-loader">
          <div className="loader-ring" />
          <p className="subtitle" style={{ marginTop: '12px' }}>Loading Aqua…</p>
        </div>
      </main>
    );

  /* ── Not on a coding site ───────────────────────────────── */
  if (!onCodingSite) {
    const SITES = [
      { name: 'LeetCode', url: 'https://leetcode.com', color: '#f59e0b', tag: 'LC' },
      { name: 'GeeksforGeeks', url: 'https://www.geeksforgeeks.org', color: '#16a34a', tag: 'GG' },
      { name: 'CodeChef', url: 'https://www.codechef.com', color: '#92400e', tag: '</>' },
      { name: 'HackerRank', url: 'https://www.hackerrank.com', color: '#10b981', tag: 'H' },
    ];
    return (
      <main>
        <div className="pz-topbar">
          <div className="pz-brand">
            <img src="/icon128.png" alt="Aqua" width={22} height={22} className="pz-mini-logo" />
            <span>Aqua</span>
          </div>
          <span className="pz-status-pill">
            <span className="pz-lock-dot" />
            Paused
          </span>
        </div>

        <div className="pz-hero-card">
          <div className="pz-shield-wrap" aria-hidden="true">
            <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="pz-shield-svg">
              <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
              <rect x="9" y="10" width="6" height="5" rx="1" />
              <path d="M10 10V8a2 2 0 1 1 4 0v2" />
            </svg>
          </div>

          <h1 className="pz-title">Privacy Zone</h1>
          <p className="pz-desc">
            Aqua stays asleep here. Your browsing stays 100% private on non-coding sites.
          </p>
        </div>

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
              <span className="pz-site-badge" style={{ background: site.color }}>
                {site.tag}
              </span>
              <span className="pz-site-name">{site.name}</span>
              <span className="pz-site-arrow">↗</span>
            </a>
          ))}
        </div>

        <div className="actions" style={{ marginTop: '14px' }}>
          <button
            className="secondary"
            style={{ width: '100%' }}
            onClick={() => chrome.runtime.openOptionsPage()}
          >
            ⚙ Open Settings
          </button>
        </div>
      </main>
    );
  }

  /* ── Stats ─────────────────────────────────────────────── */
  const history = (data.history || []) as SyncRecord[];
  const solved = new Map<string, SyncRecord>();
  const todaySolved = new Set<string>();
  const today = dayKey(Date.now());

  for (const rec of history) {
    if (rec.status === 'success') {
      const key = `${rec.submission.platform || 'leetcode'}:${rec.submission.slug}`;
      if (!solved.has(key)) solved.set(key, rec);
      if (dayKey(rec.timestamp) === today) todaySolved.add(key);
    }
  }

  const solvedList = Array.from(solved.values());
  const streak = computeStreak(history);
  const countDiff = (d: string) =>
    solvedList.filter((r) => (r.submission.difficulty || '').toLowerCase().includes(d)).length;
  const countPlat = (p: string) =>
    solvedList.filter((r) => (r.submission.platform || 'leetcode') === p).length;
  const repo = data.settings?.repository as string | undefined;

  return (
    <main>
      {/* ── Header ── */}
      <div className="popup-header">
        <img src="/icon128.png" alt="Aqua" width={36} height={36} className="popup-logo" />
        <div>
          <h1 className="brand popup-brand"><span>Aqua</span></h1>
          <p className="subtitle" style={{ fontSize: '11px' }}>Code More. Manage Less. ⚡</p>
        </div>
      </div>

      {data.auth ? (
        <>
          {/* ── Hero Streak + Today/Total ── */}
          <div className="glass-panel streak-panel">
            <div className="streak-box" style={{ margin: 0 }}>
              <svg className="streak-svg" width="46" height="52" viewBox="0 0 64 72" fill="none">
                <ellipse cx="32" cy="64" rx="18" ry="5" fill="rgba(245,158,11,0.28)" />
                <path
                  d="M34 4C34 4 49 18 49 36C49 48.5 41.5 58 32 58C22.5 58 15 48.5 15 36C15 26 20 18 20 18C20 18 22 25 26 26C25 16 34 4 34 4Z"
                  fill="#f59e0b"
                />
                <path
                  d="M33 28C33 28 40 35 40 43C40 48.5 36.5 53 32 53C27.5 53 24 48.5 24 43C24 37 28.5 31 33 28Z"
                  fill="#fde047"
                />
              </svg>
              <div className="streak-num">{streak}</div>
              <div className="streak-label">day streak</div>
            </div>

            <div className="streak-right">
              {repo ? (
                <a
                  className="repo-pill"
                  href={`https://github.com/${repo}`}
                  target="_blank"
                  rel="noreferrer"
                >
                  <svg width="11" height="11" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M12 0C5.37 0 0 5.37 0 12c0 5.31 3.435 9.795 8.205 11.385.6.105.825-.255.825-.57 0-.285-.015-1.23-.015-2.235-3.015.555-3.795-.735-4.035-1.41-.135-.345-.72-1.41-1.23-1.695-.42-.225-1.02-.78-.015-.795.945-.015 1.62.87 1.845 1.23 1.08 1.815 2.805 1.305 3.495.99.105-.78.42-1.305.765-1.605-2.67-.3-5.46-1.335-5.46-5.925 0-1.305.465-2.385 1.23-3.225-.12-.3-.54-1.53.12-3.18 0 0 1.005-.315 3.3 1.23.96-.27 1.98-.405 3-.405s2.04.135 3 .405c2.295-1.56 3.3-1.23 3.3-1.23.66 1.65.24 2.88.12 3.18.765.84 1.23 1.905 1.23 3.225 0 4.605-2.805 5.625-5.475 5.925.435.375.81 1.095.81 2.22 0 1.605-.015 2.895-.015 3.3 0 .315.225.69.825.57A12.02 12.02 0 0 0 24 12c0-6.63-5.37-12-12-12z" />
                  </svg>
                  {repo}
                </a>
              ) : (
                <span className="subtitle" style={{ fontSize: '11px' }}>No repo set</span>
              )}

              <div className="mini-stats-pair">
                <div className="today-pill">
                  <span className="mini-stat-lbl">Today</span>
                  <strong className="mini-stat-val" style={{ color: '#0284c7' }}>{todaySolved.size}</strong>
                </div>
                <div className="today-pill">
                  <span className="mini-stat-lbl">Total</span>
                  <strong className="mini-stat-val" style={{ color: '#38bdf8' }}>{solvedList.length}</strong>
                </div>
              </div>
            </div>
          </div>

          {/* ── Difficulty 3-col bar ── */}
          <div className="diff-bar">
            <div className="diff-bar-item diff-easy-chip">
              <span className="diff-dot" style={{ background: '#16a34a' }} />
              <span className="stat-label">Easy</span>
              <span className="diff-bar-num">{countDiff('easy')}</span>
            </div>
            <div className="diff-bar-item diff-medium-chip">
              <span className="diff-dot" style={{ background: '#d97706' }} />
              <span className="stat-label">Med</span>
              <span className="diff-bar-num">{countDiff('medium')}</span>
            </div>
            <div className="diff-bar-item diff-hard-chip">
              <span className="diff-dot" style={{ background: '#dc2626' }} />
              <span className="stat-label">Hard</span>
              <span className="diff-bar-num">{countDiff('hard')}</span>
            </div>
          </div>

          {/* ── Platform row ── */}
          <div className="plat-row">
            {Object.entries(PLATFORM_META).map(([id, meta]) => (
              <div key={id} className="plat-chip" style={{ '--plat-color': meta.color } as any}>
                <span className="plat-tag">{meta.icon}</span>
                <span className="plat-count">{countPlat(id)}</span>
              </div>
            ))}
          </div>

          {/* ── Recent syncs ── */}
          {solvedList.length > 0 && (
            <div className="recent-panel">
              <p className="section-label">Recent Syncs</p>
              {solvedList.slice(0, 4).map((rec) => {
                const meta = PLATFORM_META[rec.submission.platform || 'leetcode'];
                return (
                  <div key={rec.id} className="sync-row">
                    <span
                      className="sync-plat-dot"
                      style={{ background: meta?.color || '#94a3b8' }}
                    />
                    <a
                      href={rec.commitUrl || rec.submission.url}
                      target="_blank"
                      rel="noreferrer"
                      className="sync-title"
                    >
                      {rec.submission.title}
                    </a>
                    <span className="sync-time">{fmtTime(rec.timestamp)}</span>
                    <button
                      type="button"
                      className="secondary sync-gist-btn"
                      onClick={async () => {
                        setError('');
                        const res = await msg({ type: 'CREATE_GIST', submission: rec.submission });
                        if (res?.error) { setError(res.error); return; }
                        if (res?.url) window.open(res.url, '_blank', 'noopener');
                      }}
                    >
                      Gist
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          {/* ── Actions ── */}
          <div className="actions" style={{ marginTop: '12px' }}>
            <button
              onClick={async () => {
                setSyncing(true);
                setError('');
                const res = await msg({ type: 'SYNC_FROM_GITHUB' });
                setSyncing(false);
                if (res?.error) { setError(res.error); return; }
                await load();
              }}
              disabled={syncing}
              style={{ flex: 1 }}
            >
              {syncing ? '⟳ Syncing…' : '↓ Sync from GitHub'}
            </button>
            <button
              className="secondary"
              onClick={() => chrome.runtime.openOptionsPage()}
            >
              ⚙
            </button>
          </div>
        </>
      ) : (
        /* ── Onboarding / not connected ── */
        <>
          <div className="glass-panel streak-panel">
            <div className="streak-box">
              <svg className="streak-svg" width="44" height="50" viewBox="0 0 64 72" fill="none">
                <ellipse cx="32" cy="64" rx="18" ry="5" fill="rgba(245,158,11,0.28)" />
                <path
                  d="M34 4C34 4 49 18 49 36C49 48.5 41.5 58 32 58C22.5 58 15 48.5 15 36C15 26 20 18 20 18C20 18 22 25 26 26C25 16 34 4 34 4Z"
                  fill="#f59e0b"
                />
                <path
                  d="M33 28C33 28 40 35 40 43C40 48.5 36.5 53 32 53C27.5 53 24 48.5 24 43C24 37 28.5 31 33 28Z"
                  fill="#fde047"
                />
              </svg>
              <div className="streak-num">{streak}</div>
              <div className="streak-label">day streak</div>
            </div>

            <div className="streak-right">
              <div className="today-pill">
                <span style={{ opacity: 0.7, fontSize: '10px' }}>Solved Today</span>
                <strong style={{ fontSize: '16px', color: '#0284c7' }}>{todaySolved.size}</strong>
              </div>
              <div className="today-pill">
                <span style={{ opacity: 0.7, fontSize: '10px' }}>Total Solved</span>
                <strong style={{ fontSize: '16px', color: '#38bdf8' }}>{solvedList.length}</strong>
              </div>
            </div>
          </div>

          <div className="onboard-panel" style={{ padding: '14px 16px', marginBottom: '12px' }}>
            <p className="onboard-title" style={{ fontSize: '15px' }}>🔗 Connect GitHub</p>
            <p className="subtitle" style={{ fontSize: '11px', lineHeight: 1.5 }}>
              Auto-sync accepted solutions · Solve. Flow. Sync.
            </p>
          </div>

          <div className="actions">
            <button style={{ width: '100%' }} onClick={() => chrome.runtime.openOptionsPage()}>
              Get Started — Setup GitHub →
            </button>
          </div>
        </>
      )}

      {error && <p className="bad" style={{ marginTop: '8px', textAlign: 'center' }}>{error}</p>}
    </main>
  );
}

createRoot(document.getElementById('root')!).render(<App />);
