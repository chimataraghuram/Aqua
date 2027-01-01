import { describe, expect, it } from 'vitest';
import { retrySchedule, syncFailure } from '../src/backend/retry';
import { GitHubError } from '../src/backend/github/client';

describe('sync retry policy', () => {
  it('backs off after transient failures and stops after repeated attempts', () => {
    const offline = new TypeError('Failed to fetch');
    expect(retrySchedule(offline, 0, 0).retryAt).toBe(60_000);
    expect(retrySchedule(offline, 2, 0).retryAt).toBe(240_000);
    expect(retrySchedule(offline, 6, 0).retryAt).toBeNull();
    expect(syncFailure(offline).recovery).toBeUndefined();
  });

  it('defers to rate-limit headers and blocks permanent failures', () => {
    expect(retrySchedule(new GitHubError(429, 'Rate-limited', false, 900_000), 0, 0).retryAt).toBe(900_000);
    expect(retrySchedule(new GitHubError(401, 'Reconnect GitHub'), 0, 0)).toMatchObject({ retryAt: null, failure: { recovery: 'github' } });
    expect(retrySchedule(new GitHubError(404, 'Branch missing'), 0, 0)).toMatchObject({ retryAt: null, failure: { recovery: 'repository' } });
  });

  it('adds bounded jitter to transient retries without changing rate-limit deadlines', () => {
    expect(retrySchedule(new TypeError('offline'), 0, 0, () => 1).retryAt).toBe(72_000);
    expect(retrySchedule(new TypeError('offline'), 0, 0, () => 0).retryAt).toBe(60_000);
    expect(retrySchedule(new GitHubError(429, 'Rate-limited', false, 900_000), 0, 0, () => 1).retryAt).toBe(900_000);
  });

  it('classifies recovery without exposing credentials or source content', () => {
    expect(syncFailure(new GitHubError(429, 'Rate limit reached', false, 1234))).toMatchObject({
      outcome: 'rate-limited', recoveryClass: 'retry-after-delay', transient: true, retryAt: 1234,
    });
    expect(syncFailure(new GitHubError(409, 'Reference update conflict'))).toMatchObject({
      outcome: 'concurrent-conflict', recoveryClass: 'automatic-retry', transient: true,
    });
    const failure = syncFailure(new Error('Repository changed. Submit again to sync here. token=secret source=private-code'));
    expect(failure).toMatchObject({ outcome: 'destination-mismatch', recoveryClass: 'user-action', transient: false });
    expect(failure.message).not.toContain('secret');
    expect(failure.message).not.toContain('private-code');
  });

  it('does not retry invalid or unsupported submissions', () => {
    expect(retrySchedule(new Error('Invalid source. Aqua did not queue this submission.'), 0, 0)).toMatchObject({
      retryAt: null, failure: { outcome: 'invalid-source', recoveryClass: 'ineligible' },
    });
    expect(retrySchedule(new Error('Unsupported submission verdict'), 0, 0)).toMatchObject({
      retryAt: null, failure: { outcome: 'unsupported-submission', recoveryClass: 'ineligible' },
    });
    expect(syncFailure(new Error('Contest-held submissions are restricted'))).toMatchObject({
      outcome: 'contest-restricted', recoveryClass: 'ineligible', transient: false,
    });
    expect(syncFailure(new Error('Connect your GitHub account first.'))).toMatchObject({
      outcome: 'authentication-required', recoveryClass: 'user-action', transient: false,
    });
  });
});
