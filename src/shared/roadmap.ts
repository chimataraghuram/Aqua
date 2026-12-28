import type { Platform } from './types';
import type { ProgressEntry } from '../backend/progress';
import { buildEquivalenceIndex, equivalentProblem, type VerifiedProblemMapping } from './equivalence';

export interface RoadmapDefinition {
  id: string;
  name: string;
  /** Stable native problem identities only; descriptions are intentionally absent. */
  members: readonly string[];
  source: string;
  allowsVerifiedEquivalence?: boolean;
}

export interface RoadmapProgress {
  id: string;
  name: string;
  total: number;
  completed: number;
  remaining: number;
  percentage: number;
}

const identity = (entry: Pick<ProgressEntry, 'platform' | 'slug'>) => `${entry.platform}:${entry.slug.trim().toLowerCase()}`;

export function calculateRoadmapProgress(definition: RoadmapDefinition, entries: readonly Pick<ProgressEntry, 'platform' | 'slug'>[], mappings: readonly VerifiedProblemMapping[] = []): RoadmapProgress {
  const members = new Set(definition.members.map(value => value.trim().toLowerCase()).filter(Boolean));
  const completed = new Set<string>();
  const equivalence = definition.allowsVerifiedEquivalence ? buildEquivalenceIndex(mappings) : new Map<string, string>();
  for (const entry of entries) {
    const native = identity(entry);
    if (members.has(native)) completed.add(native);
    if (definition.allowsVerifiedEquivalence) {
      const mapped = equivalentProblem(equivalence, entry.platform, entry.slug);
      if (mapped && members.has(mapped)) completed.add(mapped);
    }
  }
  const total = members.size;
  return { id: definition.id, name: definition.name, total, completed: completed.size, remaining: Math.max(0, total - completed.size), percentage: total ? Math.round(completed.size / total * 1000) / 10 : 0 };
}

// No verified, redistributable membership files are currently bundled.
export const VERIFIED_ROADMAPS: readonly RoadmapDefinition[] = [];
