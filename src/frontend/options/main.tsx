import { createRoot } from 'react-dom/client';
import '../popup/style.css';
import { defaults, type Platform, type Settings } from '../../shared/types';
import { useEffect, useState, type ReactNode } from 'react';

const hasRuntime =
  typeof chrome !== 'undefined' && Boolean(chrome?.runtime?.id);

const msg = (x: unknown) =>
  hasRuntime
    ? new Promise<any>((r) => chrome.runtime.sendMessage(x, r))
    : Promise.resolve(
        (x as { type?: string })?.type === 'GET_STATE'
          ? { settings: defaults, auth: null }
          : { ok: true }
      );

const PLATFORMS: Array<{ id: Platform; label: string; color: string; svg: ReactNode }> = [
  {
    id: 'leetcode',
    label: 'LeetCode',
    color: '#f59e0b',
    svg: (
      <svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor">
        <path d="M13.483 0a1.374 1.374 0 0 0-.961.438L7.116 6.226l-3.854 4.126a5.266 5.266 0 0 0-1.209 2.104 5.35 5.35 0 0 0-.125.513 5.527 5.527 0 0 0 .062 2.362 5.83 5.83 0 0 0 .349 1.017 5.938 5.938 0 0 0 1.271 1.818l4.277 4.193.039.038c2.248 2.165 5.852 2.133 8.063-.074l2.396-2.392c.54-.54.54-1.414.003-1.955a1.378 1.378 0 0 0-1.951-.003l-2.396 2.392a3.021 3.021 0 0 1-4.205.038l-.02-.019-4.276-4.193c-.652-.64-.972-1.469-.948-2.263a2.68 2.68 0 0 1 .066-.523 2.545 2.545 0 0 1 .619-1.164L9.13 8.114c1.058-1.134 3.204-1.27 4.43-.278l3.501 2.831c.593.48 1.461.387 1.94-.207a1.384 1.384 0 0 0-.207-1.943l-3.5-2.831c-.8-.647-1.766-1.045-2.774-1.202l2.015-2.158A1.384 1.384 0 0 0 13.483 0zm-2.866 12.815a1.38 1.38 0 0 0-1.38 1.382 1.38 1.38 0 0 0 1.38 1.382H20.79a1.38 1.38 0 0 0 1.38-1.382 1.38 1.38 0 0 0-1.38-1.382z" />
      </svg>
    ),
  },
  {
    id: 'geeksforgeeks',
    label: 'GeeksforGeeks',
    color: '#16a34a',
    svg: (
      <svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor">
        <path d="M21.45 14.315c-.143.28-.334.532-.565.745a3.691 3.691 0 0 1-1.104.695 4.51 4.51 0 0 1-3.116-.016 3.79 3.79 0 0 1-2.135-2.078 3.571 3.571 0 0 1-.13-.352H9.6a3.571 3.571 0 0 1-.13.352 3.79 3.79 0 0 1-2.135 2.078 4.51 4.51 0 0 1-3.116.016 3.691 3.691 0 0 1-1.104-.695 2.695 2.695 0 0 1-.565-.745A3.24 3.24 0 0 1 2.2 12.8c0-.56.125-1.073.35-1.515.225-.442.536-.81.918-1.087a4.06 4.06 0 0 1 1.335-.626 5.59 5.59 0 0 1 1.61-.217c.59 0 1.15.106 1.664.307.513.2.96.495 1.326.867l-1.34 1.325a2.35 2.35 0 0 0-.746-.49 2.29 2.29 0 0 0-.904-.175c-.62 0-1.132.192-1.522.57-.39.38-.586.885-.586 1.505 0 .62.196 1.125.586 1.505.39.378.902.57 1.522.57.47 0 .88-.117 1.22-.348.34-.232.57-.555.682-.96H5.7v-1.78h4.52v1.78h-.002zm10.35 0" />
      </svg>
    ),
  },
  {
    id: 'codechef',
    label: 'CodeChef',
    color: '#92400e',
    svg: (
      <svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor">
        <path d="M12 2C9.24 2 7 4.24 7 7c0 .34.04.67.1.99A3.5 3.5 0 0 0 4 11.45c0 1.52.97 2.81 2.32 3.3V19a2 2 0 0 0 2 2h7.36a2 2 0 0 0 2-2v-4.25A3.5 3.5 0 0 0 20 11.45a3.5 3.5 0 0 0-3.1-3.46c.06-.32.1-.65.1-.99 0-2.76-2.24-5-5-5zm-2 13h4v2h-4v-2z" />
      </svg>
    ),
  },
  {
    id: 'hackerrank',
    label: 'HackerRank',
    color: '#10b981',
    svg: (
      <svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor">
        <path d="M12 0c1.285 0 9.75 4.886 10.392 6 .645 1.115.645 10.885 0 12S13.287 24 12 24s-9.75-4.885-10.395-6c-.641-1.115-.641-10.885 0-12C2.25 4.886 10.715 0 12 0zm2.295 6.799c-.141 0-.258.115-.258.258v3.875H9.963V6.908h.701c.141 0 .254-.115.254-.258 0-.094-.049-.176-.123-.221L9.223 4.856a.26.26 0 0 0-.368 0L7.283 6.429a.257.257 0 0 0 .131.479h.701v10.184c0 .143.115.258.258.258h1.333a.257.257 0 0 0 .257-.258v-4.084h4.074v4.084c0 .143.115.258.258.258h1.333a.257.257 0 0 0 .257-.258V7.057a.257.257 0 0 0-.257-.258z" />
      </svg>
    ),
  },
];

