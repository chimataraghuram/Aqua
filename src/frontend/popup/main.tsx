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

  const load = () =>
    msg({ type: 'GET_STATE' }).then((d) => {
      document.body.classList.toggle('dark', Boolean(d?.settings?.darkMode));
      document.body.classList.toggle('no-glass', d?.settings?.liquidGlass === false);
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
  const solvedDays = new Set(
    history.filter((r) => r.status === 'success').map((r) => dayKey(r.timestamp))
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
      <main className="popup-shell">
      {/* ── Centered Header + Floating Settings ── */}
      <div style={{ position: 'relative', textAlign: 'center', marginBottom: '12px', paddingTop: '2px' }}>
        <img src="/icon128.png" alt="Aqua" width={54} height={54} className="popup-logo" style={{ borderRadius: '14px', margin: '0 auto 6px', display: 'block' }} />
        <p className="subtitle" style={{ fontSize: '9.5px', letterSpacing: '0.06em', textTransform: 'uppercase', whiteSpace: 'nowrap', margin: 0 }}>
          ⚡ SOLVE MORE • CODE MORE • MANAGE LESS ⚡
        </p>
        <button
          type="button"
          className="icon-circle-btn"
          title="Settings"
          style={{ position: 'absolute', top: 0, right: 0 }}
          onClick={() => chrome.runtime.openOptionsPage()}
        >
          ⚙
        </button>
      </div>

      {/* ── Centered Hero Streak + Weekly Tracker + Stats Card ── */}
      <div className="glass-panel" style={{ padding: '16px 14px', marginBottom: '12px' }}>
        <div className="hero-streak" style={{ padding: '2px 0 12px' }}>
          <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '2px' }}>
            <svg className="streak-svg" width="68" height="68" viewBox="0 0 64 72" fill="none" style={{ filter: 'drop-shadow(0 6px 14px rgba(249,115,22,0.4))' }}>
              <defs>
                <linearGradient id="aquaFlameOuter" x1="32" y1="4" x2="32" y2="62" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stopColor="#fb923c" />
                  <stop offset="55%" stopColor="#f97316" />
                  <stop offset="100%" stopColor="#ea580c" />
                </linearGradient>
                <linearGradient id="aquaFlameInner" x1="32" y1="26" x2="32" y2="58" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stopColor="#fef08a" />
                  <stop offset="100%" stopColor="#facc15" />
                </linearGradient>
              </defs>
              <path
                d="M34 4C34 4 51 19 51 38C51 50.5 42.5 60 32 60C21.5 60 13 50.5 13 38C13 27 19 18 19 18C19 18 21.5 25.5 26 26.5C24.5 16 34 4 34 4Z"
                fill="url(#aquaFlameOuter)"
              />
              <path
                d="M33 27C33 27 42 35 42 44.5C42 50.8 37.5 56 32 56C26.5 56 22 50.8 22 44.5C22 37.5 27.5 30.5 33 27Z"
                fill="url(#aquaFlameInner)"
              />
              <path
                d="M32.5 37C32.5 37 37.5 41.5 37.5 47C37.5 51 35 54.5 32 54.5C29 54.5 26.5 51 26.5 47C26.5 42.5 29.5 39 32.5 37Z"
                fill="#fef9c3"
              />
              <path
                d="M21 25C18.5 30 17.5 36.5 19.5 42C18 36 19.5 30.5 22.5 26.5C22 25.8 21.5 25.3 21 25Z"
                fill="rgba(255,255,255,0.45)"
              />
            </svg>
          </div>

          <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'center', gap: '8px', marginTop: '4px' }}>
            <span className="hero-streak-num" style={{ fontSize: '34px', lineHeight: 1 }}>{streak}</span>
            <span className="hero-streak-title" style={{ fontSize: '20px', fontWeight: 800 }}>Day Streak</span>
          </div>

          {/* 7-Day Weekly Streak Tracker */}
          <div style={{ position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '10px', margin: '10px 0 8px' }}>
            <span aria-hidden="true" style={{ position: 'absolute', bottom: '7px', left: '50%', transform: 'translateX(-50%)', width: '150px', height: '2px', background: 'rgba(148,163,184,0.28)', zIndex: 0 }} />
            {weekDays.map((d, i) => (
              <div key={i} style={{ position: 'relative', zIndex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '4px' }}>
                <span style={{ fontSize: '10px', fontWeight: d.isToday ? 800 : 600, color: d.isToday ? '#0f172a' : '#64748b' }}>{d.lbl}</span>
                <span
                  style={{
                    width: '16px',
                    height: '16px',
                    borderRadius: '9999px',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '9px',
                    fontWeight: 800,
                    color: '#fff',
                    background: d.done ? '#16a34a' : d.isToday ? '#0284c7' : d.isPast ? '#ef4444' : '#cbd5e1',
                    boxShadow: d.isToday ? '0 0 0 3px rgba(2,132,199,0.22)' : 'none',
                  }}
                >
                  {d.done ? '✓' : d.isToday ? '◷' : d.isPast ? '✕' : ''}
                </span>
              </div>
            ))}
          </div>

          <p className="hero-streak-sub" style={{ margin: 0 }}>Keep coding, keep growing! 🚀</p>
        </div>

        {/* ── Unified 3-column Glass Stats Bar + Total Row ── */}
        <div className="unified-stats-bar" style={{ display: 'flex', flexDirection: 'column', gap: '10px', padding: '12px' }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '8px', width: '100%' }}>
            <div className="unified-stat" style={{ borderRight: '1px solid rgba(148,163,184,0.2)', paddingRight: '6px' }}>
              <span className="ustat-icon" style={{ width: '34px', height: '34px', borderRadius: '10px', background: 'rgba(16,185,129,0.12)', border: '1px solid rgba(16,185,129,0.28)', color: '#16a34a', fontWeight: 800, fontSize: '12px' }}>&lt;/&gt;</span>
              <div>
                <div className="ustat-lbl">Easy</div>
                <div className="ustat-val" style={{ color: '#16a34a' }}>{countDiff('easy')}</div>
              </div>
            </div>
            <div className="unified-stat" style={{ borderRight: '1px solid rgba(148,163,184,0.2)', paddingRight: '6px' }}>
              <span className="ustat-icon" style={{ width: '34px', height: '34px', borderRadius: '10px', background: 'rgba(245,158,11,0.12)', border: '1px solid rgba(245,158,11,0.28)', color: '#d97706' }}>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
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
              <span className="ustat-icon" style={{ width: '34px', height: '34px', borderRadius: '10px', background: 'rgba(239,68,68,0.12)', border: '1px solid rgba(239,68,68,0.28)', color: '#dc2626' }}>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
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

          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%', paddingTop: '8px', borderTop: '1px solid rgba(148,163,184,0.2)' }}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', fontSize: '12.5px', fontWeight: 700, color: '#334155' }}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#0284c7" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <circle cx="12" cy="12" r="9" fill="rgba(2,132,199,0.12)" />
                <path d="m9 12 2 2 4-4" />
              </svg>
              Total Problems Solved
            </span>
            <span style={{ fontSize: '15px', fontWeight: 800, color: '#0f172a' }}>{solvedList.length}</span>
          </div>
        </div>
      </div>

      {data.auth && (
        <div className="actions" style={{ marginTop: '-26px', marginBottom: '10px', display: 'flex', justifyContent: 'center', position: 'relative', zIndex: 2 }}>
          <button
            type="button"
            className="cta-sync-btn"
            style={{ width: 'auto', padding: '10px 22px', borderRadius: '9999px', justifyContent: 'center', gap: '8px', background: 'linear-gradient(135deg, #0ea5e9, #2563eb)', boxShadow: '0 8px 20px rgba(37, 99, 235, 0.35)' }}
            onClick={() => chrome.tabs.create({ url: 'https://leetcode.com/problemset/' })}
          >
            <span>Solve Today&apos;s Problem</span>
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
          <div style={{ display: 'flex', gap: '6px' }}>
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
            <button
              type="button"
              className="secondary"
              title="Clear pending syncs"
              style={{ padding: '4px 8px', fontSize: '11px' }}
              onClick={async () => {
                setError('');
                await chrome.storage.local.set({ pending: [] });
                await load();
              }}
            >
              ✕
            </button>
          </div>
        </div>
      )}

      {error && <p className="bad" style={{ marginTop: '8px', textAlign: 'center' }}>{error}</p>}
    </main>
    </>
  );
}

createRoot(document.getElementById('root')!).render(<App />);
