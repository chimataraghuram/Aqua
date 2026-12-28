/** Small, side-effect-free helpers for the content-script pill lifecycle. */
export type RouteLike = Pick<Location, 'pathname' | 'search' | 'hash'>;

export function routeSignature(location: RouteLike): string {
  return `${location.pathname}${location.search}${location.hash}`;
}

/**
 * A route can change for tabs, anchors and other SPA UI state without the
 * user leaving the current coding problem. Those changes must not replay the
 * festival greeting or cancel an in-flight submission attempt.
 */
export function isNewLogicalProblem(input: {
  previousProblem?: string;
  nextProblem?: string;
  previousPlatform?: string;
  nextPlatform?: string;
}): boolean {
  if (!input.previousProblem) return false;
  return input.previousProblem !== input.nextProblem || input.previousPlatform !== input.nextPlatform;
}

export function canUsePillHover(state: string | undefined, recovery: string | undefined): boolean {
  return state === 'idle' && recovery === undefined;
}

export function shouldRemountPill(input: {
  routeChanged: boolean;
  replacedHeader: boolean;
  newlyMatched: boolean;
  pillMissing: boolean;
}): boolean {
  return input.routeChanged || input.replacedHeader || input.newlyMatched || input.pillMissing;
}

/** Repair only when a LeetCode SPA replacement detached or removed the pill. */
export function shouldRepairDetachedPill(input: {
  routeChanged: boolean;
  pillPresent: boolean;
  pillConnected: boolean;
}): boolean {
  return input.routeChanged || !input.pillPresent || !input.pillConnected;
}

export function isCurrentLifecycleRequest(input: {
  request: number;
  currentRequest: number;
  route: string;
  currentRoute: string;
}): boolean {
  return input.request === input.currentRequest && input.route === input.currentRoute;
}

/** Coalesce noisy DOM mutations but always run one trailing frame. */
export function createTrailingFrameScheduler(
  callback: () => void,
  requestFrame: (callback: FrameRequestCallback) => number = requestAnimationFrame,
): () => void {
  let frame = 0;
  let queued = false;
  const run = () => {
    frame = 0;
    if (!queued) return;
    queued = false;
    callback();
    if (queued) frame = requestFrame(run);
  };
  return () => {
    queued = true;
    if (frame) return;
    frame = requestFrame(run);
  };
}
