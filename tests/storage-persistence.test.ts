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
});
