import type { Platform } from './types';

export interface VerifiedProblemMapping {
  source: { platform: Platform; id: string };
  target: { platform: Platform; id: string };
  provenance: string;
  verified: true;
}

const key = (platform: Platform, id: string) => `${platform}:${id.trim().toLowerCase()}`;

/** Builds an indexed map and rejects unverified or malformed relationships. */
export function buildEquivalenceIndex(mappings: readonly VerifiedProblemMapping[]) {
  const index = new Map<string, string>();
  for (const mapping of mappings) {
    if (mapping.verified !== true || !mapping.provenance.trim() || !mapping.source.id.trim() || !mapping.target.id.trim()) continue;
    const source = key(mapping.source.platform, mapping.source.id);
    const target = key(mapping.target.platform, mapping.target.id);
    if (source === target || index.has(source) && index.get(source) !== target) continue;
    index.set(source, target);
  }
  return index;
}

/** Returns only an explicit verified relationship; never compares titles. */
export function equivalentProblem(index: ReadonlyMap<string, string>, platform: Platform, id: string) {
  return index.get(key(platform, id));
}

// No redistributable, licensed mapping dataset is currently bundled.
export const VERIFIED_EQUIVALENCE_MAPPINGS: readonly VerifiedProblemMapping[] = [];
