import { beforeEach, describe, expect, it, vi } from 'vitest';
import { defaults, type Auth } from '../src/shared/types';

let local: Record<string, unknown>;
const initial = () => ({
  auth: { login: 'tester', token: 'legacy-token' },
  settings: { ...defaults, repository: 'tester/practice', branch: 'solutions', darkMode: true },
  pending: [{ id: 'accepted-1', submission: { code: 'saved source' }, destination: {
    login: 'tester', repository: 'tester/practice', branch: 'solutions',
  } }],
  history: [{ id: 'completed-1' }],
  progressCache: { key: 'destination', snapshot: { entries: [{ id: 'dated-solve' }] } },
});

beforeEach(() => {
  vi.resetModules();
  local = structuredClone(initial());
  vi.stubGlobal('chrome', { storage: { local: {
    get: async (key: string) => ({ [key]: structuredClone(local[key]) }),
    set: async (values: Record<string, unknown>) => { Object.assign(local, structuredClone(values)); },
    setAccessLevel: vi.fn(async () => {}),
  } } });
});

describe('real storage adapter persistence', () => {
  it('retains legacy credentials and all configuration when the worker loads again', async () => {
    const before = structuredClone(local);
    const { storage } = await import('../src/backend/storage');
    expect(await storage.auth()).toEqual(before.auth);
    await storage.settings();
    vi.resetModules();
    const restarted = await import('../src/backend/storage');
    expect(await restarted.storage.auth()).toEqual(before.auth);
    expect(await restarted.storage.pending()).toEqual(before.pending);
    expect(local).toEqual(before);
  });

  it.each(['tester', 'TESTER'])('same-account reconnection as %s preserves destination and captured work', async login => {
    const { storage } = await import('../src/backend/storage');
    const before = structuredClone(local);
    await storage.saveAuth({ login, token: 'new-token' });
    expect(local).toEqual({ ...before, auth: { login, token: 'new-token' } });
  });

  it('rotates an expiring access/refresh pair without touching repository data', async () => {
    const { storage } = await import('../src/backend/storage');
    const before = structuredClone(local);
    const next: Auth = { login: 'tester', token: 'rotated-access', refreshToken: 'rotated-refresh',
      expiresAt: 2000000000000, refreshTokenExpiresAt: 2100000000000 };
    await storage.saveAuth(next);
    expect(local).toEqual({ ...before, auth: next });
  });

  it('holds pending work at its original destination when a different account signs in', async () => {
    const { storage } = await import('../src/backend/storage');
    const before = structuredClone(local);
    await storage.saveAuth({ login: 'other-account', token: 'other-token' });
    expect(await storage.pending()).toEqual(before.pending);
    expect(await storage.history()).toEqual(before.history);
    expect(await storage.settings()).not.toHaveProperty('repository');
    expect(await storage.settings()).not.toHaveProperty('branch');
  });

  it('clears repository identity metadata when the GitHub account changes', async () => {
    const { storage } = await import('../src/backend/storage');
    local.settings = { ...(local.settings as Record<string, unknown>), repositoryId: 42, defaultBranch: 'main', branchExplicit: true };
    await storage.saveAuth({ login: 'different-account', token: 'different-token' });
    expect(await storage.settings()).not.toMatchObject({ repositoryId: 42, defaultBranch: 'main', branchExplicit: true });
  });

  it('deduplicates identical pending submissions by destination and language identity', async () => {
    const { storage } = await import('../src/backend/storage');
    const submission = { platform: 'leetcode' as const, title: 'Two Sum', slug: 'two-sum', url: 'https://leetcode.com/problems/two-sum/', language: 'Python', code: 'print(1)', timestamp: 10 };
    const destination = { login: 'tester', repository: 'tester/practice', branch: 'solutions' };
    const first = { id: 'first', submission, destination, status: 'pending' as const, timestamp: 10, path: 'LeetCode/two-sum/two-sum.py' };
    const second = { ...first, id: 'second' };
    expect(await storage.savePending(first)).toMatchObject({ id: 'first' });
    expect(await storage.savePending(second)).toMatchObject({ id: 'first' });
    expect((await storage.pending()).filter(item => item.submission.slug === 'two-sum')).toHaveLength(1);
  });

  it('repairs duplicate pending records and records the storage schema on settings writes', async () => {
    const duplicate = { id: 'duplicate', submission: { platform: 'leetcode', slug: 'two-sum', language: 'Python', code: 'print(1)' }, destination: { login: 'tester', repository: 'tester/practice', branch: 'solutions' } };
    local.pending = [duplicate, { ...duplicate }];
    const { storage, INTERNAL_STORAGE_SCHEMA_VERSION } = await import('../src/backend/storage');
    expect((await storage.pending()).map(item => item.id)).toEqual(['duplicate']);
    await storage.saveSettings(await storage.settings());
    expect(local.aquaStorageSchema).toEqual({ version: INTERNAL_STORAGE_SCHEMA_VERSION });
    local.aquaStorageSchema = { version: INTERNAL_STORAGE_SCHEMA_VERSION + 1 };
    await storage.saveSettings(await storage.settings());
    expect(local.aquaStorageSchema).toEqual({ version: INTERNAL_STORAGE_SCHEMA_VERSION + 1 });
  });

  it('invalidates only the derived progress cache when the destination changes', async () => {
    const { storage } = await import('../src/backend/storage');
    await storage.saveSettings({ ...(await storage.settings()), repository: 'tester/other' });
    expect(local.progressCache).toBeNull();
    expect((local.settings as Record<string, unknown>).repository).toBe('tester/other');
  });

  it('rebinds only the verified destination after a repository rename', async () => {
    local.progressCache = { key: JSON.stringify(['tester', 'tester/practice', 'solutions']), snapshot: { entries: [] } };
    const { storage } = await import('../src/backend/storage');
    await storage.rebindRepository('tester/practice', 'tester/renamed');
    expect((await storage.pending())[0]?.destination?.repository).toBe('tester/renamed');
    expect((await storage.history())[0]).toEqual({ id: 'completed-1' });
    expect((local.progressCache as { key: string }).key).toBe(JSON.stringify(['tester', 'tester/renamed', 'solutions']));
  });

  it('keeps branch identity and unrelated destinations isolated during rebinding', async () => {
    local.pending = [
      { id: 'main', destination: { login: 'tester', repository: 'tester/practice', branch: 'main' } } as never,
      { id: 'other-repo', destination: { login: 'tester', repository: 'tester/other', branch: 'main' } } as never,
    ];
    const { storage } = await import('../src/backend/storage');
    await storage.rebindRepository('tester/practice', 'org/renamed');
    expect((await storage.pending()).map(item => [item.id, item.destination?.repository, item.destination?.branch])).toEqual([
      ['main', 'org/renamed', 'main'], ['other-repo', 'tester/other', 'main'],
    ]);
  });
});
