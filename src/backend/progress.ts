import { acceptedTimestamp, matchesSyncDestination, type Platform, type SyncDestination, type SyncRecord } from '../shared/types';
import { GitHubClient, GitHubError } from './github/client';
import { languageIdentity } from '../shared/readme-theme';
import { AQUA_DSA_FOUNDATIONS } from '../shared/problem-registry';
import { buildAchievementBackup, type AchievementBackup } from '../shared/achievements';

export interface ProgressEntry {
  id: string;
  platform: Platform;
  slug: string;
  title: string;
  url: string;
  language: string;
  problemNumber?: string;
  difficulty?: string;
  difficultySource?: 'aqua-registry';
  tags?: string[];
  path: string;
  timestamp: number;
  timestampKind?: 'verified-acceptance' | 'live-observed' | 'capture-estimate' | 'unavailable';
  acceptanceTimestamp?: number;
  capturedAt?: number;
  dialectIdentity?: string;
  syncedAt?: number;
}

export interface ProgressSnapshot {
  verifiedAt?: number;
  entries: ProgressEntry[];
  etag?: string;
  catalog?: ProgressEntry[];
  timeZone?: string;
  achievementState?: AchievementBackup;
}

export function progressKey(destination: SyncDestination) {
  return JSON.stringify([destination.login.toLowerCase(), destination.repository.toLowerCase(), destination.branch]);
}

/** Stable across installations; record IDs are intentionally device-local. */
export function progressIdentity(entry: Pick<ProgressEntry, 'platform' | 'slug' | 'language'> & { dialectIdentity?: string }): string {
  return `${entry.platform}:${entry.slug.trim().toLowerCase()}:${entry.dialectIdentity ?? languageIdentity(entry.language)}`;
}

function progressPath(destination: SyncDestination) {
  return `.aqua/progress/${destination.login.toLowerCase()}/${encodeURIComponent(destination.branch)}.json`;
}

export function solutionUrl(destination: SyncDestination, path: string) {
  const encodePath = (value: string) => value.split('/').map(encodeURIComponent).join('/');
  return `https://github.com/${destination.repository}/blob/${encodePath(destination.branch)}/${encodePath(path)}`;
}

export function localProgress(records: SyncRecord[], destination: SyncDestination): ProgressEntry[] {
  return records.flatMap(record => {
    const { submission, path } = record;
    if (record.status !== 'success' || !path || record.writeBranch || !submission.code ||
        !Number.isFinite(submission.timestamp)) return [];

    const knownDestination = record.destination
      ? matchesSyncDestination(record.destination, destination.login, destination)
      : record.commitUrl === solutionUrl(destination, path);
    if (!knownDestination) return [];

    return [{
      id: record.id,
      platform: submission.platform ?? 'leetcode',
      slug: submission.slug,
      title: submission.title,
      url: submission.url,
      language: submission.language,
      problemNumber: submission.id,
      difficulty: submission.difficulty,
      difficultySource: submission.difficultySource,
      tags: submission.tags,
      path,
      timestamp: acceptedTimestamp(submission),
      timestampKind: submission.timestampKind,
      acceptanceTimestamp: submission.acceptanceTimestamp,
      capturedAt: submission.capturedAt,
      dialectIdentity: submission.dialectIdentity ?? languageIdentity(submission.language),
      syncedAt: record.syncedAt,
    }];
  });
}

