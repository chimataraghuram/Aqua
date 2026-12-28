/**
 * Types for Aqua's bundled seasonal theme registry.
 *
 * Seasonal events are compiled into Aqua and scheduled in the user's local time
 * zone. Visual presets are selected by the registry's effect configuration, so
 * future events can be registered without touching the scheduling engine or the
 * existing UI.
 */

import type { LunarFestivalId } from './festival-calendar';

export type SeasonalThemeType = 'winter' | 'new-year' | 'festival' | (string & {});

export type FestivalId = LunarFestivalId | 'new-year' | 'christmas' | 'republic-day' | 'independence-day' | 'children-day';

export interface LocalDateTimeParts {
  year: number;
  /** 1-12 in the user's local time zone. */
  month: number;
  /** 1-31 in the user's local time zone. */
  day: number;
  /** 0-23, defaults to 0. */
  hour?: number;
  /** 0-59, defaults to 0. */
  minute?: number;
  /** 0-59, defaults to 0. */
  second?: number;
  /** 0-999, defaults to 0. */
  millisecond?: number;
}

export interface SeasonalRecurrenceRule {
  /** Yearly rules repeat the configured month/day/time each year. */
  frequency: 'yearly';
  /** First start year (inclusive). Defaults to schedule.start.year. */
  fromYear?: number;
  /** Last start year (inclusive). Omit for an open-ended yearly recurrence. */
  throughYear?: number;
}

export interface SeasonalSchedule {
  /** Dates and times are always interpreted in the user's local time zone. */
  timeZone: 'local';
  /** Inclusive start timestamp. Required unless `festival` is configured. */
  start?: LocalDateTimeParts;
  /** Exclusive end timestamp. The theme is inactive at this exact instant. */
  end?: LocalDateTimeParts;
  /** Whether the engine activates this event automatically at `start`. Defaults to true. */
  autoActivate?: boolean;
  /** Whether the engine expires this event automatically at `end`. Defaults to true. */
  autoExpire?: boolean;
  /**
   * Optional recurrence. Leave undefined for fixed-year events so they never
   * repeat unless a recurrence is deliberately configured.
   */
  recurrence?: SeasonalRecurrenceRule;
  /**
   * Locally calculated festival calendar rule. When present, activation windows
   * come from the bundled festival calendar instead of fixed `start`/`end`.
   */
  festival?: LunarFestivalId;
}

export interface SeasonalEffectConfig {
  /** Bundled renderer preset, for example 'winter-snow'. */
  preset: string;
  enabled: boolean;
}

export interface SeasonalParticleBudget {
  min: number;
  max: number;
  areaPerParticle: number;
}

export interface SeasonalParticleConfig {
  densityScale: number;
  budgets: {
    popup: SeasonalParticleBudget;
    page: SeasonalParticleBudget;
  };
  sizeScale: number;
  speedScale: number;
  driftScale: number;
  opacityScale: number;
  /** Ambient gentle wind amplitude. */
  windStrength: number;
}

export interface SeasonalInteractionConfig {
  /** Whether airborne flakes react to cursor proximity and velocity. */
  airborneWind: boolean;
  pointerRadiusScale: number;
  scatterStrength: number;
  /** Directional wake strength driven by cursor velocity. */
  windStrength: number;
  /** Exponential damping applied to displaced flakes (per second). */
  damping: number;
  /** Whether accumulated snow can be brushed off with the cursor. */
  brushing: boolean;
  /** Horizontal/vertical brush influence radius in CSS pixels. */
  brushRadius: number;
  brushStrength: number;
  fragmentGravity: number;
  fragmentDrift: number;
  maxFragments: number;
}

export interface SeasonalAccumulationConfig {
  enabled: boolean;
  /** Fraction of max snow thickness shown on first render before buildup. */
  initialAmount: number;
  /** Seconds from initialAmount to full accumulation. */
  rampSeconds: number;
  /** Fraction of local snow cover restored per second after brushing. */
  regrowPerSecond: number;
  /** Global scale applied to each component's size-derived cap limit. */
  maxHeightScale: number;
}

export interface SeasonalAccessibilityConfig {
  respectsReducedMotion: boolean;
  /** 'static' keeps a still decorative frame; 'none' hides the effect. */
  reducedMotionMode: 'static' | 'none';
  /** Pointer interaction is disabled when reduced motion is requested. */
  disablePointerInteraction: boolean;
}

export interface SeasonalMidnightCelebrationConfig {
  /** Local date/time at which the one-shot celebration begins. */
  at: LocalDateTimeParts;
  /** Temporary decorative greeting text shown during the celebration. */
  greeting: string;
  /** Total celebration duration in seconds (greeting auto-dismisses). */
  durationSeconds: number;
  /** How long after `at` a delayed timer may still start the celebration. */
  startGraceSeconds?: number;
  /** Additional confetti pieces during the celebration, by surface variant. */
  bonusConfetti: {
    popup: number;
    page: number;
  };
  /** Number of miniature fireworks fired immediately at the celebration start. */
  initialFireworks: number;
  /** Interval in seconds between additional miniature fireworks. */
  fireworkIntervalSeconds: number;
}

export interface SeasonalEvent {
  id: string;
  name: string;
  type: SeasonalThemeType;
  enabled: boolean;
  /** Higher priority wins when multiple enabled events overlap. */
  priority: number;
  schedule: SeasonalSchedule;
  effect: SeasonalEffectConfig;
  /** Festival family used by the shared festival renderer / styling. */
  festival?: FestivalId;
  /** Short greeting shown in the logo-anchored pill while active. */
  greeting?: string;
  particles: SeasonalParticleConfig;
  interaction: SeasonalInteractionConfig;
  accumulation: SeasonalAccumulationConfig;
  accessibility: SeasonalAccessibilityConfig;
  /** Optional one-shot local-midnight celebration for this event. */
  midnightCelebration?: SeasonalMidnightCelebrationConfig;
}
