import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { defaults, type Auth, type Message, type Submission, type SyncRecord } from '../src/shared/types';
import { shouldReplaceExistingSolution } from '../src/backend/versioning';

const settings = {
  ...defaults,
  repository: 'tester/private-solutions',
  branch: 'main',
  autoSync: true,
  includeReadme: false,
  notifySuccess: false,
  notifyFailure: false,
};

const submission: Submission = {
  platform: 'leetcode',
  title: 'Fixture',
  slug: 'fixture',
  url: 'https://leetcode.com/problems/fixture/',
  language: 'python',
  code: 'print(1)',
  timestamp: 1700000000000,
};

type Handler = (message: Message, sender: object, respond: (reply: unknown) => void) => void;
let handler: Handler;
let local: { settings: typeof settings; auth: Auth; pending: SyncRecord[]; history: SyncRecord[] };
let solutionWrites: Array<{ path: string; branch: string }>;
let writtenSource: string | undefined;
let readmeWrites: string[];
let offline: boolean;
let failProblemReadme: boolean;
let failProgress: boolean;
let protectMain: boolean;
let remoteWrites: string[];
let repositoryFiles: Record<string, string>;
let previousReadme: string | undefined;
let savedReadme: string | undefined;
let onStartup: () => void;
let onInstalled: (details: { reason: string; previousVersion?: string }) => Promise<void>;
let alarmListeners: Array<(alarm: { name: string }) => void>;
let onUpdate: () => void;
let onTabRemoved: () => void;
let onTabUpdated: (id: number, info: chrome.tabs.TabChangeInfo, tab: Pick<chrome.tabs.Tab, 'url'>) => void;
let onTabActivated: (info: { tabId: number }) => void;
let answerTabLookup: (tab: Pick<chrome.tabs.Tab, 'url'>) => void;
let onAuthChanged: (changes: Record<string, chrome.storage.StorageChange>, area: string) => void;
let tabUrls: string[];
let reload: ReturnType<typeof vi.fn>;
const originalCommit = '1'.repeat(40);

const extensionBase = 'chrome-extension://aqua-test/';
const hubSender = { id: 'aqua-test', url: extensionBase + 'aqua.html' };
const codingSender = { id: 'aqua-test', url: submission.url, frameId: 0 };

describe('authoritative solution version ordering', () => {
  it.each([
    [true, 100, 100, false],
    [false, 100, 101, true],
    [false, 101, 100, false],
    [false, undefined, 101, false],
  ] as const)('requires a strictly newer acceptance timestamp', (identical, existing, incoming, expected) => {
    expect(shouldReplaceExistingSolution({ identical, existingAcceptanceAt: existing, incomingAcceptanceAt: incoming })).toBe(expected);
  });
});
function send(message: Message, sender?: object): Promise<unknown> {
  const content = ['GET_CAPTURE_STATE', 'CHECK_PROBLEM', 'SUBMISSION_ACCEPTED', 'LEETCODE_ACCEPTED'].includes(message.type);
  return new Promise(resolve => handler(message, sender ?? (content ? codingSender : hubSender), resolve));
}

