import type { Platform, Submission } from '../../src/shared/types';

/** Synthetic, deterministic platform fixtures. These are not live responses. */
export const acceptedFixture = (platform: Platform = 'leetcode', overrides: Partial<Submission> = {}): Submission => ({
  platform,
  title: 'Fixture Problem',
  slug: 'fixture-problem',
  url: `https://${platform}.example/problems/fixture-problem`,
  language: 'Python',
  code: 'print(1)',
  timestamp: 1_700_000_000_000,
  timestampKind: 'live-observed',
  ...overrides,
});

export const rejectedFixture = (platform: Platform = 'leetcode') => ({
  ...acceptedFixture(platform),
  verdict: 'rejected' as const,
});

export const pendingFixture = (platform: Platform = 'leetcode') => ({
  ...acceptedFixture(platform),
  verdict: 'pending' as const,
});

export const malformedResponseFixture = () => ({ status: 200, payload: { submission: null } });
