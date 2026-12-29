import { afterEach, describe, expect, it, vi } from 'vitest';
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
  SANKRANTI_2027,
} from '../src/frontend/components/winter/seasonal/registry';
import {
  FESTIVAL_CALENDAR_FIRST_YEAR,
  FESTIVAL_CALENDAR_LAST_YEAR,
  getFestivalOccurrenceWindow,
  getFestivalWindowsForYear,
  isFestivalSupported,
  LUNAR_FESTIVAL_DATES,
  type LunarFestivalId,
} from '../src/frontend/components/winter/seasonal/festival-calendar';
import { BUNDLED_FESTIVAL_OCCURRENCES } from '../src/frontend/components/winter/seasonal/festival-calendar-data';
import { defaults, isMessage } from '../src/shared/types';
import {
  readSeasonalThemesLocal,
  readSeasonalThemesPreference,
  SEASONAL_THEMES_CHANGE_EVENT,
  SEASONAL_THEMES_STORAGE_KEY,
  subscribeSeasonalThemesPreference,
  writeSeasonalThemesLocal,
} from '../src/frontend/components/winter/seasonal/preference';
import type { SeasonalEvent } from '../src/frontend/components/winter/seasonal/types';
import {
  clampBurstDelta,
  FESTIVAL_CLICK_EFFECTS,
  FESTIVAL_GARLAND,
  isFestivalClickEligible,
  PAGE_DROP_LENGTHS,
  POPUP_DROP_LENGTHS,
  planPopupGarlandLayout,
} from '../src/frontend/components/winter/seasonal/corners';
import {
  BESPOKE_TOP_GARLAND,
  TOP_GARLAND_STYLES,
} from '../src/frontend/components/winter/seasonal/top-garland';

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
    expect(BUILT_IN_SEASONAL_EVENTS).toHaveLength(24);
    expect(Object.isFrozen(BUILT_IN_SEASONAL_EVENTS)).toBe(true);
    expect(BUILT_IN_SEASONAL_EVENTS[0]).toBe(CHRISTMAS_WINTER_2026);
    expect(BUILT_IN_SEASONAL_EVENTS[1]).toBe(NEW_YEAR_2027);
    expect(BUILT_IN_SEASONAL_EVENTS[2]).toBe(SANKRANTI_2027);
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
      greeting: '🎉 Happy New Year 2027 🎆',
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
    // The legacy fixed event never repeats; the annual New Year theme takes over.
    expect(resolveActiveSeasonalEvent(BUILT_IN_SEASONAL_EVENTS, local(2028, 1, 2))?.id).toBe(
      'annual-new-year',
    );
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

