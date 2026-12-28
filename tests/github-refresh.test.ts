import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Auth } from '../src/shared/types';

const storageMock = vi.hoisted(() => ({
  auth: vi.fn<() => Promise<Auth | null>>(),
  saveAuth: vi.fn<(auth: Auth) => Promise<void>>(),
  settings: vi.fn<() => Promise<{ githubClientId: string }>>(),
}));

vi.mock('../src/backend/storage', () => ({ storage: storageMock }));

import { GitHubClient } from '../src/backend/github/client';

describe('GitHub OAuth token lifecycle', () => {
  let current: Auth;

  beforeEach(() => {
    current = { login: 'tester', token: 'legacy-token' };
    storageMock.auth.mockImplementation(async () => current);
    storageMock.settings.mockResolvedValue({ githubClientId: 'client-fixture' });
    storageMock.saveAuth.mockImplementation(async (next) => { current = next; });
  });

  afterEach(() => vi.restoreAllMocks());

  it('keeps legacy tokens without expiry metadata and never attempts refresh', async () => {
    const fetchMock = vi.fn().mockResolvedValue(Response.json({ login: 'tester' }));
    vi.stubGlobal('fetch', fetchMock);

    await new GitHubClient(current).user();

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock.mock.calls[0][0]).toBe('https://api.github.com/user');
    expect(storageMock.saveAuth).not.toHaveBeenCalled();
    expect(current).toEqual({ login: 'tester', token: 'legacy-token' });
  });

  it('does not reuse credentials retained by a client after disconnection', async () => {
    const client = new GitHubClient(current);
    storageMock.auth.mockResolvedValue(null);
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    await expect(client.user()).rejects.toMatchObject({ status: 401 });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('refreshes shortly before expiry and atomically saves the rotated pair', async () => {
    current = {
      login: 'tester', token: 'old-token', expiresAt: Date.now() + 1_000,
      refreshToken: 'old-refresh', refreshTokenExpiresAt: Date.now() + 60_000,
    };
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(Response.json({ access_token: 'new-token', refresh_token: 'new-refresh', expires_in: 28_800, refresh_token_expires_in: 15_897_600 }))
      .mockResolvedValueOnce(Response.json({ login: 'tester' }));
    vi.stubGlobal('fetch', fetchMock);

    await new GitHubClient(current).user();

    expect(fetchMock.mock.calls[0][0]).toBe('https://github.com/login/oauth/access_token');
    expect(fetchMock.mock.calls[1][0]).toBe('https://api.github.com/user');
    expect(new Headers(fetchMock.mock.calls[1][1]?.headers).get('Authorization')).toBe('Bearer new-token');
    expect(current.token).toBe('new-token');
    expect(current.refreshToken).toBe('new-refresh');
    expect(current.expiresAt).toBeGreaterThan(Date.now());
    expect(storageMock.saveAuth).toHaveBeenCalledTimes(1);
  });

  it('preserves known expiry metadata if a rotated response omits expires_in', async () => {
    const expiry = Date.now() + 30_000;
    current = {
      login: 'tester', token: 'old-token', expiresAt: Date.now() + 1_000,
      refreshToken: 'old-refresh', refreshTokenExpiresAt: Date.now() + 60_000,
    };
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(Response.json({ access_token: 'new-token' }))
      .mockResolvedValueOnce(Response.json({ login: 'tester' }));
    current.expiresAt = expiry;
    vi.stubGlobal('fetch', fetchMock);

    await new GitHubClient(current).user();

    expect(current.token).toBe('new-token');
    expect(current.expiresAt).toBe(expiry);
  });

  it('serializes concurrent refreshes and retries each request once', async () => {
    current = {
      login: 'tester', token: 'old-token', expiresAt: Date.now() + 1_000,
      refreshToken: 'old-refresh', refreshTokenExpiresAt: Date.now() + 60_000,
    };
    let apiCalls = 0;
    const fetchMock = vi.fn(async (input: string) => {
      if (input.includes('login/oauth/access_token')) return Response.json({ access_token: 'new-token', expires_in: 28_800 });
      apiCalls++;
      return apiCalls <= 2 ? Response.json({}, { status: 401 }) : Response.json({ login: 'tester' });
    });
    vi.stubGlobal('fetch', fetchMock);

    await Promise.all([new GitHubClient(current).user(), new GitHubClient(current).user()]);

    expect(fetchMock.mock.calls.filter(([url]) => url.includes('login/oauth/access_token'))).toHaveLength(1);
    expect(apiCalls).toBe(4);
    expect(storageMock.saveAuth).toHaveBeenCalledTimes(1);
  });

  it('does not loop when refresh is permanently rejected', async () => {
    current = {
      login: 'tester', token: 'old-token', expiresAt: Date.now() + 1_000,
      refreshToken: 'old-refresh', refreshTokenExpiresAt: Date.now() + 60_000,
    };
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(Response.json({ error: 'bad_refresh_token' }, { status: 400 }))
      .mockResolvedValueOnce(Response.json({}, { status: 401 }));
    vi.stubGlobal('fetch', fetchMock);

    await expect(new GitHubClient(current).user()).rejects.toMatchObject({ status: 401 });
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(storageMock.saveAuth).not.toHaveBeenCalled();
  });

  it('keeps transient refresh failures retryable without requesting reconnection', async () => {
    current = { login: 'tester', token: 'network-fixture', expiresAt: Date.now(), refreshToken: 'network-refresh' };
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')));
    await expect(new GitHubClient(current).user()).rejects.toMatchObject({ status: 503 });
    expect(storageMock.saveAuth).not.toHaveBeenCalled();
    expect(current.refreshToken).toBe('network-refresh');
  });

  it('coalesces identical concurrent reads without combining writes', async () => {
    const fetchMock = vi.fn(async (_input: string, init?: RequestInit) =>
      init?.method === 'POST' ? Response.json({}) : Response.json({ object: { sha: 'head-sha' } }));
    vi.stubGlobal('fetch', fetchMock);
    const client = new GitHubClient(current);
    await Promise.all([
      client.createBranch('tester/repo', 'one', 'main'),
      client.createBranch('tester/repo', 'two', 'main'),
    ]);
    const calls = fetchMock.mock.calls;
    expect(calls.filter(([url]) => String(url).includes('/git/ref/heads/main'))).toHaveLength(1);
    expect(calls.filter(([, init]) => init?.method === 'POST')).toHaveLength(2);
  });
});