export function mergeProgress(...lists: ProgressEntry[][]): ProgressEntry[] {
  const entries = new Map<string, ProgressEntry>();
  for (const list of lists) {
    for (const entry of list) {
      const key = progressIdentity(entry);
      const previous = entries.get(key);
      if (!previous) {
        entries.set(key, entry);
        continue;
      }
      const rank = (item: ProgressEntry) => item.timestampKind === 'verified-acceptance' ? 3
        : item.timestampKind === 'live-observed' ? 2
          : item.timestampKind === 'capture-estimate' ? 1 : 0;
      const previousRank = rank(previous);
      const incomingRank = rank(entry);
      // Prefer verified provenance, then a newer timestamp within the same
      // provenance. If ordering is uncertain, retain the existing record.
      if (incomingRank > previousRank ||
          (incomingRank === previousRank && entry.timestamp > previous.timestamp)) {
        // Reconciliation must not erase reliable metadata merely because a
        // device restored an older/partial record. The selected record wins
        // for timestamps and provenance, while stable descriptive fields and
        // the actual repository path fall back to the known value.
        entries.set(key, {
          ...entry,
          id: entry.id || previous.id,
          title: entry.title || previous.title,
          url: entry.url || previous.url,
          language: entry.language || previous.language,
          path: entry.path || previous.path,
          problemNumber: entry.problemNumber || previous.problemNumber,
          difficulty: entry.difficulty || previous.difficulty,
          difficultySource: entry.difficultySource || previous.difficultySource,
          tags: entry.tags?.length ? entry.tags : previous.tags,
          dialectIdentity: entry.dialectIdentity || previous.dialectIdentity,
          acceptanceTimestamp: entry.acceptanceTimestamp || previous.acceptanceTimestamp,
          capturedAt: entry.capturedAt || previous.capturedAt,
          syncedAt: entry.syncedAt || previous.syncedAt,
        });
      } else if (!previous.difficulty && entry.difficulty) {
        // Fill only missing descriptive metadata from a verified catalogue;
        // never replace an existing difficulty or timestamp provenance.
        entries.set(key, {
          ...previous,
          difficulty: entry.difficulty,
          difficultySource: entry.difficultySource || previous.difficultySource,
        });
      }
    }
  }
  return [...entries.values()].sort((a, b) => b.timestamp - a.timestamp || a.id.localeCompare(b.id));
}

/** Recover difficulty only from an exact, versioned Aqua registry reference. */
export function recoverDifficulty(entry: ProgressEntry): ProgressEntry {
  if (entry.difficulty) return entry;
  const slug = entry.slug.trim().toLowerCase();
  const number = entry.problemNumber?.trim();
  const match = AQUA_DSA_FOUNDATIONS.find(problem => {
    const reference = problem.platforms[entry.platform];
    if (!reference || !problem.difficulty) return false;
    return reference.slug.toLowerCase() === slug || (!!number && reference.id === number);
  });
  return match?.difficulty
    ? { ...entry, difficulty: match.difficulty, difficultySource: 'aqua-registry' }
    : entry;
}

export function progressRecords(entries: ProgressEntry[], destination: SyncDestination): SyncRecord[] {
  return entries.map(({ id, path, timestamp, syncedAt, problemNumber, ...submission }) => ({
    id, path, timestamp, syncedAt,
    submission: { ...submission, id: problemNumber, timestamp, code: '' },
    status: 'success',
    commitUrl: solutionUrl(destination, path),
  }));
}

function isProgressEntry(value: unknown): value is ProgressEntry {
  const entry = value as Partial<ProgressEntry> | null;
  return !!entry && ['leetcode', 'geeksforgeeks', 'codechef', 'hackerrank', 'codeforces', 'code360', 'takeuforward', 'neetcode'].includes(entry.platform ?? '') &&
    typeof entry.id === 'string' && typeof entry.slug === 'string' && typeof entry.title === 'string' &&
    typeof entry.url === 'string' && entry.url.startsWith('https://') && typeof entry.language === 'string' &&
    (entry.problemNumber === undefined || typeof entry.problemNumber === 'string') &&
    (entry.difficulty === undefined || typeof entry.difficulty === 'string') &&
    (entry.tags === undefined || (Array.isArray(entry.tags) && entry.tags.every(tag => typeof tag === 'string'))) &&
    typeof entry.path === 'string' &&
    typeof entry.timestamp === 'number' && Number.isFinite(entry.timestamp) && entry.timestamp >= 0 &&
    (entry.timestampKind === undefined || entry.timestampKind === 'verified-acceptance' || entry.timestampKind === 'live-observed' || entry.timestampKind === 'capture-estimate' || entry.timestampKind === 'unavailable') &&
    (entry.difficultySource === undefined || entry.difficultySource === 'aqua-registry') &&
    (entry.acceptanceTimestamp === undefined || typeof entry.acceptanceTimestamp === 'number' && Number.isFinite(entry.acceptanceTimestamp) && entry.acceptanceTimestamp > 0) &&
    (entry.syncedAt === undefined || typeof entry.syncedAt === 'number' && Number.isFinite(entry.syncedAt) && entry.syncedAt > 0) &&
    (entry.dialectIdentity === undefined || typeof entry.dialectIdentity === 'string' && entry.dialectIdentity.length <= 64);
}

