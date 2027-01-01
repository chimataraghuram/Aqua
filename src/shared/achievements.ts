import { codingActivity } from './activity';
import { PROBLEM_MILESTONE_TIERS, STREAK_MILESTONE_TIERS, selectMilestones } from './readme-theme';
import type { ProgressEntry } from '../backend/progress';

export type AchievementCategory = 'solution-milestone' | 'streak-milestone';
export type PresentationState = 'queued' | 'claimed' | 'presented';

export interface AchievementEvent {
  id: string;
  account: string;
  scope: string;
  category: AchievementCategory;
  threshold: number;
  earnedAt: number;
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
  longestStreak: number;
  currentStreak: number;
  activePlatforms: number;
  hardSolved: number;
}

export const ACHIEVEMENT_CLAIM_MS = 15_000;
export const ACHIEVEMENT_SOLUTION_DURATION_MS = 2800;
export const ACHIEVEMENT_STREAK_DURATION_MS = 2800;
export const SYNCED_BEFORE_ACHIEVEMENT_MS = 900;

export const achievementId = (event: Omit<AchievementEvent, 'id'>) =>
  `${event.account}:${event.scope}:${event.category}:${event.threshold}`;

/** Derive events from canonical before/after counters. Never computes totals or streaks. */
export function earnedAchievementEvents(input: {
  account: string; scope: string; previousSolved: number; solved: number;
  previousStreak: number; streak: number; earnedAt?: number; festival?: string;
}, solutionThresholds: readonly number[] = PROBLEM_MILESTONE_TIERS, streakThresholds: readonly number[] = STREAK_MILESTONE_TIERS): AchievementEvent[] {
  const earnedAt = input.earnedAt ?? Date.now();
  const events: AchievementEvent[] = [];
  for (const threshold of solutionThresholds) if (input.previousSolved < threshold && input.solved >= threshold) {
    const base = { account: input.account, scope: input.scope, category: 'solution-milestone' as const, threshold, earnedAt, festival: input.festival };
    events.push({ ...base, id: achievementId(base) });
  }
  for (const threshold of streakThresholds) if (input.previousStreak < threshold && input.streak >= threshold) {
    const base = { account: input.account, scope: input.scope, category: 'streak-milestone' as const, threshold, earnedAt, festival: input.festival };
    events.push({ ...base, id: achievementId(base) });
  }
  return events;
}

