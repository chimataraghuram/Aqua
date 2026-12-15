import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { defaults, type Auth, type Message, type Submission, type SyncRecord } from '../src/shared/types';

const settings = {
  ...defaults,
  repository: 'tester/private-solutions',
  branch: 'main',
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
let alarmListeners: Array<(alarm: { name: string }) => void>;
let onUpdate: () => void;
let onTabRemoved: () => void;
let tabUrls: string[];
let reload: ReturnType<typeof vi.fn>;
const originalCommit = '1'.repeat(40);

function send(message: Message): Promise<unknown> {
  return new Promise(resolve => handler(message, {}, resolve));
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
      onMessage: { addListener: (listener: Handler) => { handler = listener; } },
      onInstalled: event,
      onStartup: { addListener: (listener: () => void) => { onStartup = listener; } },
      onUpdateAvailable: { addListener: (listener: () => void) => { onUpdate = listener; } },
      reload,
    },
    alarms: {
      get: vi.fn(),
      create: vi.fn(),
      onAlarm: { addListener: (listener: (alarm: { name: string }) => void) => { alarmListeners.push(listener); } },
    },
    storage: {
      local: {
        get: async (key: keyof typeof local) => ({ [key]: structuredClone(local[key]) }),
        set: async (values: Partial<typeof local>) => Object.assign(local, structuredClone(values)),
      },
    },
    tabs: {
      onRemoved: { addListener: (listener: () => void) => { onTabRemoved = listener; } },
      onUpdated: event,
      onActivated: event,
      query: async () => tabUrls.map(url => ({ url })),
    },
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
      if (protectMain && branch === 'main') return Response.json({}, { status: 403 });
      writtenSource = Buffer.from(content, 'base64').toString('utf-8');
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

describe('pending solution syncs', () => {
  it('retains one item and one history row across repeated or concurrent failures', async () => {
    const failure = { error: 'Failed to fetch' };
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
    expect(await send({ type: 'SUBMISSION_ACCEPTED', submission })).toEqual({ error: 'GitHub API error (503)' });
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
});

describe('pre-existing solutions', () => {
  it('keeps the original README link and imported solution paths through regeneration', async () => {
    previousReadme = '| [Fixture](https://leetcode.com/problems/fixture/) | [Code](custom/answer.py) |';
    repositoryFiles['README.md'] = previousReadme;
    repositoryFiles['custom/answer.py'] = 'print("original answer")';
    await send({ type: 'SAVE_SETTINGS', settings });
    for (let attempt = 0; attempt < 2; attempt++) {
      expect(savedReadme).toContain(`/blob/${originalCommit}/README.md`);
      const catalog = savedReadme!.split('Click to browse problems by Platform')[1];
      expect(catalog).toContain('[Python](custom/answer.py)');
      expect(catalog).not.toContain('#### CodeChef');
      await send({ type: 'SAVE_SETTINGS', settings });
    }
    expect(await send({ type: 'SUBMISSION_ACCEPTED', submission })).toMatchObject({ status: 'skipped', reason: 'already-solved' });
    expect(repositoryFiles['custom/answer.py']).toBe('print("original answer")');
    expect(solutionWrites).toEqual([]);
  });
  it('identifies a legacy solution across browsers with a different signer and editor language', async () => {
    local.auth = { login: 'another-user', token: 'test-token' };
    repositoryFiles['old-folder/LeetCode/easy/0042-fixture/0042-fixture.cpp'] = '// older solution';
    const link = 'https://github.com/tester/private-solutions/blob/main/old-folder/LeetCode/easy/0042-fixture/0042-fixture.cpp';
    expect(await send({ type: 'CHECK_PROBLEM', url: submission.url })).toEqual({ commitUrl: link });
    expect(await send({ type: 'SUBMISSION_ACCEPTED', submission })).toMatchObject({
      status: 'skipped', reason: 'already-solved', commitUrl: link,
    });
    expect(solutionWrites).toEqual([]);
    expect(remoteWrites).toEqual([]);
    expect(readmeWrites).toEqual([]);
    expect(local.history).toEqual([]);
    expect(local.pending).toEqual([]);
    const progress = await send({ type: 'REFRESH_PROGRESS' });
    expect(progress).toMatchObject({ progress: [{ timestamp: 0, submission: { platform: 'leetcode', slug: 'fixture' } }] });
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