async function readProgress(client: GitHubClient, target: SyncDestination, etag?: string, ref = target.branch) {
  const response = await client.conditionalFile(target.repository, progressPath(target), ref, etag);
  if (response.status === 'unchanged') return response;
  if (response.status === 'missing') return { status: 'missing', entries: [] as ProgressEntry[], etag: undefined, sha: undefined } as const;

  let decoded: { version?: unknown; entries?: unknown; timeZone?: unknown; achievementState?: unknown } | null;
  try {
    decoded = JSON.parse(response.text ?? 'null');
  } catch {
    decoded = null;
  }
  if (decoded?.version !== 1 || !Array.isArray(decoded.entries) || !decoded.entries.every(isProgressEntry)) {
    throw new GitHubError(460, 'The repository’s Aqua progress file is unreadable. Restore it from Git history or reconnect a working repository.');
  }
  const timeZone = typeof decoded.timeZone === 'string' ? decoded.timeZone : undefined;
  let achievementState: AchievementBackup | undefined;
  if (decoded.achievementState !== undefined) {
    const value = decoded.achievementState as Partial<AchievementBackup> | null;
    const records = value?.records;
    const validRecords = Array.isArray(records) && records.every(record => {
      const item = record as Partial<AchievementBackup['records'][number]>;
      return typeof item.id === 'string' && typeof item.account === 'string' && typeof item.scope === 'string' &&
        (item.category === 'solution-milestone' || item.category === 'coding-days-milestone') &&
        Number.isSafeInteger(item.threshold) && (item.earnedAt === null || Number.isFinite(item.earnedAt));
    });
    if (value?.version !== 1 || typeof value.dashboardUnlocked !== 'boolean' || !validRecords) {
      throw new GitHubError(460, 'The repository’s Aqua achievement backup is unreadable. Restore it from Git history or reconnect a working repository.');
    }
    achievementState = { version: 1, dashboardUnlocked: value.dashboardUnlocked, records: records as AchievementBackup['records'] };
  }
  return { status: 'found', entries: decoded.entries, etag: response.etag, sha: response.sha, timeZone, achievementState } as const;
}

export async function fetchProgress(client: GitHubClient, destination: SyncDestination, cached?: ProgressSnapshot, ref = destination.branch): Promise<ProgressSnapshot> {
  const result = await readProgress(client, destination, cached?.etag, ref);
  if (result.status === 'unchanged' && cached) return cached;
  if (result.status === 'found') return { entries: result.entries, etag: result.etag, timeZone: result.timeZone, achievementState: result.achievementState };
  if (result.status === 'missing' && !cached?.entries.length) return { entries: [] };
  // A missing file can also mean that an existing private repository is inaccessible.
  throw new Error('Shared progress is unavailable on GitHub.');
}

export async function publishProgress(client: GitHubClient, destination: SyncDestination, updates: ProgressEntry[], ref = destination.branch, onMerged?: (previous: ProgressEntry[], entries: ProgressEntry[], timeZone?: string) => void | Promise<void>): Promise<ProgressEntry[]> {
  for (let attempt = 0; ; attempt++) {
    const current = await readProgress(client, destination, undefined, ref);
    if (current.status === 'unchanged') throw new Error('GitHub did not return the shared progress file.');
    const entries = mergeProgress(current.entries, updates);
    const timeZone = current.status === 'found' ? current.timeZone || 'UTC' : Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
    const achievementState = buildAchievementBackup({
      previous: current.status === 'found' ? current.achievementState : undefined,
      previousEntries: current.entries,
      account: destination.login,
      scope: progressKey(destination),
      entries,
      now: Date.now(),
      timeZone,
    });
    const unchanged = entries.length === current.entries.length &&
      entries.every((entry, index) => JSON.stringify(entry) === JSON.stringify(current.entries[index])) &&
      (current.status === 'found' && current.achievementState
        ? JSON.stringify(achievementState) === JSON.stringify(current.achievementState)
        : !achievementState.dashboardUnlocked && achievementState.records.length === 0);
    if (unchanged) { await onMerged?.(current.entries, entries, timeZone); return entries; }
    try {
      const lines = [...entries].sort((a, b) => a.id.localeCompare(b.id)).map(entry => JSON.stringify(entry));
      await client.putOnce(
        destination.repository, progressPath(destination), ref,
        `{"version":1,"timeZone":${JSON.stringify(timeZone)},"achievementState":${JSON.stringify(achievementState)},"entries":[\n${lines.join(',\n')}\n]}\n`, 'chore(aqua): record synced practice progress', current.sha,
      );
      await onMerged?.(current.entries, entries, current.status === 'found' ? current.timeZone : undefined);
      return entries;
    } catch (error) {
      if (!(error instanceof GitHubError) || ![409, 422].includes(error.status) || attempt === 2) throw error;
      await new Promise(resolve => setTimeout(resolve, 150 * (attempt + 1)));
    }
  }
}
