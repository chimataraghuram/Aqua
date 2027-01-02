import type { ProgressEntry } from '../backend/progress';
import { achievementSnapshot } from './achievements';

export interface ProgressStats {
  solved: number;
  codingDays: number;
  currentStreak: number;
  longestStreak: number;
  difficulty: { easy: number; medium: number; hard: number; unknown: number };
  /** Counts of unique solved problems keyed by the user's local calendar date. */
  activity: Record<string, number>;
  activityTimeZone: string;
  hasDatedActivity: boolean;
}

const acceptedTime = (entry: ProgressEntry): number | undefined => {
  if (entry.timestampKind === 'capture-estimate' || entry.timestampKind === 'unavailable') return undefined;
  const value = entry.timestampKind === 'verified-acceptance'
    ? (entry.acceptanceTimestamp ?? entry.timestamp)
    : entry.timestamp;
  return Number.isFinite(value) && value > 0 ? value : undefined;
};

const localDate = (time: number, timeZone: string): string => {
  try {
    const parts = new Intl.DateTimeFormat('en-CA', {
      timeZone, year: 'numeric', month: '2-digit', day: '2-digit',
    }).formatToParts(time);
    const get = (type: string) => parts.find(part => part.type === type)?.value || '';
    return `${get('year')}-${get('month')}-${get('day')}`;
  } catch {
    return new Date(time).toISOString().slice(0, 10);
  }
};

/**
 * Produces the single progress projection consumed by dashboard and popup.
 * Records are deduplicated by platform/problem identity, while language and
 * solution files remain independent in the repository.
 */
export function progressStats(entries: readonly ProgressEntry[], now = Date.now(), timeZone?: string): ProgressStats {
  const zone = timeZone || Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
  const unique = new Map<string, ProgressEntry>();
  for (const entry of entries) {
    const key = `${entry.platform}:${entry.slug.toLowerCase()}`;
    const previous = unique.get(key);
    if (!previous || (acceptedTime(entry) ?? 0) > (acceptedTime(previous) ?? 0)) unique.set(key, entry);
  }
  const list = [...unique.values()];
  const firstActivity = new Map<string, ProgressEntry>();
  for (const entry of entries) {
    const timestamp = acceptedTime(entry);
    if (timestamp === undefined || timestamp > now) continue;
    const key = `${entry.platform}:${entry.slug.toLowerCase()}`;
    const previous = firstActivity.get(key);
    if (!previous || (acceptedTime(previous) ?? Infinity) > timestamp) {
      firstActivity.set(key, { ...entry, difficulty: entry.difficulty || previous?.difficulty });
    } else if (!previous.difficulty && entry.difficulty) {
      firstActivity.set(key, { ...previous, difficulty: entry.difficulty });
    }
  }
  const activity: Record<string, number> = {};
  let easy = 0;
  let medium = 0;
  let hard = 0;
  for (const entry of list) {
    const difficulty = String(entry.difficulty || '').toLowerCase();
    if (difficulty.includes('easy')) easy += 1;
    else if (difficulty.includes('medium')) medium += 1;
    else if (difficulty.includes('hard')) hard += 1;
  }
  for (const entry of firstActivity.values()) {
    const timestamp = acceptedTime(entry);
    if (timestamp !== undefined) {
      const day = localDate(timestamp, zone);
      if (/^\d{4}-\d{2}-\d{2}$/.test(day)) activity[day] = (activity[day] || 0) + 1;
    }
  }
  const snapshot = achievementSnapshot(entries, now, zone);
  return {
    solved: snapshot.solved,
    codingDays: snapshot.codingDays,
    currentStreak: snapshot.currentStreak,
    longestStreak: snapshot.longestStreak,
    difficulty: { easy, medium, hard, unknown: Math.max(0, list.length - easy - medium - hard) },
    activity,
    activityTimeZone: zone,
    hasDatedActivity: Object.keys(activity).length > 0,
  };
}
