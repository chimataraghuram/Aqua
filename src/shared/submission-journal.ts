import type { Platform, Submission, SyncDestination } from './types';

/** Durable lifecycle states for a user-initiated submission. */
export type SubmissionJournalState =
  | 'initiated' | 'awaiting-verdict' | 'accepted' | 'rejected'
  | 'awaiting-source' | 'ready' | 'contest-held' | 'synchronising'
  | 'synchronised' | 'recovery-required';

export interface SubmissionJournalEntry {
  id: string;
  platform: Platform;
  problemId: string;
  submission?: Submission;
  nativeSubmissionId?: string;
  destination?: SyncDestination;
  state: SubmissionJournalState;
  initiatedAt: number;
  updatedAt: number;
  acceptanceTimestamp?: number;
  timestampKind?: Submission['timestampKind'];
  verdictEvidence?: string;
  attempts?: number;
  expiresAt?: number;
}

const TERMINAL = new Set<SubmissionJournalState>(['rejected', 'synchronised']);
const TRANSITIONS: Record<SubmissionJournalState, readonly SubmissionJournalState[]> = {
  initiated: ['awaiting-verdict', 'accepted', 'recovery-required'],
  'awaiting-verdict': ['accepted', 'rejected', 'recovery-required'],
  accepted: ['awaiting-source', 'ready', 'contest-held', 'recovery-required'],
  rejected: [],
  'awaiting-source': ['ready', 'recovery-required'],
  ready: ['synchronising', 'contest-held', 'recovery-required'],
  'contest-held': ['ready', 'synchronising', 'recovery-required'],
  synchronising: ['synchronised', 'ready', 'recovery-required'],
  synchronised: [],
  'recovery-required': ['ready', 'awaiting-source', 'contest-held'],
};

export function createSubmissionJournalEntry(input: {
  id?: string; submission: Submission; destination?: SyncDestination; state?: SubmissionJournalState;
  nativeSubmissionId?: string; verdictEvidence?: string; now?: number; expiresAt?: number;
}): SubmissionJournalEntry {
  const now = input.now ?? Date.now();
  const state = input.state ?? 'accepted';
  return {
    id: input.id ?? crypto.randomUUID(), platform: input.submission.platform ?? 'leetcode',
    problemId: `${input.submission.platform ?? 'leetcode'}:${input.submission.slug}`,
    submission: input.submission, destination: input.destination, state,
    initiatedAt: input.submission.capturedAt ?? input.submission.timestamp ?? now,
    updatedAt: now, acceptanceTimestamp: input.submission.acceptanceTimestamp,
    timestampKind: input.submission.timestampKind, nativeSubmissionId: input.nativeSubmissionId,
    verdictEvidence: input.verdictEvidence, expiresAt: input.expiresAt,
  };
}

export function transitionSubmissionJournal(entry: SubmissionJournalEntry, state: SubmissionJournalState, now = Date.now()): SubmissionJournalEntry {
  if (entry.state === state) return { ...entry, updatedAt: now };
  if (!TRANSITIONS[entry.state].includes(state)) throw new Error(`Invalid submission journal transition: ${entry.state} -> ${state}`);
  return { ...entry, state, updatedAt: now };
}

export function recoverableJournalEntries(entries: readonly SubmissionJournalEntry[], now = Date.now()) {
  return entries.filter(entry => !TERMINAL.has(entry.state) && (!entry.expiresAt || entry.expiresAt > now));
}

/** Entries that may be rehydrated without rereading a platform editor. The
 * source, acceptance state and destination were already durably captured. */
export function retainedSourceRecoveryEntries(entries: readonly SubmissionJournalEntry[], now = Date.now()) {
  const states = new Set<SubmissionJournalState>(['accepted', 'ready', 'synchronising', 'recovery-required']);
  return recoverableJournalEntries(entries, now).filter(entry =>
    states.has(entry.state) && Boolean(entry.submission?.code?.trim()) && Boolean(entry.destination),
  );
}

export type MissedSubmissionRecoveryKind = 'known-with-source' | 'known-without-source' | 'undetected';

export function missedSubmissionRecoveryKind(entry: Pick<SubmissionJournalEntry, 'submission' | 'state'>): MissedSubmissionRecoveryKind {
  if (entry.submission?.code?.trim()) return 'known-with-source';
  if (entry.state === 'accepted' || entry.state === 'awaiting-source' || entry.state === 'recovery-required') return 'known-without-source';
  return 'undetected';
}

export function pruneSubmissionJournal(entries: readonly SubmissionJournalEntry[], now = Date.now(), limit = 200) {
  return [...entries]
    .filter(entry => !entry.expiresAt || entry.expiresAt > now || !TERMINAL.has(entry.state))
    .sort((a, b) => b.updatedAt - a.updatedAt || a.id.localeCompare(b.id))
    .slice(0, Math.max(1, limit));
}

