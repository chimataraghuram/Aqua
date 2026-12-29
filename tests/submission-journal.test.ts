import { describe, expect, it } from 'vitest';
import { createSubmissionJournalEntry, pruneSubmissionJournal, recoverableJournalEntries, retainedSourceRecoveryEntries, transitionSubmissionJournal } from '../src/shared/submission-journal';
import type { Submission } from '../src/shared/types';

const submission: Submission = {
  platform: 'leetcode', title: 'Two Sum', slug: 'two-sum', url: 'https://leetcode.com/problems/two-sum/',
  language: 'Python3', code: 'print(1)', timestamp: 1_700_000_000_000,
  timestampKind: 'live-observed', capturedAt: 1_700_000_000_000,
};

describe('durable submission journal', () => {
  it('persists accepted source, destination and original timestamp through lifecycle transitions', () => {
    const entry = createSubmissionJournalEntry({
      submission, destination: { login: 'tester', repository: 'practice', branch: 'main' }, now: 100,
    });
    expect(entry.state).toBe('accepted');
    const ready = transitionSubmissionJournal(entry, 'ready', 101);
    const syncing = transitionSubmissionJournal(ready, 'synchronising', 102);
    const done = transitionSubmissionJournal(syncing, 'synchronised', 103);
    expect(done.submission?.code).toBe(submission.code);
    expect(done.destination?.repository).toBe('practice');
    expect(done.acceptanceTimestamp ?? done.submission?.timestamp).toBe(submission.timestamp);
  });

  it('keeps interrupted accepted records recoverable and rejects invalid transitions', () => {
    const entry = createSubmissionJournalEntry({ submission, now: 100 });
    const recovery = transitionSubmissionJournal(transitionSubmissionJournal(entry, 'ready', 101), 'synchronising', 102);
    const failed = transitionSubmissionJournal(recovery, 'recovery-required', 103);
    expect(recoverableJournalEntries([failed], 104)).toHaveLength(1);
    expect(() => transitionSubmissionJournal(entry, 'synchronised')).toThrow();
  });

  it('prunes terminal expired records while retaining active records within the bound', () => {
    const old = createSubmissionJournalEntry({ submission, id: 'old', now: 1, expiresAt: 2, state: 'rejected' });
    const active = createSubmissionJournalEntry({ submission, id: 'active', now: 3, expiresAt: 100 });
    expect(pruneSubmissionJournal([old, active], 10)).toEqual([active]);
  });

  it('selects only retained-source entries for automatic recovery', () => {
    const destination = { login: 'tester', repository: 'practice', branch: 'main' };
    const ready = createSubmissionJournalEntry({ submission, destination, state: 'ready', id: 'ready', now: 100 });
    const awaitingSource = createSubmissionJournalEntry({ submission: { ...submission, code: '' }, destination, state: 'awaiting-source', id: 'missing', now: 100 });
    const rejected = createSubmissionJournalEntry({ submission, destination, state: 'rejected', id: 'rejected', now: 100 });
    const expired = createSubmissionJournalEntry({ submission, destination, state: 'ready', id: 'expired', now: 100, expiresAt: 101 });
    const noDestination = createSubmissionJournalEntry({ submission, state: 'ready', id: 'no-destination', now: 100 });
    expect(retainedSourceRecoveryEntries([ready, awaitingSource, rejected, expired, noDestination], 101).map(item => item.id)).toEqual(['ready']);
  });

  it('preserves original source, destination and acceptance timestamp for restart recovery', () => {
    const destination = { login: 'tester', repository: 'practice', branch: 'main' };
    const entry = createSubmissionJournalEntry({ submission, destination, state: 'accepted', now: 200 });
    const retained = retainedSourceRecoveryEntries([entry], 201)[0];
    expect(retained.submission?.code).toBe(submission.code);
    expect(retained.destination).toEqual(destination);
    expect(retained.acceptanceTimestamp).toBe(submission.acceptanceTimestamp);
  });
});

