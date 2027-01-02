import { codingActivity } from './activity';
import type { ProgressEntry } from '../backend/progress';

export type AchievementCategory = 'solution-milestone' | 'coding-days-milestone' | 'streak-milestone';
export type AchievementTier = 'beginner' | 'advanced' | 'master';
export type PresentationState = 'queued' | 'claimed' | 'presented';

export interface AchievementDefinition {
  readonly id: string;
  readonly category: Exclude<AchievementCategory, 'streak-milestone'>;
  readonly threshold: number;
  readonly title: string;
  readonly description: string;
  readonly tier: AchievementTier;
  readonly image: string;
  readonly dateMask: 'beginner' | 'framed';
}

const problemAchievement = (threshold: number, tier: AchievementTier): AchievementDefinition => ({
  id: `problems-${threshold}`,
  category: 'solution-milestone',
  threshold,
  title: `${threshold.toLocaleString('en-US')} Problems Solved!`,
  description: `Successfully solved ${threshold.toLocaleString('en-US')} unique coding problems.`,
  tier,
  image: `${tier}-problems-${threshold}`,
  dateMask: tier === 'beginner' ? 'beginner' : 'framed',
});

const codingDayAchievement = (threshold: number, label: string, image: string, tier: AchievementTier, dateMask: AchievementDefinition['dateMask']): AchievementDefinition => ({
  id: `coding-days-${threshold}`,
  category: 'coding-days-milestone',
  threshold,
  title: /year/i.test(label) ? `${label} of Coding!` : `${label} Coding Days!`,
  description: `Completed ${threshold.toLocaleString('en-US')} active coding days.`,
  tier,
  image,
  dateMask,
});

/** The finalized, complete badge catalogue. Year milestones use 365 accumulated active days per year. */
export const ACHIEVEMENTS: readonly AchievementDefinition[] = Object.freeze([
  problemAchievement(5, 'beginner'),
  problemAchievement(25, 'beginner'),
  problemAchievement(50, 'beginner'),
  problemAchievement(100, 'beginner'),
  codingDayAchievement(5, '5', 'beginner-streak-5-days', 'beginner', 'beginner'),
  codingDayAchievement(25, '25', 'beginner-streak-25-days', 'beginner', 'beginner'),
  codingDayAchievement(50, '50', 'beginner-streak-50-days', 'beginner', 'beginner'),
  codingDayAchievement(100, '100', 'beginner-streak-100-days', 'beginner', 'beginner'),
  problemAchievement(250, 'advanced'),
  problemAchievement(500, 'advanced'),
  problemAchievement(1000, 'advanced'),
  problemAchievement(2000, 'advanced'),
  codingDayAchievement(180, '180 Days', 'advanced-streak-180-days', 'advanced', 'framed'),
  codingDayAchievement(365, '1 Year', 'advanced-streak-1-year', 'advanced', 'framed'),
  codingDayAchievement(1095, '3 Years', 'advanced-streak-3-year', 'advanced', 'framed'),
  codingDayAchievement(1825, '5 Years', 'advanced-streak-5-year', 'advanced', 'framed'),
  problemAchievement(5000, 'master'),
  problemAchievement(10000, 'master'),
  codingDayAchievement(2555, '7 Years', 'master-streak-7-years', 'master', 'framed'),
  codingDayAchievement(3650, '10 Years', 'master-streak-10-years', 'master', 'framed'),
]);

export const PROBLEM_ACHIEVEMENT_THRESHOLDS = ACHIEVEMENTS.filter(item => item.category === 'solution-milestone').map(item => item.threshold);
export const CODING_DAY_ACHIEVEMENT_THRESHOLDS = ACHIEVEMENTS.filter(item => item.category === 'coding-days-milestone').map(item => item.threshold);
export const ACHIEVEMENT_YEAR_DAYS = 365;
export const DASHBOARD_UNLOCK_PROBLEMS = 5;
export const DASHBOARD_UNLOCK_CODING_DAYS = 5;

