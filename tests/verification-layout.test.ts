import { describe, expect, it } from 'vitest';
import { isDedicatedVerificationState } from '../src/shared/verification';

describe('GitHub verification layout ownership', () => {
  it('uses the dedicated page for reconnect flows even when an account is still present', () => {
    expect(isDedicatedVerificationState({
      status: 'pending',
      userCode: 'ABCD-EFGH',
      expiresAt: Date.now() + 60_000,
    })).toBe(true);
  });

  it('does not take over the dashboard for settled connection states', () => {
    expect(isDedicatedVerificationState({ status: 'idle' })).toBe(false);
    expect(isDedicatedVerificationState({ status: 'error', error: 'revoked' })).toBe(false);
  });
});
