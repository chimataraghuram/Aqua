import { describe, expect, it } from 'vitest';
import { classifyContestContext, canCaptureContestSource, canPublishContestSource, canRetainContestSource } from '../src/shared/contest-context';
import { buildEquivalenceIndex, equivalentProblem, partitionMappings, VERIFIED_EQUIVALENCE_MAPPINGS } from '../src/shared/equivalence';
import { calculateRoadmapProgress } from '../src/shared/roadmap';
import { codeforcesGymProblemFromUrl, codeforcesProblemFromUrl } from '../src/content/codeforces/adapter';
import { isMessage } from '../src/shared/types';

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

  it('validates only explicit platform-marked contest accepted captures', () => {
    const submission = {
      platform: 'leetcode' as const, title: 'Two Sum', slug: 'two-sum', url: 'https://leetcode.com/problems/two-sum/',
      language: 'Python', code: 'print(1)', timestamp: 1_700_000_000_000,
    };
    const message = {
      type: 'CONTEST_SUBMISSION_ACCEPTED' as const,
      submission,
      context: { contestId: 'contest-1', participation: 'completed-contest' as const, evidence: 'platform-marker' as const, capturePermitted: true, externalPublicationPermitted: false as const },
    };
    expect(isMessage(message)).toBe(true);
    expect(isMessage({ ...message, context: { ...message.context, externalPublicationPermitted: true } })).toBe(false);
    expect(isMessage({ ...message, context: { ...message.context, evidence: 'unknown' } })).toBe(false);
  });

  it('rejects unverified mappings and keeps independent identities', () => {
    const index = buildEquivalenceIndex([{ source: { platform: 'leetcode', id: '1' }, target: { platform: 'neetcode', id: '1' }, provenance: '', verified: true }]);
    expect(equivalentProblem(index, 'leetcode', '1')).toBeUndefined();
  });

  it('keeps candidate equivalence mappings inert until explicitly verified', () => {
    const result = partitionMappings([
      { source: { platform: 'leetcode', id: '1' }, target: { platform: 'neetcode', id: 'two-sum' }, provenance: 'direct reference', verified: true },
      { source: { platform: 'leetcode', id: '2' }, target: { platform: 'takeuforward', id: 'two-sum' }, provenance: 'candidate', verified: false },
    ]);
    expect(equivalentProblem(result.index, 'leetcode', '1')).toBe('neetcode:two-sum');
    expect(equivalentProblem(result.index, 'leetcode', '2')).toBeUndefined();
    expect(result.candidates).toHaveLength(1);
  });

  it('counts roadmap members once and does not credit unverified cross-platform records', () => {
    const roadmap = { id: 'fixture', name: 'Fixture', members: ['leetcode:1', 'leetcode:2'], source: 'fixture' };
    const entries = [{ platform: 'leetcode' as const, slug: '1' }, { platform: 'leetcode' as const, slug: '1' }, { platform: 'neetcode' as const, slug: '2' }];
    expect(calculateRoadmapProgress(roadmap, entries)).toMatchObject({ total: 2, completed: 1, remaining: 1, percentage: 50 });
  });

  it('activates only the three verified LeetCode/NeetCode equivalences', () => {
    expect(VERIFIED_EQUIVALENCE_MAPPINGS).toHaveLength(3);
    const index = buildEquivalenceIndex(VERIFIED_EQUIVALENCE_MAPPINGS);
    expect(equivalentProblem(index, 'neetcode', 'is-anagram')).toBe('leetcode:valid-anagram');
    expect(equivalentProblem(index, 'neetcode', 'invert-a-binary-tree')).toBe('leetcode:invert-binary-tree');
    expect(equivalentProblem(index, 'neetcode', 'climbing-stairs')).toBe('leetcode:climbing-stairs');
    expect(equivalentProblem(index, 'neetcode', 'two-sum')).toBeUndefined();
  });

  it('credits one canonical roadmap item while preserving independent platform records', () => {
    const roadmap = {
      id: 'verified', name: 'Verified', source: 'fixture', allowsVerifiedEquivalence: true,
      members: ['leetcode:valid-anagram'],
    };
    const entries = [
      { platform: 'leetcode' as const, slug: 'valid-anagram' },
      { platform: 'neetcode' as const, slug: 'is-anagram' },
      { platform: 'neetcode' as const, slug: 'is-anagram' },
    ];
    expect(calculateRoadmapProgress(roadmap, entries)).toMatchObject({ total: 1, completed: 1, remaining: 0, percentage: 100 });
    expect(entries).toHaveLength(3);
  });
});
