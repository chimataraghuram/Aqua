import type { GitHubConnectionState } from '../../shared/types';
import { storage, trustedStorage } from '../storage';
import { GitHubClient } from './client';
import { copyGitHubCode } from './clipboard';
import { syncFailure } from '../retry';

const key = 'githubDeviceConnection';
const alarm = 'github-device-authorization';
export const verificationNotificationId = 'aqua-github-verification';
const verification = 'https://github.com/login/device';
const session = chrome.storage.session ?? chrome.storage.local;

interface PendingConnection {
  status: 'pending';
  userCode: string;
  deviceCode: string;
  clientId: string;
  interval: number;
  expiresAt: number;
  pollAt: number;
  tabId?: number;
  hubTabId?: number;
}

interface FinishingConnection {
  status: 'finishing';
  deviceCode: string;
  token: string;
  expiresAt: number;
  pollAt?: number;
}

type Connection = PendingConnection | FinishingConnection | Extract<GitHubConnectionState, { status: 'error' }>;
let timer: ReturnType<typeof setTimeout> | undefined;
let starting: Promise<GitHubConnectionState> | undefined;
let polling = false;
let connectionRevision = 0;
let connectionWrites: Promise<unknown> = Promise.resolve();

function writeConnection<T>(operation: () => Promise<T>): Promise<T> {
  const result = connectionWrites.then(operation);
  connectionWrites = result.catch(() => {});
  return result;
}

async function getConnection(): Promise<Connection | undefined> {
  await trustedStorage;
  return (await session.get(key))[key];
}

async function saveConnection(connection: Connection) {
  await trustedStorage;
  await session.set({ [key]: connection });
}

