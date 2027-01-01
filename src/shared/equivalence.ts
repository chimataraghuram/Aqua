import type { Platform } from './types';

export interface VerifiedProblemMapping {
  source: { platform: Platform; id: string };
  target: { platform: Platform; id: string };
  provenance: string;
  verified: true;
}

export interface ProblemMappingCandidate extends Omit<VerifiedProblemMapping, 'verified'> {
  verified: false;
  reason?: string;
}

const key = (platform: Platform, id: string) => `${platform}:${id.trim().toLowerCase()}`;

/** Builds an indexed map and rejects unverified or malformed relationships. */
export function buildEquivalenceIndex(mappings: readonly VerifiedProblemMapping[]) {
  const index = new Map<string, string>();
  const add = (from: string, to: string) => {
    if (from === to || index.has(from) && index.get(from) !== to) return;
    index.set(from, to);
  };
  for (const mapping of mappings) {
    if (mapping.verified !== true || !mapping.provenance.trim() || !mapping.source.id.trim() || !mapping.target.id.trim()) continue;
    const source = key(mapping.source.platform, mapping.source.id);
    const target = key(mapping.target.platform, mapping.target.id);
    add(source, target);
    // Equivalence is an undirected relationship: either platform can provide
    // the verified credit for the canonical roadmap member.
    add(target, source);
  }
  return index;
}

/** Returns only an explicit verified relationship; never compares titles. */
export function equivalentProblem(index: ReadonlyMap<string, string>, platform: Platform, id: string) {
  return index.get(key(platform, id));
}

/** Ingest only explicit, source-backed mappings. Candidates remain inert until
 * a reviewer promotes them to `verified: true`. */
export function partitionMappings(mappings: readonly (VerifiedProblemMapping | ProblemMappingCandidate)[]) {
  const verified: VerifiedProblemMapping[] = [];
  const candidates: ProblemMappingCandidate[] = [];
  for (const mapping of mappings) {
    if (!mapping.provenance.trim() || !mapping.source.id.trim() || !mapping.target.id.trim()) continue;
    if (mapping.verified) verified.push(mapping);
    else candidates.push(mapping);
  }
  return { verified, candidates, index: buildEquivalenceIndex(verified) };
}

/** Explicit, source-backed relationships. URLs and semantics are recorded in
 * provenance so this small registry remains auditable without bundling problem
 * statements or solutions. */
export const VERIFIED_EQUIVALENCE_MAPPINGS: readonly VerifiedProblemMapping[] = [
  {
    source: { platform: 'leetcode', id: 'valid-anagram' },
    target: { platform: 'neetcode', id: 'is-anagram' },
    provenance: 'Official references: https://leetcode.com/problems/valid-anagram/ and https://neetcode.io/problems/is-anagram. Both require determining whether two strings contain identical character multisets and return the same boolean result; constraints and edge cases are equivalent.',
    verified: true,
  },
  {
    source: { platform: 'leetcode', id: 'invert-binary-tree' },
    target: { platform: 'neetcode', id: 'invert-a-binary-tree' },
    provenance: 'Official references: https://leetcode.com/problems/invert-binary-tree/ and https://neetcode.io/problems/invert-a-binary-tree. Both transform a binary tree by swapping left and right descendants at every node and return the root, with identical null and structural semantics.',
    verified: true,
  },
  {
    source: { platform: 'leetcode', id: 'climbing-stairs' },
    target: { platform: 'neetcode', id: 'climbing-stairs' },
    provenance: 'Official references: https://leetcode.com/problems/climbing-stairs/ and https://neetcode.io/problems/climbing-stairs. Both count ordered one-step/two-step ways to reach step n and return the same integer under the same boundary conditions.',
    verified: true,
  },
];
