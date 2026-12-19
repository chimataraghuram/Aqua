import { describe, expect, it } from 'vitest';
import {
  createSeasonalThemeMonitor,
  getMidnightCelebrationTime,
  getNextLocalMidnight,
  getNextSeasonalCheckTime,
  getNextSeasonalTransition,
  getSeasonalWindows,
  isSeasonalEventActive,
  localDateFromParts,
  resolveActiveSeasonalEvent,
  shouldTriggerMidnightCelebration,
} from '../src/frontend/components/winter/seasonal/engine';
import {
  BUILT_IN_SEASONAL_EVENTS,
  CHRISTMAS_WINTER_2026,
  NEW_YEAR_2027,
} from '../src/frontend/components/winter/seasonal/registry';
import type { SeasonalEvent } from '../src/frontend/components/winter/seasonal/types';

const local = (
  year: number,
  month: number,
  day: number,
  hour = 0,
  minute = 0,
  second = 0,
  millisecond = 0,
) => new Date(year, month - 1, day, hour, minute, second, millisecond);

const makeEvent = (overrides: Partial<SeasonalEvent> = {}): SeasonalEvent => ({
  id: 'test-event',
  name: 'Test Event',
  type: 'winter',
  enabled: true,
  priority: 10,
  schedule: {
    timeZone: 'local',
    start: { year: 2026, month: 12, day: 1, hour: 0 },
    end: { year: 2027, month: 1, day: 2, hour: 0 },
  },
  effect: { preset: 'winter-snow', enabled: true },
  particles: {
    densityScale: 1,
    budgets: {
      popup: { min: 1, max: 10, areaPerParticle: 1000 },
      page: { min: 1, max: 10, areaPerParticle: 1000 },
    },
    sizeScale: 1,
    speedScale: 1,
    driftScale: 1,
    opacityScale: 1,
    windStrength: 1,
  },
  interaction: {
    airborneWind: true,
    pointerRadiusScale: 1,
    scatterStrength: 1,
    windStrength: 1,
    damping: 2,
    brushing: true,
    brushRadius: 10,
    brushStrength: 1,
    fragmentGravity: 200,
    fragmentDrift: 1,
    maxFragments: 100,
  },
  accumulation: {
    enabled: true,
    initialAmount: 0.5,
    rampSeconds: 20,
    regrowPerSecond: 0.08,
    maxHeightScale: 1,
  },
  accessibility: {
    respectsReducedMotion: true,
    reducedMotionMode: 'static',
    disablePointerInteraction: true,
  },
  ...overrides,
});

