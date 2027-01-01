import type { LunarFestivalId } from './festival-calendar';
import type { FestivalId, SeasonalEvent } from './types';

/**
 * Built-in seasonal theme registry.
 *
 * Fixed-year legacy events (Christmas Winter 2026, New Year 2027 and Sankranti
 * 2027) keep their exact original windows and priorities. Annual festival
 * events then recur every year using fixed Gregorian rules (New Year and
 * Christmas) or Aqua's locally bundled Indian panchang calendar table (moving
 * lunar festivals). Only one event is ever active at once; higher priority
 * wins and equal priorities resolve by ascending id.
 */

const FESTIVAL_PARTICLES = {
  densityScale: 1,
  budgets: {
    popup: { min: 8, max: 18, areaPerParticle: 9000 },
    page: { min: 14, max: 42, areaPerParticle: 7000 },
  },
  sizeScale: 1,
  speedScale: 1,
  driftScale: 1,
  opacityScale: 1,
  windStrength: 1,
} as const;

const FESTIVAL_INTERACTION = {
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
} as const;

const NO_ACCUMULATION = {
  enabled: false,
  initialAmount: 0,
  rampSeconds: 1,
  regrowPerSecond: 0,
  maxHeightScale: 0,
} as const;

const FESTIVAL_ACCESSIBILITY = {
  respectsReducedMotion: true,
  reducedMotionMode: 'static',
  disablePointerInteraction: true,
} as const;

function festivalEvent(
  id: string,
  name: string,
  festival: FestivalId,
  greeting: string,
  priority: number,
  schedule: SeasonalEvent['schedule'],
  preset = 'festival',
): SeasonalEvent {
  return {
    id,
    name,
    type: festival === 'new-year' ? 'new-year' : festival === 'christmas' ? 'winter' : 'festival',
    enabled: true,
    priority,
    schedule,
    effect: { preset, enabled: true },
    festival,
    greeting,
    particles: FESTIVAL_PARTICLES,
    interaction: FESTIVAL_INTERACTION,
    accumulation: NO_ACCUMULATION,
    accessibility: FESTIVAL_ACCESSIBILITY,
  };
}

function lunarEvent(
  id: string,
  name: string,
  festival: LunarFestivalId,
  greeting: string,
  priority: number,
  preset = 'festival',
): SeasonalEvent {
  return festivalEvent(id, name, festival, greeting, priority, { timeZone: 'local', festival }, preset);
}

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
  festival: 'christmas',
  greeting: '🎄 Merry Christmas 🎅',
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
  festival: 'new-year',
  greeting: '🎉 Happy New Year 2027 🎆',
  particles: {
    densityScale: 1,
    budgets: {
      popup: { min: 14, max: 52, areaPerParticle: 7000 },
      // Preserve the New Year look while reducing page-wide particle work.
      page: { min: 12, max: 64, areaPerParticle: 9000 },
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
    greeting: '🎉 Happy New Year 2027 🎆',
    durationSeconds: 5.5,
    startGraceSeconds: 10,
    bonusConfetti: { popup: 20, page: 52 },
    initialFireworks: 2,
    fireworkIntervalSeconds: 1.8,
  },
};

export const SANKRANTI_2027: SeasonalEvent = {
  id: 'sankranti-2027',
  name: 'Happy Sankranti & Pongal',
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
  festival: 'sankranti',
  greeting: '🪁 Happy Sankranti & Pongal 🌾',
  particles: FESTIVAL_PARTICLES,
  interaction: FESTIVAL_INTERACTION,
  accumulation: NO_ACCUMULATION,
  accessibility: FESTIVAL_ACCESSIBILITY,
};

/* Annual fixed-date themes (Gregorian recurrence, no year-specific updates). */
export const ANNUAL_NEW_YEAR: SeasonalEvent = festivalEvent(
  'annual-new-year',
  'Happy New Year',
  'new-year',
  '🎉 Happy New Year 🎆',
  90,
  {
    timeZone: 'local',
    start: { year: 2027, month: 12, day: 30, hour: 0 },
    end: { year: 2027, month: 1, day: 4, hour: 0 },
    recurrence: { frequency: 'yearly', fromYear: 2027 },
  },
  'new-year-annual',
);

export const ANNUAL_CHRISTMAS: SeasonalEvent = festivalEvent(
  'annual-christmas',
  'Merry Christmas',
  'christmas',
  '🎄 Merry Christmas 🎅',
  80,
  {
    timeZone: 'local',
    start: { year: 2027, month: 12, day: 23, hour: 0 },
    end: { year: 2027, month: 12, day: 28, hour: 0 },
    recurrence: { frequency: 'yearly', fromYear: 2027 },
  },
  'winter-snow',
);

/* Annual lunar festival themes (verified local calendar table, 2026–2031). */
export const ANNUAL_SANKRANTI: SeasonalEvent = lunarEvent(
  'annual-sankranti',
  '🪁 Happy Sankranti & Pongal 🌾',
  'sankranti',
  '🪁 Happy Sankranti & Pongal 🌾',
  70,
  'sankranti-harvest',
);

export const ANNUAL_MAHA_SHIVARATRI = lunarEvent(
  'annual-maha-shivaratri',
  '🔱 Happy Maha Shivaratri 🌙',
  'maha-shivaratri',
  '🔱 Happy Maha Shivaratri 🌙',
  64,
);

export const ANNUAL_HOLI = lunarEvent(
  'annual-holi',
  '🌈 Happy Holi 🎨',
  'holi',
  '🌈 Happy Holi 🎨',
  68,
);

export const ANNUAL_UGADI = lunarEvent(
  'annual-ugadi',
  '🌿 Happy Ugadi 🥭',
  'ugadi',
  '🌿 Happy Ugadi 🥭',
  63,
);

