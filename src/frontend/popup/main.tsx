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
          <svg width="16" height="11" viewBox="0 0 28 16" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="butt" strokeLinejoin="round">
            <path d="M2 8h11a4.5 4.5 0 1 1-4.5-4.5" />
            <path d="M13 8a4.5 4.5 0 1 1-4.5 4.5" />
            <path d="M26 8H15a4.5 4.5 0 1 0 4.5-4.5" />
            <path d="M15 8a4.5 4.5 0 1 0 4.5 4.5" />
          </svg>
        ),
      },
      {
        name: 'CodeChef',
        url: 'https://www.codechef.com',
        color: '#92400e',
        svg: (
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none">
            <path d="M7.5 11 6 4.5c2-1.5 4-2 6-2s4 .5 6 2L16.5 11c-2.5-.8-6.5-.8-9 0Z" fill="#efe7d6" />
            <path d="M5.2 14.5 3 16l2.2 1.5M18.8 14.5 21 16l-2.2 1.5" stroke="#fff" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
            <circle cx="9.6" cy="15.2" r="1.2" fill="#fff" />
            <circle cx="14.4" cy="15.2" r="1.2" fill="#fff" />
            <path d="M7.5 19.2c1.5 1 3 1 4.5-.2 1.5 1.2 3 1.2 4.5.2" stroke="#fff" strokeWidth="1.6" strokeLinecap="round" />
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
          <div className="pz-shield-wrap" style={{ margin: '0 auto' }}>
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

          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', padding: '4px 10px', borderRadius: '9999px', background: '#ecfdf5', border: '1px solid #a7f3d0', color: '#047857', fontSize: '10.5px', fontWeight: 700, marginTop: '8px', marginBottom: '2px' }}>
            <span style={{ width: '6px', height: '6px', borderRadius: '9999px', background: '#10b981' }} />
            <span>Lock Activated</span>
          </div>
          </div>

          <h1 className="pz-title">Privacy Zone 🔒</h1>
          <p className="pz-desc">
            Aqua only runs on coding sites — your browsing stays private.
          </p>
          <p style={{ margin: '6px 0 0', fontSize: '11px', fontWeight: 600, color: '#64748b' }}>
            🔒 Zero logs stored • 100% Private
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
          <p style={{ margin: '12px 0 0', fontSize: '8.5px', color: '#64748b', fontWeight: 500, whiteSpace: 'nowrap' }}>
            👩‍💻 • Built by an 🇮🇳 Indian student developer — A student never wants your data 🔒
          </p>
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
            <span aria-hidden="true" title="LeetCode" style={{ position: 'absolute', top: '-14px', left: 'calc(50% - 90px)', width: '28px', height: '28px', borderRadius: '9999px', background: '#fff', border: '1px solid rgba(245,158,11,0.35)', boxShadow: '0 3px 10px rgba(15,23,42,0.08)', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
                <path d="M13.483 0a1.374 1.374 0 0 0-.961.438L7.116 6.226l-3.854 4.126a5.266 5.266 0 0 0-1.209 2.104 5.35 5.35 0 0 0-.125.513 5.527 5.527 0 0 0 .062 2.362 5.83 5.83 0 0 0 .349 1.017 5.938 5.938 0 0 0 1.271 1.818l4.277 4.193.039.038c2.248 2.165 5.852 2.133 8.063-.074l2.396-2.392c.54-.54.54-1.414.003-1.955a1.378 1.378 0 0 0-1.951-.003l-2.396 2.392a3.021 3.021 0 0 1-4.205.038l-.02-.019-4.276-4.193c-.652-.64-.972-1.469-.948-2.263a2.68 2.68 0 0 1 .066-.523 2.545 2.545 0 0 1 .619-1.164L9.13 8.114c1.058-1.134 3.204-1.27 4.43-.278l3.501 2.831c.593.48 1.461.387 1.94-.207a1.384 1.384 0 0 0-.207-1.943l-3.5-2.831c-.8-.647-1.766-1.045-2.774-1.202l2.015-2.158A1.384 1.384 0 0 0 13.483 0z" fill="#FFA116" />
                <path d="M10.1 13.3h9.2a1.35 1.35 0 0 1 0 2.7h-9.2a1.35 1.35 0 0 1 0-2.7z" fill="#B3B3B3" />
                <path d="M7.116 6.226 3.262 10.352a5.266 5.266 0 0 0-1.209 2.104 5.35 5.35 0 0 0-.125.513 5.527 5.527 0 0 0 .062 2.362 5.83 5.83 0 0 0 .349 1.017 5.938 5.938 0 0 0 1.271 1.818l4.277 4.193.039.038c.54.52 1.21.88 1.93 1.06l-2.04-2.01-2.55-2.52c-.652-.64-.972-1.469-.948-2.263a2.68 2.68 0 0 1 .066-.523 2.545 2.545 0 0 1 .619-1.164L9.13 8.114z" fill="#0f172a" />
              </svg>
            </span>
            <span aria-hidden="true" title="GitHub" style={{ position: 'absolute', top: '20px', left: 'calc(50% - 100px)', width: '26px', height: '26px', borderRadius: '9999px', background: '#fff', border: '1px solid rgba(15,23,42,0.18)', boxShadow: '0 3px 10px rgba(15,23,42,0.08)', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="#0f172a"><path d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0 1 12 6.844a9.59 9.59 0 0 1 2.504.337c1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0 0 22 12.017C22 6.484 17.522 2 12 2Z" /></svg>
            </span>
            <span aria-hidden="true" title="GeeksforGeeks" style={{ position: 'absolute', top: '-22px', left: 'calc(50% + 66px)', width: '28px', height: '28px', borderRadius: '9999px', background: '#fff', border: '1px solid rgba(47,141,70,0.35)', boxShadow: '0 3px 10px rgba(15,23,42,0.08)', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}>
              <svg width="18" height="12" viewBox="0 0 28 16" fill="none" stroke="#0f8a4b" strokeWidth="2.4" strokeLinecap="butt" strokeLinejoin="round">
                <path d="M2 8h11a4.5 4.5 0 1 1-4.5-4.5" />
                <path d="M13 8a4.5 4.5 0 1 1-4.5 4.5" />
                <path d="M26 8H15a4.5 4.5 0 1 0 4.5-4.5" />
                <path d="M15 8a4.5 4.5 0 1 0 4.5 4.5" />
              </svg>
            </span>
            <span aria-hidden="true" title="CodeChef" style={{ position: 'absolute', top: '4px', left: 'calc(50% + 90px)', width: '26px', height: '26px', borderRadius: '9999px', background: '#fff', border: '1px solid rgba(146,64,14,0.35)', boxShadow: '0 3px 10px rgba(15,23,42,0.08)', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}>
              <svg width="17" height="17" viewBox="0 0 24 24" fill="none">
                <path d="M7.5 11 6 4.5c2-1.5 4-2 6-2s4 .5 6 2L16.5 11c-2.5-.8-6.5-.8-9 0Z" fill="#efe7d6" stroke="#8c7a5b" strokeWidth="0.9" />
                <path d="M10 4.5v5.8M14 4.5v5.8" stroke="#c5b496" strokeWidth="0.9" />
                <path d="M5.2 14.5 3 16l2.2 1.5M18.8 14.5 21 16l-2.2 1.5" stroke="#5c4328" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
                <circle cx="9.6" cy="15.2" r="1.2" fill="#5c4328" />
                <circle cx="14.4" cy="15.2" r="1.2" fill="#5c4328" />
                <path d="M7.5 19.2c1.5 1 3 1 4.5-.2 1.5 1.2 3 1.2 4.5.2" stroke="#5c4328" strokeWidth="1.6" strokeLinecap="round" />
              </svg>
            </span>
            <span aria-hidden="true" title="HackerRank" style={{ position: 'absolute', top: '30px', left: 'calc(50% + 72px)', width: '26px', height: '26px', borderRadius: '9999px', background: '#fff', border: '1px solid rgba(16,185,129,0.35)', boxShadow: '0 3px 10px rgba(15,23,42,0.08)', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}>
              <svg width="15" height="15" viewBox="0 0 24 24">
                <polygon points="12 2 21 7 21 17 12 22 3 17 3 7" fill="#16a34a" />
                <path d="M9 8v8M15 8v8M9 12h6" stroke="#fff" strokeWidth="2.3" strokeLinecap="round" />
              </svg>
            </span>
            <h2 style={{ margin: '0 0 4px', fontSize: '19px', fontWeight: 800, color: '#0f172a' }}>Welcome to Aqua</h2>
            <p className="subtitle" style={{ margin: '0 0 14px', fontSize: '10px', letterSpacing: '0.03em', whiteSpace: 'nowrap' }}>
              ⚡ Solve More. Code More. Manage Less ⚡
            </p>
            <div style={{ position: 'relative', textAlign: 'left', display: 'flex', flexDirection: 'column', gap: '12px', marginBottom: '16px', padding: '14px 12px', borderRadius: '14px', background: 'rgba(248,250,252,0.9)', border: '1px solid rgba(148,163,184,0.22)' }}>
              <span aria-hidden="true" style={{ position: 'absolute', left: '22.5px', top: '28px', bottom: '28px', width: '1.5px', background: 'rgba(148,163,184,0.28)', zIndex: 0 }} />
              <div style={{ position: 'relative', zIndex: 1, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px' }}>
                <div style={{ display: 'flex', alignItems: 'flex-start', gap: '10px' }}>
                  <span style={{ width: '22px', height: '22px', borderRadius: '9999px', background: '#e0f2fe', color: '#0284c7', fontSize: '11px', fontWeight: 800, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>1</span>
                  <div style={{ fontSize: '12.5px', fontWeight: 700, color: '#0f172a', paddingTop: '2px' }}>Connect your GitHub account</div>
                </div>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="#64748b" aria-hidden="true" style={{ flexShrink: 0 }}>
                  <path d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0 1 12 6.844a9.59 9.59 0 0 1 2.504.337c1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0 0 22 12.017C22 6.484 17.522 2 12 2Z" />
                </svg>
              </div>
              <div style={{ position: 'relative', zIndex: 1, display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '10px' }}>
                <div style={{ display: 'flex', alignItems: 'flex-start', gap: '10px' }}>
                  <span style={{ width: '22px', height: '22px', borderRadius: '9999px', background: '#e0f2fe', color: '#0284c7', fontSize: '11px', fontWeight: 800, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>2</span>
                  <div>
                    <div style={{ fontSize: '12.5px', fontWeight: 700, color: '#0f172a' }}>Pick or create a repository</div>
                    <div style={{ fontSize: '11px', color: '#64748b', marginTop: '2px' }}>Choose where your solutions are saved.</div>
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
                    <div style={{ fontSize: '12.5px', fontWeight: 700, color: '#0f172a' }}>Solve &amp; Submit — Aqua does the rest</div>
                    <div style={{ fontSize: '11px', color: '#64748b', marginTop: '2px', lineHeight: 1.35 }}>Sit back and let Aqua automatically sync your accepted solutions to GitHub.</div>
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
              👩‍💻 • Built by an 🇮🇳 Indian student developer — A student never wants your data 🔒
            </p>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', marginTop: '12px' }}>
              <span style={{ fontSize: '10.5px', fontWeight: 600, color: '#64748b' }}>⭐ Give us a star on</span>
              <a
                href="https://github.com/chimataraghuram/Aqua"
                target="_blank"
                rel="noreferrer"
                title="Star Aqua on GitHub"
                style={{ width: '30px', height: '30px', borderRadius: '9999px', background: 'rgba(15,23,42,0.06)', border: '1px solid rgba(148,163,184,0.25)', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', color: '#0f172a', textDecoration: 'none' }}
              >
                <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                  <path d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0 1 12 6.844a9.59 9.59 0 0 1 2.504.337c1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0 0 22 12.017C22 6.484 17.522 2 12 2Z" />
                </svg>
              </a>
              <a
                href="https://chromewebstore.google.com/"
                target="_blank"
                rel="noreferrer"
                title="Rate on Chrome Web Store (Coming Soon)"
                style={{ width: '30px', height: '30px', borderRadius: '9999px', background: '#fff', border: '1px solid rgba(148,163,184,0.28)', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', textDecoration: 'none' }}
              >
                <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
                  <rect x="3" y="3" width="18" height="18" rx="3" fill="#f1f5f9" stroke="#cbd5e1" strokeWidth="1" />
                  <rect x="9" y="5.5" width="6" height="2" rx="1" fill="#fff" stroke="#cbd5e1" strokeWidth="0.8" />
                  <path d="M5.5 21a6.5 6.5 0 0 1 13 0" fill="#ea4335" />
                  <path d="M5.5 21a6.5 6.5 0 0 1 3-5.5L12 21Z" fill="#34a853" />
                  <path d="M12 14.5a6.5 6.5 0 0 1 6.5 6.5H12Z" fill="#fbbc05" />
                  <circle cx="12" cy="19" r="3" fill="#4285f4" stroke="#fff" strokeWidth="1" />
                </svg>
              </a>
            </div>
          </div>
        </main>
      ) : (
      <main className="popup-shell" style={{ paddingBottom: '12px' }}>
      {/* ── Centered Header + Floating Settings & Pending Alert ── */}
      <div style={{ position: 'relative', textAlign: 'center', marginBottom: '12px', paddingTop: '2px' }}>
        {todaySolved.size === 0 && (
          <div
            style={{
              position: 'absolute',
              top: 0,
              left: 0,
              display: 'inline-flex',
              alignItems: 'center',
              gap: '5px',
              padding: '5px 10px',
              borderRadius: '9999px',
              background: 'rgba(255,255,255,0.9)',
              border: '1px solid rgba(148,163,184,0.3)',
              boxShadow: '0 4px 12px rgba(15,23,42,0.08)',
              fontSize: '10.5px',
              fontWeight: 700,
              color: '#334155',
            }}
          >
            <span style={{ position: 'relative', display: 'inline-flex' }}>
              🔔
              <span style={{ position: 'absolute', top: '-3px', right: '-4px', width: '11px', height: '11px', borderRadius: '9999px', background: '#ef4444', color: '#fff', fontSize: '8px', fontWeight: 800, display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}>1</span>
            </span>
            <span>1 Pending Alert</span>
          </div>
        )}
        <img src="/icon128.png" alt="Aqua" width={112} height={64} className="popup-logo" style={{ width: '112px', height: '64px', objectFit: 'cover', borderRadius: '18px', margin: '0 auto 8px', display: 'block', boxShadow: '0 6px 18px rgba(2,132,199,0.22)' }} />
        <p className="subtitle" style={{ fontSize: '9.5px', letterSpacing: '0.06em', textTransform: 'uppercase', whiteSpace: 'nowrap', margin: 0 }}>
          ⚡ SOLVE MORE • CODE MORE • MANAGE LESS ⚡
        </p>
        <button
          type="button"
          className="icon-circle-btn"
          title="Settings"
          style={{ position: 'absolute', top: 0, right: 0, display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}
          onClick={() => chrome.runtime.openOptionsPage()}
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#475569" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z" />
            <circle cx="12" cy="12" r="3" />
          </svg>
        </button>
      </div>

      {/* ── Centered Hero Streak + Weekly Tracker + Stats Card ── */}
      <div className="glass-panel" style={{ padding: todaySolved.size === 0 ? '0 14px 28px' : '16px 14px 28px', marginBottom: '12px', overflow: 'hidden', border: todaySolved.size === 0 ? '1.5px solid rgba(249,115,22,0.55)' : undefined }}>
        {todaySolved.size === 0 && (
          <div
            style={{
              margin: '0 -14px 12px',
              padding: '8px 12px',
              background: 'linear-gradient(90deg, #f97316, #f59e0b)',
              color: '#fff',
              fontSize: '11px',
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
        <div className="hero-streak" style={{ padding: '2px 0 12px' }}>
          <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '2px' }}>
            <svg className="streak-svg" width="68" height="72" viewBox="0 0 64 72" fill="none" style={{ filter: 'drop-shadow(0 8px 16px rgba(249,115,22,0.38))' }}>
              <defs>
                <radialGradient id="aquaFlameRadial" cx="50%" cy="68%" r="60%">
                  <stop offset="0%" stopColor="#fef9c3" />
                  <stop offset="35%" stopColor="#fde047" />
                  <stop offset="68%" stopColor="#f97316" />
                  <stop offset="100%" stopColor="#ea580c" />
                </radialGradient>
                <linearGradient id="aquaFlameGloss" x1="20" y1="12" x2="40" y2="56" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stopColor="rgba(255,255,255,0.5)" />
                  <stop offset="50%" stopColor="rgba(255,255,255,0.08)" />
                  <stop offset="100%" stopColor="rgba(255,255,255,0)" />
                </linearGradient>
              </defs>
              <path
                d="M30 4C30 4 42 15 41 29C44 26 47 21 47 21C47 21 54 31 54 43C54 56 44 65 32 65C20 65 10 56 10 43C10 31 18 19 18 19C18 19 19 25 22 27C21 17 30 4 30 4Z"
                fill="url(#aquaFlameRadial)"
              />
              <path
                d="M31 28C31 28 38 35 38 45C38 51.5 35.5 57 32 57C28.5 57 26 51.5 26 45C26 38 28.5 32 31 28Z"
                fill="#fef9c3"
                opacity="0.85"
              />
              <path
                d="M18 22C14.5 29 13 37 15 45C13.5 37 15.5 29.5 19.5 24C19 23 18.5 22.4 18 22Z"
                fill="url(#aquaFlameGloss)"
              />
            </svg>
          </div>

          {todaySolved.size === 0 && (
            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                padding: '5px 12px',
                margin: '4px auto 6px',
                borderRadius: '9999px',
                background: '#fef3c7',
                border: '1px solid #fcd34d',
                color: '#92400e',
                fontSize: '11px',
                fontWeight: 700,
                boxShadow: '0 2px 8px rgba(245,158,11,0.18)',
              }}
            >
              <span aria-hidden="true">⚠️</span>
              <span>Day ending soon! Don&apos;t lose your streak!</span>
            </div>
          )}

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

          <p className="hero-streak-sub" style={{ margin: 0, color: todaySolved.size === 0 ? '#475569' : undefined, fontWeight: todaySolved.size === 0 ? 600 : undefined }}>
            {todaySolved.size === 0 ? "⏰ Solve today's problem to maintain your streak!" : 'Keep coding, keep growing! 🚀'}
          </p>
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
          <p style={{ margin: '12px 0 0', fontSize: '8.5px', color: '#64748b', fontWeight: 500, whiteSpace: 'nowrap' }}>
            👩‍💻 • Built by an 🇮🇳 Indian student developer — A student never wants your data 🔒
          </p>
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
              background: todaySolved.size > 0
                ? 'linear-gradient(135deg, #0ea5e9, #2563eb)'
                : 'linear-gradient(135deg, #f43f5e, #f97316)',
              boxShadow: todaySolved.size > 0
                ? '0 8px 20px rgba(37, 99, 235, 0.35)'
                : '0 8px 20px rgba(249, 115, 22, 0.38)',
            }}
            onClick={() => chrome.tabs.create({ url: 'https://leetcode.com/problemset/' })}
          >
            <span>
              {todaySolved.size > 0 ? (
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#34d399" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <circle cx="12" cy="12" r="9.5" />
                    <path d="m8.5 12.5 2.5 2.5 4.5-5" />
                  </svg>
                  Solved Today&apos;s Problem
                </span>
              ) : (
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '7px' }}>
                  <span aria-hidden="true">🔔</span>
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
          <p style={{ margin: '12px 0 0', fontSize: '8.5px', color: '#64748b', fontWeight: 500, whiteSpace: 'nowrap' }}>
            👩‍💻 • Built by an 🇮🇳 Indian student developer — A student never wants your data 🔒
          </p>
        </div>
      )}

      {error && <p className="bad" style={{ marginTop: '8px', textAlign: 'center' }}>{error}</p>}
    </main>
      )}
    </>
  );
}

createRoot(document.getElementById('root')!).render(<App />);