describe('Christmas Winter 2026 schedule', () => {
  it('registers the requested event metadata and fixed-year window', () => {
    expect(CHRISTMAS_WINTER_2026).toMatchObject({
      id: 'christmas-winter-2026',
      name: 'Christmas Winter Edition',
      type: 'winter',
      enabled: true,
    });
    expect(CHRISTMAS_WINTER_2026.schedule.timeZone).toBe('local');
    expect(CHRISTMAS_WINTER_2026.schedule.autoActivate).toBe(true);
    expect(CHRISTMAS_WINTER_2026.schedule.autoExpire).toBe(true);
    expect(CHRISTMAS_WINTER_2026.schedule.start).toMatchObject({
      year: 2026,
      month: 12,
      day: 19,
      hour: 0,
      minute: 0,
      second: 0,
      millisecond: 0,
    });
    expect(CHRISTMAS_WINTER_2026.schedule.end).toMatchObject({
      year: 2026,
      month: 12,
      day: 31,
      hour: 0,
      minute: 0,
      second: 0,
      millisecond: 0,
    });
    expect(CHRISTMAS_WINTER_2026.schedule.recurrence).toBeUndefined();
    expect(BUILT_IN_SEASONAL_EVENTS).toHaveLength(2);
    expect(Object.isFrozen(BUILT_IN_SEASONAL_EVENTS)).toBe(true);
    expect(BUILT_IN_SEASONAL_EVENTS[0]).toBe(CHRISTMAS_WINTER_2026);
    expect(BUILT_IN_SEASONAL_EVENTS[1]).toBe(NEW_YEAR_2027);
  });

  it('activates at local midnight on Dec 19 and stays active through Dec 30', () => {
    expect(isSeasonalEventActive(CHRISTMAS_WINTER_2026, local(2026, 12, 18, 23, 59, 59, 999))).toBe(false);
    expect(isSeasonalEventActive(CHRISTMAS_WINTER_2026, local(2026, 12, 19, 0, 0, 0, 0))).toBe(true);
    expect(isSeasonalEventActive(CHRISTMAS_WINTER_2026, local(2026, 12, 25, 12, 0))).toBe(true);
    expect(isSeasonalEventActive(CHRISTMAS_WINTER_2026, local(2026, 12, 30, 23, 59, 59, 999))).toBe(true);
  });

  it('expires precisely at midnight when Dec 31 begins and restores original appearance', () => {
    expect(isSeasonalEventActive(CHRISTMAS_WINTER_2026, local(2026, 12, 31, 0, 0, 0, 0))).toBe(false);
    expect(isSeasonalEventActive(CHRISTMAS_WINTER_2026, local(2026, 12, 31, 12, 0))).toBe(false);
    expect(isSeasonalEventActive(CHRISTMAS_WINTER_2026, local(2027, 1, 1, 0, 0))).toBe(false);
    expect(resolveActiveSeasonalEvent(BUILT_IN_SEASONAL_EVENTS, local(2026, 12, 31, 0, 0))?.id).toBe(
      'new-year-2027',
    );
    expect(resolveActiveSeasonalEvent(BUILT_IN_SEASONAL_EVENTS, local(2027, 1, 1, 0, 0))?.id).toBe(
      'new-year-2027',
    );
  });

  it('does not repeat in later years without explicit recurrence', () => {
    expect(isSeasonalEventActive(CHRISTMAS_WINTER_2026, local(2027, 12, 20))).toBe(false);
    expect(isSeasonalEventActive(CHRISTMAS_WINTER_2026, local(2028, 12, 25))).toBe(false);
    expect(isSeasonalEventActive(CHRISTMAS_WINTER_2026, local(2030, 12, 19, 0, 0))).toBe(false);
    expect(getSeasonalWindows(CHRISTMAS_WINTER_2026, 2030)).toEqual([
      { start: local(2026, 12, 19), end: local(2026, 12, 31) },
    ]);
  });
});

