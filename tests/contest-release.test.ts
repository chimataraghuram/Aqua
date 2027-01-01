import { describe, expect, it } from 'vitest';
import { advanceContestRelease, canReleaseContestSubmission, releaseCandidates, type ContestHeldSubmission } from '../src/shared/contest-release';

const record: ContestHeldSubmission = {
  id: 'contest-1', platform: 'codeforces', contestId: 'gym-42', participation: 'completed-contest',
  submission: { platform: 'codeforces', title: 'A', slug: 'gym:42:a', url: 'https://codeforces.com/gym/42/problem/A', language: 'C++', code: 'int main(){}', timestamp: 1000, timestampKind: 'verified-acceptance' },
  state: 'awaiting-completion', acceptedAt: 1000, updatedAt: 1000, attempts: 0,
};

describe('durable contest release queue', () => {
  it('holds accepted source until completion and publication are both permitted', () => {
    expect(canReleaseContestSubmission(record, { contestComplete: false, publicationPermitted: true, destinationMatches: true })).toBe(false);
    const held = advanceContestRelease(record, { contestComplete: true, publicationPermitted: false, destinationMatches: true, now: 2 });
    expect(held.state).toBe('awaiting-permission');
    const eligible = advanceContestRelease(held, { contestComplete: true, publicationPermitted: true, destinationMatches: true, now: 3 });
    expect(eligible.state).toBe('eligible');
    expect(releaseCandidates([eligible], 4)).toHaveLength(1);
  });

  it('does not redirect a held submission when the destination changes', () => {
    const unavailable = advanceContestRelease(record, { contestComplete: true, publicationPermitted: true, destinationMatches: false });
    expect(unavailable.state).toBe('temporarily-unavailable');
    expect(releaseCandidates([unavailable])).toHaveLength(0);
    expect(unavailable.submission.code).toBe(record.submission.code);
  });
});