describe('annual seasonal theme system', () => {
  const byId = (id: string) => {
    const event = BUILT_IN_SEASONAL_EVENTS.find((item) => item.id === id);
    if (!event) throw new Error(`Missing seasonal event ${id}`);
    return event;
  };

  it('automatically activates New Year Dec 30 through Jan 3 and Christmas Dec 23–27 in future years', () => {
    const newYear = byId('annual-new-year');
    expect(isSeasonalEventActive(newYear, local(2027, 12, 30, 23, 59, 59, 999))).toBe(true);
    expect(isSeasonalEventActive(newYear, local(2027, 12, 31, 0, 0))).toBe(true);
    expect(isSeasonalEventActive(newYear, local(2028, 1, 1, 0, 0))).toBe(true);
    expect(isSeasonalEventActive(newYear, local(2028, 1, 2, 23, 59, 59, 999))).toBe(true);
    expect(isSeasonalEventActive(newYear, local(2028, 1, 3, 0, 0))).toBe(true);
    expect(isSeasonalEventActive(newYear, local(2028, 1, 4, 0, 0))).toBe(false);
    // Non-leap and leap future years both follow the same fixed Gregorian rule.
    expect(isSeasonalEventActive(newYear, local(2029, 12, 31, 0, 0))).toBe(true);
    expect(isSeasonalEventActive(newYear, local(2030, 1, 2, 12, 0))).toBe(true);
    expect(isSeasonalEventActive(newYear, local(2030, 1, 3, 0, 0))).toBe(true);
    expect(isSeasonalEventActive(newYear, local(2030, 1, 4, 0, 0))).toBe(false);
    expect(isSeasonalEventActive(newYear, local(2032, 12, 31, 0, 0))).toBe(true);
    expect(resolveActiveSeasonalEvent(BUILT_IN_SEASONAL_EVENTS, local(2028, 1, 1))?.id).toBe(
      'annual-new-year',
    );
    expect(newYear.greeting).toBe('🎉 Happy New Year 🎆');
    expect(newYear.midnightCelebration).toBeUndefined();

    const christmas = byId('annual-christmas');
    expect(isSeasonalEventActive(christmas, local(2027, 12, 19, 23, 59, 59, 999))).toBe(false);
    expect(isSeasonalEventActive(christmas, local(2027, 12, 23, 0, 0))).toBe(true);
    expect(isSeasonalEventActive(christmas, local(2027, 12, 27, 23, 59, 59, 999))).toBe(true);
    expect(isSeasonalEventActive(christmas, local(2027, 12, 28, 0, 0))).toBe(false);
    expect(isSeasonalEventActive(christmas, local(2028, 2, 29, 12, 0))).toBe(false);
    expect(isSeasonalEventActive(christmas, local(2028, 12, 25, 12, 0))).toBe(true);
    expect(isSeasonalEventActive(christmas, local(2030, 12, 23, 0, 0))).toBe(true);
    expect(christmas.greeting).toBe('🎄 Merry Christmas 🎅');
  });

  it('keeps legacy fixed events authoritative during their original windows', () => {
    expect(resolveActiveSeasonalEvent(BUILT_IN_SEASONAL_EVENTS, local(2026, 12, 25))?.id).toBe(
      'christmas-winter-2026',
    );
    expect(resolveActiveSeasonalEvent(BUILT_IN_SEASONAL_EVENTS, local(2027, 1, 15))?.id).toBe(
      'sankranti-2027',
    );
    expect(resolveActiveSeasonalEvent(BUILT_IN_SEASONAL_EVENTS, local(2027, 12, 31))?.id).toBe(
      'annual-new-year',
    );
    expect(resolveActiveSeasonalEvent(BUILT_IN_SEASONAL_EVENTS, local(2027, 12, 25))?.id).toBe(
      'annual-christmas',
    );
  });

  it('uses exact Indian panchang windows for every lunar festival', () => {
    expect(getFestivalOccurrenceWindow('sankranti', 2026)).toEqual({
      start: local(2026, 1, 13),
      end: local(2026, 1, 17),
    });
    expect(getFestivalOccurrenceWindow('sankranti', 2027)).toEqual({
      start: local(2027, 1, 14),
      end: local(2027, 1, 18),
    });
    expect(getFestivalOccurrenceWindow('maha-shivaratri', 2027)).toEqual({
      start: local(2027, 3, 5),
      end: local(2027, 3, 7),
    });
    expect(getFestivalOccurrenceWindow('holi', 2027)).toEqual({
      start: local(2027, 3, 22),
      end: local(2027, 3, 25),
    });
    expect(getFestivalOccurrenceWindow('ugadi', 2027)).toEqual({
      start: local(2027, 4, 6),
      end: local(2027, 4, 8),
    });
    expect(getFestivalOccurrenceWindow('rama-navami', 2027)).toEqual({
      start: local(2027, 4, 14),
      end: local(2027, 4, 16),
    });
    expect(getFestivalOccurrenceWindow('raksha-bandhan', 2027)).toEqual({
      start: local(2027, 8, 16),
      end: local(2027, 8, 18),
    });
    expect(getFestivalOccurrenceWindow('janmashtami', 2027)).toEqual({
      start: local(2027, 8, 24),
      end: local(2027, 8, 26),
    });
    expect(getFestivalOccurrenceWindow('ganesh-chaturthi', 2027)).toEqual({
      start: local(2027, 9, 4),
      end: local(2027, 9, 7),
    });
    expect(getFestivalOccurrenceWindow('navaratri', 2027)).toEqual({
      start: local(2027, 9, 30),
      end: local(2027, 10, 9),
    });
    expect(getFestivalOccurrenceWindow('dussehra', 2027)).toEqual({
      start: local(2027, 10, 9),
      end: local(2027, 10, 10),
    });
    expect(getFestivalOccurrenceWindow('diwali', 2027)).toEqual({
      start: local(2027, 10, 27),
      end: local(2027, 11, 1),
    });
  });

  it('moves lunar festival dates correctly across future years and leap years', () => {
    const holi = byId('annual-holi');
    expect(isSeasonalEventActive(holi, local(2026, 3, 4, 12))).toBe(true);
    expect(isSeasonalEventActive(holi, local(2027, 3, 4, 12))).toBe(false);
    expect(isSeasonalEventActive(holi, local(2027, 3, 23, 12))).toBe(true);
    expect(isSeasonalEventActive(holi, local(2028, 2, 29, 12))).toBe(false);
    expect(isSeasonalEventActive(holi, local(2028, 3, 10, 0, 0))).toBe(true);
    expect(isSeasonalEventActive(holi, local(2028, 3, 12, 23, 59, 59, 999))).toBe(true);
    expect(isSeasonalEventActive(holi, local(2028, 3, 13, 0, 0))).toBe(false);

    const diwali = byId('annual-diwali');
    expect(isSeasonalEventActive(diwali, local(2028, 10, 17, 12))).toBe(true);
    expect(isSeasonalEventActive(diwali, local(2029, 10, 17, 12))).toBe(false);
    expect(isSeasonalEventActive(diwali, local(2029, 11, 5, 12))).toBe(true);
    expect(isSeasonalEventActive(diwali, local(2031, 11, 14, 12))).toBe(true);
  });

  it('keeps Navaratri and Dussehra greetings distinct across the festival boundary', () => {
    expect(resolveActiveSeasonalEvent(BUILT_IN_SEASONAL_EVENTS, local(2026, 10, 19, 23, 59, 59, 999))?.id).toBe(
      'annual-navaratri',
    );
    expect(resolveActiveSeasonalEvent(BUILT_IN_SEASONAL_EVENTS, local(2026, 10, 20, 0, 0))?.id).toBe(
      'annual-dussehra',
    );
    expect(byId('annual-navaratri').greeting).toBe('🪔 Happy Navaratri 💃');
    expect(byId('annual-dussehra').greeting).toBe('🏹 Happy Dussehra 🌼');
    expect(isSeasonalEventActive(byId('annual-dussehra'), local(2026, 10, 21, 0, 0))).toBe(false);
  });

  it('resolves every v2.0 addition on its own day, including Diwali-window overlaps', () => {
    const cases: Array<[Date, string, string]> = [
      [local(2027, 1, 26, 12), 'annual-republic-day', 'republic-day'],
      [local(2027, 8, 15, 12), 'annual-independence-day', 'independence-day'],
      [local(2027, 3, 10, 12), 'annual-eid-ul-fitr', 'eid-ul-fitr'],
      [local(2027, 5, 20, 12), 'annual-buddha-purnima', 'buddha-purnima'],
      [local(2027, 9, 12, 12), 'annual-onam', 'onam'],
      [local(2026, 11, 8, 12), 'annual-diwali', 'diwali'],
      [local(2026, 11, 10, 12), 'annual-govardhan-puja', 'govardhan-puja'],
      [local(2026, 11, 11, 12), 'annual-bhai-dooj', 'bhai-dooj'],
      [local(2027, 11, 14, 12), 'annual-childrens-day', 'children-day'],
      // 2027 puts Govardhan Puja and Bhai Dooj inside Diwali's five-day window.
      [local(2027, 10, 29, 12), 'annual-diwali', 'diwali'],
      [local(2027, 10, 30, 12), 'annual-govardhan-puja', 'govardhan-puja'],
      [local(2027, 10, 31, 12), 'annual-bhai-dooj', 'bhai-dooj'],
    ];
    for (const [at, id, festival] of cases) {
      const resolved = resolveActiveSeasonalEvent(BUILT_IN_SEASONAL_EVENTS, at);
      expect(resolved?.id, `${festival} @ ${at.toISOString()}`).toBe(id);
      expect(resolved?.festival).toBe(festival);
    }
    // Fixed-date additions recur for future years.
    expect(resolveActiveSeasonalEvent(BUILT_IN_SEASONAL_EVENTS, local(2035, 1, 26, 12))?.festival).toBe('republic-day');
    expect(resolveActiveSeasonalEvent(BUILT_IN_SEASONAL_EVENTS, local(2035, 8, 15, 12))?.festival).toBe('independence-day');
    expect(resolveActiveSeasonalEvent(BUILT_IN_SEASONAL_EVENTS, local(2035, 11, 14, 12))?.festival).toBe('children-day');
  });

  it('uses the bundled calendar through 2050 without guessing dates', () => {
    expect(getFestivalOccurrenceWindow('ugadi', 2028)).not.toBeNull();
    expect(getFestivalOccurrenceWindow('ugadi', 2029)).not.toBeNull();
    expect(getFestivalOccurrenceWindow('ugadi', 2030)).not.toBeNull();
    expect(getFestivalOccurrenceWindow('ugadi', 2031)).not.toBeNull();
    expect(getFestivalOccurrenceWindow('maha-shivaratri', 2031)).not.toBeNull();
    expect(isSeasonalEventActive(byId('annual-ugadi'), local(2028, 3, 27, 12))).toBe(true);
    expect(isSeasonalEventActive(byId('annual-maha-shivaratri'), local(2031, 2, 20, 12))).toBe(true);
    expect(getFestivalOccurrenceWindow('ugadi', 2032)).not.toBeNull();
    expect(getFestivalOccurrenceWindow('maha-shivaratri', 2032)).not.toBeNull();
    expect(getSeasonalWindows(byId('annual-diwali'), 2033).length).toBeGreaterThan(0);
    expect(isSeasonalEventActive(byId('annual-diwali'), local(2032, 11, 1, 12))).toBe(true);
    expect(isFestivalSupported('ugadi')).toBe(true);
    expect(isFestivalSupported('maha-shivaratri')).toBe(true);
    // Fixed-date themes continue to repeat for every future year.
    expect(isSeasonalEventActive(byId('annual-christmas'), local(2040, 12, 25))).toBe(true);
    expect(isSeasonalEventActive(byId('annual-new-year'), local(2041, 1, 1))).toBe(true);
  });

  it('only ships a verified local date table within its supported range', () => {
    const ids = Object.keys(LUNAR_FESTIVAL_DATES) as LunarFestivalId[];
    expect(ids).toHaveLength(16);
    expect(FESTIVAL_CALENDAR_FIRST_YEAR).toBe(2026);
    expect(FESTIVAL_CALENDAR_LAST_YEAR).toBe(2050);
    for (const id of ids) {
      const years = Object.keys(LUNAR_FESTIVAL_DATES[id]).map(Number);
      expect(Math.min(...years)).toBeGreaterThanOrEqual(FESTIVAL_CALENDAR_FIRST_YEAR);
      expect(Math.max(...years)).toBeLessThanOrEqual(2031);
    }
    expect(getFestivalWindowsForYear('diwali', 2031).length).toBeGreaterThan(0);
    expect(getFestivalWindowsForYear('diwali', 2035).length).toBeGreaterThan(0);
  });

  it('exposes the complete bundled audit range', async () => {
    const calendar = await import('../src/frontend/components/winter/seasonal/festival-calendar');
    const coverage = calendar.festivalCalendarCoverage();
    expect(coverage.lastVerifiedYear).toBe(2050);
    expect(coverage.requestedLastYear).toBe(2050);
    expect(coverage.unsupportedYears).toEqual([]);
  });

  it('covers the supplied 20-festival projection through 2050 with inclusive activation boundaries', () => {
    const localKey = (date: Date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
    expect(BUNDLED_FESTIVAL_OCCURRENCES).toHaveLength(481);
    expect(new Set(BUNDLED_FESTIVAL_OCCURRENCES.map((item) => item.festivalId)).size).toBe(20);
    for (const item of BUNDLED_FESTIVAL_OCCURRENCES.filter((entry) => entry.year === 2050)) {
      const window = getFestivalOccurrenceWindow(item.festivalId as LunarFestivalId, item.year);
      expect(window).not.toBeNull();
      expect(localKey(window!.start)).toBe(item.activationStart);
      const inclusiveEnd = localKey(new Date(window!.end.getTime() - 86_400_000));
      expect(inclusiveEnd).toBe(item.activationEnd);
    }
  });

  it('registers all expected festival greetings and excludes unsupported festivals', () => {
    const annualFestivals = BUILT_IN_SEASONAL_EVENTS.filter((event) => event.schedule.festival);
    expect(annualFestivals).toHaveLength(16);
    const expectedGreetings: Record<LunarFestivalId, string> = {
      sankranti: '🪁 Happy Sankranti & Pongal 🌾',
      'maha-shivaratri': '🔱 Happy Maha Shivaratri 🌙',
      holi: '🌈 Happy Holi 🎨',
      ugadi: '🌿 Happy Ugadi 🥭',
      'rama-navami': '🪔 Happy Sri Rama Navami 🏹',
      'raksha-bandhan': '🧵 Happy Raksha Bandhan 💝',
      janmashtami: '🦚 Happy Janmashtami 🪈',
      'ganesh-chaturthi': '🐘 Happy Ganesh Chaturthi 🪔',
      navaratri: '🪔 Happy Navaratri 💃',
      dussehra: '🏹 Happy Dussehra 🌼',
      diwali: '🪔 Happy Diwali ✨',
      'eid-ul-fitr': '🌙 Eid Mubarak 🏮',
      'buddha-purnima': '🪷 Happy Buddha Purnima 🪷',
      onam: '🚣 Happy Onam 🌼',
      'govardhan-puja': '🏔️ Happy Govardhan Puja 🌿',
      'bhai-dooj': '🪔 Happy Bhai Dooj 🪔',
    };
    for (const event of annualFestivals) {
      const festival = event.schedule.festival as LunarFestivalId;
      expect(event.enabled).toBe(true);
      expect(event.effect.enabled).toBe(true);
      expect(event.effect.preset).toBe(
        festival === 'sankranti' ? 'sankranti-harvest' : 'festival',
      );
      expect(event.greeting).toBe(expectedGreetings[festival]);
      expect(event.accessibility.respectsReducedMotion).toBe(true);
      expect(event.particles.budgets.popup.max).toBeLessThan(event.particles.budgets.page.max);
    }
    const ages = annualFestivals.map((event) => event.priority);
    expect(new Set(ages).size).toBe(ages.length);
    const serialized = JSON.stringify(BUILT_IN_SEASONAL_EVENTS).toLowerCase();
    for (const excluded of ['bakrid', 'good-friday']) {
      expect(serialized).not.toContain(excluded);
    }
  });

  it('uses the next start boundary across December–January and future festival dates', () => {
    expect(getNextSeasonalTransition(BUILT_IN_SEASONAL_EVENTS, local(2027, 12, 30, 23, 59))).toEqual(
      local(2028, 1, 4),
    );
    expect(getNextSeasonalTransition(BUILT_IN_SEASONAL_EVENTS, local(2028, 10, 14, 12))).toEqual(
      local(2028, 10, 15),
    );
    expect(getNextSeasonalTransition(BUILT_IN_SEASONAL_EVENTS, local(2028, 10, 19, 12))).toEqual(
      local(2028, 10, 20),
    );
    expect(getNextSeasonalTransition(BUILT_IN_SEASONAL_EVENTS, local(2028, 10, 20, 0, 0))).not.toEqual(
      local(2028, 10, 20, 0, 0),
    );
    expect(resolveActiveSeasonalEvent(BUILT_IN_SEASONAL_EVENTS, local(2028, 1, 3, 0, 0))?.id).toBe('annual-new-year');
  });

  it('validates and defaults the Seasonal Themes preference in shared settings', () => {
    expect(defaults.seasonalThemes).toBe(true);
    expect(isMessage({ type: 'SAVE_APPEARANCE', seasonalThemes: false })).toBe(true);
    expect(isMessage({ type: 'SAVE_APPEARANCE', darkMode: true, seasonalThemes: true })).toBe(true);
    expect(isMessage({ type: 'SAVE_APPEARANCE' })).toBe(false);
    expect(isMessage({ type: 'SAVE_APPEARANCE', seasonalThemes: 'off' })).toBe(false);
    expect(isMessage({ type: 'SAVE_APPEARANCE', darkMode: true })).toBe(true);
  });
});

describe('Seasonal Themes preference persistence', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  function fakeWindow(initial: Record<string, string> = {}) {
    const store = new Map<string, string>(Object.entries(initial));
    const listeners = new Map<string, Set<(event: unknown) => void>>();
    const win = {
      localStorage: {
        getItem: (key: string) => (store.has(key) ? store.get(key)! : null),
        setItem: (key: string, value: string) => {
          store.set(key, String(value));
        },
      },
      addEventListener: (type: string, listener: (event: unknown) => void) => {
        const set = listeners.get(type) ?? new Set();
        set.add(listener);
        listeners.set(type, set);
      },
      removeEventListener: (type: string, listener: (event: unknown) => void) => {
        listeners.get(type)?.delete(listener);
      },
      dispatchEvent: (event: { type: string }) => {
        for (const listener of listeners.get(event.type) ?? []) listener(event);
        return true;
      },
      emit: (type: string, event: unknown) => {
        for (const listener of listeners.get(type) ?? []) listener(event);
      },
      listenerCount: () => Array.from(listeners.values()).reduce((total, set) => total + set.size, 0),
      store,
    };
    return win;
  }

  class FakeCustomEvent {
    type: string;
    detail: unknown;
    constructor(type: string, init?: { detail?: unknown }) {
      this.type = type;
      this.detail = init?.detail;
    }
  }

  it('defaults to enabled, persists off/on locally, and accepts legacy values', () => {
    const win = fakeWindow();
    vi.stubGlobal('window', win);
    expect(readSeasonalThemesLocal()).toBe(true);
    writeSeasonalThemesLocal(false, false);
    expect(win.localStorage.getItem(SEASONAL_THEMES_STORAGE_KEY)).toBe('off');
    expect(readSeasonalThemesLocal()).toBe(false);
    writeSeasonalThemesLocal(true, false);
    expect(win.localStorage.getItem(SEASONAL_THEMES_STORAGE_KEY)).toBe('on');
    expect(readSeasonalThemesLocal()).toBe(true);

    for (const [value, expected] of [
      ['0', false],
      ['false', false],
      ['1', true],
      ['true', true],
      ['unknown', true],
    ] as const) {
      win.localStorage.setItem(SEASONAL_THEMES_STORAGE_KEY, value);
      expect(readSeasonalThemesLocal()).toBe(expected);
    }
  });

  it('dispatches and subscribes to immediate preference changes across components', () => {
    const win = fakeWindow();
    vi.stubGlobal('window', win);
    vi.stubGlobal('CustomEvent', FakeCustomEvent);
    const changes: boolean[] = [];
    const unsubscribe = subscribeSeasonalThemesPreference(value => changes.push(value));

    writeSeasonalThemesLocal(false);
    expect(changes).toEqual([false]);
    expect(readSeasonalThemesLocal()).toBe(false);
    expect(win.listenerCount()).toBeGreaterThan(0);

    // Cross-document storage events also sync the standalone mirror.
    win.store.set(SEASONAL_THEMES_STORAGE_KEY, 'on');
    win.emit('storage', { key: SEASONAL_THEMES_STORAGE_KEY });
    expect(changes).toEqual([false, true]);
    win.emit('storage', { key: 'unrelated' });
    expect(changes).toEqual([false, true]);

    unsubscribe();
    expect(win.listenerCount()).toBe(0);
    writeSeasonalThemesLocal(false);
    expect(changes).toEqual([false, true]);
  });

  it('prefers the canonical extension setting and follows chrome.storage changes', async () => {
    const win = fakeWindow({ [SEASONAL_THEMES_STORAGE_KEY]: 'on' });
    let canonical: boolean | undefined = false;
    const chromeListeners = new Set<
      (changes: Record<string, { newValue?: unknown }>, area: string) => void
    >();
    const chrome = {
      storage: {
        local: {
          get: (_key: string, callback: (items: Record<string, unknown>) => void) => {
            callback(canonical === undefined ? {} : { settings: { seasonalThemes: canonical } });
          },
        },
        onChanged: {
          addListener: (
            listener: (changes: Record<string, { newValue?: unknown }>, area: string) => void,
          ) => chromeListeners.add(listener),
          removeListener: (
            listener: (changes: Record<string, { newValue?: unknown }>, area: string) => void,
          ) => chromeListeners.delete(listener),
        },
      },
    };
    vi.stubGlobal('window', win);
    vi.stubGlobal('chrome', chrome);

    expect(await readSeasonalThemesPreference()).toBe(false);
    canonical = true;
    expect(await readSeasonalThemesPreference()).toBe(true);
    // If no setting has been stored yet, fall back to the local mirror.
    canonical = undefined;
    win.localStorage.setItem(SEASONAL_THEMES_STORAGE_KEY, 'off');
    expect(await readSeasonalThemesPreference()).toBe(false);

    const changes: boolean[] = [];
    const unsubscribe = subscribeSeasonalThemesPreference(value => changes.push(value));
    expect(chromeListeners.size).toBe(1);
    for (const listener of chromeListeners) {
      listener({ settings: { newValue: { seasonalThemes: true } } }, 'local');
      listener({ settings: { newValue: { seasonalThemes: false } } }, 'session');
      listener({ settings: { newValue: { darkMode: true } } }, 'local');
      listener({ settings: { newValue: undefined } }, 'local');
    }
    expect(changes).toEqual([true, false]);
    unsubscribe();
    expect(chromeListeners.size).toBe(0);

    // The custom event name stays stable for same-page subscribers.
    expect(SEASONAL_THEMES_CHANGE_EVENT).toBe('aqua:seasonal-themes-change');
  });

  it('defaults to enabled when local storage is unavailable', async () => {
    const win = fakeWindow();
    Object.defineProperty(win.localStorage, 'getItem', {
      value: () => {
        throw new Error('blocked');
      },
    });
    Object.defineProperty(win.localStorage, 'setItem', {
      value: () => {
        throw new Error('blocked');
      },
    });
    vi.stubGlobal('window', win);
    expect(readSeasonalThemesLocal()).toBe(true);
    expect(() => writeSeasonalThemesLocal(false, false)).not.toThrow();
    expect(await readSeasonalThemesPreference()).toBe(true);
  });
});

