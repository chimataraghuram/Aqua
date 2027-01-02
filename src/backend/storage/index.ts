import { defaults, type Auth, type CodeforcesPendingSubmission, type Settings, type SyncRecord } from '../../shared/types';
import type { ProgressEntry, ProgressSnapshot } from '../progress';
import {
  acknowledgeAchievement,
  achievementCrossingDate,
  baselineAchievements,
  claimAchievement,
  achievementEarnedAt,
  earnedAchievementEvents,
  mergeEarnedAchievements,
  recoverAchievements,
  releaseAchievement,
  type AchievementEvent,
  type AchievementSnapshot,
  type StoredAchievement,
} from '../../shared/achievements';
import { PROBLEM_MILESTONE_TIERS, STREAK_MILESTONE_TIERS, languageIdentity } from '../../shared/readme-theme';
import { pruneSubmissionJournal, type SubmissionJournalEntry } from '../../shared/submission-journal';
import type { ContestHeldSubmission } from '../../shared/contest-release';

const area = chrome.storage.local;
export const INTERNAL_STORAGE_SCHEMA_VERSION = 3;
export const trustedStorage = area.setAccessLevel?.({ accessLevel: 'TRUSTED_CONTEXTS' }) ?? Promise.resolve();
const sameValue = (left: unknown, right: unknown) => JSON.stringify(left) === JSON.stringify(right);
const pendingIdentity = (record: SyncRecord) => {
  const destination = record.destination;
  const submission = record.submission;
  return destination && submission && submission.slug && submission.language &&
    `${destination.login.toLowerCase()}\u0000${destination.repository.toLowerCase()}\u0000${destination.branch}\u0000${submission.platform || 'leetcode'}\u0000${submission.slug.toLowerCase()}\u0000${languageIdentity(submission.language)}`;
};
async function markStorageSchema() {
  const current = (await area.get('aquaStorageSchema')).aquaStorageSchema as { version?: unknown } | undefined;
  if (typeof current?.version === 'number' && current.version > INTERNAL_STORAGE_SCHEMA_VERSION) return;
  if (current?.version !== INTERNAL_STORAGE_SCHEMA_VERSION) {
    await area.set({ aquaStorageSchema: { version: INTERNAL_STORAGE_SCHEMA_VERSION } });
  }
}