export function achievementDefinition(category: AchievementCategory, threshold: number): AchievementDefinition | undefined {
  return ACHIEVEMENTS.find(item => item.category === category && item.threshold === threshold);
}

export interface AchievementEvent {
  id: string;
  account: string;
  scope: string;
  category: AchievementCategory;
  threshold: number;
  /** Null means the threshold is known to be reached, but no reliable historical date exists. */
  earnedAt: number | null;
  festival?: string;
}

export interface StoredAchievement extends AchievementEvent {
  state: PresentationState;
  claimedBy?: string;
  claimUntil?: number;
  completedAt?: number;
  baseline?: boolean;
}

export interface AchievementSnapshot {
  solved: number;
  codingDays: number;
  longestStreak: number;
  currentStreak: number;
  activePlatforms: number;
  hardSolved: number;
  dashboardUnlocked: boolean;
}

export interface AchievementBackup {
  version: 1;
  dashboardUnlocked: boolean;
  records: Array<Pick<AchievementEvent, 'id' | 'account' | 'scope' | 'category' | 'threshold' | 'earnedAt'>>;
}

export const ACHIEVEMENT_CLAIM_MS = 15_000;
export const ACHIEVEMENT_SOLUTION_DURATION_MS = 2800;
export const ACHIEVEMENT_STREAK_DURATION_MS = 2800;
export const SYNCED_BEFORE_ACHIEVEMENT_MS = 900;

export const achievementId = (event: Omit<AchievementEvent, 'id'> | Pick<AchievementEvent, 'account' | 'scope' | 'category' | 'threshold'>) =>
  `${event.account}:${event.scope}:${event.category}:${event.threshold}`;

function validAcceptedTime(entry: ProgressEntry, now: number): number | undefined {
  if (entry.timestampKind === 'capture-estimate' || entry.timestampKind === 'unavailable') return undefined;
  const value = entry.timestampKind === 'verified-acceptance'
    ? entry.acceptanceTimestamp ?? entry.timestamp
    : entry.timestamp;
  return Number.isFinite(value) && value > 0 && value <= now ? value : undefined;
}

function localDate(timestamp: number, timeZone: string): string {
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(timestamp);
  const get = (type: string) => parts.find(part => part.type === type)?.value || '';
  return `${get('year')}-${get('month')}-${get('day')}`;
}

function canonicalEntries(entries: readonly ProgressEntry[], now: number): ProgressEntry[] {
  const unique = new Map<string, ProgressEntry>();
  for (const entry of entries) {
    const key = `${entry.platform}:${entry.slug.toLowerCase()}`;
    const previous = unique.get(key);
    if (!previous || (validAcceptedTime(entry, now) ?? Infinity) < (validAcceptedTime(previous, now) ?? Infinity)) unique.set(key, entry);
  }
  return [...unique.values()];
}

/** Find the actual source record that crossed a threshold. Unknown dates stay unknown. */
export function achievementEarnedAt(entries: readonly ProgressEntry[], category: AchievementCategory, threshold: number, now = Date.now(), timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'): number | null {
  if (category === 'streak-milestone') return null; // legacy consecutive-streak records are not part of the new badge set.
  let zone = timeZone;
  try { new Intl.DateTimeFormat('en', { timeZone: zone }); } catch { zone = 'UTC'; }
  const dated = canonicalEntries(entries, now)
    .flatMap(entry => {
      const timestamp = validAcceptedTime(entry, now);
      return timestamp === undefined ? [] : [{ timestamp, day: localDate(timestamp, zone) }];
    })
    .sort((a, b) => a.timestamp - b.timestamp);
  if (category === 'solution-milestone') {
    if (canonicalEntries(entries, now).some(entry => validAcceptedTime(entry, now) === undefined)) return null;
    return dated[threshold - 1]?.timestamp ?? null;
  }
  const days = new Map<string, number>();
  for (const item of dated) days.set(item.day, Math.min(days.get(item.day) ?? Infinity, item.timestamp));
  return [...days.entries()].sort(([a], [b]) => a.localeCompare(b))[threshold - 1]?.[1] ?? null;
}

