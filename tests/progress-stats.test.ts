import { describe, expect, it } from 'vitest';
import { progressStats } from '../src/shared/progress-stats';
import type { ProgressEntry } from '../src/backend/progress';

const entry = (slug: string, timestamp: number, extra: Partial<ProgressEntry> = {}): ProgressEntry => ({
  id: slug, platform: 'leetcode', slug, title: slug, url: `https://leetcode.com/problems/${slug}`,
  language: 'python', path: `LeetCode/${slug}/solution.py`, timestamp, timestampKind: 'verified-acceptance',
  acceptanceTimestamp: timestamp, ...extra,
});

describe('dashboard progress projection', () => {
  it('deduplicates languages and preserves difficulty and dated activity', () => {
    const stats = progressStats([
      entry('two-sum', Date.UTC(2026, 1, 1), { difficulty: 'Easy' }),
      entry('two-sum', Date.UTC(2026, 1, 1) + 1000, { language: 'javascript', difficulty: 'Easy' }),
      entry('tree', Date.UTC(2026, 1, 2), { difficulty: 'Hard' }),
      entry('unknown', Date.UTC(2026, 1, 3)),
    ], Date.UTC(2026, 1, 4), 'UTC');
    expect(stats.solved).toBe(3);
    expect(stats.difficulty).toEqual({ easy: 1, medium: 0, hard: 1, unknown: 1 });
    expect(stats.activity).toEqual({ '2026-02-01': 1, '2026-02-02': 1, '2026-02-03': 1 });
  });

  it('does not fabricate activity for estimates or unavailable timestamps', () => {
    const stats = progressStats([
      entry('estimated', Date.UTC(2026, 0, 1), { timestampKind: 'capture-estimate' }),
      entry('missing', Date.UTC(2026, 0, 2), { timestampKind: 'unavailable' }),
      entry('live', Date.UTC(2026, 0, 3), { timestampKind: 'live-observed' }),
    ], Date.UTC(2026, 0, 4), 'UTC');
    expect(stats.solved).toBe(3);
    expect(stats.activity).toEqual({ '2026-01-03': 1 });
    expect(stats.hasDatedActivity).toBe(true);
  });

  it('keeps the original accepted date when a duplicate language was solved again later', () => {
    const stats = progressStats([
      entry('two-sum', Date.UTC(2026, 1, 1), { difficulty: 'Easy' }),
      entry('two-sum', Date.UTC(2026, 1, 20), { language: 'javascript' }),
    ], Date.UTC(2026, 1, 28), 'UTC');
    expect(stats.solved).toBe(1);
    expect(stats.activity).toEqual({ '2026-02-01': 1 });
  });
});
