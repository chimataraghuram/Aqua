import { describe, expect, it } from 'vitest';
import { searchProblems } from '../src/frontend/options/ProblemSearch';
import type { SyncRecord } from '../src/shared/types';

const solved: SyncRecord = {
  id: 'two-sum', timestamp: 1, status: 'success', path: 'LeetCode/two-sum/two-sum.py',
  submission: {
    title: 'Two Sum', slug: 'two-sum', id: '1', platform: 'leetcode', difficulty: 'Easy',
    language: 'Python3', tags: ['Array', 'Hash Table'], code: '', timestamp: 1,
    url: 'https://leetcode.com/problems/two-sum/',
  },
};

describe('smart problem search', () => {
  it('matches terms across problem metadata, collapses repeats, and ignores failed attempts', () => {
    const records: SyncRecord[] = [solved, { ...solved, id: 'repeat' }, { ...solved, status: 'failed', submission: { ...solved.submission, title: 'Failed fixture' } }];
    expect(searchProblems(records, 'LEETCODE two-sum Easy hash table python')).toEqual([solved]);
    expect(searchProblems(records, 'failed fixture')).toEqual([]);
    expect(searchProblems(records, 'HackerRank')).toEqual([]);
  });
});