/** Resolve a new badge date from the newly added records, even if older solves were undated. */
export function achievementCrossingDate(previousEntries: readonly ProgressEntry[], entries: readonly ProgressEntry[], category: AchievementCategory, threshold: number, now = Date.now(), timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'): number | null {
  let zone = timeZone;
  try { new Intl.DateTimeFormat('en', { timeZone: zone }); } catch { zone = 'UTC'; }
  const before = achievementSnapshot(previousEntries, now, zone);
  const after = achievementSnapshot(entries, now, zone);
  const beforeCount = category === 'solution-milestone' ? before.solved : before.codingDays;
  const afterCount = category === 'solution-milestone' ? after.solved : after.codingDays;
  if (beforeCount >= threshold || afterCount < threshold) return achievementEarnedAt(entries, category, threshold, now, zone);
  const previousKeys = new Set(canonicalEntries(previousEntries, now).map(entry => `${entry.platform}:${entry.slug.toLowerCase()}`));
  const added = canonicalEntries(entries, now).filter(entry => !previousKeys.has(`${entry.platform}:${entry.slug.toLowerCase()}`));
  if (category === 'solution-milestone') {
    const crossing = added.sort((a, b) => (validAcceptedTime(a, now) ?? Infinity) - (validAcceptedTime(b, now) ?? Infinity))[threshold - beforeCount - 1];
    return crossing ? validAcceptedTime(crossing, now) ?? null : null;
  }
  const priorDays = new Set(canonicalEntries(previousEntries, now).flatMap(entry => {
    const timestamp = validAcceptedTime(entry, now);
    return timestamp === undefined ? [] : [localDate(timestamp, zone)];
  }));
  const newDays = new Map<string, number>();
  for (const entry of added) {
    const timestamp = validAcceptedTime(entry, now);
    if (timestamp === undefined) continue;
    const day = localDate(timestamp, zone);
    if (!priorDays.has(day)) newDays.set(day, Math.min(newDays.get(day) ?? Infinity, timestamp));
  }
  return [...newDays.entries()].sort(([a], [b]) => a.localeCompare(b))[threshold - beforeCount - 1]?.[1] ?? null;
}

/** Derive unique work and accumulated active days from accepted progress. */
export function achievementSnapshot(entries: readonly ProgressEntry[], now = Date.now(), timeZone?: string): AchievementSnapshot {
  const list = canonicalEntries(entries, now);
  const zone = timeZone || Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
  const activity = codingActivity(list, now, zone);
  const codingDays = new Set(list.flatMap(entry => {
    const timestamp = validAcceptedTime(entry, now);
    return timestamp === undefined ? [] : [localDate(timestamp, zone)];
  })).size;
  const platforms = new Set(list.map(entry => entry.platform));
  const hardSolved = list.filter(entry => (entry.difficulty || '').toLowerCase().includes('hard')).length;
  return {
    solved: list.length,
    codingDays,
    longestStreak: Math.max(0, activity.longest),
    currentStreak: Math.max(0, activity.current),
    activePlatforms: platforms.size,
    hardSolved,
    dashboardUnlocked: list.length >= DASHBOARD_UNLOCK_PROBLEMS || codingDays >= DASHBOARD_UNLOCK_CODING_DAYS,
  };
}

/** Derive threshold crossings. The optional third threshold list keeps the legacy pill tests/API compatible. */
export function earnedAchievementEvents(input: {
  account: string; scope: string; previousSolved: number; solved: number;
  previousStreak: number; streak: number; previousCodingDays?: number; codingDays?: number;
  earnedAt?: number | null; earnedAtFor?: (category: AchievementCategory, threshold: number) => number | null; festival?: string;
}, solutionThresholds: readonly number[] = PROBLEM_ACHIEVEMENT_THRESHOLDS, legacyStreakThresholds?: readonly number[]): AchievementEvent[] {
  const events: AchievementEvent[] = [];
  const add = (category: AchievementCategory, threshold: number) => {
    const base = { account: input.account, scope: input.scope, category, threshold };
    const exactDate = input.earnedAtFor?.(category, threshold);
    events.push({ ...base, id: achievementId(base), earnedAt: exactDate !== undefined ? exactDate : input.earnedAt ?? Date.now(), festival: input.festival });
  };
  for (const threshold of solutionThresholds) if (input.previousSolved < threshold && input.solved >= threshold) add('solution-milestone', threshold);
  if (legacyStreakThresholds) {
    for (const threshold of legacyStreakThresholds) if (input.previousStreak < threshold && input.streak >= threshold) add('streak-milestone', threshold);
  } else {
    for (const threshold of CODING_DAY_ACHIEVEMENT_THRESHOLDS) if ((input.previousCodingDays ?? 0) < threshold && (input.codingDays ?? 0) >= threshold) add('coding-days-milestone', threshold);
  }
  return events;
}

