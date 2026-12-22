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
      .mockResolvedValueOnce(Response.json({}, { status: 400 }))
      .mockResolvedValueOnce(Response.json({}, { status: 401 }));
    vi.stubGlobal('fetch', fetchMock);

    await expect(new GitHubClient(current).user()).rejects.toMatchObject({ status: 401 });
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(storageMock.saveAuth).not.toHaveBeenCalled();
  });
});
