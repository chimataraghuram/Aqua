import { matchesSyncDestination, type Platform, type SyncDestination, type SyncRecord } from '../shared/types';
import { GitHubClient, GitHubError } from './github/client';

export interface ProgressEntry {
  id: string;
  platform: Platform;
  slug: string;
  title: string;
  url: string;
  language: string;
  problemNumber?: string;
  difficulty?: string;
  tags?: string[];
  path: string;
  timestamp: number;
}

export interface ProgressSnapshot {
  entries: ProgressEntry[];
  etag?: string;
  catalog?: ProgressEntry[];
}

export function progressKey(destination: SyncDestination) {
  return JSON.stringify([destination.login.toLowerCase(), destination.repository.toLowerCase(), destination.branch]);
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
    if (record.status !== 'success' || !path || record.writeBranch || !submission.code) return [];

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
      tags: submission.tags,
      path,
      timestamp: submission.timestamp || record.timestamp,
    }];
  });
}

export function mergeProgress(...lists: ProgressEntry[][]): ProgressEntry[] {
  const entries = new Map<string, ProgressEntry>();
  for (const list of lists) {
    for (const entry of list) {
      if (!entries.has(entry.id)) entries.set(entry.id, entry);
    }
  }
  return [...entries.values()].sort((a, b) => b.timestamp - a.timestamp || a.id.localeCompare(b.id));
}

export function progressRecords(entries: ProgressEntry[], destination: SyncDestination): SyncRecord[] {
  return entries.map(({ id, path, timestamp, problemNumber, ...submission }) => ({
    id, path, timestamp,
    submission: { ...submission, id: problemNumber, timestamp, code: '' },
    status: 'success',
    commitUrl: solutionUrl(destination, path),
  }));
}

function isProgressEntry(value: unknown): value is ProgressEntry {
  const entry = value as Partial<ProgressEntry> | null;
  return !!entry && ['leetcode', 'geeksforgeeks', 'codechef', 'hackerrank'].includes(entry.platform ?? '') &&
    typeof entry.id === 'string' && typeof entry.slug === 'string' && typeof entry.title === 'string' &&
    typeof entry.url === 'string' && entry.url.startsWith('https://') && typeof entry.language === 'string' &&
    (entry.problemNumber === undefined || typeof entry.problemNumber === 'string') &&
    (entry.difficulty === undefined || typeof entry.difficulty === 'string') &&
    (entry.tags === undefined || (Array.isArray(entry.tags) && entry.tags.every(tag => typeof tag === 'string'))) &&
    typeof entry.path === 'string' &&
    typeof entry.timestamp === 'number' && Number.isFinite(entry.timestamp) && entry.timestamp > 0;
}

async function readProgress(client: GitHubClient, target: SyncDestination, etag?: string, ref = target.branch) {
  const response = await client.conditionalFile(target.repository, progressPath(target), ref, etag);
  if (response.status === 'unchanged') return response;
  if (response.status === 'missing') return { status: 'missing', entries: [] as ProgressEntry[], etag: undefined, sha: undefined } as const;

  const decoded: { version?: unknown; entries?: unknown } = JSON.parse(response.text ?? 'null');
  if (decoded?.version !== 1 || !Array.isArray(decoded.entries) || !decoded.entries.every(isProgressEntry)) {
    throw new Error('Aqua could not read the shared GitHub progress file.');
  }
  return { status: 'found', entries: decoded.entries, etag: response.etag, sha: response.sha } as const;
}

export async function fetchProgress(client: GitHubClient, destination: SyncDestination, cached?: ProgressSnapshot, ref = destination.branch): Promise<ProgressSnapshot> {
  const result = await readProgress(client, destination, cached?.etag, ref);
  if (result.status === 'unchanged' && cached) return cached;
  if (result.status === 'found') return { entries: result.entries, etag: result.etag };
  if (result.status === 'missing' && !cached?.entries.length) return { entries: [] };
  // A missing file can also mean that an existing private repository is inaccessible.
  throw new Error('Shared progress is unavailable on GitHub.');
}

export async function publishProgress(client: GitHubClient, destination: SyncDestination, updates: ProgressEntry[], ref = destination.branch): Promise<ProgressEntry[]> {
  for (let attempt = 0; ; attempt++) {
    const current = await readProgress(client, destination, undefined, ref);
    if (current.status === 'unchanged') throw new Error('GitHub did not return the shared progress file.');
    const entries = mergeProgress(current.entries, updates);
    if (entries.length === current.entries.length) return entries;
    try {
      const lines = [...entries].sort((a, b) => a.id.localeCompare(b.id)).map(entry => JSON.stringify(entry));
      await client.putOnce(
        destination.repository, progressPath(destination), ref,
        `{"version":1,"entries":[\n${lines.join(',\n')}\n]}\n`, 'chore(aqua): record synced practice progress', current.sha,
      );
      return entries;
    } catch (error) {
      if (!(error instanceof GitHubError) || ![409, 422].includes(error.status) || attempt === 2) throw error;
      await new Promise(resolve => setTimeout(resolve, 150 * (attempt + 1)));
    }
  }
}