export function baselineAchievements(input: {
  account: string; scope: string; snapshot: AchievementSnapshot; now?: number; entries?: readonly ProgressEntry[]; timeZone?: string;
}): StoredAchievement[] {
  const now = input.now ?? Date.now();
  const records: StoredAchievement[] = [];
  for (const item of ACHIEVEMENTS) {
    const reached = item.category === 'solution-milestone' ? input.snapshot.solved >= item.threshold : input.snapshot.codingDays >= item.threshold;
    if (!reached) continue;
    const base = { account: input.account, scope: input.scope, category: item.category, threshold: item.threshold };
    records.push({ ...base, id: achievementId(base), earnedAt: input.entries ? achievementEarnedAt(input.entries, item.category, item.threshold, now, input.timeZone) : null, state: 'presented', completedAt: now, baseline: true });
  }
  return records;
}

/** Create the portable, branch-scoped state stored beside shared progress in .aqua. */
export function buildAchievementBackup(input: {
  previous?: AchievementBackup;
  previousEntries?: readonly ProgressEntry[];
  account: string;
  scope: string;
  entries: readonly ProgressEntry[];
  now?: number;
  timeZone?: string;
}): AchievementBackup {
  const now = input.now ?? Date.now();
  const snapshot = achievementSnapshot(input.entries, now, input.timeZone);
  const known = new Map((input.previous?.records ?? []).map(record => [record.id, record]));
  const records = [...known.values()];
  for (const definition of ACHIEVEMENTS) {
    const reached = definition.category === 'solution-milestone'
      ? snapshot.solved >= definition.threshold
      : snapshot.codingDays >= definition.threshold;
    if (!reached) continue;
    const base = { account: input.account, scope: input.scope, category: definition.category, threshold: definition.threshold };
    const id = achievementId(base);
    const date = input.previousEntries
      ? achievementCrossingDate(input.previousEntries, input.entries, definition.category, definition.threshold, now, input.timeZone)
      : achievementEarnedAt(input.entries, definition.category, definition.threshold, now, input.timeZone);
    const prior = known.get(id);
    const record = { ...base, id, earnedAt: prior?.earnedAt ?? date };
    const index = records.findIndex(item => item.id === id);
    if (index < 0) records.push(record);
    else if (records[index].earnedAt === null && record.earnedAt !== null) records[index] = record;
  }
  return {
    version: 1,
    dashboardUnlocked: Boolean(input.previous?.dashboardUnlocked || snapshot.dashboardUnlocked),
    records: records.filter(record => achievementDefinition(record.category, record.threshold))
      .sort((a, b) => (a.earnedAt ?? Infinity) - (b.earnedAt ?? Infinity) || a.id.localeCompare(b.id)),
  };
}

/** Persist every newly crossed achievement. Queue order is chronological and presentation remains one at a time. */
export function mergeEarnedAchievements(existing: readonly StoredAchievement[], events: readonly AchievementEvent[], now = Date.now()): StoredAchievement[] {
  const known = new Map(existing.map(item => [item.id, item]));
  const next = existing.map(item => ({ ...item }));
  for (const event of events) {
    const prior = known.get(event.id);
    if (!prior) {
      next.push({ ...event, state: 'queued' });
      continue;
    }
    // A reliable historical timestamp can repair an older unavailable date.
    if (prior.earnedAt === null && event.earnedAt !== null) {
      const index = next.findIndex(item => item.id === prior.id);
      if (index >= 0) next[index] = { ...next[index], earnedAt: event.earnedAt };
    }
  }
  return next.sort((a, b) => (a.earnedAt ?? Infinity) - (b.earnedAt ?? Infinity) || a.id.localeCompare(b.id));
}