describe('seasonal registry selection and scheduling', () => {
  it('supports explicitly configured yearly recurrence with optional year range', () => {
    const recurring = makeEvent({
      id: 'recurring-winter',
      schedule: {
        timeZone: 'local',
        start: { year: 2027, month: 12, day: 20 },
        end: { year: 2027, month: 12, day: 27 },
        recurrence: { frequency: 'yearly', fromYear: 2027, throughYear: 2028 },
      },
    });
    expect(isSeasonalEventActive(recurring, local(2026, 12, 22))).toBe(false);
    expect(isSeasonalEventActive(recurring, local(2027, 12, 22))).toBe(true);
    expect(isSeasonalEventActive(recurring, local(2028, 12, 22))).toBe(true);
    expect(isSeasonalEventActive(recurring, local(2029, 12, 22))).toBe(false);
  });

  it('handles recurring windows that cross New Year', () => {
    const crossYear = makeEvent({
      id: 'cross-year',
      schedule: {
        timeZone: 'local',
        start: { year: 2027, month: 12, day: 30 },
        end: { year: 2027, month: 1, day: 2 },
        recurrence: { frequency: 'yearly', fromYear: 2027 },
      },
    });
    expect(isSeasonalEventActive(crossYear, local(2026, 12, 31))).toBe(false);
    expect(isSeasonalEventActive(crossYear, local(2027, 12, 31))).toBe(true);
    expect(isSeasonalEventActive(crossYear, local(2028, 1, 1))).toBe(true);
    expect(isSeasonalEventActive(crossYear, local(2028, 1, 2))).toBe(false);
    expect(isSeasonalEventActive(crossYear, local(2029, 12, 31))).toBe(true);
    expect(isSeasonalEventActive(crossYear, local(2030, 1, 1))).toBe(true);
  });

  it('selects only one overlapping theme by priority, deterministically', () => {
    const low = makeEvent({ id: 'low', priority: 10 });
    const high = makeEvent({ id: 'high-priority', priority: 50 });
    const medium = makeEvent({ id: 'medium', priority: 20 });
    const at = local(2026, 12, 20, 12);
    expect(resolveActiveSeasonalEvent([low, high, medium], at)?.id).toBe('high-priority');
    expect(resolveActiveSeasonalEvent([medium, low, high], at)?.id).toBe('high-priority');

    const tieA = makeEvent({ id: 'alpha', priority: 30 });
    const tieB = makeEvent({ id: 'beta', priority: 30 });
    expect(resolveActiveSeasonalEvent([tieB, tieA], at)?.id).toBe('alpha');
    expect(resolveActiveSeasonalEvent([tieA, tieB], at)?.id).toBe('alpha');
  });

  it('ignores disabled events and disabled effects', () => {
    const at = local(2026, 12, 20, 12);
    expect(resolveActiveSeasonalEvent([makeEvent({ id: 'off', enabled: false })], at)).toBeNull();
    expect(
      resolveActiveSeasonalEvent(
        [makeEvent({ id: 'effect-off', effect: { preset: 'winter-snow', enabled: false } })],
        at,
      ),
    ).toBeNull();
    expect(
      resolveActiveSeasonalEvent(
        [makeEvent({ id: 'inactive-window', schedule: {
          timeZone: 'local',
          start: { year: 2026, month: 1, day: 1 },
          end: { year: 2026, month: 1, day: 5 },
        } })],
        at,
      ),
    ).toBeNull();
    expect(
      resolveActiveSeasonalEvent(
        [makeEvent({ id: 'manual-only', schedule: {
          timeZone: 'local',
          start: { year: 2026, month: 12, day: 1 },
          end: { year: 2027, month: 1, day: 2 },
          autoActivate: false,
        } })],
        at,
      ),
    ).toBeNull();
    const noAutoExpire = makeEvent({
      id: 'no-auto-expire',
      schedule: {
        timeZone: 'local',
        start: { year: 2026, month: 12, day: 1 },
        end: { year: 2026, month: 12, day: 2 },
        autoExpire: false,
      },
    });
    expect(isSeasonalEventActive(noAutoExpire, local(2026, 12, 20))).toBe(true);
    expect(getNextSeasonalTransition([noAutoExpire], local(2026, 12, 20))).toBeNull();
  });

  it('computes exact transition checks without polling', () => {
    const before = local(2026, 12, 18, 10);
    const during = local(2026, 12, 19, 10);
    const lastMoment = local(2026, 12, 30, 23, 59, 59, 500);
    const after = local(2026, 12, 31, 0, 0, 0, 1);

    expect(getNextSeasonalTransition(BUILT_IN_SEASONAL_EVENTS, before)).toEqual(local(2026, 12, 19));
    expect(getNextSeasonalTransition(BUILT_IN_SEASONAL_EVENTS, during)).toEqual(local(2026, 12, 31));
    expect(getNextSeasonalTransition(BUILT_IN_SEASONAL_EVENTS, lastMoment)).toEqual(local(2026, 12, 31));
    expect(getNextSeasonalTransition(BUILT_IN_SEASONAL_EVENTS, after)).toEqual(local(2027, 1, 4));
    expect(getNextLocalMidnight(during)).toEqual(local(2026, 12, 20));
    expect(getNextSeasonalCheckTime(BUILT_IN_SEASONAL_EVENTS, before)).toEqual(local(2026, 12, 19));
    expect(getNextSeasonalCheckTime(BUILT_IN_SEASONAL_EVENTS, during)).toEqual(local(2026, 12, 20));
    expect(getNextSeasonalCheckTime(BUILT_IN_SEASONAL_EVENTS, lastMoment)).toEqual(local(2026, 12, 31));
  });

  it('local date conversion preserves local wall-clock parts', () => {
    const date = localDateFromParts({ year: 2026, month: 12, day: 30, hour: 23, minute: 59, second: 58 });
    expect([
      date.getFullYear(), date.getMonth() + 1, date.getDate(),
      date.getHours(), date.getMinutes(), date.getSeconds(),
    ]).toEqual([2026, 12, 30, 23, 59, 58]);
  });

  it('monitor emits on init and boundary transitions, then cleans up timers', () => {
    let now = local(2026, 12, 19, 12);
    const timers = new Map<number, { callback: () => void; delay: number }>();
    let nextId = 1;
    const scheduledDelays: number[] = [];
    const changes: Array<string | null> = [];
    const monitor = createSeasonalThemeMonitor({
      now: () => now,
      onThemeChange: (theme) => changes.push(theme?.id ?? null),
      setTimeout: (callback, delay) => {
        const id = nextId++;
        timers.set(id, { callback, delay });
        scheduledDelays.push(delay);
        return id;
      },
      clearTimeout: (handle) => {
        timers.delete(handle as number);
      },
    });

    monitor.start();
    expect(changes).toEqual(['christmas-winter-2026']);
    expect(timers.size).toBe(1);
    // Next check is the local midnight boundary; no continuous polling.
    expect(scheduledDelays[0]).toBe(12 * 60 * 60 * 1000);

    monitor.refresh();
    expect(changes).toEqual(['christmas-winter-2026']);
    expect(timers.size).toBe(1);

    // Simulate time reaching the Christmas expiry / New Year start boundary.
    now = local(2026, 12, 31, 0, 0, 0, 0);
    let [dueId, due] = Array.from(timers.entries())[0];
    timers.delete(dueId); // one-shot timers remove themselves before firing
    due.callback();
    expect(changes).toEqual(['christmas-winter-2026', 'new-year-2027']);
    expect(timers.size).toBe(1);

    // At the New Year expiry, original appearance returns.
    now = local(2027, 1, 4, 0, 0, 0, 0);
    [dueId, due] = Array.from(timers.entries())[0];
    timers.delete(dueId);
    due.callback();
    expect(changes).toEqual(['christmas-winter-2026', 'new-year-2027', null]);
    expect(timers.size).toBe(1);

    monitor.dispose();
    expect(timers.size).toBe(0);
  });

  it('monitor activates at a scheduled start after starting inactive', () => {
    let now = local(2026, 12, 18, 23, 59, 59);
    let pending: (() => void) | null = null;
    const changes: Array<string | null> = [];
    const monitor = createSeasonalThemeMonitor({
      now: () => now,
      onThemeChange: (theme) => changes.push(theme?.id ?? null),
      setTimeout: (callback) => {
        pending = callback;
        return 1;
      },
      clearTimeout: () => {
        pending = null;
      },
    });
    monitor.start();
    expect(changes).toEqual([null]);
    expect(pending).toBeTypeOf('function');
    now = local(2026, 12, 19, 0, 0, 0, 0);
    pending!();
    expect(changes).toEqual([null, 'christmas-winter-2026']);
    monitor.dispose();
    expect(pending).toBeNull();
  });
});

