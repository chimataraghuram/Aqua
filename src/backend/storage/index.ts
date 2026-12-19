import { defaults, type Auth, type Settings, type SyncRecord } from '../../shared/types';
import type { ProgressSnapshot } from '../progress';

const area = chrome.storage.local;
export const trustedStorage = area.setAccessLevel?.({ accessLevel: 'TRUSTED_CONTEXTS' }) ?? Promise.resolve();

export const storage = {
  async settings(): Promise<Settings> {
    const settings: Settings = { ...defaults, ...(await area.get('settings')).settings };
    return { ...settings, autoSync: true, enabledPlatforms: defaults.enabledPlatforms };
  },
  async saveSettings(settings: Settings) {
    await area.set({ settings: { ...settings, autoSync: true, enabledPlatforms: defaults.enabledPlatforms } });
  },
  async auth(): Promise<Auth | null> {
    await trustedStorage;
    return (await area.get('auth')).auth || null;
  },
  async saveAuth(auth: Auth | null) {
    await trustedStorage;
    const existing = await this.auth();
    if (!auth || existing?.login.toLowerCase() !== auth.login.toLowerCase()) {
      const settings = await this.settings();
      delete settings.repository;
      delete settings.branch;
      if (auth) await area.set({ auth, settings });
      else await area.set({
        auth, settings, history: [], pending: [], progressCache: null, lastCelebratedDate: null,
      });
      return;
    }
    await area.set({ auth });
  },
  async history(): Promise<SyncRecord[]> {
    return (await area.get('history')).history || [];
  },
  async pending(): Promise<SyncRecord[]> {
    return (await area.get('pending')).pending || [];
  },
  async add(record: SyncRecord) {
    const history = await this.history();
    await area.set({ history: [record, ...history.filter(item => item.id !== record.id)].slice(0, 50) });
  },
  async savePending(record: SyncRecord) {
    const pending = await this.pending();
    if (pending.some(item => item.id === record.id)) {
      await area.set({ pending: pending.map(item => item.id === record.id ? record : item) });
    } else {
      await area.set({ pending: [record, ...pending] });
    }
  },
  async removePending(id: string) {
    const pending = await this.pending();
    await area.set({ pending: pending.filter(item => item.id !== id) });
  },
  async clearPending() {
    await area.set({ pending: [] });
  },
  async progress(key: string): Promise<ProgressSnapshot | undefined> {
    const { progressCache } = await area.get('progressCache');
    return progressCache?.key === key ? progressCache.snapshot : undefined;
  },
  async saveProgress(key: string, snapshot: ProgressSnapshot) {
    await area.set({ progressCache: { key, snapshot } });
  },
};