export const ANNUAL_RAMA_NAVAMI = lunarEvent(
  'annual-rama-navami',
  '🪔 Happy Sri Rama Navami 🏹',
  'rama-navami',
  '🪔 Happy Sri Rama Navami 🏹',
  62,
);

export const ANNUAL_RAKSHA_BANDHAN = lunarEvent(
  'annual-raksha-bandhan',
  '🧵 Happy Raksha Bandhan 💝',
  'raksha-bandhan',
  '🧵 Happy Raksha Bandhan 💝',
  61,
);

export const ANNUAL_JANMASHTAMI = lunarEvent(
  'annual-janmashtami',
  '🦚 Happy Janmashtami 🪈',
  'janmashtami',
  '🦚 Happy Janmashtami 🪈',
  60,
);

export const ANNUAL_GANESH_CHATURTHI = lunarEvent(
  'annual-ganesh-chaturthi',
  '🐘 Happy Ganesh Chaturthi 🪔',
  'ganesh-chaturthi',
  '🐘 Happy Ganesh Chaturthi 🪔',
  65,
);

export const ANNUAL_NAVARATRI = lunarEvent(
  'annual-navaratri',
  '🪔 Happy Navaratri 💃',
  'navaratri',
  '🪔 Happy Navaratri 💃',
  67,
);

export const ANNUAL_DUSSEHRA = lunarEvent(
  'annual-dussehra',
  '🏹 Happy Dussehra 🌼',
  'dussehra',
  '🏹 Happy Dussehra 🌼',
  66,
);

export const ANNUAL_DIWALI = lunarEvent(
  'annual-diwali',
  '🪔 Happy Diwali ✨',
  'diwali',
  '🪔 Happy Diwali ✨',
  69,
);

export const ANNUAL_REPUBLIC_DAY: SeasonalEvent = festivalEvent(
  'annual-republic-day', 'Happy Republic Day', 'republic-day', 'Happy Republic Day', 72,
  { timeZone: 'local', start: { year: 2027, month: 1, day: 26 }, end: { year: 2027, month: 1, day: 27 }, recurrence: { frequency: 'yearly', fromYear: 2027 } },
);

export const ANNUAL_CHILDREN_DAY: SeasonalEvent = festivalEvent(
  'annual-childrens-day', "Happy Children's Day", 'children-day', "Happy Children's Day", 71,
  { timeZone: 'local', start: { year: 2027, month: 11, day: 14 }, end: { year: 2027, month: 11, day: 15 }, recurrence: { frequency: 'yearly', fromYear: 2027 } },
);

export const ANNUAL_INDEPENDENCE_DAY: SeasonalEvent = festivalEvent(
  'annual-independence-day', 'Happy Independence Day', 'independence-day', 'Happy Independence Day', 74,
  { timeZone: 'local', start: { year: 2027, month: 8, day: 15 }, end: { year: 2027, month: 8, day: 16 }, recurrence: { frequency: 'yearly', fromYear: 2027 } },
);

export const ANNUAL_EID_UL_FITR = lunarEvent('annual-eid-ul-fitr', '🌙 Eid Mubarak 🏮', 'eid-ul-fitr', '🌙 Eid Mubarak 🏮', 73);
export const ANNUAL_BUDDHA_PURNIMA = lunarEvent('annual-buddha-purnima', '🪷 Happy Buddha Purnima 🪷', 'buddha-purnima', '🪷 Happy Buddha Purnima 🪷', 59);
export const ANNUAL_ONAM = lunarEvent('annual-onam', '🚣 Happy Onam 🌼', 'onam', '🚣 Happy Onam 🌼', 58);
// Govardhan Puja and Bhai Dooj fall inside Diwali's multi-day window. Give
// their single-day observances a higher priority than Diwali so each own day
// resolves to its own theme, matching the content-script calendar.
export const ANNUAL_GOVARDHAN_PUJA = lunarEvent('annual-govardhan-puja', '🏔️ Happy Govardhan Puja 🌿', 'govardhan-puja', '🏔️ Happy Govardhan Puja 🌿', 75);
export const ANNUAL_BHAI_DOOJ = lunarEvent('annual-bhai-dooj', '🪔 Happy Bhai Dooj 🪔', 'bhai-dooj', '🪔 Happy Bhai Dooj 🪔', 76);

/**
 * Registry order is stable; selection is priority-based and never depends on
 * this order. Legacy fixed events remain first for backwards compatibility.
 */
export const BUILT_IN_SEASONAL_EVENTS: readonly SeasonalEvent[] = Object.freeze([
  CHRISTMAS_WINTER_2026,
  NEW_YEAR_2027,
  SANKRANTI_2027,
  ANNUAL_NEW_YEAR,
  ANNUAL_CHRISTMAS,
  ANNUAL_SANKRANTI,
  ANNUAL_MAHA_SHIVARATRI,
  ANNUAL_HOLI,
  ANNUAL_UGADI,
  ANNUAL_RAMA_NAVAMI,
  ANNUAL_RAKSHA_BANDHAN,
  ANNUAL_JANMASHTAMI,
  ANNUAL_GANESH_CHATURTHI,
  ANNUAL_NAVARATRI,
  ANNUAL_DUSSEHRA,
  ANNUAL_DIWALI,
  ANNUAL_REPUBLIC_DAY,
  ANNUAL_INDEPENDENCE_DAY,
  ANNUAL_CHILDREN_DAY,
  ANNUAL_EID_UL_FITR,
  ANNUAL_BUDDHA_PURNIMA,
  ANNUAL_ONAM,
  ANNUAL_GOVARDHAN_PUJA,
  ANNUAL_BHAI_DOOJ,
]);