export const storage = {
  async settings(): Promise<Settings> {
    const stored = (await area.get('settings')).settings as Partial<Settings> | undefined;
    const legacyAllDisabled = Boolean(stored?.enabledPlatforms && ['leetcode', 'geeksforgeeks', 'codechef', 'hackerrank']
      .every(platform => stored.enabledPlatforms?.[platform as keyof typeof stored.enabledPlatforms] === false));
    const hasPlatformMigration = Boolean(stored?.enabledPlatforms && Object.hasOwn(stored.enabledPlatforms, 'codeforces') && !legacyAllDisabled);
    const settings: Settings = { ...defaults, ...stored,
      enabledPlatforms: hasPlatformMigration ? { ...defaults.enabledPlatforms, ...stored?.enabledPlatforms } : defaults.enabledPlatforms };
    return { ...settings, autoSync: true };
  },
  async saveSettings(settings: Settings) {
    await markStorageSchema();
    const next = { ...settings, autoSync: true, enabledPlatforms: { ...defaults.enabledPlatforms, ...settings.enabledPlatforms } };
    const previous = (await area.get('settings')).settings as Partial<Settings> | undefined;
    const destinationChanged = Boolean(previous && (previous.repository !== next.repository || previous.branch !== next.branch));
    const update: Record<string, unknown> = destinationChanged ? { settings: next, progressCache: null } : { settings: next };
    await area.set(update);
  },
  /** Rebind only records proven to belong to the same GitHub repository id. */
  async rebindRepository(previous: string, next: string) {
    const matches = (destination: SyncRecord['destination']) => destination?.repository.toLowerCase() === previous.toLowerCase();
    const rewrite = (record: SyncRecord): SyncRecord => {
      if (!matches(record.destination)) return record;
      const destination = { ...record.destination!, repository: next };
      const commitUrl = record.commitUrl?.replace(`https://github.com/${previous}/`, `https://github.com/${next}/`);
      return { ...record, destination, ...(commitUrl ? { commitUrl } : {}) };
    };
    const [pending, history, cached] = await Promise.all([this.pending(), this.history(), area.get('progressCache')]);
    const nextPending = pending.map(rewrite);
    const nextHistory = history.map(rewrite);
    const progressCache = cached.progressCache as { key?: string; snapshot?: unknown } | undefined;
    let nextCache = progressCache;
    if (typeof progressCache?.key === 'string') {
      try {
        const key = JSON.parse(progressCache.key) as unknown[];
        if (Array.isArray(key) && typeof key[1] === 'string' && key[1].toLowerCase() === previous.toLowerCase()) {
          nextCache = { ...progressCache, key: JSON.stringify([key[0], next.toLowerCase(), key[2]]) };
        }
      } catch { /* an invalid cache is ignored and will be refreshed */ }
    }
    const changes: Record<string, unknown> = {};
    if (!sameValue(nextPending, pending)) changes.pending = nextPending;
    if (!sameValue(nextHistory, history)) changes.history = nextHistory;
    if (!sameValue(nextCache, progressCache)) changes.progressCache = nextCache;
    if (Object.keys(changes).length) await area.set(changes);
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
      delete settings.repositoryId;
      delete settings.defaultBranch;
      delete settings.branchExplicit;
      if (auth) await area.set({ auth, settings, codeforcesPending: [], contestHeld: [], submissionJournal: [], achievementRecords: [] });
      else await area.set({
        auth, settings, history: [], pending: [], codeforcesPending: [], contestHeld: [], submissionJournal: [], progressCache: null,
        lastCelebratedDate: null, achievementRecords: [],
      });
      return;
    }
    await area.set({ auth });
  },
  async history(): Promise<SyncRecord[]> {
    return (await area.get('history')).history || [];
  },
  async pending(): Promise<SyncRecord[]> {
    const stored = (await area.get('pending')).pending;
    if (!Array.isArray(stored)) return [];
    const seen = new Set<string>();
    const next = stored.filter((record: SyncRecord) => {
      const identity = pendingIdentity(record);
      if (!identity) return Boolean(record?.id);
      const exact = `${identity}\u0000${record.submission.code}`;
      if (seen.has(exact)) return false;
      seen.add(exact);
      return true;
    });
    if (!sameValue(next, stored)) await area.set({ pending: next });
    return next;
  },
  async add(record: SyncRecord) {
    const history = await this.history();
    const next = [record, ...history.filter(item => item.id !== record.id)].slice(0, 50);
    if (!sameValue(next, history)) await area.set({ history: next });
  },
  async savePending(record: SyncRecord): Promise<SyncRecord> {
    const pending = await this.pending();
    const identity = pendingIdentity(record);
    const duplicate = identity && pending.find(item => item.id !== record.id && pendingIdentity(item) === identity && item.submission.code === record.submission.code);
    if (duplicate) return duplicate;
    const next = pending.some(item => item.id === record.id)
      ? pending.map(item => item.id === record.id ? record : item)
      : [record, ...pending];
    if (!sameValue(next, pending)) await area.set({ pending: next });
    return record;
  },
  async removePending(id: string) {
    const pending = await this.pending();
    const next = pending.filter(item => item.id !== id);
    if (!sameValue(next, pending)) await area.set({ pending: next });
  },
  async clearPending() {
    await area.set({ pending: [] });
  },
  /** Durable submission lifecycle journal. It is intentionally separate from
   * the upload queue so an accepted verdict survives a worker restart even
   * when a later GitHub write has not started yet. */
  async submissionJournal(): Promise<SubmissionJournalEntry[]> {
    const stored = (await area.get('submissionJournal')).submissionJournal;
    if (!Array.isArray(stored)) return [];
    const next = pruneSubmissionJournal(stored as SubmissionJournalEntry[]);
    if (!sameValue(next, stored)) await area.set({ submissionJournal: next });
    return next;
  },
  async saveSubmissionJournal(entry: SubmissionJournalEntry) {
    const current = await this.submissionJournal();
    const next = pruneSubmissionJournal([entry, ...current.filter(item => item.id !== entry.id)]);
    if (!sameValue(next, current)) await area.set({ submissionJournal: next });
    return entry;
  },
  async removeSubmissionJournal(id: string) {
    const current = await this.submissionJournal();
    const next = current.filter(item => item.id !== id);
    if (!sameValue(next, current)) await area.set({ submissionJournal: next });
  },
  async codeforcesPending(): Promise<CodeforcesPendingSubmission[]> {
    const records = (await area.get('codeforcesPending')).codeforcesPending;
    if (!Array.isArray(records)) return [];
    const now = Date.now();
    const active = records.filter((record: CodeforcesPendingSubmission) => record?.expiresAt > now && record.state === 'awaiting-verdict');
    if (active.length !== records.length) await area.set({ codeforcesPending: active });
    return active;
  },
  async saveCodeforcesPending(record: CodeforcesPendingSubmission) {
    const pending = await this.codeforcesPending();
    const next = pending.filter(item => item.id !== record.id);
    next.unshift(record);
    const bounded = next.slice(0, 20);
    if (!sameValue(bounded, pending)) await area.set({ codeforcesPending: bounded });
  },
  async removeCodeforcesPending(id: string) {
    const pending = await this.codeforcesPending();
    await area.set({ codeforcesPending: pending.filter(item => item.id !== id) });
  },
  async contestHeld(): Promise<ContestHeldSubmission[]> {
    const records = (await area.get('contestHeld')).contestHeld;
    return Array.isArray(records) ? records.slice(0, 100) as ContestHeldSubmission[] : [];
  },
  async saveContestHeld(record: ContestHeldSubmission) {
    const current = await this.contestHeld();
    const next = [record, ...current.filter(item => item.id !== record.id)].slice(0, 100);
    if (!sameValue(next, current)) await area.set({ contestHeld: next });
    return record;
  },
  async removeContestHeld(id: string) {
    const current = await this.contestHeld();
    const next = current.filter(item => item.id !== id);
    if (!sameValue(next, current)) await area.set({ contestHeld: next });
  },
  async progress(key: string): Promise<ProgressSnapshot | undefined> {
    const { progressCache } = await area.get('progressCache');
    const snapshot = progressCache?.snapshot as ProgressSnapshot | undefined;
    if (progressCache?.key !== key || !snapshot || !Array.isArray(snapshot.entries)) return undefined;
    return snapshot;
  },
  async saveProgress(key: string, snapshot: ProgressSnapshot) {
    const next = { key, snapshot };
    const current = (await area.get('progressCache')).progressCache;
    if (!sameValue(current, next)) await area.set({ progressCache: next });
  },
  async achievementRecords(): Promise<StoredAchievement[]> {
    const records = (await area.get('achievementRecords')).achievementRecords;
    if (!Array.isArray(records)) return [];
    return records.filter((record: Partial<StoredAchievement>) =>
      typeof record?.id === 'string' && typeof record.account === 'string' &&
      typeof record.scope === 'string' &&
      (record.category === 'solution-milestone' || record.category === 'coding-days-milestone' || record.category === 'streak-milestone') &&
      typeof record.threshold === 'number' && Number.isFinite(record.threshold) &&
      (record.earnedAt === null || typeof record.earnedAt === 'number' && Number.isFinite(record.earnedAt)) &&
      (record.state === 'queued' || record.state === 'claimed' || record.state === 'presented'));
  },
  async saveAchievementRecords(records: StoredAchievement[]) {
    const current = (await area.get('achievementRecords')).achievementRecords;
    if (!sameValue(current, records)) await area.set({ achievementRecords: records });
  },
  async recordSyncAchievements(input: {
    account: string;
    scope: string;
    before: AchievementSnapshot;
    after: AchievementSnapshot;
    beforeEntries?: ProgressEntry[];
    entries?: ProgressEntry[];
    timeZone?: string;
    now?: number;
  }) {
    const records = await this.achievementRecords();
    const scoped = records.filter(record => record.account === input.account && record.scope === input.scope);
    const base = scoped.length
      ? records
      : [...records, ...baselineAchievements({ account: input.account, scope: input.scope, snapshot: input.before, now: input.now, entries: input.beforeEntries, timeZone: input.timeZone })];
    const events = earnedAchievementEvents({
      account: input.account,
      scope: input.scope,
      previousSolved: input.before.solved,
      solved: input.after.solved,
      previousStreak: input.before.longestStreak,
      streak: input.after.longestStreak,
      previousCodingDays: input.before.codingDays,
      codingDays: input.after.codingDays,
      earnedAt: input.now,
      earnedAtFor: input.entries && input.beforeEntries
        ? (category, threshold) => achievementCrossingDate(input.beforeEntries!, input.entries!, category, threshold, input.now, input.timeZone)
        : input.entries ? (category, threshold) => achievementEarnedAt(input.entries!, category, threshold, input.now, input.timeZone) : undefined,
    });
    if (!events.length && base === records) return records;
    const merged = mergeEarnedAchievements(base, events, input.now);
    await this.saveAchievementRecords(merged);
    return merged;
  },
  async claimAchievement(owner: string, visible: boolean, now = Date.now()) {
    const records = await this.achievementRecords();
    const result = claimAchievement(records, owner, now, visible);
    await this.saveAchievementRecords(result.records);
    return { event: result.event, pending: result.pending };
  },
  async acknowledgeAchievement(id: string, owner: string, now = Date.now()) {
    const records = await this.achievementRecords();
    await this.saveAchievementRecords(acknowledgeAchievement(records, id, owner, now));
  },
  async releaseAchievement(id: string, owner: string) {
    const records = await this.achievementRecords();
    await this.saveAchievementRecords(releaseAchievement(records, id, owner));
  },
  async recoverAchievements(now = Date.now()) {
    const records = await this.achievementRecords();
    const recovered = records.some(record => record.state === 'claimed' && (record.claimUntil ?? 0) <= now);
    if (!recovered) return records;
    const recoveredRecords = recoverAchievements(records, now);
    await this.saveAchievementRecords(recoveredRecords);
    return recoveredRecords;
  },
};