describe('festival coverage and popup garland placement', () => {
  const festivalIds = Array.from(
    new Set(
      BUILT_IN_SEASONAL_EVENTS.map((event) => event.festival).filter(
        (id): id is NonNullable<SeasonalEvent['festival']> => Boolean(id),
      ),
    ),
  ).sort();

  it('gives every registered festival its own particle vocabulary and 18–36px popup threads', () => {
    expect(festivalIds).toEqual(
      [
        'christmas',
        'republic-day',
        'independence-day',
        'children-day',
        'eid-ul-fitr',
        'buddha-purnima',
        'onam',
        'govardhan-puja',
        'bhai-dooj',
        'diwali',
        'dussehra',
        'ganesh-chaturthi',
        'holi',
        'janmashtami',
        'maha-shivaratri',
        'navaratri',
        'new-year',
        'raksha-bandhan',
        'rama-navami',
        'sankranti',
        'ugadi',
      ].sort(),
    );
    for (const id of festivalIds) {
      const garland = FESTIVAL_GARLAND[id];
      expect(garland.left.length, id).toBeGreaterThanOrEqual(4);
      expect(garland.right.length, id).toBeGreaterThanOrEqual(4);
      expect(garland.particles.length, id).toBeGreaterThanOrEqual(4);
      expect(garland.accent, id).toMatch(/^#[0-9a-f]{6}$/i);
      expect(garland.secondary, id).toMatch(/^#[0-9a-f]{6}$/i);
    }
    expect(POPUP_DROP_LENGTHS.every((length) => length >= 18 && length <= 36)).toBe(true);
    expect(new Set(POPUP_DROP_LENGTHS).size).toBe(POPUP_DROP_LENGTHS.length);
    expect(PAGE_DROP_LENGTHS.every((length) => length >= 18 && length <= 36)).toBe(true);
    expect(new Set(PAGE_DROP_LENGTHS).size).toBe(PAGE_DROP_LENGTHS.length);

    for (const id of festivalIds) {
      const click = FESTIVAL_CLICK_EFFECTS[id];
      expect(click.emojis, id).toEqual(FESTIVAL_GARLAND[id].particles);
      expect(click.colors, id).toEqual([
        FESTIVAL_GARLAND[id].accent,
        FESTIVAL_GARLAND[id].secondary,
      ]);
      // Dashboard bursts: 5-8 particles, 500-800ms, 200-300ms cooldown.
      expect(click.burstCount.page[0], id).toBeGreaterThanOrEqual(5);
      expect(click.burstCount.page[1], id).toBeLessThanOrEqual(8);
      expect(click.durationMs.page, id).toBeGreaterThanOrEqual(500);
      expect(click.durationMs.page, id).toBeLessThanOrEqual(800);
      expect(click.cooldownMs.page, id).toBeGreaterThanOrEqual(200);
      expect(click.cooldownMs.page, id).toBeLessThanOrEqual(300);
      // Popup bursts: 3-5 particles, 400-600ms, ~300ms cooldown.
      expect(click.burstCount.popup[0], id).toBeGreaterThanOrEqual(3);
      expect(click.burstCount.popup[1], id).toBeLessThanOrEqual(5);
      expect(click.durationMs.popup, id).toBeGreaterThanOrEqual(400);
      expect(click.durationMs.popup, id).toBeLessThanOrEqual(600);
      expect(click.cooldownMs.popup, id).toBeGreaterThanOrEqual(250);
      expect(click.cooldownMs.popup, id).toBeLessThanOrEqual(350);
      expect(click.maxParticles.popup, id).toBeLessThan(click.maxParticles.page);
      expect(click.particleSize.popup, id).toBeLessThan(click.particleSize.page);
      expect(click.intensity.popup, id).toBeLessThan(click.intensity.page);
    }

    // Particle travel is clamped so compact popup bursts remain inside bounds.
    expect(clampBurstDelta(350, 750, 60, 60, 8, 8, 348, 752)).toEqual({ dx: -2, dy: 2 });
    expect(clampBurstDelta(10, 10, -40, -40, 8, 8, 348, 752)).toEqual({ dx: -2, dy: -2 });
    // Keyboard activation and text selection never produce decorative bursts.
    expect(isFestivalClickEligible(null, '', 1)).toBe(false);
    expect(isFestivalClickEligible(null, 'selected', 1)).toBe(false);
    expect(isFestivalClickEligible(null, '', 0)).toBe(false);

    // Each festival keeps a distinct popup particle vocabulary without using
    // sacred or national imagery as disposable burst particles, while the
    // approved garland ornament icons remain intact.
    const particleKeys = festivalIds.map((id) => FESTIVAL_GARLAND[id].particles.join('|'));
    expect(new Set(particleKeys).size).toBe(festivalIds.length);
    expect(FESTIVAL_GARLAND['rama-navami'].left).toEqual(['🪔', '🌸', '🏹', '✨']);
    expect(FESTIVAL_GARLAND.navaratri.right).toEqual(['✨', '🌺', '🥁', '🪔']);
    expect(FESTIVAL_GARLAND.dussehra.left).toEqual(['🏹', '🌼', '🔥', '✨']);

    // Every festival gets a full-width top decoration: either a dedicated
    // toran/bunting routine or the shared top-garland swag configuration.
    for (const id of festivalIds) {
      const hasBespoke = BESPOKE_TOP_GARLAND.has(id);
      const shared = TOP_GARLAND_STYLES[id];
      expect(hasBespoke || Boolean(shared), id).toBe(true);
      if (shared) {
        expect(shared.palette.length, id).toBeGreaterThanOrEqual(4);
        expect(shared.rope, id).toMatch(/^rgba?\(/);
      }
    }
    expect(TOP_GARLAND_STYLES.christmas?.motif).toBe('ornaments');
    expect(TOP_GARLAND_STYLES['new-year']?.motif).toBe('stars');
    expect(TOP_GARLAND_STYLES.holi?.motif).toBe('holi');
    expect(TOP_GARLAND_STYLES['eid-ul-fitr']?.motif).toBe('lanterns');
    expect(TOP_GARLAND_STYLES['children-day']?.motif).toBe('balloons');
  });

  it('packs popup ornaments only into gaps left by header controls and greeting', () => {
    const itemWidths = Array.from({ length: 8 }, () => 22);
    const blockedRects = [
      { left: 10, right: 108, top: 12, bottom: 46 }, // header actions
      { left: 112, right: 244, top: 12, bottom: 64 }, // centered logo
      { left: 308, right: 346, top: 12, bottom: 46 }, // settings
    ];
    const plan = planPopupGarlandLayout({ viewportWidth: 356, itemWidths, blockedRects });
    expect(plan.placements.length).toBeGreaterThan(0);
    for (const placement of plan.placements) {
      const left = placement.x;
      const right = left + itemWidths[placement.index];
      expect(left).toBeGreaterThanOrEqual(0);
      expect(right).toBeLessThanOrEqual(356);
      for (const rect of blockedRects) {
        expect(right <= rect.left || left >= rect.right, `item ${placement.index}`).toBe(true);
      }
    }
    expect(plan.placements.length + plan.hidden.length).toBe(itemWidths.length);
    // The left gap between the actions and centered logo is too narrow, so
    // those ornaments are hidden rather than overlapping a control.
    expect(plan.hidden.some((index) => index % 2 === 0)).toBe(true);
  });

  it('keeps items from overlapping each other and ignores controls below the band', () => {
    const blockedRects = [
      { left: 0, right: 120, top: 0, bottom: 44 },
      { left: 220, right: 356, top: 0, bottom: 44 },
      { left: 120, right: 220, top: 70, bottom: 140 }, // card content, below garland
    ];
    const plan = planPopupGarlandLayout({
      viewportWidth: 356,
      itemWidths: [22, 22, 22, 22],
      blockedRects,
      gap: 3,
    });
    expect(plan.hidden).toEqual([]);
    expect(plan.placements).toHaveLength(4);
    for (let i = 1; i < plan.placements.length; i += 1) {
      const previous = plan.placements[i - 1];
      const current = plan.placements[i];
      if (current.x > previous.x) {
        expect(current.x).toBeGreaterThanOrEqual(previous.x + 22 + 3);
      }
    }
  });

  it('hides all ornaments when no safe horizontal gap exists', () => {
    const plan = planPopupGarlandLayout({
      viewportWidth: 180,
      itemWidths: [22, 22],
      blockedRects: [{ left: 0, right: 180, top: 0, bottom: 50 }],
    });
    expect(plan.placements).toEqual([]);
    expect(plan.hidden).toEqual([0, 1]);
  });
});
