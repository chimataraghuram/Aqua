import { describe, expect, it } from 'vitest';
import { defaults, isMessage, type Submission } from '../src/shared/types';

const submission: Submission = {
  platform: 'leetcode', title: 'Two Sum', slug: 'two-sum', url: 'https://leetcode.com/problems/two-sum/',
  language: 'Python', code: 'print(1)', timestamp: 1,
};

describe('background trust-boundary validation', () => {
  it('rejects oversized source and destination payloads', () => {
    expect(isMessage({ type: 'SUBMISSION_ACCEPTED', submission: { ...submission, code: 'x'.repeat(512 * 1024 + 1) } })).toBe(false);
    expect(isMessage({ type: 'SUBMISSION_ACCEPTED', submission, destinationKey: 'x'.repeat(513) })).toBe(false);
  });

  it('keeps normal capture messages valid', () => {
    expect(isMessage({ type: 'SUBMISSION_ACCEPTED', submission, destinationKey: JSON.stringify(['tester', defaults.repository, 'main']) })).toBe(true);
  });
});