export function recoverAchievements(records: readonly StoredAchievement[], now = Date.now()): StoredAchievement[] {
  return records.map(item => item.state === 'claimed' && (item.claimUntil ?? 0) <= now
    ? { ...item, state: 'queued' as const, claimedBy: undefined, claimUntil: undefined }
    : item);
}

export function claimAchievement(records: readonly StoredAchievement[], owner: string, now = Date.now(), visible = true): {
  event?: StoredAchievement; records: StoredAchievement[]; pending: boolean;
} {
  const recovered = recoverAchievements(records, now);
  if (!visible) return { records: recovered, pending: recovered.some(item => item.state === 'queued' || item.state === 'claimed') };
  const candidate = recovered.filter(item => item.state === 'queued')
    .sort((a, b) => (a.earnedAt ?? Infinity) - (b.earnedAt ?? Infinity) || a.id.localeCompare(b.id))[0];
  if (!candidate) return { records: recovered, pending: recovered.some(item => item.state === 'claimed') };
  const claimed: StoredAchievement = { ...candidate, state: 'claimed', claimedBy: owner, claimUntil: now + ACHIEVEMENT_CLAIM_MS };
  return { event: claimed, records: recovered.map(item => item.id === claimed.id ? claimed : item), pending: true };
}

export function acknowledgeAchievement(records: readonly StoredAchievement[], id: string, owner: string, now = Date.now()): StoredAchievement[] {
  return records.map(item => item.id === id && item.claimedBy === owner && item.state === 'claimed'
    ? { ...item, state: 'presented' as const, claimedBy: undefined, claimUntil: undefined, completedAt: now }
    : item);
}

export function releaseAchievement(records: readonly StoredAchievement[], id: string, owner: string): StoredAchievement[] {
  return records.map(item => item.id === id && item.claimedBy === owner && item.state === 'claimed'
    ? { ...item, state: 'queued' as const, claimedBy: undefined, claimUntil: undefined }
    : item);
}

export function achievementCopy(event: Pick<AchievementEvent, 'category' | 'threshold'>): { title: string; message: string; short: string } {
  const definition = achievementDefinition(event.category, event.threshold);
  if (definition) {
    const label = event.category === 'solution-milestone'
      ? `${event.threshold.toLocaleString('en-US')} problem${event.threshold === 1 ? '' : 's'} solved!`
      : `${event.threshold.toLocaleString('en-US')} active coding days!`;
    return { title: definition.title, message: label, short: event.threshold.toLocaleString('en-US') };
  }
  const value = event.threshold.toLocaleString('en-US');
  return { title: `${value}-Day Streak`, message: `${value}-day streak!`, short: value };
}

export function nextMilestones(snapshot: AchievementSnapshot): { solution: number; codingDays: number; streak: number } {
  return {
    solution: PROBLEM_ACHIEVEMENT_THRESHOLDS.find(tier => snapshot.solved < tier) ?? PROBLEM_ACHIEVEMENT_THRESHOLDS[PROBLEM_ACHIEVEMENT_THRESHOLDS.length - 1],
    codingDays: CODING_DAY_ACHIEVEMENT_THRESHOLDS.find(tier => snapshot.codingDays < tier) ?? CODING_DAY_ACHIEVEMENT_THRESHOLDS[CODING_DAY_ACHIEVEMENT_THRESHOLDS.length - 1],
    streak: CODING_DAY_ACHIEVEMENT_THRESHOLDS.find(tier => snapshot.codingDays < tier) ?? CODING_DAY_ACHIEVEMENT_THRESHOLDS[CODING_DAY_ACHIEVEMENT_THRESHOLDS.length - 1],
  };
}
