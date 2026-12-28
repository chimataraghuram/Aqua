import { describe, expect, it } from 'vitest';
import { AQUA_DSA_FOUNDATIONS, validateProblemRegistry } from '../src/shared/problem-registry';
import { VERIFIED_ROADMAPS, calculateRoadmapProgress, validateRoadmaps } from '../src/shared/roadmap';

describe('Aqua DSA Foundations registry', () => {
  it('contains 50 independently selected references with five per topic', () => {
    expect(AQUA_DSA_FOUNDATIONS).toHaveLength(50);
    expect([...new Set(AQUA_DSA_FOUNDATIONS.map(item => item.topic))]).toHaveLength(10);
    for (const topic of new Set(AQUA_DSA_FOUNDATIONS.map(item => item.topic))) {
      expect(AQUA_DSA_FOUNDATIONS.filter(item => item.topic === topic)).toHaveLength(5);
    }
  });
  it('passes registry integrity checks and keeps roadmap credit deduplicated', () => {
    expect(validateProblemRegistry()).toEqual([]);
    expect(validateRoadmaps()).toEqual([]);
    const roadmap = VERIFIED_ROADMAPS[0];
    const progress = calculateRoadmapProgress(roadmap, [
      { platform: 'leetcode', slug: 'two-sum' },
      { platform: 'leetcode', slug: 'two-sum' },
    ]);
    expect(progress).toMatchObject({ total: 50, completed: 1, remaining: 49, percentage: 2 });
  });
  it('rejects duplicate roadmap membership and unsupported dataset versions', () => {
    const errors = validateRoadmaps([{ ...VERIFIED_ROADMAPS[0], datasetVersion: '0.0.0', members: ['leetcode:two-sum', 'leetcode:two-sum'] }]);
    expect(errors).toEqual(expect.arrayContaining([
      'aqua-dsa-foundations: unsupported dataset version 0.0.0',
      'aqua-dsa-foundations: duplicate or missing membership leetcode:two-sum',
    ]));
  });
  it('supports zero, partial and complete progress without language inflation', () => {
    const roadmap = VERIFIED_ROADMAPS[0];
    expect(calculateRoadmapProgress(roadmap, [])).toMatchObject({ completed: 0, remaining: 50, percentage: 0 });
    expect(calculateRoadmapProgress(roadmap, [
      { platform: 'leetcode', slug: 'two-sum' },
      { platform: 'leetcode', slug: 'two-sum' }, // another language/submission identity
      { platform: 'leetcode', slug: 'valid-anagram' },
    ])).toMatchObject({ completed: 2, remaining: 48, percentage: 4 });
    expect(calculateRoadmapProgress(roadmap, roadmap.members.map(member => {
      const [, slug] = member.split(':');
      return { platform: 'leetcode' as const, slug };
    }))).toMatchObject({ completed: 50, remaining: 0, percentage: 100 });
  });
});
