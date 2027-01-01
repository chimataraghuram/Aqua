import type { Platform, Submission, SyncDestination } from './types';

export type ContestReleaseState = 'awaiting-completion' | 'awaiting-permission' | 'eligible' | 'temporarily-unavailable' | 'restricted' | 'unknown' | 'synchronised';

export interface ContestHeldSubmission {
  id: string;
  platform: Platform;
  contestId: string;
  contestName?: string;
  participation: 'active-contest' | 'completed-contest' | 'virtual' | 'private' | 'unknown';
  submission: Submission;
  destination?: SyncDestination;
  state: ContestReleaseState;
  acceptedAt: number;
  updatedAt: number;
  attempts: number;
  nextCheckAt?: number;
}

export function canReleaseContestSubmission(record: ContestHeldSubmission, input: {
  contestComplete: boolean; publicationPermitted: boolean; destinationMatches: boolean;
}) {
  return record.state !== 'synchronised' && record.state !== 'restricted' && record.state !== 'unknown' &&
    input.contestComplete && input.publicationPermitted && input.destinationMatches;
}

export function advanceContestRelease(record: ContestHeldSubmission, input: {
  contestComplete: boolean; publicationPermitted: boolean; destinationMatches: boolean; now?: number;
}): ContestHeldSubmission {
  const now = input.now ?? Date.now();
  let state: ContestReleaseState = record.state;
  if (record.state === 'synchronised') return record;
  if (!input.destinationMatches) state = 'temporarily-unavailable';
  else if (!input.contestComplete) state = 'awaiting-completion';
  else if (!input.publicationPermitted) state = 'awaiting-permission';
  else state = 'eligible';
  return { ...record, state, updatedAt: now };
}

export function releaseCandidates(records: readonly ContestHeldSubmission[], now = Date.now()) {
  return records.filter(record => record.state === 'eligible' && (!record.nextCheckAt || record.nextCheckAt <= now));
}