async function request<T>(path: string, body: Record<string, string>): Promise<T> {
  const response = await fetch(`https://github.com/login/${path}`, {
    method: 'POST',
    redirect: 'error',
    headers: { Accept: 'application/json', 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams(body),
    signal: AbortSignal.timeout(12000),
  });
  if (!response.ok) throw new Error('GitHub authorization is unavailable. Try again.');
  return response.json() as Promise<T>;
}

function isVerificationPage(url?: string) {
  if (!url) return false;
  try {
    const page = new URL(url);
    if (page.origin !== 'https://github.com') return false;
    const destination = page.pathname === '/login'
      ? new URL(page.searchParams.get('return_to') ?? '', page.origin)
      : page;
    return destination.origin === page.origin && /^\/login\/device(?:\/|$)/.test(destination.pathname);
  } catch {
    return false;
  }
}

async function focusTab(id: number, url?: string) {
  const tab = await chrome.tabs.update(id, { active: true, ...(url ? { url } : {}) });
  if (tab?.windowId != null) await chrome.windows.update(tab.windowId, { focused: true }).catch(() => {});
}

async function openVerification(connection: PendingConnection) {
  if (connection.tabId != null) {
    const tab = await chrome.tabs.get(connection.tabId).catch(() => undefined);
    if (isVerificationPage(tab?.url ?? tab?.pendingUrl)) {
      await focusTab(connection.tabId);
      return;
    }
  }
  const tab = await chrome.tabs.create({ url: `${verification}?user_code=${encodeURIComponent(connection.userCode)}` });
  await writeConnection(async () => {
    const current = await getConnection();
    if (current?.status === 'pending' && current.deviceCode === connection.deviceCode) {
      await saveConnection({ ...current, tabId: tab.id });
    }
  });
}

function verificationMessage(code: string, copied: boolean) {
  return `${code} · ${copied ? 'Copied. Paste it on GitHub.' : 'Enter this code on GitHub.'}`;
}

async function showVerificationNotification(connection: PendingConnection, copied: boolean) {
  if (!chrome.notifications?.create) return;
  const baseOptions: chrome.notifications.NotificationOptions<true> = {
    type: 'basic',
    iconUrl: chrome.runtime.getURL('assets/icons/icon128.png'),
    title: `GitHub code: ${connection.userCode}`,
    message: verificationMessage(connection.userCode, copied),
  };
  const create = (notification: chrome.notifications.NotificationOptions<true>) => new Promise<boolean>(resolve => {
    chrome.notifications.create(verificationNotificationId, notification, () => resolve(!chrome.runtime.lastError));
  }).catch(() => false);
  if (await create({ ...baseOptions, requireInteraction: true, priority: 2, buttons: [{ title: 'Copy code' }] })) return;
  if (await create({ ...baseOptions, buttons: [{ title: 'Copy code' }] })) return;
  await create(baseOptions);
}

function clearVerificationNotification() {
  chrome.notifications?.clear?.(verificationNotificationId, () => { void chrome.runtime.lastError; });
}

async function continueVerification(connection: PendingConnection) {
  const copied = await copyGitHubCode(connection.userCode);
  const current = await getConnection();
  if (current?.status !== 'pending' || current.deviceCode !== connection.deviceCode ||
      Date.now() >= current.expiresAt) return;
  await openVerification(connection);
  schedule(connection);
  // An OS notification callback can stall. It must not keep sign-in marked
  // as starting and block an otherwise due token poll.
  void showVerificationNotification(connection, copied).catch(() => {});
}

async function handleVerificationNotification(copy: boolean) {
  const connection = await getConnection();
  if (connection?.status !== 'pending' || Date.now() >= connection.expiresAt) return;
  if (!copy) {
    await openVerification(connection);
    return;
  }
  const copied = await copyGitHubCode(connection.userCode);
  const current = await getConnection();
  if (current?.status === 'pending' && current.deviceCode === connection.deviceCode &&
      Date.now() < current.expiresAt) {
    const updated = await new Promise<boolean>(resolve => chrome.notifications.update(verificationNotificationId, {
      message: verificationMessage(connection.userCode, copied),
    }, updated => resolve(updated && !chrome.runtime.lastError))).catch(() => false);
    const latest = await getConnection();
    if (!updated && latest?.status === 'pending' && latest.deviceCode === connection.deviceCode &&
        Date.now() < latest.expiresAt) await showVerificationNotification(latest, copied);
  }
}

async function openHub(connection: PendingConnection) {
  const hub = chrome.runtime.getURL('aqua.html?connected=1');
  if (connection.hubTabId != null) {
    const aqua = await chrome.tabs.get(connection.hubTabId).catch(() => undefined);
    if (aqua?.url?.startsWith(chrome.runtime.getURL('/'))) {
      await focusTab(connection.hubTabId, hub);
      return;
    }
  }
  const tab = connection.tabId == null ? undefined : await chrome.tabs.get(connection.tabId).catch(() => undefined);
  if (tab?.id != null && isVerificationPage(tab.url ?? tab.pendingUrl)) {
    await focusTab(tab.id, hub);
    return;
  }
  await chrome.tabs.create({ url: hub });
}

function schedule(connection: { pollAt: number; expiresAt: number }) {
  clearTimeout(timer);
  const nextCheck = Math.min(connection.pollAt, connection.expiresAt);
  timer = setTimeout(() => { void poll(); }, Math.max(0, nextCheck - Date.now()));
  // Chrome can suspend the worker while the GitHub tab is open. The alarm resumes polling.
  void chrome.alarms?.create(alarm, { when: nextCheck });
}

async function clearConnection() {
  clearTimeout(timer);
  await Promise.resolve(chrome.alarms?.clear(alarm)).catch(() => {});
  await session.remove(key);
  clearVerificationNotification();
}

export async function disconnectGitHub() {
  connectionRevision++;
  await writeConnection(async () => {
    await clearConnection();
    await storage.saveAuth(null);
  });
}

async function fail(message: string) {
  clearTimeout(timer);
  await chrome.alarms?.clear(alarm);
  await saveConnection({ status: 'error', error: message });
  clearVerificationNotification();
}

export async function githubConnectionState(): Promise<GitHubConnectionState> {
  const connection = await getConnection();
  if (connection?.status === 'finishing') {
    void poll().catch(() => {});
    return { status: 'finishing' };
  }
  if (connection?.status !== 'pending') return connection ?? { status: 'idle' };
  if (Date.now() >= connection.expiresAt) return { status: 'error', error: 'Your GitHub code expired. Start again.' };
  return { status: 'pending', userCode: connection.userCode, expiresAt: connection.expiresAt };
}

export async function isGitHubConnectionBusy() {
  if (starting || polling) return true;
  const status = (await githubConnectionState()).status;
  return status === 'pending' || status === 'finishing';
}

async function start(clientId: string, hubTabId?: number): Promise<GitHubConnectionState> {
  const revision = connectionRevision;
  const existing = await getConnection();
  if (existing?.status === 'finishing') return { status: 'finishing' };
  if (existing?.status === 'pending' && Date.now() < existing.expiresAt) {
    await continueVerification(existing);
    return githubConnectionState();
  }
  const response = await request<{
    device_code?: string; user_code?: string; verification_uri?: string; interval?: number; expires_in?: number;
  }>('device/code', { client_id: clientId, scope: 'repo' });
  if (!response.device_code || !response.user_code || response.verification_uri !== verification) {
    throw new Error('GitHub could not start device authorization.');
  }
  const now = Date.now();
  const interval = response.interval ?? 5;
  const connection: PendingConnection = {
    status: 'pending', userCode: response.user_code, deviceCode: response.device_code, clientId, interval,
    expiresAt: now + (response.expires_in ?? 900) * 1000, pollAt: now + interval * 1000, hubTabId,
  };
  if (revision !== connectionRevision) return { status: 'idle' };
  await writeConnection(async () => {
    if (revision === connectionRevision) await saveConnection(connection);
  });
  await continueVerification(connection);
  return githubConnectionState();
}

export function startGitHubConnection(clientId: string, hubTabId?: number): Promise<GitHubConnectionState> {
  if (!starting) starting = start(clientId, hubTabId).finally(() => {
    starting = undefined;
    void poll().catch(() => {});
  });
  return starting;
}

async function finishConnection(connection: FinishingConnection) {
  const isCurrent = async () => {
    const current = await getConnection();
    return current?.status === 'finishing' && current.deviceCode === connection.deviceCode;
  };
  try {
    const remaining = connection.expiresAt - Date.now();
    if (remaining <= 0) throw new Error('Sign-in timed out');
    const { login, avatar_url: avatarUrl } = await new GitHubClient(connection.token).user(AbortSignal.timeout(Math.min(remaining, 12000)));
    if (!login) throw new Error('GitHub did not return an account');
    await writeConnection(async () => {
      if (!(await isCurrent())) return;
      await storage.saveAuth({ token: connection.token, login, avatarUrl });
      await clearConnection();
    });
  } catch (error) {
    await writeConnection(async () => {
      if (!(await isCurrent())) return;
      const remaining = connection.expiresAt - Date.now();
      if (syncFailure(error).transient && remaining > 0) {
        const retry = { ...connection, pollAt: Date.now() + Math.min(5000, remaining) };
        await saveConnection(retry);
        schedule(retry);
        return;
      }
      await fail('Could not finish GitHub sign-in. Connect again to retry.');
    });
  }
}

async function poll() {
  if (polling || starting) return;
  polling = true;
  try {
    const connection = await getConnection();
    if (connection?.status === 'finishing') {
      if ((connection.pollAt ?? 0) <= Date.now()) await finishConnection(connection);
      return;
    }
    if (connection?.status !== 'pending') return;
    if (Date.now() >= connection.expiresAt) return await writeConnection(async () => {
      const current = await getConnection();
      if (current?.status === 'pending' && current.deviceCode === connection.deviceCode) {
        await fail('Your GitHub code expired. Start again.');
      }
    });
    if (Date.now() < connection.pollAt) return schedule(connection);

    const requestedAt = Date.now();
    connection.pollAt = requestedAt + connection.interval * 1000;
    const stillPending = async () => {
      const current = await getConnection();
      return current?.status === 'pending' && current.deviceCode === connection.deviceCode;
    };
    const saved = await writeConnection(async () => {
      if (!(await stillPending())) return false;
      await saveConnection(connection);
      return true;
    });
    if (!saved) return;
    let nextIntervalFrom = requestedAt;
    try {
      const response = await request<{ access_token?: string; error?: string; interval?: number }>('oauth/access_token', {
        client_id: connection.clientId,
        device_code: connection.deviceCode,
        grant_type: 'urn:ietf:params:oauth:grant-type:device_code',
      });
      if (!(await stillPending())) return;
      if (response.access_token) {
        const finishing: FinishingConnection = {
          status: 'finishing', deviceCode: connection.deviceCode, token: response.access_token, expiresAt: Date.now() + 30000,
        };
        const saved = await writeConnection(async () => {
          if (!(await stillPending())) return false;
          await saveConnection(finishing);
          return true;
        });
        if (!saved) return;
        clearVerificationNotification();
        void chrome.alarms?.create(alarm, { when: finishing.expiresAt });
        // The token confirms authorization. Load the profile alongside the page navigation.
        await Promise.all([
          openHub(connection).catch(() => chrome.runtime.openOptionsPage()).catch(() => {}),
          finishConnection(finishing),
        ]);
        return;
      }
      if (response.error === 'slow_down') {
        connection.interval = Math.max(connection.interval + 5, response.interval ?? 0);
        nextIntervalFrom = Date.now();
      } else if (response.error !== 'authorization_pending') {
        await writeConnection(async () => {
          if (await stillPending()) await fail(response.error === 'access_denied' ? 'GitHub authorization was cancelled.' : 'GitHub authorization expired. Start again.');
        });
        return;
      }
    } catch {
      // Retry transient network errors without retrying before GitHub's polling interval.
      if (!(await stillPending())) return;
      nextIntervalFrom = Date.now();
    }
    connection.pollAt = Math.min(connection.expiresAt, nextIntervalFrom + connection.interval * 1000);
    await writeConnection(async () => {
      if (!(await stillPending())) return;
      await saveConnection(connection);
      schedule(connection);
    });
  } finally {
    polling = false;
  }
}

chrome.alarms?.onAlarm.addListener(event => { if (event.name === alarm) void poll(); });
chrome.runtime.onStartup?.addListener(() => { void poll(); });
chrome.tabs.onUpdated?.addListener((tabId, change) => {
  if (change.url || change.status) {
    // A GitHub navigation is a wake-up signal. Only the token response confirms authorization.
    void getConnection().then(connection => {
      if (connection?.status === 'pending' && connection.tabId === tabId) return poll();
    }).catch(() => {});
  }
});
chrome.notifications?.onClicked?.addListener(id => {
  if (id === verificationNotificationId) void handleVerificationNotification(false).catch(() => {});
});
chrome.notifications?.onButtonClicked?.addListener((id, button) => {
  if (id === verificationNotificationId && button === 0) void handleVerificationNotification(true).catch(() => {});
});
