import type { SyncRecord } from './types';

export type RecoveryAction = 'retry-sync' | 'reconnect-github' | 'fix-repository' | 'open-problem' | 'none';

/** Selects one bounded, action-specific local recovery affordance. */
export function recoveryActionForRecord(record: Pick<SyncRecord, 'recovery' | 'recoveryClass' | 'syncOutcome' | 'attempts' | 'retryAt' | 'rateLimitedUntil'>, now = Date.now()): RecoveryAction {
  if (record.recovery === 'github') return 'reconnect-github';
  if (record.recovery === 'repository') return 'fix-repository';
  if (record.syncOutcome === 'invalid-source' || record.syncOutcome === 'unverified-acceptance' || record.syncOutcome === 'unsupported-submission') return 'open-problem';
  const automaticExhausted = record.recoveryClass === 'automatic-retry' && (record.attempts ?? 0) >= 7;
  const legacyRetry = record.recoveryClass === undefined;
  const due = (record.rateLimitedUntil ?? 0) <= now && (record.retryAt === undefined || (record.retryAt ?? 0) <= now);
  return due && (automaticExhausted || legacyRetry) ? 'retry-sync' : 'none';
}
