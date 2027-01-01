import { afterEach, expect, it, vi } from 'vitest';

afterEach(() => {
  vi.clearAllTimers();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

it.each(['normal', 'basic', 'stalled', 'existing Aqua tab', 'temporary account failure', 'logout while finishing', 'switching accounts'])('handles device sign-in with %s', async (mode) => {
  const basicOnly = mode === 'basic';
  vi.useFakeTimers();
  vi.resetModules();
  const saved: Record<string, unknown> = mode === 'switching accounts'
    ? { auth: { login: 'previous-user', token: 'previous-token' } }
    : {};
  const order: string[] = [];
  const event = { addListener: vi.fn() };
  const onButtonClicked = { addListener: vi.fn() };
  const onUpdated = { addListener: vi.fn() };
  const notify = vi.fn((_id, options, callback) => {
    order.push('notify');
    if (basicOnly && options.buttons) throw new Error('Actions unavailable');
    if (mode === 'stalled') return;
    callback();
  });
  const clear = vi.fn((_id, callback) => callback());
  const update = vi.fn((_id, _options, callback) => callback(true));
  const sendMessage = vi.fn(async () => { order.push('copy'); return true; });
  const create = vi.fn(async () => { order.push('open'); return { id: 42 }; });
  const updateTab = vi.fn(async () => ({ id: 42 }));
  vi.stubGlobal('chrome', {
    runtime: { getURL: (name: string) => new URL(name, 'chrome-extension://aqua/').href, onStartup: event, sendMessage },
    offscreen: { Reason: { CLIPBOARD: 'CLIPBOARD' }, createDocument: vi.fn(), closeDocument: vi.fn(async () => {}) },
    storage: { local: {
      get: async (key: string) => ({ [key]: saved[key] }),
      set: async (value: object) => { Object.assign(saved, value); },
      remove: async (key: string) => { delete saved[key]; },
    } },
    notifications: { create: notify, clear, update, onClicked: event, onButtonClicked },
    tabs: {
      create,
      get: async (id: number) => ({
        id,
        url: id === 7 && mode === 'existing Aqua tab' ? 'chrome-extension://aqua/aqua.html' : 'https://github.com/login/device',
      }),
      update: updateTab,
      onUpdated,
    },
    alarms: { create: vi.fn(), clear: vi.fn(), onAlarm: event },
  });
  const fetch = vi.fn()
    .mockResolvedValueOnce(Response.json({
      device_code: 'fixture-device', user_code: 'ABCD-1234',
      verification_uri: 'https://github.com/login/device', interval: 5,
    }))
    .mockImplementationOnce(() => new Promise(resolve => {
      setTimeout(() => resolve(Response.json({ error: 'authorization_pending' })), 2000);
    }))
    .mockResolvedValueOnce(Response.json({ access_token: 'fixture-token' }))
    .mockImplementationOnce(() => new Promise(resolve => {
      setTimeout(() => resolve(mode === 'temporary account failure' ? Response.json({}, { status: 503 }) : Response.json({ login: 'fixture-user' })), 2000);
    }))
    .mockResolvedValueOnce(Response.json({ login: 'fixture-user' }));
  vi.stubGlobal('fetch', fetch);
  const { disconnectGitHub, startGitHubConnection, githubConnectionState, verificationNotificationId } = await import('../src/backend/github/connect');
  const pending = { status: 'pending', userCode: 'ABCD-1234', expiresAt: expect.any(Number) };
  expect(await startGitHubConnection('fixture-client', 7)).toEqual(pending);
  expect(order).toEqual(['open', ...(basicOnly ? ['notify', 'notify', 'notify'] : ['notify'])]);
  expect(notify).toHaveBeenCalledWith(verificationNotificationId, expect.objectContaining({
    message: expect.stringContaining('ABCD-1234'),
    title: 'Action Required: GitHub Verification',
    requireInteraction: true,
    buttons: [{ title: 'View & Copy Code' }, { title: 'Open GitHub' }],
  }), expect.any(Function));
  if (basicOnly) expect(notify.mock.lastCall?.[1]).not.toHaveProperty('buttons');
  expect(await githubConnectionState()).toEqual(pending);

  onButtonClicked.addListener.mock.calls[0][0](verificationNotificationId, 1);
  await vi.advanceTimersByTimeAsync(0);
  expect(sendMessage).not.toHaveBeenCalled();
  expect(update).not.toHaveBeenCalled();

  // Simulate losing the worker timer and then waking on a navigation in the verification tab.
  const startedAt = Date.now();
  vi.clearAllTimers();
  vi.setSystemTime(startedAt + 2500);
  onUpdated.addListener.mock.calls[0][0](42, { status: 'complete' });
  await vi.advanceTimersByTimeAsync(0);
  expect(fetch).toHaveBeenCalledTimes(1);
  vi.clearAllTimers();
  vi.setSystemTime(startedAt + 5000);
  onUpdated.addListener.mock.calls[0][0](99, { status: 'complete' });
  await vi.advanceTimersByTimeAsync(0);
  expect(fetch).toHaveBeenCalledTimes(1);
  onUpdated.addListener.mock.calls[0][0](42, { status: 'complete' });
  await vi.advanceTimersByTimeAsync(0);
  expect(fetch).toHaveBeenCalledTimes(2);
  await vi.advanceTimersByTimeAsync(4999);
  expect(fetch).toHaveBeenCalledTimes(2);
  await vi.advanceTimersByTimeAsync(1);
  expect(clear).toHaveBeenCalledWith(verificationNotificationId, expect.any(Function));
  expect(updateTab).toHaveBeenCalledWith(mode === 'existing Aqua tab' ? 7 : 42, {
    active: true,
    url: 'chrome-extension://aqua/aqua.html?connected=1',
  });
  if (mode === 'switching accounts') {
    expect(saved.auth).toEqual({ login: 'previous-user', token: 'previous-token' });
  } else {
    expect(saved.auth).toBeUndefined();
  }
  expect(await githubConnectionState()).toEqual({ status: 'finishing' });
  if (mode === 'logout while finishing') {
    await disconnectGitHub();
    await vi.advanceTimersByTimeAsync(2000);
    expect(saved.auth).toBeNull();
    expect(await githubConnectionState()).toEqual({ status: 'idle' });
    return;
  }
  await vi.advanceTimersByTimeAsync(2000);
  if (mode === 'temporary account failure') {
    expect(await githubConnectionState()).toEqual({ status: 'finishing' });
    await vi.advanceTimersByTimeAsync(4999);
    expect(fetch).toHaveBeenCalledTimes(4);
    await vi.advanceTimersByTimeAsync(1);
  }
  expect(saved.auth).toEqual({ login: 'fixture-user', token: 'fixture-token' });
  expect(await githubConnectionState()).toEqual({ status: 'idle' });
});