describe('New Year 2027 Midnight Celebration schedule', () => {
  it('registers the requested New Year metadata and fixed-year window', () => {
    expect(NEW_YEAR_2027).toMatchObject({
      id: 'new-year-2027',
      name: 'Midnight Celebration Edition',
      type: 'new-year',
      enabled: true,
      effect: { preset: 'new-year-celebration', enabled: true },
    });
    expect(NEW_YEAR_2027.schedule.timeZone).toBe('local');
    expect(NEW_YEAR_2027.schedule.autoActivate).toBe(true);
    expect(NEW_YEAR_2027.schedule.autoExpire).toBe(true);
    expect(NEW_YEAR_2027.schedule.start).toMatchObject({
      year: 2026,
      month: 12,
      day: 31,
      hour: 0,
      minute: 0,
      second: 0,
      millisecond: 0,
    });
    expect(NEW_YEAR_2027.schedule.end).toMatchObject({
      year: 2027,
      month: 1,
      day: 4,
      hour: 0,
      minute: 0,
      second: 0,
      millisecond: 0,
    });
    expect(NEW_YEAR_2027.schedule.recurrence).toBeUndefined();
    expect(NEW_YEAR_2027.interaction.brushing).toBe(true);
    expect(NEW_YEAR_2027.accumulation.enabled).toBe(true);
    expect(NEW_YEAR_2027.accessibility.respectsReducedMotion).toBe(true);
    expect(NEW_YEAR_2027.midnightCelebration).toMatchObject({
      greeting: 'Happy New Year 2027',
      at: { year: 2027, month: 1, day: 1, hour: 0, minute: 0, second: 0, millisecond: 0 },
    });
  });

  it('takes over at Dec 31 local midnight and expires at Jan 4 local midnight', () => {
    expect(isSeasonalEventActive(NEW_YEAR_2027, local(2026, 12, 30, 23, 59, 59, 999))).toBe(false);
    expect(isSeasonalEventActive(NEW_YEAR_2027, local(2026, 12, 31, 0, 0, 0, 0))).toBe(true);
    expect(isSeasonalEventActive(NEW_YEAR_2027, local(2027, 1, 1, 0, 0, 0, 0))).toBe(true);
    expect(isSeasonalEventActive(NEW_YEAR_2027, local(2027, 1, 3, 23, 59, 59, 999))).toBe(true);
    expect(isSeasonalEventActive(NEW_YEAR_2027, local(2027, 1, 4, 0, 0, 0, 0))).toBe(false);
    expect(resolveActiveSeasonalEvent(BUILT_IN_SEASONAL_EVENTS, local(2026, 12, 30, 23, 59, 59, 999))?.id).toBe(
      'christmas-winter-2026',
    );
    expect(resolveActiveSeasonalEvent(BUILT_IN_SEASONAL_EVENTS, local(2026, 12, 31, 0, 0, 0, 0))?.id).toBe(
      'new-year-2027',
    );
    expect(resolveActiveSeasonalEvent(BUILT_IN_SEASONAL_EVENTS, local(2027, 1, 4, 0, 0, 0, 0))).toBeNull();
    expect(getNextSeasonalTransition(BUILT_IN_SEASONAL_EVENTS, local(2026, 12, 31, 0, 0, 0, 0))).toEqual(
      local(2027, 1, 4),
    );
  });

  it('never repeats automatically in later years', () => {
    expect(isSeasonalEventActive(NEW_YEAR_2027, local(2027, 12, 31))).toBe(false);
    expect(isSeasonalEventActive(NEW_YEAR_2027, local(2028, 1, 1))).toBe(false);
    expect(isSeasonalEventActive(NEW_YEAR_2027, local(2028, 12, 31))).toBe(false);
    expect(resolveActiveSeasonalEvent(BUILT_IN_SEASONAL_EVENTS, local(2028, 1, 2))).toBeNull();
    expect(getSeasonalWindows(NEW_YEAR_2027, 2030)).toEqual([
      { start: local(2026, 12, 31), end: local(2027, 1, 4) },
    ]);
  });

  it('gates the one-shot midnight celebration to interfaces open across midnight', () => {
    expect(getMidnightCelebrationTime(NEW_YEAR_2027)).toEqual(local(2027, 1, 1, 0, 0, 0));
    const mounted = local(2026, 12, 31, 23, 59, 59, 500);
    expect(
      shouldTriggerMidnightCelebration(NEW_YEAR_2027, {
        mountedAt: mounted,
        now: local(2026, 12, 31, 23, 59, 59, 999),
      }),
    ).toBe(false);
    expect(
      shouldTriggerMidnightCelebration(NEW_YEAR_2027, {
        mountedAt: mounted,
        now: local(2027, 1, 1, 0, 0, 0, 250),
      }),
    ).toBe(true);
    expect(
      shouldTriggerMidnightCelebration(NEW_YEAR_2027, {
        mountedAt: mounted,
        now: local(2027, 1, 1, 0, 0, 5),
      }),
    ).toBe(true);
    // Opening a popup after midnight never replays the celebration.
    expect(
      shouldTriggerMidnightCelebration(NEW_YEAR_2027, {
        mountedAt: local(2027, 1, 1, 0, 0, 0, 0),
        now: local(2027, 1, 1, 0, 0, 1),
      }),
    ).toBe(false);
    expect(
      shouldTriggerMidnightCelebration(NEW_YEAR_2027, {
        mountedAt: mounted,
        now: local(2027, 1, 1, 0, 0, 11),
      }),
    ).toBe(false);
    expect(
      shouldTriggerMidnightCelebration(NEW_YEAR_2027, {
        mountedAt: mounted,
        now: local(2027, 1, 1, 0, 0, 1),
        hidden: true,
      }),
    ).toBe(false);
    expect(
      shouldTriggerMidnightCelebration(NEW_YEAR_2027, {
        mountedAt: mounted,
        now: local(2027, 1, 1, 0, 0, 1),
        alreadyCelebrated: true,
      }),
    ).toBe(false);
    expect(
      shouldTriggerMidnightCelebration(NEW_YEAR_2027, {
        mountedAt: mounted,
        now: local(2027, 1, 4, 0, 0, 1),
      }),
    ).toBe(false);
    expect(
      shouldTriggerMidnightCelebration(CHRISTMAS_WINTER_2026, {
        mountedAt: mounted,
        now: local(2027, 1, 1, 0, 0, 1),
      }),
    ).toBe(false);
  });
});