/** Reuse the existing activity and progress conventions without maintaining another counter. */
export function achievementSnapshot(entries: readonly ProgressEntry[], now = Date.now(), timeZone?: string): AchievementSnapshot {
  const unique = new Map<string, ProgressEntry>();
  for (const entry of entries) {
    const key = `${entry.platform}:${entry.slug.toLowerCase()}`;
    const previous = unique.get(key);
    if (!previous) {
      unique.set(key, entry);
      continue;
    }
    const timeOf = (item: ProgressEntry) => item.timestampKind === 'verified-acceptance'
      ? (item.acceptanceTimestamp ?? item.timestamp)
      : item.timestamp;
    const previousTime = Number.isFinite(timeOf(previous)) && timeOf(previous) > 0 ? timeOf(previous) : Infinity;
    const incomingTime = Number.isFinite(timeOf(entry)) && timeOf(entry) > 0 ? timeOf(entry) : Infinity;
    const first = incomingTime < previousTime ? entry : previous;
    const other = first === entry ? previous : entry;
    // Keep the first accepted date for streaks while retaining descriptive
    // metadata discovered later (for example difficulty).
    unique.set(key, { ...first, difficulty: first.difficulty || other.difficulty, tags: first.tags?.length ? first.tags : other.tags });
  }
  const list = [...unique.values()];
  const activity = codingActivity(list, now, timeZone || Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC');
  const platforms = new Set(list.map(entry => entry.platform));
  const hardSolved = list.filter(entry => (entry.difficulty || '').toLowerCase().includes('hard')).length;
  return {
    solved: list.length,
    longestStreak: Math.max(0, activity.longest),
    currentStreak: Math.max(0, activity.current),
    activePlatforms: platforms.size,
    hardSolved,
  };
}

export function baselineAchievements(input: {
  account: string; scope: string; snapshot: AchievementSnapshot; now?: number;
}): StoredAchievement[] {
  const now = input.now ?? Date.now();
  const completedAt = now;
  const records: StoredAchievement[] = [];
  for (const threshold of PROBLEM_MILESTONE_TIERS) if (input.snapshot.solved >= threshold) {
    const base = { account: input.account, scope: input.scope, category: 'solution-milestone' as const, threshold, earnedAt: now };
    records.push({ ...base, id: achievementId(base), state: 'presented', completedAt, baseline: true });
  }
  for (const threshold of STREAK_MILESTONE_TIERS) if (input.snapshot.longestStreak >= threshold) {
    const base = { account: input.account, scope: input.scope, category: 'streak-milestone' as const, threshold, earnedAt: now };
    records.push({ ...base, id: achievementId(base), state: 'presented', completedAt, baseline: true });
  }
  return records;
}

/** Persist every earned threshold, queue only the highest new threshold per category for presentation. */
export function mergeEarnedAchievements(existing: readonly StoredAchievement[], events: readonly AchievementEvent[], now = Date.now()): StoredAchievement[] {
  const known = new Set(existing.map(item => item.id));
  const next = existing.map(item => ({ ...item }));
  const fresh = events.filter(event => event.id && !known.has(event.id));
  const highest = new Map<string, AchievementEvent>();
  for (const event of fresh) {
    const key = `${event.account}\u0000${event.scope}\u0000${event.category}`;
    const current = highest.get(key);
    if (!current || event.threshold > current.threshold) highest.set(key, event);
  }
  for (const event of fresh) {
    known.add(event.id);
    const key = `${event.account}\u0000${event.scope}\u0000${event.category}`;
    const displayed = highest.get(key)?.id === event.id;
    next.push({ ...event, state: displayed ? 'queued' : 'presented', completedAt: displayed ? undefined : now });
  }
  return next.sort((a, b) => a.earnedAt - b.earnedAt || a.id.localeCompare(b.id));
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
  const candidate = recovered
    .filter(item => item.state === 'queued')
    .sort((a, b) => (a.category === 'solution-milestone' ? 0 : 1) - (b.category === 'solution-milestone' ? 0 : 1) || a.earnedAt - b.earnedAt || b.threshold - a.threshold)[0];
  if (!candidate) return { records: recovered, pending: recovered.some(item => item.state === 'claimed') };
  const claimed: StoredAchievement = { ...candidate, state: 'claimed', claimedBy: owner, claimUntil: now + ACHIEVEMENT_CLAIM_MS };
  return {
    event: claimed,
    records: recovered.map(item => item.id === claimed.id ? claimed : item),
    pending: true,
  };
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
  const { allEarned } = selectMilestones({
    total: event.category === 'solution-milestone' ? event.threshold : 0,
    longestStreak: event.category === 'streak-milestone' ? event.threshold : 0,
    activePlatforms: 0,
    hardSolved: 0,
  });
  const id = event.category === 'solution-milestone' ? `problems-${event.threshold}` : `streak-${event.threshold}`;
  const milestone = allEarned.find(item => item.id === id);
  const value = event.threshold.toLocaleString('en-US');
  const title = milestone?.title || (event.category === 'solution-milestone' ? `${value} Problems` : `${value}-Day Streak`);
  const description = milestone?.description || (event.category === 'solution-milestone' ? `Solved ${value} unique problems` : `Coded for ${value} consecutive days`);
  const message = event.category === 'solution-milestone' ? `${value} problems solved!` : `${value}-day streak!`;
  return { title, message, short: milestone?.badgeValue || value };
}

export function nextMilestones(snapshot: AchievementSnapshot): { solution: number; streak: number } {
  return {
    solution: PROBLEM_MILESTONE_TIERS.find(tier => snapshot.solved < tier) ?? PROBLEM_MILESTONE_TIERS[PROBLEM_MILESTONE_TIERS.length - 1],
    streak: STREAK_MILESTONE_TIERS.find(tier => snapshot.longestStreak < tier) ?? STREAK_MILESTONE_TIERS[STREAK_MILESTONE_TIERS.length - 1],
  };
}
