import { describe, expect, it, vi } from 'vitest';
import { canUsePillHover, createTrailingFrameScheduler, isCurrentLifecycleRequest, isNewLogicalProblem, routeSignature, shouldRemountPill, shouldRepairDetachedPill } from '../src/content/lifecycle';

describe('content pill lifecycle', () => {
  it('treats query/hash SPA changes as a new route', () => {
    expect(routeSignature({ pathname: '/problems/two-sum', search: '?tab=code', hash: '#editor' }))
      .toBe('/problems/two-sum?tab=code#editor');
    expect(routeSignature({ pathname: '/problems/two-sum', search: '?tab=code', hash: '#editor' }))
      .not.toBe(routeSignature({ pathname: '/problems/two-sum', search: '?tab=discussion', hash: '#editor' }));
  });

  it('does not treat query/hash churn as a new logical problem visit', () => {
    expect(isNewLogicalProblem({ previousProblem: 'two-sum', nextProblem: 'two-sum', previousPlatform: 'leetcode', nextPlatform: 'leetcode' })).toBe(false);
    expect(isNewLogicalProblem({ previousProblem: 'two-sum', nextProblem: 'three-sum', previousPlatform: 'leetcode', nextPlatform: 'leetcode' })).toBe(true);
    expect(isNewLogicalProblem({ previousProblem: 'two-sum', nextProblem: 'two-sum', previousPlatform: 'leetcode', nextPlatform: 'code360' })).toBe(true);
  });

  it('limits hover expansion to the idle, non-recovery pill', () => {
    expect(canUsePillHover('idle', undefined)).toBe(true);
    expect(canUsePillHover('syncing', undefined)).toBe(false);
    expect(canUsePillHover('already-solved', undefined)).toBe(false);
    expect(canUsePillHover('idle', 'repository')).toBe(false);
  });

  it('remounts when a native DOM replacement removed the pill', () => {
    expect(shouldRemountPill({ routeChanged: false, replacedHeader: false, newlyMatched: false, pillMissing: true })).toBe(true);
    expect(shouldRemountPill({ routeChanged: false, replacedHeader: false, newlyMatched: false, pillMissing: false })).toBe(false);
  });

  it('repairs a detached LeetCode pill without remounting connected pills', () => {
    expect(shouldRepairDetachedPill({ routeChanged: false, pillPresent: true, pillConnected: false })).toBe(true);
    expect(shouldRepairDetachedPill({ routeChanged: false, pillPresent: false, pillConnected: false })).toBe(true);
    expect(shouldRepairDetachedPill({ routeChanged: true, pillPresent: true, pillConnected: true })).toBe(true);
    expect(shouldRepairDetachedPill({ routeChanged: false, pillPresent: true, pillConnected: true })).toBe(false);
  });

  it('rejects stale capture-state responses after a route change or remount', () => {
    expect(isCurrentLifecycleRequest({ request: 2, currentRequest: 2, route: '/b', currentRoute: '/b' })).toBe(true);
    expect(isCurrentLifecycleRequest({ request: 1, currentRequest: 2, route: '/a', currentRoute: '/b' })).toBe(false);
    expect(isCurrentLifecycleRequest({ request: 2, currentRequest: 2, route: '/a', currentRoute: '/b' })).toBe(false);
  });

  it('keeps the trailing remount when mutations arrive during a scheduled frame', () => {
    const callbacks: FrameRequestCallback[] = [];
    const requestFrame = vi.fn((callback: FrameRequestCallback) => {
      callbacks.push(callback);
      return callbacks.length;
    });
    const remount = vi.fn(() => {
      if (remount.mock.calls.length === 1) schedule();
    });
    const schedule = createTrailingFrameScheduler(remount, requestFrame);
    schedule();
    schedule();
    callbacks.shift()?.(0);
    expect(remount).toHaveBeenCalledTimes(1);
    callbacks.shift()?.(16);
    expect(remount).toHaveBeenCalledTimes(2);
  });
});
