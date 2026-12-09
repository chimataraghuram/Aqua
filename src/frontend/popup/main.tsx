import { createRoot } from 'react-dom/client';
import './style.css';
import type { SyncRecord } from '../../shared/types';
import { useEffect, useState } from 'react';
import Particles from '../components/Particles';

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
      {
        name: 'LeetCode',
        url: 'https://leetcode.com',
        color: '#f59e0b',
        svg: (
          <svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor">
            <path d="M13.483 0a1.374 1.374 0 0 0-.961.438L7.116 6.226l-3.854 4.126a5.266 5.266 0 0 0-1.209 2.104 5.35 5.35 0 0 0-.125.513 5.527 5.527 0 0 0 .062 2.362 5.83 5.83 0 0 0 .349 1.017 5.938 5.938 0 0 0 1.271 1.818l4.277 4.193.039.038c2.248 2.165 5.852 2.133 8.063-.074l2.396-2.392c.54-.54.54-1.414.003-1.955a1.378 1.378 0 0 0-1.951-.003l-2.396 2.392a3.021 3.021 0 0 1-4.205.038l-.02-.019-4.276-4.193c-.652-.64-.972-1.469-.948-2.263a2.68 2.68 0 0 1 .066-.523 2.545 2.545 0 0 1 .619-1.164L9.13 8.114c1.058-1.134 3.204-1.27 4.43-.278l3.501 2.831c.593.48 1.461.387 1.94-.207a1.384 1.384 0 0 0-.207-1.943l-3.5-2.831c-.8-.647-1.766-1.045-2.774-1.202l2.015-2.158A1.384 1.384 0 0 0 13.483 0zm-2.866 12.815a1.38 1.38 0 0 0-1.38 1.382 1.38 1.38 0 0 0 1.38 1.382H20.79a1.38 1.38 0 0 0 1.38-1.382 1.38 1.38 0 0 0-1.38-1.382z" />
          </svg>
        ),
      },
      {
        name: 'GeeksforGeeks',
        url: 'https://www.geeksforgeeks.org',
        color: '#16a34a',
        svg: (
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M9.5 9.5A3.5 3.5 0 1 0 6 13h3.5v3" />
            <path d="M18.5 9.5A3.5 3.5 0 1 0 15 13h3.5v3" />
          </svg>
        ),
      },
      {
        name: 'CodeChef',
        url: 'https://www.codechef.com',
        color: '#92400e',
        svg: (
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="16 18 22 12 16 6" />
            <polyline points="8 6 2 12 8 18" />
          </svg>
        ),
      },
      {
        name: 'HackerRank',
        url: 'https://www.hackerrank.com',
        color: '#10b981',
        svg: (
          <svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor">
            <path d="M12 0c1.285 0 9.75 4.886 10.392 6 .645 1.115.645 10.885 0 12S13.287 24 12 24s-9.75-4.885-10.395-6c-.641-1.115-.641-10.885 0-12C2.25 4.886 10.715 0 12 0zm2.295 6.799c-.141 0-.258.115-.258.258v3.875H9.963V6.908h.701c.141 0 .254-.115.254-.258 0-.094-.049-.176-.123-.221L9.223 4.856a.26.26 0 0 0-.368 0L7.283 6.429a.257.257 0 0 0 .131.479h.701v10.184c0 .143.115.258.258.258h1.333a.257.257 0 0 0 .257-.258v-4.084h4.074v4.084c0 .143.115.258.258.258h1.333a.257.257 0 0 0 .257-.258V7.057a.257.257 0 0 0-.257-.258z" />
          </svg>
        ),
      },
    ];
    return (
      <main>
        <div className="pz-hero-card">
          <div className="pz-shield-wrap">
            <img src="/icon128.png" alt="Aqua" width={54} height={54} className="pz-hero-img" style={{ opacity: 0.35 }} />
            <span
              aria-hidden="true"
              style={{
                position: 'absolute',
                inset: 0,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#334155',
              }}
            >
              <svg width="34" height="34" viewBox="0 0 24 24" fill="currentColor">
                <path d="M12 1L3 5v6c0 5.55 3.84 10.74 9 12 5.16-1.26 9-6.45 9-12V5l-9-4zm0 6c1.4 0 2.8 1.1 2.8 2.5V11c.6 0 1.2.6 1.2 1.2v3.5c0 .7-.6 1.3-1.2 1.3H9.2c-.7 0-1.2-.6-1.2-1.2v-3.5c0-.7.5-1.3 1.2-1.3V9.5C9.2 8.1 10.6 7 12 7zm0 1.2c-.8 0-1.5.5-1.5 1.3V11h3V9.5c0-.8-.7-1.3-1.5-1.3z" />
              </svg>
            </span>
          </div>

          <h1 className="pz-title">Privacy Zone</h1>
          <p className="pz-desc">
            Aqua only runs on coding sites — your browsing here stays private.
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
        </div>

        <div className="actions" style={{ marginTop: '14px' }}>
          <button
            className="cta-sync-btn"
            onClick={() => chrome.runtime.openOptionsPage()}
          >
            <span>⚙ Open Settings</span>
            <span aria-hidden="true">›</span>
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
      <main className="popup-shell">
      {/* ── Header ── */}
      <div className="popup-topbar">
        <div className="popup-header" style={{ marginBottom: 0 }}>
          <img src="/icon128.png" alt="Aqua" width={38} height={38} className="popup-logo" />
          <div>
            <h1 className="brand popup-brand"><span>Aqua</span></h1>
            <p className="subtitle" style={{ fontSize: '11px' }}>Code More. Manage Less. ⚡</p>
          </div>
        </div>
        <button
          type="button"
          className="icon-circle-btn"
          title="Settings"
          onClick={() => chrome.runtime.openOptionsPage()}
        >
          ⚙
        </button>
      </div>

      {/* ── Centered Hero Streak + Stats Card ── */}
      <div className="glass-panel" style={{ padding: '16px 14px', marginBottom: '12px' }}>
        <div className="hero-streak" style={{ padding: '2px 0 12px' }}>
          <div className="flame-orbit-wrap">
            <span className="flame-orbit-ring" aria-hidden="true" />
            <svg className="streak-svg" width="54" height="60" viewBox="0 0 64 72" fill="none">
              <ellipse cx="32" cy="64" rx="18" ry="5" fill="rgba(245,158,11,0.32)" />
              <path
                d="M34 4C34 4 49 18 49 36C49 48.5 41.5 58 32 58C22.5 58 15 48.5 15 36C15 26 20 18 20 18C20 18 22 25 26 26C25 16 34 4 34 4Z"
                fill="#f59e0b"
              />
              <path
                d="M33 28C33 28 40 35 40 43C40 48.5 36.5 53 32 53C27.5 53 24 48.5 24 43C24 37 28.5 31 33 28Z"
                fill="#fde047"
              />
            </svg>
          </div>

          <div className="hero-streak-num">{streak}</div>
          <div className="hero-streak-title">
            day <span>streak</span>
          </div>
          <p className="hero-streak-sub">Keep coding, keep growing! 🚀</p>
        </div>

        {/* ── Unified 3-column Glass Stats Bar ── */}
        <div className="unified-stats-bar">
          <div className="unified-stat">
            <span className="ustat-icon ustat-icon--blue" aria-hidden="true">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#0284c7" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <rect x="3" y="4" width="18" height="18" rx="2" />
                <line x1="16" y1="2" x2="16" y2="6" />
                <line x1="8" y1="2" x2="8" y2="6" />
                <line x1="3" y1="10" x2="21" y2="10" />
              </svg>
            </span>
            <div>
              <div className="ustat-lbl">Today</div>
              <div className="ustat-val">{todaySolved.size}</div>
            </div>
          </div>
          <div className="unified-stat">
            <span className="ustat-icon ustat-icon--purple" aria-hidden="true">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#6366f1" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <line x1="18" y1="20" x2="18" y2="10" />
                <line x1="12" y1="20" x2="12" y2="4" />
                <line x1="6" y1="20" x2="6" y2="14" />
              </svg>
            </span>
            <div>
              <div className="ustat-lbl">Total</div>
              <div className="ustat-val">{solvedList.length}</div>
            </div>
          </div>
          <div className="unified-stat">
            <span className="ustat-icon ustat-icon--green" aria-hidden="true">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#10b981" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6" />
                <path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18" />
                <path d="M4 22h16" />
                <path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22" />
                <path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22" />
                <path d="M18 2H6v7a6 6 0 0 0 12 0V2Z" />
              </svg>
            </span>
            <div>
              <div className="ustat-lbl">Hard</div>
              <div className="ustat-val">{countDiff('hard')}</div>
            </div>
          </div>
        </div>
      </div>

      {data.auth ? (
        <div className="actions" style={{ marginTop: '14px' }}>
          <button
            className="cta-sync-btn"
            onClick={async () => {
              setSyncing(true);
              setError('');
              const res = await msg({ type: 'SYNC_FROM_GITHUB' });
              setSyncing(false);
              if (res?.error) { setError(res.error); return; }
              await load();
            }}
            disabled={syncing}
          >
            <span>{syncing ? '⟳ Syncing…' : '⟳ Sync from GitHub'}</span>
            <span aria-hidden="true">›</span>
          </button>
        </div>
      ) : (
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

      {data.auth && Array.isArray(data.pending) && data.pending.length > 0 && (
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
          <span>⚠ {data.pending.length} pending sync(s)</span>
          <button
            type="button"
            className="secondary"
            style={{ padding: '4px 10px', fontSize: '11px' }}
            onClick={async () => {
              setError('');
              const first = data.pending[0];
              const res = await msg({ type: 'RETRY', id: first.id });
              if (res?.error) {
                setError(res.error);
                return;
              }
              await load();
            }}
          >
            ↻ Retry
          </button>
        </div>
      )}

      {error && <p className="bad" style={{ marginTop: '8px', textAlign: 'center' }}>{error}</p>}
    </main>
    </>
  );
}

createRoot(document.getElementById('root')!).render(<App />);
