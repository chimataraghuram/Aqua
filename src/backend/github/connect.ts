import type { GitHubConnectionState } from '../../shared/types';
import { storage } from '../storage';
import { GitHubClient } from './client';

const key = 'githubDeviceConnection';
const alarm = 'github-device-authorization';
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

type Connection = PendingConnection | Extract<GitHubConnectionState, { status: 'error' }>;
let timer: ReturnType<typeof setTimeout> | undefined;
let starting: Promise<GitHubConnectionState> | undefined;
let polling = false;

async function getConnection(): Promise<Connection | undefined> {
  return (await session.get(key))[key];
}

async function saveConnection(connection: Connection) {
  await session.set({ [key]: connection });
}

async function request<T>(path: string, body: Record<string, string>): Promise<T> {
  const response = await fetch(`https://github.com/login/${path}`, {
    method: 'POST',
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
  connection.tabId = tab.id;
  await saveConnection(connection);
}

async function openHub(connection: PendingConnection) {
  const hub = chrome.runtime.getURL('options.html?connected=1');
  if (connection.hubTabId != null && await chrome.tabs.get(connection.hubTabId).catch(() => undefined)) {
    await focusTab(connection.hubTabId, hub);
    return;
  }
  const tab = connection.tabId == null ? undefined : await chrome.tabs.get(connection.tabId).catch(() => undefined);
  if (tab?.id != null && isVerificationPage(tab.url ?? tab.pendingUrl)) {
    await focusTab(tab.id, hub);
    return;
  }
  await chrome.tabs.create({ url: hub });
}

function schedule(connection: PendingConnection) {
  clearTimeout(timer);
  timer = setTimeout(() => { void poll(); }, Math.max(0, connection.pollAt - Date.now()));
  // Chrome can suspend the worker while the GitHub tab is open. The alarm resumes polling.
  void chrome.alarms?.create(alarm, { when: Math.max(connection.pollAt, Date.now() + 30_000) });
}

export async function cancelGitHubConnection() {
  clearTimeout(timer);
  await chrome.alarms?.clear(alarm);
  await session.remove(key);
}

async function fail(message: string) {
  clearTimeout(timer);
  await chrome.alarms?.clear(alarm);
  await saveConnection({ status: 'error', error: message });
}

export async function githubConnectionState(): Promise<GitHubConnectionState> {
  const connection = await getConnection();
  if (connection?.status !== 'pending') return connection ?? { status: 'idle' };
  if (Date.now() >= connection.expiresAt) return { status: 'error', error: 'Your GitHub code expired. Start again.' };
  return { status: 'pending', userCode: connection.userCode };
}

export async function isGitHubConnectionBusy() {
  return Boolean(starting || polling || (await githubConnectionState()).status === 'pending');
}

async function start(clientId: string, hubTabId?: number): Promise<GitHubConnectionState> {
  const existing = await getConnection();
  if (existing?.status === 'pending' && Date.now() < existing.expiresAt) {
    await openVerification(existing);
    schedule(existing);
    return { status: 'pending', userCode: existing.userCode };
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
  await saveConnection(connection);
  await openVerification(connection);
  schedule(connection);
  return { status: 'pending', userCode: connection.userCode };
}

export function startGitHubConnection(clientId: string, hubTabId?: number): Promise<GitHubConnectionState> {
  if (!starting) starting = start(clientId, hubTabId).finally(() => { starting = undefined; });
  return starting;
}

async function poll() {
  if (polling || starting) return;
  polling = true;
  try {
    const connection = await getConnection();
    if (connection?.status !== 'pending') return;
    if (Date.now() >= connection.expiresAt) return await fail('Your GitHub code expired. Start again.');
    if (Date.now() < connection.pollAt) return schedule(connection);

    connection.pollAt = Date.now() + connection.interval * 1000;
    await saveConnection(connection);
    const stillPending = async () => {
      const current = await getConnection();
      return current?.status === 'pending' && current.deviceCode === connection.deviceCode;
    };
    try {
      const response = await request<{ access_token?: string; error?: string; interval?: number }>('oauth/access_token', {
        client_id: connection.clientId,
        device_code: connection.deviceCode,
        grant_type: 'urn:ietf:params:oauth:grant-type:device_code',
      });
      if (!(await stillPending())) return;
      if (response.access_token) {
        const { login } = await new GitHubClient(response.access_token).user();
        if (!(await stillPending())) return;
        await storage.saveAuth({ token: response.access_token, login });
        await cancelGitHubConnection();
        await openHub(connection).catch(() => chrome.runtime.openOptionsPage());
        return;
      }
      if (response.error === 'slow_down') {
        connection.interval = Math.max(connection.interval + 5, response.interval ?? 0);
      } else if (response.error !== 'authorization_pending') {
        return await fail(response.error === 'access_denied' ? 'GitHub authorization was cancelled.' : 'GitHub authorization expired. Start again.');
      }
    } catch {
      // Retry transient network errors without retrying before GitHub's polling interval.
      if (!(await stillPending())) return;
    }
    connection.pollAt = Math.min(connection.expiresAt, Date.now() + connection.interval * 1000);
    await saveConnection(connection);
    schedule(connection);
  } finally {
    polling = false;
  }
}

chrome.alarms?.onAlarm.addListener(event => { if (event.name === alarm) void poll(); });
chrome.runtime.onStartup?.addListener(() => { void poll(); });
