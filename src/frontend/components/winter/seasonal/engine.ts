import { getFestivalWindowsForYear } from './festival-calendar';
import { BUILT_IN_SEASONAL_EVENTS } from './registry';
import type {
  LocalDateTimeParts,
  SeasonalEvent,
  SeasonalRecurrenceRule,
} from './types';

export interface MidnightCelebrationContext {
  /** Time at which the Aqua interface opened (before the celebration instant). */
  mountedAt: Date;
  now: Date;
  hidden?: boolean;
  alreadyCelebrated?: boolean;
}

export interface SeasonalWindow {
  start: Date;
  end: Date;
}

/** Build a local-time Date from calendar parts without UTC conversion. */
export function localDateFromParts(parts: LocalDateTimeParts): Date {
  return new Date(
    parts.year,
    parts.month - 1,
    parts.day,
    parts.hour ?? 0,
    parts.minute ?? 0,
    parts.second ?? 0,
    parts.millisecond ?? 0,
  );
}

/**
 * Target year displayed by New Year greetings and decorations for a local date:
 * December shows the upcoming year (e.g. Dec 31, 2027 -> 2028), while January
 * onward shows the current year (e.g. Jan 1-3, 2028 -> 2028).
 */
export function getNewYearTargetYear(at: Date): number {
  return at.getMonth() === 11 ? at.getFullYear() + 1 : at.getFullYear();
}

function partsForYear(parts: LocalDateTimeParts, year: number): LocalDateTimeParts {
  return { ...parts, year };
}

function localTimeKey(parts: LocalDateTimeParts): number {
  return (
    ((parts.month - 1) * 31 + (parts.day - 1)) * 86_400_000 +
    (parts.hour ?? 0) * 3_600_000 +
    (parts.minute ?? 0) * 60_000 +
    (parts.second ?? 0) * 1_000 +
    (parts.millisecond ?? 0)
  );
}

function recurringWindow(event: SeasonalEvent, startYear: number, rule: SeasonalRecurrenceRule): SeasonalWindow | null {
  const { start, end } = event.schedule;
  if (!start || !end) return null;
  const startDate = localDateFromParts(partsForYear(start, startYear));
  const endsAfterStart = localTimeKey(end) > localTimeKey(start);
  const endYear = endsAfterStart ? startYear : startYear + 1;
  const endDate = localDateFromParts(partsForYear(end, endYear));
  if (!(endDate.getTime() > startDate.getTime())) return null;
  return { start: startDate, end: endDate };
}

function recurrenceStartYears(event: SeasonalEvent, atYear: number): number[] {
  const rule = event.schedule.recurrence;
  if (!rule || rule.frequency !== 'yearly') return [];
  const fromYear = rule.fromYear ?? event.schedule.start?.year ?? atYear;
  const throughYear = rule.throughYear ?? Number.POSITIVE_INFINITY;
  if (Number.isFinite(throughYear) && atYear > throughYear + 1) return [];
  if (atYear < fromYear - 1) {
    // Before a far-future recurrence: the next boundaries come from its first
    // configured years. Only two windows are needed to cover a cross-year end.
    const years = [fromYear];
    if (fromYear + 1 <= throughYear) years.push(fromYear + 1);
    return years;
  }
  const first = Math.max(atYear - 1, fromYear);
  const last = Math.min(atYear + 2, throughYear);
  const years: number[] = [];
  for (let year = first; year <= last; year++) years.push(year);
  return years;
}

/**
 * All windows that can affect the supplied local year. Fixed-year events return
 * their single explicit window; recurring events return nearby yearly windows
 * (including the previous start year for windows crossing New Year).
 */
