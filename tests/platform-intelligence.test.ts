import { describe, expect, it } from 'vitest';
import { classifyContestContext, canCaptureContestSource, canPublishContestSource, canRetainContestSource } from '../src/shared/contest-context';
import { buildEquivalenceIndex, equivalentProblem } from '../src/shared/equivalence';
import { calculateRoadmapProgress } from '../src/shared/roadmap';
import { codeforcesGymProblemFromUrl, codeforcesProblemFromUrl } from '../src/content/codeforces/adapter';

describe('conservative contest and coding intelligence', () => {
  it('keeps regular Codeforces practice eligible and contest/Gym routes restricted', () => {
    expect(classifyContestContext('codeforces', 'https://codeforces.com/problemset/problem/1/A').participation).toBe('regular-practice');
    const contest = classifyContestContext('codeforces', 'https://codeforces.com/contest/1/problem/A');
    expect(contest).toMatchObject({ participation: 'unknown', capturePermitted: false, externalPublicationPermitted: false, contestId: '1' });
    expect(classifyContestContext('codeforces', 'https://codeforces.com/gym/1/problem/A').capturePermitted).toBe(false);
  });

  it('requires explicit verified evidence before retaining contest source', () => {
    const context = classifyContestContext('codeforces', 'https://codeforces.com/contest/1/problem/A');
    expect(canRetainContestSource(context, true, true)).toBe(false);
  });

  it('keeps local capture independent from publication eligibility', () => {
    const held = { platform: 'codeforces' as const, participation: 'completed-contest' as const, contestId: '9', evidence: 'platform-marker' as const, capturePermitted: true, externalPublicationPermitted: false };
    expect(canCaptureContestSource(held, true)).toBe(true);
    expect(canPublishContestSource(held, true)).toBe(false);
    expect(canRetainContestSource(held, true, true)).toBe(false);
  });

  it('names Gym problems in an isolated namespace without enabling capture', () => {
    expect(codeforcesGymProblemFromUrl('https://codeforces.com/gym/123/problem/A')).toMatchObject({
      contestId: '123', problemIndex: 'A', problemId: 'gym:123:a',
    });
    expect(codeforcesProblemFromUrl('https://codeforces.com/problemset/problem/123/A')?.problemId).toBe('123A');
    expect(codeforcesGymProblemFromUrl('https://codeforces.com/gym/123/problem/A')?.problemId)
      .not.toBe(codeforcesProblemFromUrl('https://codeforces.com/problemset/problem/123/A')?.problemId);
  });

  it('rejects unverified mappings and keeps independent identities', () => {
    const index = buildEquivalenceIndex([{ source: { platform: 'leetcode', id: '1' }, target: { platform: 'neetcode', id: '1' }, provenance: '', verified: true }]);
    expect(equivalentProblem(index, 'leetcode', '1')).toBeUndefined();
  });

  it('counts roadmap members once and does not credit unverified cross-platform records', () => {
    const roadmap = { id: 'fixture', name: 'Fixture', members: ['leetcode:1', 'leetcode:2'], source: 'fixture' };
    const entries = [{ platform: 'leetcode' as const, slug: '1' }, { platform: 'leetcode' as const, slug: '1' }, { platform: 'neetcode' as const, slug: '2' }];
    expect(calculateRoadmapProgress(roadmap, entries)).toMatchObject({ total: 2, completed: 1, remaining: 1, percentage: 50 });
  });
});
