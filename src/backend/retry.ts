import { GitHubError } from './github/client';
import type { SyncRecovery } from '../shared/types';

export function syncFailure(error: unknown): { message: string; recovery?: SyncRecovery; transient: boolean; retryAt?: number } {
  if (error instanceof GitHubError) {
    const { status, message, retryAt, branchProtected } = error;
    if (status === 401) return { message, recovery: 'github', transient: false };
    if (status === 404 || (status === 403 && !branchProtected) || status === 460) {
      return { message, recovery: 'repository', transient: false };
    }
    if ([408, 409, 429].includes(status) || status >= 500) {
      return { message: status >= 500 ? 'GitHub is temporarily unavailable. Aqua will retry.' : message, transient: true, retryAt };
    }
    return { message, transient: false };
  }
  if (error instanceof TypeError || error instanceof Error && ['TimeoutError', 'AbortError'].includes(error.name)) {
    return { message: 'Could not reach GitHub. Check your internet connection. Aqua will retry.', transient: true };
  }
  return { message: error instanceof Error ? error.message : 'Sync failed. Try again in Aqua.', transient: false };
}

export function retrySchedule(error: unknown, previousAttempts = 0, now = Date.now()) {
  const failure = syncFailure(error);
  const attempts = previousAttempts + 1;
  const retryAt = failure.transient && attempts < 7
    ? Math.max(now + Math.min(60_000 * 2 ** (attempts - 1), 3_600_000), failure.retryAt ?? 0)
    : null;
  return { attempts, retryAt, failure };
}
