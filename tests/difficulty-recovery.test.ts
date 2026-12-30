import { describe, expect, it } from 'vitest';
import { progressWithCatalog } from '../src/backend/catalog';
import { recoverDifficulty, type ProgressEntry } from '../src/backend/progress';
import { progressStats } from '../src/shared/progress-stats';

const entry = (overrides: Partial<ProgressEntry> = {}): ProgressEntry => ({
  id: 'legacy-1',
  platform: 'leetcode',
  slug: 'two-sum',
  title: 'Two Sum',
  url: 'https://leetcode.com/problems/two-sum/',
  language: 'Python3',
  path: 'LeetCode/two-sum.py',
  timestamp: Date.UTC(2026, 11, 1),
  ...overrides,
});

describe('difficulty recovery', () => {
  it('recovers difficulty from an exact registry slug and records provenance', () => {
    expect(recoverDifficulty(entry())).toMatchObject({ difficulty: 'Easy', difficultySource: 'aqua-registry' });
  });

  it('accepts an exact platform problem id when the legacy slug is absent', () => {
    expect(recoverDifficulty(entry({ slug: 'legacy-two-sum', problemNumber: '1' }))).toMatchObject({
      difficulty: 'Easy', difficultySource: 'aqua-registry',
    });
  });

  it('does not overwrite existing or ambiguous difficulty metadata', () => {
    expect(recoverDifficulty(entry({ difficulty: 'Hard' })).difficulty).toBe('Hard');
    expect(recoverDifficulty(entry({ slug: 'two-sum-variant', problemNumber: '999' })).difficulty).toBeUndefined();
  });

  it('updates projection statistics without changing total solved count', () => {
    const merged = progressWithCatalog([
      entry(),
      entry({ id: 'unknown', slug: 'private-problem', title: 'Private Problem', path: 'custom/answer.py' }),
    ], []);
    const stats = progressStats(merged, Date.UTC(2026, 11, 31), 'UTC');
    expect(stats.solved).toBe(2);
    expect(stats.difficulty).toEqual({ easy: 1, medium: 0, hard: 0, unknown: 1 });
  });
});