beforeEach(async () => {
  vi.resetModules();
  local = {
    settings: structuredClone(settings),
    auth: { login: 'tester', token: 'test-token' },
    pending: [],
    history: [],
  };
  solutionWrites = [];
  writtenSource = undefined;
  readmeWrites = [];
  offline = true;
  failProblemReadme = false;
  failProgress = false;
  protectMain = false;
  remoteWrites = [];
  repositoryFiles = {};
  previousReadme = undefined;
  savedReadme = undefined;
  alarmListeners = [];
  tabUrls = [];
  reload = vi.fn();
  const progressFiles = new Map<string, { sha: string; content: string }>();
  const event = { addListener: vi.fn() };
  vi.stubGlobal('chrome', {
    runtime: {
      id: 'aqua-test',
      getManifest: () => ({ version: '1.5.0' }),
      getURL: (path: string) => extensionBase + path.replace(/^\//, ''),
      onMessage: { addListener: (listener: Handler) => { handler = listener; } },
      onInstalled: { addListener: (listener: typeof onInstalled) => { onInstalled = listener; } },
      onStartup: { addListener: (listener: () => void) => { onStartup = listener; } },
      onUpdateAvailable: { addListener: (listener: () => void) => { onUpdate = listener; } },
      reload,
    },
    alarms: {
      get: vi.fn(),
      create: vi.fn(),
      clear: vi.fn(),
      onAlarm: { addListener: (listener: (alarm: { name: string }) => void) => { alarmListeners.push(listener); } },
    },
    storage: {
      onChanged: { addListener: (listener: typeof onAuthChanged) => { onAuthChanged = listener; } },
      local: {
        get: async (key: keyof typeof local) => ({ [key]: structuredClone(local[key]) }),
        set: async (values: Partial<typeof local>) => Object.assign(local, structuredClone(values)),
        remove: async (key: keyof typeof local) => { delete local[key]; },
      },
    },
    tabs: {
      create: vi.fn(async () => ({})),
      onRemoved: { addListener: (listener: () => void) => { onTabRemoved = listener; } },
      onUpdated: { addListener: (listener: typeof onTabUpdated) => { onTabUpdated = listener; } },
      onActivated: { addListener: (listener: typeof onTabActivated) => { onTabActivated = listener; } },
      get: (_id: number, callback: typeof answerTabLookup) => { answerTabLookup = callback; },
      query: async () => tabUrls.map(url => ({ url })),
    },
    action: { setBadgeText: vi.fn(), setIcon: vi.fn(), setTitle: vi.fn() },
    notifications: { onClicked: event },
  });
  vi.stubGlobal('fetch', async (input: string, init?: RequestInit) => {
    const endpoint = new URL(input);
    const path = endpoint.pathname;
    if (path.includes('/git/trees/')) {
      return Response.json({
        sha: `tree-sha:${JSON.stringify(repositoryFiles)}`,
        truncated: false,
        tree: Object.keys(repositoryFiles).map(path => ({ path, type: 'blob', mode: '100644', sha: encodeURIComponent(path) })),
      });
    }
    if (path.includes('/git/blobs/')) return new Response(repositoryFiles[decodeURIComponent(path.split('/').at(-1)!)]);
    if (init?.method === 'PUT' && path.endsWith('.py')) {
      const { branch, content } = JSON.parse(String(init.body));
      solutionWrites.push({ path, branch });
      if (offline) throw new TypeError('Failed to fetch');
      if (protectMain && branch === 'main') return Response.json({ message: 'Changes must be made through a pull request.' }, { status: 403 });
      writtenSource = Buffer.from(content, 'base64').toString('utf-8');
      if (branch === 'main') repositoryFiles[decodeURIComponent(path.split('/contents/')[1])] = writtenSource;
      return Response.json({ commit: { sha: 'solution-commit' } });
    }
    if (path.includes('/.aqua/progress/')) {
      if (init?.method === 'PUT') {
        const { branch, content } = JSON.parse(String(init.body));
        if (failProgress) return Response.json({}, { status: 503 });
        remoteWrites.push(`progress:${branch}`);
        progressFiles.set(`${path}:${branch}`, { sha: 'progress-sha', content });
        return Response.json({ commit: { sha: 'progress-commit' } });
      }
      const file = progressFiles.get(`${path}:${endpoint.searchParams.get('ref')}`);
      return file ? Response.json(file) : Response.json({}, { status: 404 });
    }
    if (path.includes('/git/ref/heads/')) return Response.json({ object: { sha: originalCommit } });
    if (!init?.method && path.includes('/git/commits/')) return Response.json({ tree: { sha: 'base-tree-sha' } });
    if (init?.method === 'POST' && path.endsWith('/git/trees')) {
      const { tree } = JSON.parse(String(init.body)) as { tree: Array<{ path: string; content?: string }> };
      for (const entry of tree) {
        if (typeof entry.content === 'string') {
          repositoryFiles[entry.path] = entry.content;
          if (entry.path === 'README.md') {
            savedReadme = entry.content;
            readmeWrites.push('/contents/README.md');
          }
        }
      }
      return Response.json({ sha: 'new-tree-sha' });
    }
    if (init?.method === 'POST' && path.endsWith('/git/commits')) {
      return Response.json({ sha: 'atomic-commit-sha', html_url: 'https://github.com/tester/private-solutions/commit/atomic-commit-sha' });
    }
    if (init?.method === 'PATCH' && path.includes('/git/refs/heads/')) {
      return Response.json({ object: { sha: 'atomic-commit-sha' } });
    }
    if (init?.method === 'POST' && path.endsWith('/pulls')) {
      remoteWrites.push('open-pr');
      return Response.json({ html_url: 'https://github.com/tester/private-solutions/pull/1' });
    }
    if (init?.method === 'PUT' && path.endsWith('/README.md')) {
      readmeWrites.push(path);
      if (failProblemReadme && path.includes('/LeetCode/')) throw new TypeError('Failed to fetch');
      if (previousReadme && path.endsWith('/contents/README.md')) {
        savedReadme = Buffer.from(JSON.parse(String(init.body)).content, 'base64').toString('utf-8');
        repositoryFiles['README.md'] = savedReadme;
      }
    }
    if (!init?.method && path.endsWith('/contents/README.md') && previousReadme) {
      const original = endpoint.searchParams.get('ref') === originalCommit || !savedReadme;
      return Response.json({
        sha: original ? 'original-readme' : 'generated-readme',
        content: Buffer.from(original ? previousReadme : savedReadme!).toString('base64'),
      });
    }
    return Response.json({}, { status: init?.method ? 200 : 404 });
  });
  await import('../src/backend/index');
});

afterEach(() => vi.unstubAllGlobals());

it.each(['new-practice', '  new   practice  '])('creates %j, selects it and initializes the folders and README', async (name) => {
  const fetch = globalThis.fetch;
  const { promise, resolve } = Promise.withResolvers<Response>();
  const created = { full_name: 'tester/new-practice', default_branch: 'main', private: false };
  const createRequest = vi.fn();
  const aboutRequest = vi.fn();
  const markers: string[] = [];
  vi.stubGlobal('fetch', (url: string, init?: RequestInit) => {
    if (url.endsWith('/user/repos') && init?.method === 'POST') {
      createRequest(JSON.parse(String(init.body)));
      return Promise.resolve(Response.json(created));
    }
    if (url.endsWith('/repos/tester/new-practice') && init?.method === 'PATCH') {
      aboutRequest(JSON.parse(String(init.body)));
      return promise;
    }
    if (url.includes('/contents/') && url.includes('.gitkeep') && init?.method === 'PUT') markers.push(url);
    return fetch(url, init);
  });

  try {
    expect(await send({ type: 'CREATE_REPO', name, isPrivate: false })).toEqual(created);
    expect(createRequest).toHaveBeenCalledWith({ name: 'new-practice', private: false, auto_init: true });
    expect(local.settings).toMatchObject({ repository: created.full_name, branch: 'main' });
    expect(readmeWrites).toEqual([]);
  } finally {
    resolve(Response.json({}));
    await send({ type: 'SAVE_SETTINGS', settings: local.settings });
  }
  expect(readmeWrites).toContain('/repos/tester/new-practice/contents/README.md');
  expect(markers).toHaveLength(4);
  expect(aboutRequest).toHaveBeenCalledWith({
    description: 'Aqua extension, Managed and auto-synced by the Aqua extension for LeetCode, GeeksforGeeks, CodeChef, and HackerRank.',
    homepage: 'https://chromewebstore.google.com/detail/ihemjdjhpfjjmemggbpdpiajijhaonbi',
  });
});

it('returns actionable creation errors without accepting invalid names or unauthorized senders', async () => {
  const original = globalThis.fetch;
  const create = vi.fn(() => Promise.resolve(Response.json({ errors: [{ field: 'name', message: 'name already exists on this account' }] }, { status: 422 })));
  vi.stubGlobal('fetch', (url: string, init?: RequestInit) => url.endsWith('/user/repos') ? create() : original(url, init));
  const message = { type: 'CREATE_REPO', isPrivate: true } as const;
  expect(await send({ ...message, name: 'new-practice' }, codingSender)).toMatchObject({ error: 'Invalid or unauthorized message' });
  for (const name of ['  ', '..', 'bad/repository', 'a'.repeat(101)]) {
    expect(await send({ ...message, name })).toMatchObject({ error: expect.stringContaining('valid repository name') });
  }
  expect(create).not.toHaveBeenCalled();
  expect(await send({ ...message, name: 'new-practice' })).toMatchObject({ error: expect.stringContaining('already exists') });
  expect(create).toHaveBeenCalledOnce();
});

describe('pending solution syncs', () => {
  it('routes an unwritten legacy queue item into its platform folder', async () => {
    const destination = { login: 'tester', repository: settings.repository, branch: 'main' };
    local.pending.push({ id: 'legacy-path', status: 'pending', submission, timestamp: 1, destination, path: 'fixture/fixture.py' });
    local.settings.platformFolders = false;
    offline = false;
    expect(await send({ type: 'RETRY', id: 'legacy-path' })).toMatchObject({
      status: 'success', path: 'LeetCode/fixture/fixture.py',
    });
    expect(solutionWrites).toEqual([{ path: '/repos/tester/private-solutions/contents/LeetCode/fixture/fixture.py', branch: 'main' }]);
  });

  it('retains one item and one history row across repeated or concurrent failures', async () => {
    const failure = { error: 'Could not reach GitHub. Check your internet connection. Aqua will retry.' };
    expect(await send({ type: 'SUBMISSION_ACCEPTED', submission })).toEqual(failure);
    const { id } = local.pending[0];
    const retry = { type: 'RETRY', id } as const;
    expect(await Promise.all([send(retry), send(retry)])).toEqual([failure, failure]);
    expect(local.pending).toMatchObject([{
      id,
      destination: { login: 'tester', repository: settings.repository, branch: settings.branch },
    }]);
    expect(local.history).toMatchObject([{ id, status: 'failed' }]);
    offline = false;
    expect(await send(retry)).toMatchObject({ id, status: 'success' });
    expect(local.pending).toEqual([]);
    expect(local.history).toMatchObject([{ id, status: 'success' }]);
  });

  it('holds queued code across repository, branch, and account changes while still managing the linked README', async () => {
    await send({ type: 'SUBMISSION_ACCEPTED', submission });
    const { id } = local.pending[0];
    offline = false;
    solutionWrites.length = 0;
    const newRepo = { ...settings, repository: 'tester/public-solutions' };
    await send({ type: 'SAVE_SETTINGS', settings: newRepo });
    expect(readmeWrites).toContain('/repos/tester/public-solutions/contents/README.md');
    expect(await send({ type: 'RETRY', id })).toMatchObject({ error: expect.stringContaining(settings.repository) });
    await send({ type: 'SAVE_SETTINGS', settings: { ...settings, branch: 'other' } });
    local.auth = { login: 'another-user', token: 'test-token' };
    await send({ type: 'SAVE_SETTINGS', settings });
    expect(await send({ type: 'RETRY', id })).toMatchObject({ error: expect.stringContaining('Reconnect as tester') });
    expect(solutionWrites).toEqual([]);
    expect(local.pending).toHaveLength(1);

    local.auth = { login: 'tester', token: 'test-token' };
    await send({ type: 'SAVE_SETTINGS', settings });
    await send({ type: 'RETRY', id });
    expect(solutionWrites).toEqual([{ path: '/repos/tester/private-solutions/contents/LeetCode/fixture/fixture.py', branch: 'main' }]);
    expect(local.pending).toEqual([]);
  });

  it('holds old entries without a saved destination', async () => {
    local.pending.push({ id: 'legacy', submission, status: 'pending', timestamp: 1 });
    await send({ type: 'SAVE_SETTINGS', settings });
    expect(await send({ type: 'RETRY', id: 'legacy' })).toMatchObject({ error: expect.stringContaining('no saved destination') });
    expect(solutionWrites).toEqual([]);
    expect(local.pending).toHaveLength(1);
  });

  it('resumes a failed problem README write without writing the solution again', async () => {
    local.settings.includeReadme = true;
    offline = false;
    failProblemReadme = true;
    await send({ type: 'SUBMISSION_ACCEPTED', submission });
    expect(local.pending[0]).toMatchObject({ commitSha: 'solution-commit', status: 'pending' });
    failProblemReadme = false;
    expect(await send({ type: 'RETRY', id: local.pending[0].id })).toMatchObject({ status: 'success' });
    expect(solutionWrites).toHaveLength(1);
    expect(writtenSource).toBe(submission.code);
    expect(local.pending).toEqual([]);
  });

  it('retries shared progress after GitHub has already saved the solution', async () => {
    offline = false;
    failProgress = true;
    expect(await send({ type: 'SUBMISSION_ACCEPTED', submission })).toEqual({ error: 'GitHub is temporarily unavailable. Aqua will retry.' });
    expect(local.pending[0]).toMatchObject({ commitSha: 'solution-commit', status: 'pending' });
    failProgress = false;
    expect(await send({ type: 'RETRY', id: local.pending[0].id })).toMatchObject({ status: 'success' });
    expect(solutionWrites).toHaveLength(1);
    expect(remoteWrites).toEqual(['progress:main']);
  });

  it('adds shared progress to the pull request branch before opening it', async () => {
    offline = false;
    protectMain = true;
    const result = await send({ type: 'SUBMISSION_ACCEPTED', submission });
    expect(result).toMatchObject({ status: 'success', commitUrl: expect.stringContaining('/pull/1') });
    expect(solutionWrites.map(write => write.branch)).toEqual(['main', expect.stringMatching(/^aqua\//)]);
    expect(remoteWrites).toEqual([expect.stringMatching(/^progress:aqua\//), 'open-pr']);
    expect(await send({ type: 'REFRESH_PROGRESS' })).toMatchObject({ progress: [] });
  });

  it('keeps a rate-limited write queued without opening a pull request', async () => {
    const original = globalThis.fetch;
    vi.stubGlobal('fetch', (url: string, init?: RequestInit) => {
      if (init?.method === 'PUT' && url.endsWith('/fixture.py')) {
        return Promise.resolve(Response.json({ message: 'API rate limit exceeded' }, { status: 403 }));
      }
      return original(url, init);
    });
    expect(await send({ type: 'SUBMISSION_ACCEPTED', submission })).toMatchObject({ error: expect.stringContaining('limiting requests') });
    expect(local.pending).toHaveLength(1);
    expect(remoteWrites).toEqual([]);
  });
});

describe('release privacy boundaries', () => {
  it('keeps the pending solution after confirmed sign-in failure and retries after same-account reconnect', async () => {
    const original = globalThis.fetch;
    offline = false;
    vi.stubGlobal('fetch', (url: string, init?: RequestInit) => {
      const token = new Headers(init?.headers).get('Authorization');
      if (token === 'Bearer test-token' && (url.endsWith('/user') || url.includes('/.aqua/progress/'))) {
        return Promise.resolve(Response.json({}, { status: 401 }));
      }
      return original(url, init);
    });
    expect(await send({ type: 'SUBMISSION_ACCEPTED', submission })).toMatchObject({ recovery: 'github' });
    expect(local.pending).toMatchObject([{ recovery: 'github', submission: { code: submission.code } }]);
    expect(solutionWrites).toHaveLength(0);
    local.auth = { login: 'tester', token: 'replacement-fixture-token' };
    onAuthChanged({ auth: { newValue: local.auth } }, 'local');
    await vi.waitFor(() => expect(local.pending).toHaveLength(0));
    expect(solutionWrites).toHaveLength(1);
    expect(local.history).toMatchObject([{ status: 'success' }]);
    expect(writtenSource).toBe(submission.code);
  });

  it('reports repository access when the account check accepts the same sign-in', async () => {
    const original = globalThis.fetch;
    vi.stubGlobal('fetch', (url: string, init?: RequestInit) => {
      if (url.endsWith('/user')) return Promise.resolve(Response.json({ login: 'tester' }));
      if (url.endsWith('/repos/tester/private-solutions')) return Promise.resolve(Response.json({}, { status: 401 }));
      return original(url, init);
    });
    expect(await send({ type: 'CHECK_DESTINATION' })).toMatchObject({
      recovery: 'repository', error: expect.stringContaining('accepted the account sign-in'),
    });
  });
  it('claims the popup announcement once and keeps configuration notes manual', async () => {
    expect(await send({ type: 'CLAIM_RELEASE', surface: 'popup' }, codingSender)).toMatchObject({ error: expect.any(String) });
    expect(await send({ type: 'CLAIM_RELEASE', surface: 'aqua' })).toEqual({ show: true });
    expect(await send({ type: 'CLAIM_RELEASE', surface: 'aqua' })).toEqual({ show: false });
    expect(await Promise.all([
      send({ type: 'CLAIM_RELEASE', surface: 'popup' }), send({ type: 'CLAIM_RELEASE', surface: 'popup' }),
    ])).toEqual([{ show: true }, { show: false }]);
    await chrome.storage.local.set({ aquaReleaseFresh: '1.5.0' });
    await chrome.storage.local.remove('lastAutoShownPopupVersion');
    expect(await send({ type: 'CLAIM_RELEASE', surface: 'popup' })).toEqual({ show: false });
  });

  it('opens only the welcome page on fresh install and suppresses automatic release announcements', async () => {
    const before = structuredClone(local);
    await onInstalled({ reason: 'install' });
    expect(chrome.tabs.create).toHaveBeenCalledExactlyOnceWith({ url: extensionBase + 'welcome.html' });
    expect(await send({ type: 'CLAIM_RELEASE', surface: 'popup' })).toEqual({ show: false });
    expect(await send({ type: 'CLAIM_RELEASE', surface: 'aqua' })).toEqual({ show: false });
    expect(local.auth).toEqual(before.auth);
    expect(local.settings).toEqual(before.settings);
    expect(local.pending).toEqual(before.pending);
    expect(tabUrls).toEqual([]);
  });

  it.each(['1.2.0', '1.3.0', '1.4.4'])('preserves credentials, settings and pending history on upgrade from %s', async (version) => {
    await send({ type: 'SUBMISSION_ACCEPTED', submission });
    local.settings.darkMode = true;
    const existing = structuredClone(local);
    const fetch = vi.fn().mockRejectedValue(new TypeError('Offline'));
    vi.stubGlobal('fetch', fetch);
    await onInstalled({ reason: 'update', previousVersion: version });
    vi.resetModules();
    await import('../src/backend/index');
    expect(local).toEqual(existing);
    expect(fetch).not.toHaveBeenCalled();
    expect(chrome.tabs.create).not.toHaveBeenCalled();
    expect(await send({ type: 'GET_SETUP_STATE' })).toMatchObject({ auth: { login: 'tester' }, settings: { ...existing.settings } });
    expect(await send({ type: 'CLAIM_RELEASE', surface: 'popup' })).toEqual({ show: true });
  });

  it('leaves the current selection intact when a recovery branch is missing or the repo is unwritable', async () => {
    const original = globalThis.fetch;
    const repo = 'tester/recovery';
    let writeAllowed = true;
    vi.stubGlobal('fetch', (url: string, init?: RequestInit) => {
      const path = new URL(url).pathname;
      if (path === `/repos/${repo}`) return Promise.resolve(Response.json({ full_name: repo, permissions: { push: writeAllowed } }));
      if (path === `/repos/${repo}/branches`) return Promise.resolve(Response.json([{ name: 'main' }]));
      return original(url, init);
    });
    const selection = { type: 'SELECT_REPOSITORY', login: 'tester', repository: repo, restore: true, branch: 'gone' } as const;
    expect(await send(selection)).toMatchObject({ recovery: 'repository', error: expect.stringContaining('branch') });
    writeAllowed = false;
    expect(await send({ ...selection, branch: 'main' })).toMatchObject({ recovery: 'repository', error: expect.stringContaining('write access') });
    expect(local.settings.repository).toBe(settings.repository);
    expect(readmeWrites).toHaveLength(0);
  });

  it('reconnects the same destination and resumes only the pending solutions bound to it', async () => {
    const original = globalThis.fetch;
    await send({ type: 'SUBMISSION_ACCEPTED', submission });
    const pending = local.pending[0];
    expect(pending).toBeDefined();
    local.pending = [
      { ...pending, retryAt: null, recovery: 'repository' },
      { ...pending, id: 'other-item', destination: { ...pending.destination!, repository: 'tester/other' } },
    ];
    vi.stubGlobal('fetch', (url: string, init?: RequestInit) => {
      const path = new URL(url).pathname;
      if (path === `/repos/${settings.repository}`) return Promise.resolve(Response.json({ full_name: settings.repository, default_branch: 'main' }));
      if (path === `/repos/${settings.repository}/branches`) return Promise.resolve(Response.json([{ name: 'main' }]));
      return original(url, init);
    });
    offline = false;
    expect(await send({ type: 'SELECT_REPOSITORY', repository: settings.repository, login: 'tester', restore: true, branch: 'main' }))
      .toMatchObject({ settings: { repository: settings.repository, branch: 'main' } });
    await vi.waitFor(() => expect(local.pending.map(record => record.id)).toEqual(['other-item']));
    expect(writtenSource).toBe(submission.code);
    expect(local.history).toMatchObject([{ status: 'success' }]);
  });

  it('keeps pending solutions on their old destination after choosing and validating a different recovery branch', async () => {
    const original = globalThis.fetch;
    await send({ type: 'SUBMISSION_ACCEPTED', submission });
    const pending = structuredClone(local.pending);
    const repository = 'tester/replacement';
    vi.stubGlobal('fetch', (url: string, init?: RequestInit) => {
      const path = new URL(url).pathname;
      if (path === `/repos/${repository}`) return Promise.resolve(Response.json({ full_name: repository, default_branch: 'main' }));
      if (path === `/repos/${repository}/branches`) return Promise.resolve(Response.json([{ name: 'main' }, { name: 'practice' }]));
      return original(url, init);
    });
    const selection = { type: 'SELECT_REPOSITORY', repository, login: 'tester', restore: true, branch: 'practice' } as const;
    const result = await send(selection) as { confirmation: string };
    expect(result).toMatchObject({ repository, branch: 'practice', previousRepository: settings.repository, previousBranch: 'main' });
    expect(local.settings.repository).toBe(settings.repository);
    expect(await send({ ...selection, confirmation: result.confirmation }))
      .toMatchObject({ settings: { repository, branch: 'practice' } });
    await send({ type: 'SAVE_APPEARANCE', darkMode: true });
    expect(local.settings).toMatchObject({ repository, branch: 'practice', darkMode: true });
    await send({ type: 'SAVE_APPEARANCE', seasonalThemes: false });
    expect(local.settings).toMatchObject({ darkMode: true, seasonalThemes: false });
    await send({ type: 'SAVE_APPEARANCE', darkMode: false });
    expect(local.settings).toMatchObject({ darkMode: false, seasonalThemes: false });
    expect(local.pending).toEqual(pending);
    expect(solutionWrites).toHaveLength(1);
  });

  it.each([
    [401, 'github', 'account check HTTP 401'],
    [404, 'repository', 'unavailable'],
    [503, undefined, 'temporarily unavailable'],
  ])('reports destination problems for GitHub status %s', async (status, recovery, part) => {
    const original = globalThis.fetch;
    vi.stubGlobal('fetch', (url: string, init?: RequestInit) => url.endsWith('/repos/tester/private-solutions') || (status === 401 && url.endsWith('/user'))
      ? Promise.resolve(Response.json({}, { status })) : original(url, init));
    const result = await send({ type: 'CHECK_DESTINATION' });
    expect(result).toMatchObject({ error: expect.stringContaining(part) });
    expect((result as { recovery?: string }).recovery).toBe(recovery);
  });
  it('uses grey toolbar art without a badge in Privacy Zone and restores blue on supported tabs', async () => {
    const tabId = 7;
    const unrelated = 'https://example.com/';
    onTabUpdated(tabId, { url: unrelated }, { url: unrelated });
    await vi.waitFor(() => expect(chrome.action.setIcon).toHaveBeenLastCalledWith({
      tabId, path: { 16: 'assets/icons/icon16-privacy.png', 32: 'assets/icons/icon32-privacy.png', 48: 'assets/icons/icon48-privacy.png' },
    }));
    expect(chrome.action.setBadgeText).toHaveBeenLastCalledWith({ tabId, text: '' });
    onTabUpdated(tabId, { url: submission.url }, { url: submission.url });
    await vi.waitFor(() => expect(chrome.action.setIcon).toHaveBeenLastCalledWith({
      tabId, path: { 16: 'assets/icons/icon16.png', 32: 'assets/icons/icon32.png', 48: 'assets/icons/icon48.png' },
    }));
    onTabUpdated(tabId, { status: 'complete' }, {});
    await vi.waitFor(() => expect(chrome.action.setIcon).toHaveBeenLastCalledWith({
      tabId, path: { 16: 'assets/icons/icon16.png', 32: 'assets/icons/icon32.png', 48: 'assets/icons/icon48.png' },
    }));
  });

  it('ignores an older activation lookup after a new committed URL arrives', async () => {
    const tabId = 65;
    onTabActivated({ tabId });
    onTabUpdated(tabId, { url: submission.url }, {});
    answerTabLookup({ url: 'https://example.org/' });
    await vi.waitFor(() => expect(chrome.action.setIcon).toHaveBeenCalledTimes(1));
    expect(chrome.action.setIcon).toHaveBeenLastCalledWith(expect.objectContaining({
      tabId, path: expect.objectContaining({ 16: 'assets/icons/icon16.png' }),
    }));
  });

  it('clears local sync data on logout and retains general preferences', async () => {
    local.settings.darkMode = true;
    await send({ type: 'SUBMISSION_ACCEPTED', submission });
    expect(local.pending).toHaveLength(1);
    await chrome.storage.local.set({ progressCache: { fixture: true }, lastCelebratedDate: '2026-12-16' });
    expect(await send({ type: 'DISCONNECT_GITHUB' })).toEqual({ ok: true });
    expect(local).toMatchObject({ auth: null, pending: [], history: [], progressCache: null, lastCelebratedDate: null });
    expect(local.settings.darkMode).toBe(true);
    expect(local.settings.repository).toBeUndefined();
    expect(local.settings.branch).toBeUndefined();
  });

  it.each([true, false])('switches to the verified default branch even when listing repositories fails (known default: %s)', async (knownDefault) => {
    const original = globalThis.fetch;
    const repository = 'tester/new-practice';
    vi.stubGlobal('fetch', (url: string, init?: RequestInit) => {
      if (new URL(url).pathname === '/user/repos') return Promise.resolve(Response.json({}, { status: 503 }));
      if (new URL(url).pathname === `/repos/${repository}/branches`) {
        return Promise.resolve(Response.json([{ name: 'backup' }, { name: 'practice' }]));
      }
      if (new URL(url).pathname === `/repos/${repository}` && !init?.method) {
        return Promise.resolve(Response.json({ full_name: repository, default_branch: 'practice' }));
      }
      return original(url, init);
    });
    const old = await send({ type: 'GET_CAPTURE_STATE' }) as { destinationKey: string };
    expect(await send({ type: 'SELECT_REPOSITORY', repository: 'tester/missing', login: 'tester' }))
      .toMatchObject({ error: expect.any(String) });
    expect(local.settings.repository).toBe(settings.repository);
    expect(await send({ type: 'GET_REPOS' })).toMatchObject({ error: expect.stringContaining('temporarily unavailable') });
    const selection = { type: 'SELECT_REPOSITORY', repository, login: 'tester', defaultBranch: knownDefault ? 'practice' : undefined } as const;
    const result = await send(selection) as { confirmation: string };
    expect(result).toMatchObject({ repository, branch: 'practice', hasFiles: false });
    expect(await send({ ...selection, confirmation: result.confirmation }))
      .toMatchObject({ settings: { repository, branch: 'practice' }, branches: ['backup', 'practice'] });
    expect(await send({ type: 'SUBMISSION_ACCEPTED', submission, destinationKey: old.destinationKey }))
      .toMatchObject({ error: expect.stringContaining('Repository changed') });
    expect(solutionWrites).toHaveLength(0);
  });

  it.each([undefined, true])('updates an existing repository About only when requested (choice: %s)', async (updateMetadata) => {
    const original = globalThis.fetch;
    const repository = 'tester/new-practice';
    const metadataWrites: string[] = [];
    vi.stubGlobal('fetch', (url: string, init?: RequestInit) => {
      const path = new URL(url).pathname;
      if (path === `/repos/${repository}` && !init?.method) {
        return Promise.resolve(Response.json({ full_name: repository, default_branch: 'main' }));
      }
      if (path === `/repos/${repository}/branches`) {
        return Promise.resolve(Response.json([{ name: 'main' }]));
      }
      if (path === `/repos/${repository}/topics` || (path === `/repos/${repository}` && init?.method === 'PATCH')) {
        metadataWrites.push(path);
        return Promise.resolve(Response.json({}));
      }
      return original(url, init);
    });
    repositoryFiles = { 'package.json': '{}' };
    const selection = { type: 'SELECT_REPOSITORY', repository, login: 'tester', updateMetadata } as const;
    const warning = await send(selection) as { confirmation: string };
    expect(warning).toMatchObject({ repository, branch: 'main', hasFiles: true, confirmation: expect.any(String) });
    expect(local.settings.repository).toBe(settings.repository);
    expect(metadataWrites).toEqual([]);
    expect(remoteWrites).toEqual([]);
    expect(await send({ ...selection, confirmation: warning.confirmation }))
      .toMatchObject({ settings: { repository, branch: 'main' } });
    const expected = updateMetadata ? [`/repos/${repository}`, `/repos/${repository}/topics`] : [];
    expect(metadataWrites).toEqual(expected);
    offline = false;
    expect(await send({ type: 'SUBMISSION_ACCEPTED', submission })).toMatchObject({ status: 'success' });
    expect(metadataWrites).toEqual(expected);
  });

  it('blocks the Aqua project even if it was already configured as the destination', async () => {
    const repository = 'ChimataRaghuram/AQUA';
    const blocked = { error: expect.stringContaining('project repository is protected') };
    expect(await send({ type: 'SELECT_REPOSITORY', repository, login: 'tester' })).toMatchObject(blocked);
    expect(await send({ type: 'SAVE_SETTINGS', settings: { ...settings, repository } })).toMatchObject(blocked);
    expect(local.settings.repository).toBe(settings.repository);
    local.settings = { ...settings, repository };
    expect(await send({ type: 'GET_CAPTURE_STATE' })).toMatchObject({ enabled: false });
    expect(await send({ type: 'SUBMISSION_ACCEPTED', submission })).toMatchObject(blocked);
    expect(local.pending).toHaveLength(0);
    expect(remoteWrites).toEqual([]);
    expect(solutionWrites).toEqual([]);
  });

  it('starts capture on every supported platform once a destination is selected', async () => {
    local.settings = { ...settings, repository: '', autoSync: false,
      enabledPlatforms: { leetcode: false, geeksforgeeks: false, codechef: false, hackerrank: false } };
    expect(await send({ type: 'GET_CAPTURE_STATE' })).toEqual({ enabled: true, destinationKey: undefined });
    expect(readmeWrites).toEqual([]);
    await send({ type: 'SAVE_SETTINGS', settings: { ...local.settings, repository: settings.repository } });
    for (const url of [submission.url, 'https://www.geeksforgeeks.org/problems/two-sum/1',
      'https://www.codechef.com/problems/FLOW001', 'https://www.hackerrank.com/challenges/solve-me-first/problem']) {
      expect(await send({ type: 'GET_CAPTURE_STATE' }, { ...codingSender, url })).toEqual({
        enabled: true, destinationKey: undefined,
      });
    }
    expect(readmeWrites).toHaveLength(0);
    expect(solutionWrites).toHaveLength(0);
  });

  it('returns no token or code to the UI and restricts messages to their originating context', async () => {
    local.history.push({ id: 'secret', submission, status: 'failed', timestamp: 10 });
    local.history.push({ id: 'older', submission, status: 'success', timestamp: 2 });
    local.history.push({ id: 'newer', submission, status: 'success', timestamp: 4, syncedAt: 8, destination: { login: 'tester', repository: settings.repository, branch: 'main' } });
    const state = await send({ type: 'GET_STATE' });
    expect(state).toMatchObject({ auth: { login: 'tester' } });
    expect(JSON.stringify(state)).not.toContain('test-token');
    expect(JSON.stringify(state)).not.toContain(submission.code);
    const denied = { error: 'Invalid or unauthorized message' };
    expect(await send({ type: 'GET_SETUP_STATE' })).toEqual({
      settings: expect.any(Object), auth: { login: 'tester' }, lastSyncedAt: 8, githubConnection: { status: 'idle' },
    });
    expect(await send({ type: 'GET_SETUP_STATE' }, codingSender)).toEqual(denied);
    expect(await send({ type: 'GET_STATE' }, codingSender)).toEqual(denied);
    const welcomeSender = { id: 'aqua-test', url: extensionBase + 'welcome.html' };
    expect(await send({ type: 'GET_STATE' }, welcomeSender)).toEqual(denied);
    expect(await send({ type: 'SAVE_SETTINGS', settings }, welcomeSender)).toEqual(denied);
    expect(await send({ type: 'CONNECT_GITHUB' }, { ...welcomeSender, id: 'another-extension' })).toEqual(denied);
    expect(await send({ type: 'GET_STATE' }, { ...hubSender, id: 'another-extension' })).toEqual(denied);
    expect(await send({ type: 'CHECK_PROBLEM', url: submission.url }, { ...codingSender, url: 'https://leetcode.com/problems/different/' })).toEqual(denied);
    const navigated = { ...codingSender, url: 'https://leetcode.com/problems/different/', tab: { url: submission.url } };
    expect(await send({ type: 'CHECK_PROBLEM', url: submission.url }, navigated)).not.toEqual(denied);
    expect(await send({ type: 'CHECK_PROBLEM', url: navigated.url }, navigated)).toEqual(denied);
    expect(await send({ type: 'SUBMISSION_ACCEPTED', submission }, { ...codingSender, frameId: 2 })).toEqual(denied);
    expect(await send({ type: 'SUBMISSION_ACCEPTED', submission: { ...submission, code: '' } })).toEqual(denied);
  });

  it('allows the welcome page to start GitHub connection without exposing other extension actions', async () => {
    const original = globalThis.fetch;
    vi.stubGlobal('fetch', (input: string, init?: RequestInit) => {
      if (input === 'https://github.com/login/device/code') {
        return Promise.resolve(Response.json({
          device_code: 'fixture-device', user_code: 'ABCD-1234',
          verification_uri: 'https://github.com/login/device', interval: 5,
        }));
      }
      return original(input, init);
    });
    try {
      const welcomeSender = { id: 'aqua-test', url: extensionBase + 'welcome.html' };
      expect(await send({ type: 'CONNECT_GITHUB' }, welcomeSender)).toEqual({
        status: 'pending', userCode: 'ABCD-1234', expiresAt: expect.any(Number),
      });
      expect(await send({ type: 'GET_SETUP_STATE' }, welcomeSender)).toEqual({ error: 'Invalid or unauthorized message' });
    } finally {
      await send({ type: 'DISCONNECT_GITHUB' });
    }
  });
});

describe('pre-existing solutions', () => {
  it('skips identical source and updates a readable newer same-language source', async () => {
    offline = false;
    const fetch = globalThis.fetch;
    vi.stubGlobal('fetch', async (url: string, init?: RequestInit) => {
      if (!init?.method && url.includes('/contents/LeetCode/fixture/fixture.py')) {
        const source = repositoryFiles['LeetCode/fixture/fixture.py'] ?? 'print(1)';
        return Response.json({ sha: 'fixture-sha', content: Buffer.from(source).toString('base64') });
      }
      return fetch(url, init);
    });
    expect(await send({ type: 'SUBMISSION_ACCEPTED', submission })).toMatchObject({ status: 'success' });
    const writesAfterFirst = solutionWrites.length;
    expect(await send({ type: 'SUBMISSION_ACCEPTED', submission })).toMatchObject({ status: 'skipped', reason: 'already-solved' });
    expect(solutionWrites).toHaveLength(writesAfterFirst);
    const newer = { ...submission, code: 'print(2)', timestamp: submission.timestamp + 1 };
    expect(await send({ type: 'SUBMISSION_ACCEPTED', submission: newer })).toMatchObject({ status: 'success' });
    expect(solutionWrites).toHaveLength(writesAfterFirst + 1);
    expect(writtenSource).toBe('print(2)');
  });
  it('preserves the original README reference and imported solution paths without displaying the old link', async () => {
    previousReadme = '| [Fixture](https://leetcode.com/problems/fixture/) | [Code](custom/answer.py) |';
    repositoryFiles['README.md'] = previousReadme;
    repositoryFiles['custom/answer.py'] = 'print("original answer")';
    local.settings = { ...settings, repository: '' };
    await send({ type: 'SAVE_SETTINGS', settings });
    for (let attempt = 0; attempt < 2; attempt++) {
      expect(savedReadme).toContain(`<!-- aqua:previous-readme ${originalCommit} -->`);
      expect(savedReadme).not.toContain('README before Aqua');
      expect(savedReadme).toContain('[LeetCode (1)](.aqua/catalog/platforms/leetcode.md)');
      expect(repositoryFiles['.aqua/catalog/platforms/leetcode.md']).toContain('[Python](../../../custom/answer.py)');
      await send({ type: 'SAVE_SETTINGS', settings: { ...settings, rootFolder: `solutions-${attempt}` } });
    }
    expect(await send({ type: 'SUBMISSION_ACCEPTED', submission })).toMatchObject({ status: 'skipped', reason: 'already-solved' });
    expect(repositoryFiles['custom/answer.py']).toBe('print("original answer")');
    expect(solutionWrites).toEqual([]);
  });
  it('identifies an older solution and preserves it when syncing a different language', async () => {
    local.auth = { login: 'another-user', token: 'test-token' };
    repositoryFiles['old-folder/LeetCode/easy/0042-fixture/0042-fixture.cpp'] = '// older solution';
    const link = 'https://github.com/tester/private-solutions/blob/main/old-folder/LeetCode/easy/0042-fixture/0042-fixture.cpp';
    expect(await send({ type: 'CHECK_PROBLEM', url: submission.url })).toEqual({ commitUrl: link });
    offline = false;
    expect(await send({ type: 'SUBMISSION_ACCEPTED', submission })).toMatchObject({ status: 'success' });
    expect(await send({ type: 'SUBMISSION_ACCEPTED', submission })).toMatchObject({ status: 'skipped', reason: 'already-solved' });
    expect(solutionWrites).toHaveLength(1);
    expect(repositoryFiles['old-folder/LeetCode/easy/0042-fixture/0042-fixture.cpp']).toBe('// older solution');
    expect(repositoryFiles['LeetCode/fixture/fixture.py']).toBe(submission.code);
    expect(local.pending).toEqual([]);
    const progress = await send({ type: 'REFRESH_PROGRESS' });
    expect(progress).toMatchObject({ progress: [{ timestamp: submission.timestamp, submission: { platform: 'leetcode', slug: 'fixture' } }] });
  });

  it('finds a saved solution for the pill when the shared progress file is unavailable', async () => {
    repositoryFiles['LeetCode/fixture/fixture.py'] = 'print(1)';
    const fetch = globalThis.fetch;
    vi.stubGlobal('fetch', (url: string, init?: RequestInit) => (
      url.includes('/.aqua/progress/')
        ? Promise.resolve(Response.json({}, { status: 503 }))
        : fetch(url, init)
    ));
    expect(await send({ type: 'CHECK_PROBLEM', url: submission.url })).toEqual({
      commitUrl: 'https://github.com/tester/private-solutions/blob/main/LeetCode/fixture/fixture.py',
    });
  });

  it.each([
    [404, 'Repository or branch unavailable', 'repository'],
    [401, 'GitHub rejected the saved sign-in', 'github'],
  ] as const)('reports actionable GitHub errors for status %i', async (status, message, target) => {
    vi.stubGlobal('fetch', async () => Response.json({}, { status }));
    const expected = { error: expect.stringContaining(message), recovery: target };
    expect(await send({ type: 'CHECK_PROBLEM', url: submission.url })).toEqual(expected);
    expect(await send({ type: 'REFRESH_PROGRESS' })).toEqual(expected);
    expect(await send({ type: 'OPEN_SYNC_RECOVERY', target }, codingSender)).toEqual({ ok: true });
    expect(chrome.tabs.create).toHaveBeenCalledWith({ url: `${extensionBase}aqua.html?focus=${target}` });
  });

  it('uses the current account’s shared progress after reinstalling without creating another event', async () => {
    offline = false;
    expect(await send({ type: 'SUBMISSION_ACCEPTED', submission })).toMatchObject({ status: 'success' });
    local.history = [];
    expect(await send({ type: 'SUBMISSION_ACCEPTED', submission })).toMatchObject({ status: 'skipped', reason: 'already-solved' });
    expect(solutionWrites).toHaveLength(1);
    expect(remoteWrites).toEqual(['progress:main']);
    expect(local.history).toEqual([]);
  });

  it('does not overwrite the destination path if another browser writes it after the check', async () => {
    const original = globalThis.fetch;
    vi.stubGlobal('fetch', async (url: string, init?: RequestInit) => {
      if (init?.method === 'PUT' && url.endsWith('/fixture.py')) {
        repositoryFiles['LeetCode/fixture/fixture.py'] = '# saved by a different browser';
        return Response.json({}, { status: 422 });
      }
      return original(url, init);
    });
    expect(await send({ type: 'SUBMISSION_ACCEPTED', submission })).toMatchObject({ status: 'skipped', reason: 'already-solved' });
    expect(remoteWrites).toEqual([]);
    expect(local.history).toEqual([]);
  });
});

describe('background work', () => {
  it('loads shared dated progress at startup and by alarm without GitHub writes', async () => {
    offline = false;
    await send({ type: 'SUBMISSION_ACCEPTED', submission });
    local.history = [];
    remoteWrites.length = 0;
    onStartup();
    await vi.waitFor(async () => expect(await send({ type: 'GET_STATE' })).toMatchObject({
      progress: [{ timestamp: submission.timestamp }],
    }));

    await chrome.storage.local.set({ progressCache: undefined });
    alarmListeners.forEach(listener => listener({ name: 'aqua:refresh-progress' }));
    await vi.waitFor(async () => expect(await send({ type: 'GET_STATE' })).toMatchObject({
      progress: [{ timestamp: submission.timestamp }],
    }));
    expect(remoteWrites).toEqual([]);
  });

  it('defers an update while a supported coding tab is open and reloads after it closes', async () => {
    tabUrls = [submission.url];
    const query = vi.spyOn(chrome.tabs, 'query');
    onUpdate();
    await vi.waitFor(() => expect(query).toHaveBeenCalled());
    expect(reload).not.toHaveBeenCalled();
    tabUrls = ['https://www.google.com/search?q=arrays'];
    onTabRemoved();
    await vi.waitFor(() => expect(reload).toHaveBeenCalledOnce());
  });
});
