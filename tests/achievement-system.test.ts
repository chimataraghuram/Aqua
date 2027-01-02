import { describe, expect, it } from 'vitest';
import {
  ACHIEVEMENTS,
  CODING_DAY_ACHIEVEMENT_THRESHOLDS,
  PROBLEM_ACHIEVEMENT_THRESHOLDS,
  achievementCrossingDate,
  achievementEarnedAt,
  achievementSnapshot,
  baselineAchievements,
  buildAchievementBackup,
  earnedAchievementEvents,
  mergeEarnedAchievements,
  nextMilestones,
} from '../src/shared/achievements';
import type { ProgressEntry } from '../src/backend/progress';

const day = (iso: string) => new Date(`${iso}T12:00:00.000Z`).getTime();
const entry = (id: number, date?: string, platform: ProgressEntry['platform'] = 'leetcode', slug = `problem-${id}`): ProgressEntry => ({
  id: `row-${id}-${platform}`, platform, slug, title: `Problem ${id}`, url: `https://example.test/${slug}`,
  language: id % 2 ? 'Python' : 'Java', path: `LeetCode/${slug}/solution`,
  timestamp: date ? day(date) : 0, timestampKind: date ? 'verified-acceptance' : 'unavailable',
});

describe('the finalized 20-achievement system', () => {
  it('contains exactly the approved problem and accumulated coding-day thresholds', () => {
    expect(ACHIEVEMENTS).toHaveLength(20);
    expect(PROBLEM_ACHIEVEMENT_THRESHOLDS).toEqual([5, 25, 50, 100, 250, 500, 1000, 2000, 5000, 10000]);
    expect(CODING_DAY_ACHIEVEMENT_THRESHOLDS).toEqual([5, 25, 50, 100, 180, 365, 1095, 1825, 2555, 3650]);
    expect(ACHIEVEMENTS.filter(item => item.tier === 'master')).toHaveLength(4);
    expect(ACHIEVEMENTS.find(item => item.threshold === 3650)?.title).toBe('10 Years of Coding!');
  });

  it('counts unique platform/problem identities once across languages and each accepted date once', () => {
    const entries = [
      entry(1, '2027-01-01', 'leetcode', 'same'),
      { ...entry(1, '2027-01-01', 'leetcode', 'same'), id: 'second-language', language: 'C++' },
      entry(2, '2027-01-01', 'leetcode', 'another'),
      entry(3, '2027-01-03', 'neetcode', 'same'),
    ];
    const snapshot = achievementSnapshot(entries, day('2027-01-05'), 'UTC');
    expect(snapshot.solved).toBe(3);
    expect(snapshot.codingDays).toBe(2);
    expect(snapshot.longestStreak).toBe(1);
    expect(snapshot.dashboardUnlocked).toBe(false);
  });

  it('unlocks the dashboard when either threshold reaches five and preserves the independent counters', () => {
    const fiveProblems = achievementSnapshot(Array.from({ length: 5 }, (_, i) => entry(i, undefined)), day('2027-01-05'), 'UTC');
    const fiveDays = achievementSnapshot(Array.from({ length: 5 }, (_, i) => entry(i, `2027-01-0${i + 1}`)), day('2027-01-05'), 'UTC');
    expect(fiveProblems).toMatchObject({ solved: 5, codingDays: 0, dashboardUnlocked: true });
    expect(fiveDays).toMatchObject({ solved: 5, codingDays: 5, dashboardUnlocked: true });
    expect(nextMilestones(achievementSnapshot([], day('2027-01-05'), 'UTC'))).toMatchObject({ solution: 5, codingDays: 5 });
  });

  it('uses actual threshold crossing timestamps and does not fabricate dates for undated history', () => {
    const dated = Array.from({ length: 5 }, (_, i) => entry(i, `2027-02-0${i + 1}`));
    expect(achievementEarnedAt(dated, 'solution-milestone', 5, day('2027-02-10'), 'UTC')).toBe(day('2027-02-05'));
    const undatedHistory = [entry(1), entry(2), entry(3), entry(4)];
    const withCrossingSolve = [...undatedHistory, entry(5, '2027-03-15')];
    expect(achievementEarnedAt(withCrossingSolve, 'solution-milestone', 5, day('2027-03-20'), 'UTC')).toBeNull();
    expect(achievementCrossingDate(undatedHistory, withCrossingSolve, 'solution-milestone', 5, day('2027-03-20'), 'UTC')).toBe(day('2027-03-15'));
  });

  it('awards accumulated days across breaks and never requires consecutive activity', () => {
    const entries = Array.from({ length: 5 }, (_, i) => entry(i, ['2027-01-01', '2027-01-04', '2027-02-18', '2027-05-02', '2027-12-30'][i]));
    const snapshot = achievementSnapshot(entries, day('2028-01-02'), 'UTC');
    expect(snapshot.codingDays).toBe(5);
    expect(snapshot.longestStreak).toBe(1);
    expect(achievementEarnedAt(entries, 'coding-days-milestone', 5, day('2028-01-02'), 'UTC')).toBe(day('2027-12-30'));
  });

  it('queues every newly crossed threshold exactly once in chronological order', () => {
    const events = earnedAchievementEvents({
      account: 'a', scope: 'repo/main', previousSolved: 4, solved: 26,
      previousStreak: 0, streak: 1, previousCodingDays: 4, codingDays: 25,
      earnedAtFor: (_category, threshold) => day(`2027-01-${String(Math.min(threshold, 28)).padStart(2, '0')}`),
    });
    expect(events.map(item => item.threshold)).toEqual([5, 25, 5, 25]);
    const first = mergeEarnedAchievements([], events, day('2027-02-01'));
    expect(first.filter(item => item.state === 'queued')).toHaveLength(4);
    expect(mergeEarnedAchievements(first, events)).toHaveLength(4);
  });

  it('keeps historical unavailable dates honest and makes repository unlock state monotonic', () => {
    const previousEntries = Array.from({ length: 5 }, (_, i) => entry(i));
    const baseline = baselineAchievements({ account: 'user', scope: 'repo/main', snapshot: achievementSnapshot(previousEntries), entries: previousEntries, now: day('2027-02-01'), timeZone: 'UTC' });
    expect(baseline.find(record => record.threshold === 5)?.earnedAt).toBeNull();
    const backup = buildAchievementBackup({ account: 'user', scope: 'repo/main', entries: previousEntries, now: day('2027-02-01'), timeZone: 'UTC' });
    expect(backup.dashboardUnlocked).toBe(true);
    expect(backup.records).toHaveLength(1);
    const afterRemoteHistoryRemoval = buildAchievementBackup({ previous: backup, previousEntries, account: 'user', scope: 'repo/main', entries: [], now: day('2027-03-01'), timeZone: 'UTC' });
    expect(afterRemoteHistoryRemoval.dashboardUnlocked).toBe(true);
    expect(afterRemoteHistoryRemoval.records).toEqual(backup.records);
  });

  it('uses account and repository scope in stable achievement IDs', () => {
    const event = earnedAchievementEvents({ account: 'one', scope: 'repo-a/main', previousSolved: 4, solved: 5, previousStreak: 0, streak: 0 })[0];
    const otherAccount = { ...event, account: 'two', id: `two:${event.scope}:${event.category}:${event.threshold}` };
    expect(otherAccount.id).not.toBe(event.id);
    expect(event.id).toBe('one:repo-a/main:solution-milestone:5');
  });
});
