import { describe, expect, it } from 'vitest';
import { recoveryActionForRecord } from '../src/shared/recovery';

describe('action-specific sync recovery', () => {
  it('keeps automatic retries silent until bounded retry exhaustion', () => {
    expect(recoveryActionForRecord({ recoveryClass: 'automatic-retry', attempts: 2, retryAt: 0, rateLimitedUntil: 0 }, 10)).toBe('none');
    expect(recoveryActionForRecord({ recoveryClass: 'automatic-retry', attempts: 7, retryAt: 0, rateLimitedUntil: 0 }, 10)).toBe('retry-sync');
  });
  it('selects intervention-specific actions without a generic retry', () => {
    expect(recoveryActionForRecord({ recovery: 'github', recoveryClass: 'user-action' })).toBe('reconnect-github');
    expect(recoveryActionForRecord({ recovery: 'repository', recoveryClass: 'user-action' })).toBe('fix-repository');
    expect(recoveryActionForRecord({ recoveryClass: 'ineligible', syncOutcome: 'invalid-source' })).toBe('open-problem');
  });
});
