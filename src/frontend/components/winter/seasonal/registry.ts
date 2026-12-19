import type { SeasonalEvent } from './types';

/**
 * Built-in seasonal theme registry.
 *
 * To add a future seasonal theme, append a complete SeasonalEvent entry here
 * (and add its renderer preset if it introduces new visual effects). Events are
 * resolved automatically by local date/time; only one event is active at once.
 *
 * Christmas Winter 2026 is a fixed-year event: it starts at 00:00 local time on
 * December 19, 2026 and expires at 00:00 local time on December 31, 2026. The
 * end timestamp is exclusive, so December 30 is fully covered and December 31
 * is not. No recurrence is configured, so it will not repeat in later years.
 *
 * New Year 2027 takes over at that exact boundary: it starts at 00:00 local
 * time on December 31, 2026 and expires at 00:00 local time on January 4, 2027
 * (exclusive). It is also fixed-year with no automatic annual recurrence.
 */
export const CHRISTMAS_WINTER_2026: SeasonalEvent = {
  id: 'christmas-winter-2026',
  name: 'Christmas Winter Edition',
  type: 'winter',
  enabled: true,
  priority: 100,
  schedule: {
    timeZone: 'local',
    start: { year: 2026, month: 12, day: 19, hour: 0, minute: 0, second: 0, millisecond: 0 },
    end: { year: 2026, month: 12, day: 31, hour: 0, minute: 0, second: 0, millisecond: 0 },
    autoActivate: true,
    autoExpire: true,
  },
  effect: {
    preset: 'winter-snow',
    enabled: true,
  },
  particles: {
    densityScale: 1.75,
    budgets: {
      popup: { min: 22, max: 76, areaPerParticle: 4200 },
      page: { min: 32, max: 190, areaPerParticle: 3600 },
    },
    sizeScale: 1.05,
    speedScale: 1,
    driftScale: 1,
    opacityScale: 1.15,
    windStrength: 1,
  },
  interaction: {
    airborneWind: true,
    pointerRadiusScale: 1,
    scatterStrength: 1,
    windStrength: 1,
    damping: 2.35,
    brushing: true,
    brushRadius: 11,
    brushStrength: 1,
    fragmentGravity: 240,
    fragmentDrift: 1,
    maxFragments: 160,
  },
  accumulation: {
    enabled: true,
    initialAmount: 0.6,
    rampSeconds: 16,
    regrowPerSecond: 0.08,
    maxHeightScale: 1.35,
  },
  accessibility: {
    respectsReducedMotion: true,
    reducedMotionMode: 'static',
    disablePointerInteraction: true,
  },
};

export const NEW_YEAR_2027: SeasonalEvent = {
  id: 'new-year-2027',
  name: 'Midnight Celebration Edition',
  type: 'new-year',
  enabled: true,
  priority: 110,
  schedule: {
    timeZone: 'local',
    start: { year: 2026, month: 12, day: 31, hour: 0, minute: 0, second: 0, millisecond: 0 },
    end: { year: 2027, month: 1, day: 4, hour: 0, minute: 0, second: 0, millisecond: 0 },
    autoActivate: true,
    autoExpire: true,
  },
  effect: {
    preset: 'new-year-celebration',
    enabled: true,
  },
  particles: {
    densityScale: 1,
    budgets: {
      popup: { min: 14, max: 52, areaPerParticle: 7000 },
      page: { min: 22, max: 120, areaPerParticle: 6000 },
    },
    sizeScale: 1,
    speedScale: 1,
    driftScale: 1,
    opacityScale: 1,
    windStrength: 0.9,
  },
  interaction: {
    airborneWind: true,
    pointerRadiusScale: 1,
    scatterStrength: 0.95,
    windStrength: 1,
    damping: 2.5,
    brushing: true,
    brushRadius: 12,
    brushStrength: 0.95,
    fragmentGravity: 215,
    fragmentDrift: 1.15,
    maxFragments: 190,
  },
  accumulation: {
    enabled: true,
    initialAmount: 0.38,
    rampSeconds: 16,
    regrowPerSecond: 0.085,
    maxHeightScale: 0.9,
  },
  accessibility: {
    respectsReducedMotion: true,
    reducedMotionMode: 'static',
    disablePointerInteraction: true,
  },
  midnightCelebration: {
    at: { year: 2027, month: 1, day: 1, hour: 0, minute: 0, second: 0, millisecond: 0 },
    greeting: 'Happy New Year 2027',
    durationSeconds: 5.5,
    startGraceSeconds: 10,
    bonusConfetti: { popup: 20, page: 52 },
    initialFireworks: 2,
    fireworkIntervalSeconds: 1.8,
  },
};

export const SANKRANTI_2027: SeasonalEvent = {
  id: 'sankranti-2027',
  name: 'Happy Sankranti',
  type: 'harvest-festival',
  enabled: true,
  priority: 120,
  schedule: {
    timeZone: 'local',
    start: { year: 2027, month: 1, day: 12, hour: 0, minute: 0, second: 0, millisecond: 0 },
    end: { year: 2027, month: 1, day: 18, hour: 0, minute: 0, second: 0, millisecond: 0 },
    autoActivate: true,
    autoExpire: true,
  },
  effect: {
    preset: 'sankranti-harvest',
    enabled: true,
  },
  particles: {
    densityScale: 1,
    budgets: {
      popup: { min: 8, max: 14, areaPerParticle: 9000 },
      page: { min: 14, max: 28, areaPerParticle: 6500 },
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
    damping: 2.2,
    brushing: false,
    brushRadius: 10,
    brushStrength: 1,
    fragmentGravity: 180,
    fragmentDrift: 1,
    maxFragments: 60,
  },
  accumulation: {
    enabled: false,
    initialAmount: 0,
    rampSeconds: 1,
    regrowPerSecond: 0,
    maxHeightScale: 0,
  },
  accessibility: {
    respectsReducedMotion: true,
    reducedMotionMode: 'static',
    disablePointerInteraction: true,
  },
};

export const BUILT_IN_SEASONAL_EVENTS: readonly SeasonalEvent[] = Object.freeze([
  CHRISTMAS_WINTER_2026,
  NEW_YEAR_2027,
  SANKRANTI_2027,
]);