export function getSeasonalWindows(event: SeasonalEvent, atYear: number): SeasonalWindow[] {
  const { schedule } = event;
  if (schedule.festival) {
    return getFestivalWindowsForYear(schedule.festival, atYear);
  }
  if (!schedule.start || !schedule.end) return [];
  if (!schedule.recurrence) {
    const start = localDateFromParts(schedule.start);
    const end = localDateFromParts(schedule.end);
    return end.getTime() > start.getTime() ? [{ start, end }] : [];
  }
  if (schedule.recurrence.frequency !== 'yearly') return [];
  const windows: SeasonalWindow[] = [];
  for (const startYear of recurrenceStartYears(event, atYear)) {
    const window = recurringWindow(event, startYear, schedule.recurrence);
    if (window) windows.push(window);
  }
  return windows;
}

/** Whether an event is enabled and active at the exact local instant. */
export function isSeasonalEventActive(event: SeasonalEvent, at: Date): boolean {
  if (!event.enabled || !event.effect.enabled) return false;
  if (event.schedule.autoActivate === false) return false;
  const autoExpire = event.schedule.autoExpire !== false;
  const windows = getSeasonalWindows(event, at.getFullYear());
  const time = at.getTime();
  return windows.some(
    (window) =>
      time >= window.start.getTime() &&
      (!autoExpire || time < window.end.getTime()),
  );
}

/**
 * Select the single active seasonal event. Highest priority wins; equal
 * priorities are resolved deterministically by ascending event id so the
 * result never depends on registry order.
 */
export function resolveActiveSeasonalEvent(
  registry: readonly SeasonalEvent[],
  at: Date,
): SeasonalEvent | null {
  let winner: SeasonalEvent | null = null;
  for (const event of registry) {
    if (!isSeasonalEventActive(event, at)) continue;
    if (!winner) {
      winner = event;
      continue;
    }
    if (event.priority > winner.priority) {
      winner = event;
    } else if (event.priority === winner.priority && event.id < winner.id) {
      winner = event;
    }
  }
  return winner;
}

/** Earliest scheduled start/end boundary strictly after `at` for one event. */
export function getNextSeasonalTransitionForEvent(event: SeasonalEvent, at: Date): Date | null {
  if (!event.enabled || !event.effect.enabled) return null;
  const now = at.getTime();
  let next: number | null = null;
  const consider = (date: Date) => {
    const time = date.getTime();
    if (time > now && (next === null || time < next)) next = time;
  };

  const autoActivate = event.schedule.autoActivate !== false;
  const autoExpire = event.schedule.autoExpire !== false;
  if (event.schedule.festival) {
    for (const window of getSeasonalWindows(event, at.getFullYear())) {
      if (autoActivate) consider(window.start);
      if (autoExpire) consider(window.end);
    }
  } else if (event.schedule.start && event.schedule.end && !event.schedule.recurrence) {
    if (autoActivate) consider(localDateFromParts(event.schedule.start));
    if (autoExpire) consider(localDateFromParts(event.schedule.end));
  } else {
    for (const window of getSeasonalWindows(event, at.getFullYear())) {
      if (autoActivate) consider(window.start);
      if (autoExpire) consider(window.end);
    }
  }
  return next === null ? null : new Date(next);
}

/** Earliest start/end boundary across all enabled registry events. */
export function getNextSeasonalTransition(
  registry: readonly SeasonalEvent[],
  at: Date,
): Date | null {
  let next: Date | null = null;
  for (const event of registry) {
    const candidate = getNextSeasonalTransitionForEvent(event, at);
    if (candidate && (!next || candidate.getTime() < next.getTime())) next = candidate;
  }
  return next;
}

/** Next local midnight (used to guarantee eligibility is checked on date change). */
export function getNextLocalMidnight(at: Date): Date {
  return new Date(at.getFullYear(), at.getMonth(), at.getDate() + 1, 0, 0, 0, 0);
}

/**
 * Next instant at which Aqua should re-evaluate seasonal theme eligibility:
 * the earliest event start/end boundary or the next local midnight. This keeps
 * scheduling to a single timer instead of polling.
 */
export function getNextSeasonalCheckTime(
  registry: readonly SeasonalEvent[],
  at: Date,
): Date {
  let next = getNextLocalMidnight(at);
  const transition = getNextSeasonalTransition(registry, at);
  if (transition && transition.getTime() < next.getTime()) next = transition;
  return next;
}

