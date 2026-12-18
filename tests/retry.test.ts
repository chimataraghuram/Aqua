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
});