function App() {
  const [s, setS] = useState<Settings>();
  const [authLogin, setAuthLogin] = useState<string>('');
  const [repos, setRepos] = useState<any[]>([]);
  const [branches, setBranches] = useState<string[]>([]);
  const [repoSection, setRepoSection] = useState<'create' | 'existing' | 'both'>('both');
  const [pat, setPat] = useState('');
  const [newRepoName, setNewRepoName] = useState('');
  const [newRepoPrivate, setNewRepoPrivate] = useState(true);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [deviceCode, setDeviceCode] = useState('');

  useEffect(() => {
    if (!hasRuntime) return;
    const onMsg = (m: { type?: string; userCode?: string }) => {
      if (m?.type === 'DEVICE_CODE' && m.userCode) {
        setDeviceCode(m.userCode);
        navigator.clipboard?.writeText(m.userCode).catch(() => {});
      }
    };
    chrome.runtime.onMessage.addListener(onMsg);
    return () => chrome.runtime.onMessage.removeListener(onMsg);
  }, []);

  useEffect(() => {
    msg({ type: 'GET_STATE' }).then(async (d) => {
      setS(d.settings);
      document.body.classList.toggle('dark', Boolean(d.settings?.darkMode));
      if (d.auth) {
        setAuthLogin(d.auth.login || '');
        const list = await msg({ type: 'GET_REPOS' });
        if (Array.isArray(list)) setRepos(list);
        if (d.settings?.repository) {
          setRepoSection('existing');
          const b = await msg({
            type: 'GET_BRANCHES',
            repository: d.settings.repository,
          });
          if (Array.isArray(b)) setBranches(b.map((x: any) => x.name));
        }
      }
    });
  }, []);

  if (!s) return <main>Loading…</main>;

  const set = <K extends keyof Settings>(k: K, v: Settings[K]) =>
    setS((prev) => {
      if (!prev) return prev;
      const next = { ...prev, [k]: v };
      msg({ type: 'SAVE_SETTINGS', settings: next });
      return next;
    });

  const togglePlatform = (p: Platform, enabled: boolean) =>
    set('enabledPlatforms', { ...s.enabledPlatforms, [p]: enabled });

  const handleCreateRepo = async () => {
    setError('');
    setNotice('');
    const name = newRepoName.trim();
    if (!name) {
      setError('Enter a repository name.');
      return;
    }
    const created = await msg({
      type: 'CREATE_REPO',
      name,
      isPrivate: newRepoPrivate,
      includeReadme: true,
    });
    if (created?.error) {
      setError(created.error);
      return;
    }
    setRepos([created, ...repos]);
    setBranches([created.default_branch || 'main']);
    setRepoSection('create');
    setS((prev) =>
      prev
        ? {
            ...prev,
            repository: created.full_name,
            branch: created.default_branch,
          }
        : prev
    );
    setNewRepoName('');
    setNotice(`Created and selected ${created.full_name}.`);
  };

  return (
    <main className="options">
      <header className="options-topbar">
        <div className="topbar-left">
          <img
            src="/icon128.png"
            alt="Aqua"
            width={42}
            height={42}
            style={{ borderRadius: '11px', objectFit: 'cover', boxShadow: '0 4px 14px rgba(37, 99, 235, 0.28)' }}
          />
          <h1 className="brand">
            <span>Aqua</span>
          </h1>
          <span className="topbar-sep">|</span>
          <p className="subtitle">Code More. Manage Less. ⚡</p>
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
                document.body.classList.remove('dark');
                await msg({ type: 'SAVE_SETTINGS', settings: updated });
              }}
            >
              ☀️ Light
            </button>
            <button
              type="button"
              className={`theme-seg-btn ${s.darkMode ? 'active' : ''}`}
              onClick={async () => {
                if (s.darkMode) return;
                const updated = { ...s, darkMode: true };
                setS(updated);
                document.body.classList.add('dark');
                await msg({ type: 'SAVE_SETTINGS', settings: updated });
              }}
            >
              🌙 Dark
            </button>
          </div>
          {authLogin && (
            <button
              type="button"
              className="logout-btn"
              style={{ position: 'static' }}
              onClick={async () => {
                setError('');
                await msg({ type: 'DISCONNECT_GITHUB' });
                setAuthLogin('');
                setRepos([]);
                setBranches([]);
                setNotice('Logged out from GitHub.');
              }}
            >
              Logout ↪
            </button>
          )}
        </div>
      </header>

      <div className="stepper" style={{ marginBottom: '22px' }}>
        <div className="step">
          <span className="step-num">1</span>
          <div>
            <strong>Connect</strong>
            <small>Link your account</small>
          </div>
        </div>
        <div className="step-line" />
        <div className="step">
          <span className="step-num">2</span>
          <div>
            <strong>Configure</strong>
            <small>Set your preferences</small>
          </div>
        </div>
        <div className="step-line" />
        <div className="step">
          <span className="step-num">3</span>
          <div>
            <strong>Organize</strong>
            <small>Manage files</small>
          </div>
        </div>
        <div className="step-line" />
        <div className="step">
          <span className="step-num">4</span>
          <div>
            <strong>Done</strong>
            <small>You&apos;re all set!</small>
          </div>
        </div>
      </div>

      <div className="options-grid">
        <section className="card">
          <div className="card-head">
            <div className="card-head-left">
              <span className="card-icon-badge" aria-hidden="true">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M12 0C5.37 0 0 5.37 0 12c0 5.31 3.435 9.795 8.205 11.385.6.105.825-.255.825-.57 0-.285-.015-1.23-.015-2.235-3.015.555-3.795-.735-4.035-1.41-.135-.345-.72-1.41-1.23-1.695-.42-.225-1.02-.78-.015-.795.945-.015 1.62.87 1.845 1.23 1.08 1.815 2.805 1.305 3.495.99.105-.78.42-1.305.765-1.605-2.67-.3-5.46-1.335-5.46-5.925 0-1.305.465-2.385 1.23-3.225-.12-.3-.54-1.53.12-3.18 0 0 1.005-.315 3.3 1.23.96-.27 1.98-.405 3-.405s2.04.135 3 .405c2.295-1.56 3.3-1.23 3.3-1.23.66 1.65.24 2.88.12 3.18.765.84 1.23 1.905 1.23 3.225 0 4.605-2.805 5.625-5.475 5.925.435.375.81 1.095.81 2.22 0 1.605-.015 2.895-.015 3.3 0 .315.225.69.825.57A12.02 12.02 0 0 0 24 12c0-6.63-5.37-12-12-12z" />
                </svg>
              </span>
              <div>
                <h2>GitHub Connection</h2>
                <p className="card-sub">Connect your GitHub account to get started</p>
              </div>
            </div>
            {authLogin && <span className="badge-ok">✓ Connected</span>}
          </div>
          {authLogin && (
            <a
              className="profile-glass-card"
              href={`https://github.com/${authLogin}`}
              target="_blank"
              rel="noreferrer"
            >
              <img
                src={`https://github.com/${authLogin}.png?size=64`}
                alt={authLogin}
                width={36}
                height={36}
                style={{ borderRadius: '50%', objectFit: 'cover' }}
              />
              <div style={{ flex: 1 }}>
                <div style={{ fontWeight: 700, fontSize: '14px' }}>{authLogin}</div>
                <div className="subtitle" style={{ fontSize: '11px' }}>@{authLogin} · Ready to sync ✓</div>
              </div>
              <span style={{ opacity: 0.7, fontSize: '13px' }}>↗</span>
            </a>
          )}
          <div className="actions" style={{ marginBottom: '10px' }}>
            <button
              type="button"
              className={`btn-full ${authLogin ? 'secondary' : ''}`}
              onClick={async () => {
                setError('');
                if (!s.githubClientId) {
                  const updated = { ...s, githubClientId: defaults.githubClientId };
                  setS(updated);
                  await msg({ type: 'SAVE_SETTINGS', settings: updated });
                }
                setNotice('Opening GitHub Device Flow…');
                const res = await msg({ type: 'CONNECT_GITHUB' });
                if (res?.error) {
                  setNotice('');
                  setError(res.error);
                  return;
                }
                if (res?.auth?.login) {
                  setDeviceCode('');
                  setAuthLogin(res.auth.login);
                  const list = await msg({ type: 'GET_REPOS' });
                  if (Array.isArray(list)) setRepos(list);
                  setNotice(`Connected as ${res.auth.login}.`);
                }
              }}
            >
              {authLogin ? '↻ Switch GitHub Account' : '🔗 Connect with GitHub'}
            </button>
          </div>
          {deviceCode && (
            <div
              style={{
                marginTop: '10px',
                padding: '12px 14px',
                borderRadius: '14px',
                background: 'rgba(56, 189, 248, 0.14)',
                border: '1px solid rgba(56, 189, 248, 0.35)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '10px',
              }}
            >
              <div>
                <div style={{ fontSize: '11px', opacity: 0.8 }}>
                  Enter this code on GitHub (copied!):
                </div>
                <div style={{ fontSize: '20px', fontWeight: 800, letterSpacing: '2px', color: '#38bdf8' }}>
                  {deviceCode}
                </div>
              </div>
              <button
                type="button"
                className="secondary"
                style={{ padding: '6px 12px', fontSize: '12px' }}
                onClick={() => navigator.clipboard?.writeText(deviceCode).catch(() => {})}
              >
                Copy
              </button>
            </div>
          )}
          {notice && <p className="ok" style={{ marginTop: '8px', fontSize: '12px' }}>{notice}</p>}
          {error && <p className="bad" style={{ marginTop: '8px', fontSize: '12px' }}>{error}</p>}
          <details style={{ marginTop: '12px' }}>
            <summary style={{ cursor: 'pointer', fontSize: '12px', fontWeight: 600, opacity: 0.75 }}>
              Advanced: Use Personal Access Token
            </summary>
            <label>
              Personal Access Token
              <input
                type="password"
                value={pat}
                onChange={(e) => setPat(e.target.value)}
                placeholder={
                  authLogin ? '•••••••••••••••••••• (token saved)' : 'ghp_... (repo scope)'
                }
              />
            </label>
            <div className="actions">
              <button
                type="button"
                className="btn-full secondary"
                onClick={async () => {
                  setError('');
                  setNotice('');
                  const res = await msg({ type: 'CONNECT_PAT', token: pat });
                  if (res?.error) {
                    setError(res.error);
                    return;
                  }
                  setPat('');
                  setAuthLogin(res.auth.login);
                  const list = await msg({ type: 'GET_REPOS' });
                  if (Array.isArray(list)) setRepos(list);
                  setNotice(`Connected as ${res.auth.login}.`);
                }}
              >
                {authLogin ? '↻ Update Token' : 'Connect with Token'}
              </button>
            </div>
          </details>
          {authLogin && (
            <div className="status-pill status-pill--green">
              <span className="status-dot" />
              <span>Signed in as @{authLogin}</span>
              <span className="status-pill-sub">Ready to sync ✓</span>
            </div>
          )}
        </section>

        <section className="card">
          <div className="card-head">
            <h2 style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#2563eb" strokeWidth="2">
                <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" />
              </svg>
              Repository
            </h2>
            {s.repository && <span className="badge-ok">✓ Done</span>}
          </div>

          <details open={repoSection === 'create' || repoSection === 'both'}>
            <summary
              onClick={(e) => {
                e.preventDefault();
                setRepoSection(repoSection === 'create' ? 'existing' : 'create');
              }}
              style={{ cursor: 'pointer', fontWeight: 600, margin: '8px 0' }}
            >
              Create a new repository
            </summary>
            <label>
              Repository name
              <input
                value={newRepoName}
                onChange={(e) => setNewRepoName(e.target.value)}
                placeholder="e.g. dsa-solutions"
              />
            </label>
            <label>
              Visibility
              <select
                value={newRepoPrivate ? 'private' : 'public'}
                onChange={(e) => setNewRepoPrivate(e.target.value === 'private')}
              >
                <option value="private">Private</option>
                <option value="public">Public</option>
              </select>
            </label>
            <button type="button" className="btn-full" onClick={handleCreateRepo}>
              + Create &amp; select repository
            </button>
          </details>

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '10px',
              margin: '12px 0',
              color: '#64748b',
              fontSize: '12px',
              fontWeight: 600,
            }}
          >
            <hr style={{ flex: 1, margin: 0 }} />
            <span>OR</span>
            <hr style={{ flex: 1, margin: 0 }} />
          </div>

          <details open={repoSection === 'existing' || repoSection === 'both'}>
            <summary
              onClick={(e) => {
                e.preventDefault();
                setRepoSection(repoSection === 'existing' ? 'create' : 'existing');
              }}
              style={{ cursor: 'pointer', fontWeight: 600, margin: '8px 0' }}
            >
              Use existing repository
            </summary>
            <label>
              Repository
              <select
                value={s.repository || ''}
                onChange={async (e) => {
                  const repo = e.target.value;
                  set('repository', repo);
                  if (repo) {
                    setRepoSection('existing');
                    const b = await msg({ type: 'GET_BRANCHES', repository: repo });
                    if (Array.isArray(b)) {
                      const names = b.map((x: any) => x.name);
                      const nextBranch = names[0] || 'main';
                      setBranches(names);
                      set('branch', nextBranch);
                      await msg({
                        type: 'SAVE_SETTINGS',
                        settings: { ...s, repository: repo, branch: nextBranch },
                      });
                      setNotice(`Selected ${repo} and updated README & platform folders.`);
                    }
                  } else {
                    setBranches([]);
                  }
                }}
              >
                <option value="">Select repository</option>
                {repos.map((r) => (
                  <option key={r.full_name} value={r.full_name}>
                    {r.full_name} ({r.private ? 'private' : 'public'})
                  </option>
                ))}
              </select>
            </label>

            <label>
              Branch
              {branches.length > 0 ? (
                <select
                  value={s.branch || ''}
                  onChange={(e) => set('branch', e.target.value)}
                >
                  {branches.map((b) => (
                    <option key={b} value={b}>
                      {b}
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  value={s.branch || ''}
                  onChange={(e) => set('branch', e.target.value)}
                  placeholder="main"
                />
              )}
            </label>
          </details>

          {s.repository && (
            <div className="status-pill status-pill--green">
              <span className="status-dot" />
              <span>Active: {s.repository}</span>
              <span className="status-pill-sub">{s.branch || 'main'}</span>
            </div>
          )}
        </section>

        <section className="card">
          <div className="card-head">
            <h2 style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#2563eb" strokeWidth="2">
                <path d="M23 4v6h-6M1 20v-6h6" />
                <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15" />
              </svg>
              Platforms &amp; Sync
            </h2>
            {PLATFORMS.some((p) => s.enabledPlatforms?.[p.id] ?? true) && (
              <span className="badge-ok">✓ Done</span>
            )}
          </div>
          {PLATFORMS.map((p) => (
            <label
              key={p.id}
              style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}
            >
              <input
                type="checkbox"
                checked={s.enabledPlatforms?.[p.id] ?? true}
                onChange={(e) => togglePlatform(p.id, e.target.checked)}
              />
              <span
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  width: '22px',
                  height: '22px',
                  borderRadius: '6px',
                  background: p.color,
                  color: '#ffffff',
                  fontSize: '10px',
                  fontWeight: 800,
                }}
              >
                {p.svg}
              </span>
              <span>{p.label}</span>
            </label>
          ))}
          <div className="auto-box">
            <div style={{ fontWeight: 700, marginBottom: '4px' }}>
              Handled automatically for you:
            </div>
            <div>✓ Automatically sync accepted submissions</div>
          </div>
          <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', marginTop: '10px' }}>
            <input
              type="checkbox"
              checked={s.autoSync ?? true}
              onChange={(e) => set('autoSync', e.target.checked)}
            />
            <span>Auto-sync accepted submissions</span>
          </label>
          <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}>
            <input
              type="checkbox"
              checked={s.notifySuccess ?? true}
              onChange={(e) => set('notifySuccess', e.target.checked)}
            />
            <span>Desktop notification on sync</span>
          </label>
          <label>
            Duplicate behavior
            <select
              value={s.duplicateBehavior}
              onChange={(e) =>
                set('duplicateBehavior', e.target.value as Settings['duplicateBehavior'])
              }
            >
              <option value="update">Update existing (Auto default)</option>
              <option value="version">Save as new version / optimal (-v2, -v3)</option>
              <option value="skip">Skip</option>
              <option value="ask">Ask before updating</option>
            </select>
          </label>
        </section>

        <section className="card">
          <div className="card-head">
            <h2 style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#2563eb" strokeWidth="2">
                <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z" />
              </svg>
              File Organization
            </h2>
            {s.rootFolder && <span className="badge-ok">✓ Done</span>}
          </div>
          <label>
            Root folder (optional)
            <input
              value={s.rootFolder}
              onChange={(e) => set('rootFolder', e.target.value)}
              placeholder="Repository root (default) — or enter subfolder"
            />
          </label>
          <div className="auto-box">
            <div style={{ fontWeight: 700, marginBottom: '6px' }}>
              Handled automatically for you:
            </div>
            <div>✓ Organized by platform folder</div>
            <div>✓ Problem ID included in folder name</div>
            <div>✓ Auto-generated README.md per problem</div>
            <div style={{ marginTop: '6px', opacity: 0.8, fontFamily: 'monospace' }}>
              {s.rootFolder ? `${s.rootFolder}/` : ''}LeetCode/0001-two-sum/solution.py
            </div>
          </div>
          <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', marginTop: '8px' }}>
            <input
              type="checkbox"
              checked={s.includeId ?? true}
              onChange={(e) => set('includeId', e.target.checked)}
            />
            <span>Include problem ID in folder name</span>
          </label>
          <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}>
            <input
              type="checkbox"
              checked={s.includeReadme ?? true}
              onChange={(e) => set('includeReadme', e.target.checked)}
            />
            <span>Generate problem README.md</span>
          </label>
          <label>
            Commit template
            <input
              value={s.commitTemplate}
              onChange={(e) => set('commitTemplate', e.target.value)}
            />
          </label>
        </section>
      </div>

      <div className="options-footer">
        <button
          onClick={async () => {
            setError('');
            await msg({ type: 'SAVE_SETTINGS', settings: s });
            setNotice('Settings saved.');
          }}
        >
          ✓ Save All Changes
        </button>
        {notice && <p className="ok">{notice}</p>}
        {error && <p className="bad">{error}</p>}
      </div>

      <footer className="dev-footer">
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <img
            src="/icon128.png"
            alt="CHIMATA RAGHURAM (TechBoy)"
            width={48}
            height={48}
            style={{ borderRadius: '10px', objectFit: 'cover' }}
          />
          <div>
            <div style={{ fontWeight: 700, fontSize: '13px', letterSpacing: '0.03em' }}>
              CHIMATA RAGHURAM (TECHBOY)
            </div>
            <div className="subtitle" style={{ fontSize: '11px', fontStyle: 'italic' }}>
              🇮🇳 Indian Student Developer · Full-Stack Developer &amp; AI Enthusiast
            </div>
            <div className="subtitle" style={{ fontSize: '10px', fontStyle: 'italic', marginTop: '2px' }}>
              Secure extension — a student never wants your data.
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <a
            className="repo-link"
            style={{ margin: 0 }}
            href="https://github.com/chimataraghuram/Aqua"
            target="_blank"
            rel="noreferrer"
          >
            GitHub Repository
          </a>
          <a
            className="badge-ok"
            style={{ textDecoration: 'none', background: '#e2e8f0', color: '#0f172a' }}
            href="https://github.com/chimataraghuram/Aqua"
            target="_blank"
            rel="noreferrer"
          >
            ★ Star
          </a>
          <a
            className="badge-ok"
            style={{ textDecoration: 'none', background: '#dbeafe', color: '#1d4ed8' }}
            href="https://github.com/chimataraghuram/Aqua/pulls"
            target="_blank"
            rel="noreferrer"
          >
            Contribute
          </a>
        </div>

        <div>
          <div style={{ fontWeight: 700, fontSize: '12px' }}>
            Contact Me
          </div>
          <a
            className="repo-link"
            style={{ margin: 0, fontSize: '12px' }}
            href="mailto:chimataraghuram02a@gmail.com"
          >
            chimataraghuram02a@gmail.com
          </a>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <a
            href="https://github.com/chimataraghuram"
            target="_blank"
            rel="noreferrer"
            title="GitHub"
            style={{ color: 'inherit' }}
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
              <path d="M12 0C5.37 0 0 5.37 0 12c0 5.31 3.435 9.795 8.205 11.385.6.105.825-.255.825-.57 0-.285-.015-1.23-.015-2.235-3.015.555-3.795-.735-4.035-1.41-.135-.345-.72-1.41-1.23-1.695-.42-.225-1.02-.78-.015-.795.945-.015 1.62.87 1.845 1.23 1.08 1.815 2.805 1.305 3.495.99.105-.78.42-1.305.765-1.605-2.67-.3-5.46-1.335-5.46-5.925 0-1.305.465-2.385 1.23-3.225-.12-.3-.54-1.53.12-3.18 0 0 1.005-.315 3.3 1.23.96-.27 1.98-.405 3-.405s2.04.135 3 .405c2.295-1.56 3.3-1.23 3.3-1.23.66 1.65.24 2.88.12 3.18.765.84 1.23 1.905 1.23 3.225 0 4.605-2.805 5.625-5.475 5.925.435.375.81 1.095.81 2.22 0 1.605-.015 2.895-.015 3.3 0 .315.225.69.825.57A12.02 12.02 0 0 0 24 12c0-6.63-5.37-12-12-12z" />
            </svg>
          </a>
          <a
            href="https://www.linkedin.com/in/chimataraghuram"
            target="_blank"
            rel="noreferrer"
            title="LinkedIn"
            style={{ color: '#0a66c2' }}
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
              <path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.88 8.56a1.68 1.68 0 0 0 1.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 0 0-1.69 1.69c0 .93.76 1.68 1.69 1.68m1.39 9.94v-8.37H5.5v8.37h2.77z" />
            </svg>
          </a>
        </div>
      </footer>
    </main>
  );
}

createRoot(document.getElementById('root')!).render(<App />);
