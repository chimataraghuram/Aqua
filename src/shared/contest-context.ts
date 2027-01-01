import type { Platform } from './types';

export type ContestParticipation = 'regular-practice' | 'daily-challenge' | 'study-plan' |
  'active-contest' | 'completed-contest' | 'virtual' | 'rated' | 'private' | 'unknown';

export interface ContestContext {
  platform: Platform;
  participation: ContestParticipation;
  contestId?: string;
  evidence: 'platform-route' | 'platform-marker' | 'unknown';
  capturePermitted: boolean;
  externalPublicationPermitted: boolean;
}

/**
 * Conservative route classification. A route is never treated as an eligible
 * contest upload unless the adapter has supplied platform evidence. This
 * helper is intentionally informational; it does not grant capture access.
 */
export function classifyContestContext(platform: Platform, input: string): ContestContext {
  let url: URL;
  try { url = new URL(input); } catch {
    return { platform, participation: 'unknown', evidence: 'unknown', capturePermitted: false, externalPublicationPermitted: false };
  }
  if (platform === 'codeforces' && url.hostname === 'codeforces.com') {
    const contest = url.pathname.match(/^\/contest\/(\d+)(?:\/|$)/);
    const gym = url.pathname.match(/^\/gym\/(\d+)(?:\/|$)/);
    if (contest || gym) {
      return { platform, participation: 'unknown', contestId: (contest ?? gym)?.[1], evidence: 'platform-route', capturePermitted: false, externalPublicationPermitted: false };
    }
    if (/^\/problemset\/(?:problem\/|submit|status)/.test(url.pathname)) {
      return { platform, participation: 'regular-practice', evidence: 'platform-route', capturePermitted: true, externalPublicationPermitted: true };
    }
  }
  // Other platforms require an adapter-provided marker before a contest can
  // be classified. URL/title similarity alone is not authorization evidence.
  return { platform, participation: 'unknown', evidence: 'unknown', capturePermitted: false, externalPublicationPermitted: false };
}

/** Local retention and external publication are deliberately independent gates. */
export function canCaptureContestSource(context: ContestContext, platformVerified: boolean) {
  return Boolean(platformVerified && context.capturePermitted);
}

export function canPublishContestSource(context: ContestContext, publicationVerified: boolean) {
  return Boolean(publicationVerified && context.externalPublicationPermitted);
}

export function canRetainContestSource(context: ContestContext, platformVerified: boolean, externalPublicationVerified: boolean) {
  return canCaptureContestSource(context, platformVerified) && canPublishContestSource(context, externalPublicationVerified);
}
