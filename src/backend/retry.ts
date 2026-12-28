import { GitHubError } from './github/client';
import type { SyncOutcomeCode, SyncRecovery, SyncRecoveryClass } from '../shared/types';

export type SyncFailure = {
  message: string; recovery?: SyncRecovery; transient: boolean; retryAt?: number;
  outcome: SyncOutcomeCode; recoveryClass: SyncRecoveryClass;
};

const redactDiagnosticMessage = (message: string) => message
  .replace(/\b(?:token|authorization|source|code)\s*[:=]\s*[^\s,;]+/gi, '$1=[redacted]')
  .slice(0, 240);

export function syncFailure(error: unknown): SyncFailure {
  if (error instanceof GitHubError) {
    const { status, message, retryAt, branchProtected } = error;
    if (status === 401) return { message, recovery: 'github', transient: false, outcome: 'authentication-required', recoveryClass: 'user-action' };
    if (status === 404 || (status === 403 && !branchProtected) || status === 460) {
      return { message, recovery: 'repository', transient: false, outcome: 'repository-access', recoveryClass: 'user-action' };
    }
    if (status === 429) {
      return { message, transient: true, retryAt, outcome: 'rate-limited', recoveryClass: 'retry-after-delay' };
    }
    if (status === 409) {
      return { message, transient: true, retryAt, outcome: 'concurrent-conflict', recoveryClass: 'automatic-retry' };
    }
    if (status === 408 || status >= 500) {
      return { message: status >= 500 ? 'GitHub is temporarily unavailable. Aqua will retry.' : message, transient: true, retryAt, outcome: 'retryable-network', recoveryClass: 'automatic-retry' };
    }
    return { message, transient: false, outcome: status === 422 ? 'repository-access' : 'unknown-failure', recoveryClass: 'user-action' };
  }
  if (error instanceof TypeError || error instanceof Error && ['TimeoutError', 'AbortError'].includes(error.name)) {
    return { message: 'Could not reach GitHub. Check your internet connection. Aqua will retry.', transient: true, outcome: 'retryable-network', recoveryClass: 'automatic-retry' };
  }
  const message = redactDiagnosticMessage(error instanceof Error ? error.message : 'Sync failed. Try again in Aqua.');
  if (/repository changed|select .*repository|reconnect as/i.test(message)) {
    return { message, transient: false, outcome: 'destination-mismatch', recoveryClass: 'user-action' };
  }
  if (/connect your github|github account first|reconnect github/i.test(message)) {
    return { message, transient: false, outcome: 'authentication-required', recoveryClass: 'user-action' };
  }
  if (/select a github repository|repository and branch first/i.test(message)) {
    return { message, transient: false, outcome: 'repository-access', recoveryClass: 'user-action' };
  }
  if (/source|empty code|invalid/i.test(message)) {
    return { message, transient: false, outcome: 'invalid-source', recoveryClass: 'ineligible' };
  }
  if (/contest[- ]?(?:held|restricted)/i.test(message)) {
    return { message, transient: false, outcome: 'contest-restricted', recoveryClass: 'ineligible' };
  }
  if (/unverified|not accepted|unsupported/i.test(message)) {
    const outcome = /unsupported/i.test(message) ? 'unsupported-submission' : 'unverified-acceptance';
    return { message, transient: false, outcome, recoveryClass: 'ineligible' };
  }
  return { message, transient: false, outcome: 'unknown-failure', recoveryClass: 'user-action' };
}

export function retrySchedule(error: unknown, previousAttempts = 0, now = Date.now(), random?: () => number) {
  const failure = syncFailure(error);
  const attempts = previousAttempts + 1;
  const baseDelay = Math.min(60_000 * 2 ** (attempts - 1), 3_600_000);
  const jitter = random && failure.outcome !== 'rate-limited' ? Math.floor(baseDelay * 0.2 * Math.max(0, Math.min(1, random()))) : 0;
  const retryAt = failure.transient && attempts < 7
    ? Math.max(now + baseDelay + jitter, failure.retryAt ?? 0)
    : null;
  return { attempts, retryAt, failure };
}
