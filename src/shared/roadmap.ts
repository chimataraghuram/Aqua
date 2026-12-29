import type { Platform } from './types';
import type { ProgressEntry } from '../backend/progress';
import { buildEquivalenceIndex, equivalentProblem, VERIFIED_EQUIVALENCE_MAPPINGS, type VerifiedProblemMapping } from './equivalence';
import { AQUA_REGISTRY_VERSION, roadmapMembers } from './problem-registry';

export interface RoadmapDefinition {
  id: string;
  name: string;
  /** Stable native problem identities only; descriptions are intentionally absent. */
  members: readonly string[];
  source: string;
  allowsVerifiedEquivalence?: boolean;
  datasetVersion?: string;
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

export function calculateRoadmapProgress(definition: RoadmapDefinition, entries: readonly Pick<ProgressEntry, 'platform' | 'slug'>[], mappings: readonly VerifiedProblemMapping[] = VERIFIED_EQUIVALENCE_MAPPINGS): RoadmapProgress {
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
export const VERIFIED_ROADMAPS: readonly RoadmapDefinition[] = [{
  id: 'aqua-dsa-foundations',
  name: 'Aqua DSA Foundations',
  members: roadmapMembers(),
  source: 'Aqua-maintained registry; canonical LeetCode references with explicit verified NeetCode equivalences, no problem content redistributed',
  allowsVerifiedEquivalence: true,
  datasetVersion: AQUA_REGISTRY_VERSION,
}];

/** Development-time guard for roadmap additions; keeps membership and versions explicit. */
export function validateRoadmaps(roadmaps: readonly RoadmapDefinition[] = VERIFIED_ROADMAPS): string[] {
  const errors: string[] = [];
  const ids = new Set<string>();
  for (const roadmap of roadmaps) {
    if (!roadmap.id.trim() || ids.has(roadmap.id)) errors.push(`duplicate or missing roadmap id: ${roadmap.id}`);
    ids.add(roadmap.id);
    if (roadmap.datasetVersion !== AQUA_REGISTRY_VERSION) errors.push(`${roadmap.id}: unsupported dataset version ${roadmap.datasetVersion ?? 'missing'}`);
    const members = new Set<string>();
    for (const member of roadmap.members) {
      const normalized = member.trim().toLowerCase();
      if (!normalized || members.has(normalized)) errors.push(`${roadmap.id}: duplicate or missing membership ${member}`);
      members.add(normalized);
    }
  }
  return errors;
}