/** Local timestamp of an event's optional midnight celebration. */
export function getMidnightCelebrationTime(event: SeasonalEvent): Date | null {
  if (!event.enabled || !event.effect.enabled || !event.midnightCelebration) return null;
  return localDateFromParts(event.midnightCelebration.at);
}

/**
 * Decide whether the one-shot midnight celebration should start now. It only
 * triggers when the interface was already open before midnight and the timer
 * fires near the target instant, so reopening a popup later never replays it.
 */
export function shouldTriggerMidnightCelebration(
  event: SeasonalEvent,
  context: MidnightCelebrationContext,
): boolean {
  const config = event.midnightCelebration;
  if (!config || !event.enabled || !event.effect.enabled) return false;
  if (context.hidden || context.alreadyCelebrated) return false;
  const target = getMidnightCelebrationTime(event);
  if (!target) return false;
  const targetTime = target.getTime();
  const mountedTime = context.mountedAt.getTime();
  const nowTime = context.now.getTime();
  if (!(mountedTime < targetTime && nowTime >= targetTime)) return false;
  if (!isSeasonalEventActive(event, context.now)) return false;
  const graceMs = Math.max(0, config.startGraceSeconds ?? 8) * 1000;
  return nowTime - targetTime <= graceMs;
}

export interface SeasonalThemeMonitorOptions {
  registry?: readonly SeasonalEvent[];
  now?: () => Date;
  onThemeChange: (theme: SeasonalEvent | null) => void;
  setTimeout?: (handler: () => void, timeoutMs: number) => unknown;
  clearTimeout?: (handle: unknown) => void;
}

export interface SeasonalThemeMonitor {
  /** Evaluate immediately and schedule the next boundary check. */
  start: () => void;
  /** Re-evaluate immediately (visibility/focus/clock changes) and reschedule. */
  refresh: () => void;
  /** Cancel timers and release all references. */
  dispose: () => void;
}

/**
 * Framework-agnostic seasonal theme monitor. It emits only when the selected
 * theme id changes and keeps at most one pending timer, so an idle interface
 * does no continuous background work.
 */
export function createSeasonalThemeMonitor(options: SeasonalThemeMonitorOptions): SeasonalThemeMonitor {
  const registry = options.registry ?? BUILT_IN_SEASONAL_EVENTS;
  const now = options.now ?? (() => new Date());
  const scheduleTimeout = options.setTimeout ?? ((handler, timeoutMs) =>
    globalThis.setTimeout(handler, timeoutMs) as unknown);
  const clearScheduledTimeout = options.clearTimeout ?? (handle => {
    globalThis.clearTimeout(handle as ReturnType<typeof setTimeout>);
  });

  let started = false;
  let disposed = false;
  let timer: unknown = null;
  // undefined means "not evaluated yet" so the initial null theme is emitted.
  let currentThemeId: string | null | undefined = undefined;

  const cancelTimer = () => {
    if (timer !== null) {
      clearScheduledTimeout(timer);
      timer = null;
    }
  };

  const scheduleNext = (current: Date) => {
    cancelTimer();
    if (disposed) return;
    const nextCheck = getNextSeasonalCheckTime(registry, current);
    const delay = Math.max(5, nextCheck.getTime() - current.getTime());
    timer = scheduleTimeout(() => {
      timer = null;
      check();
    }, delay);
  };

  const check = () => {
    if (disposed || !started) return;
    cancelTimer();
    const current = now();
    const active = resolveActiveSeasonalEvent(registry, current);
    const nextId = active?.id ?? null;
    if (nextId !== currentThemeId) {
      currentThemeId = nextId;
      options.onThemeChange(active);
    }
    scheduleNext(current);
  };

  return {
    start() {
      if (disposed || started) return;
      started = true;
      check();
    },
    refresh() {
      if (disposed || !started) return;
      check();
    },
    dispose() {
      disposed = true;
      started = false;
      cancelTimer();
    },
  };
}
