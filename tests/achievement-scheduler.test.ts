import { describe, expect, it } from 'vitest';
import { AchievementScheduler, achievementId, earnedAchievementEvents, type StoredAchievement } from '../src/content/achievement-scheduler';

function store() { let value: StoredAchievement[] = []; return { read: () => value.map(item => ({ ...item })), write: (next: StoredAchievement[]) => { value = next.map(item => ({ ...item })); } }; }
const event = (category: 'solution-milestone' | 'streak-milestone', threshold: number, account = 'a') => ({ account, scope: 'repo/main', category, threshold, earnedAt: threshold, id: achievementId({ account, scope: 'repo/main', category, threshold, earnedAt: threshold }) });

describe('shared achievement presentation scheduler', () => {
  it('derives stable events from canonical before/after counters without recalculating them', () => {
    const events = earnedAchievementEvents({ account: 'a', scope: 'repo/main', previousSolved: 49, solved: 100, previousStreak: 6, streak: 14 }, [1, 10, 50, 100], [3, 7, 14]);
    expect(events.map(item => item.id)).toEqual(['a:repo/main:solution-milestone:50', 'a:repo/main:solution-milestone:100', 'a:repo/main:streak-milestone:7', 'a:repo/main:streak-milestone:14']);
  });
  it('deduplicates repeated callbacks and retries', () => { const s = store(); const q = new AchievementScheduler(s, 'tab-a'); const e = event('solution-milestone', 100); q.enqueue([e, e]); expect(s.read()).toHaveLength(1); });
  it('keeps every newly crossed threshold and presents them sequentially', () => { const s = store(); const q = new AchievementScheduler(s, 'tab-a'); q.enqueue([event('solution-milestone', 50), event('solution-milestone', 100)]); expect(s.read().map(item => item.threshold)).toEqual([50, 100]); expect(q.claim()?.threshold).toBe(50); });
  it('presents achievements in earned-date order', () => { const s = store(); const q = new AchievementScheduler(s, 'tab-a'); q.enqueue([event('streak-milestone', 7), event('solution-milestone', 50)]); expect(q.claim()?.category).toBe('streak-milestone'); });
  it('does not let a hidden tab consume an event', () => { const s = store(); const q = new AchievementScheduler(s, 'tab-a'); q.enqueue([event('solution-milestone', 50)]); expect(q.claim(Date.now(), false)).toBeUndefined(); expect(s.read()[0].state).toBe('queued'); });
  it('allows another tab to claim after a lease expires', () => { const s = store(); const a = new AchievementScheduler(s, 'a'); const b = new AchievementScheduler(s, 'b'); a.enqueue([event('solution-milestone', 50)]); expect(a.claim(100)?.claimedBy).toBe('a'); expect(b.claim(100)).toBeUndefined(); expect(b.claim(16_000)?.claimedBy).toBe('b'); });
  it('recovers a claim after tab closure/browser restoration', () => { const s = store(); const a = new AchievementScheduler(s, 'a'); const b = new AchievementScheduler(s, 'b'); a.enqueue([event('streak-milestone', 7)]); a.claim(0); b.recover(20_000); expect(b.claim(20_000)?.claimedBy).toBe('b'); });
  it('keeps accounts and scopes isolated', () => { const s = store(); const q = new AchievementScheduler(s, 'a'); q.enqueue([event('solution-milestone', 50, 'one'), event('solution-milestone', 50, 'two')]); expect(q.claim()?.account).toBe('one'); expect(q.claim(1)?.account).toBe('two'); });
  it('acknowledges only the claiming tab', () => { const s = store(); const a = new AchievementScheduler(s, 'a'); const b = new AchievementScheduler(s, 'b'); a.enqueue([event('solution-milestone', 50)]); const item = a.claim(0)!; b.acknowledge(item.id); expect(s.read()[0].state).toBe('claimed'); a.acknowledge(item.id); expect(s.read()[0].state).toBe('presented'); });
});
