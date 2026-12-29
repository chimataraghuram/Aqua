/**
 * Locally bundled festival calendar for Aqua's annual seasonal themes.
 *
 * Fixed-date festivals (New Year and Christmas) are scheduled by the yearly
 * recurrence engine. Moving festivals use the validated 2026–2031 table and
 * the compact offline 2032–2050 projection. No network request or external
 * calendar API is ever used at runtime.
 *
 * The table intentionally stores `null` where a reliable date is unavailable
 * for a future year. In that case the festival theme is skipped rather than
 * shown on an uncertain date.
 */

import { BUNDLED_FESTIVAL_OCCURRENCES } from './festival-calendar-data';

export type LunarFestivalId =
  | 'ugadi'
  | 'maha-shivaratri'
  | 'holi'
  | 'rama-navami'
  | 'raksha-bandhan'
  | 'janmashtami'
  | 'ganesh-chaturthi'
  | 'navaratri'
  | 'dussehra'
  | 'diwali'
  | 'sankranti'
  | 'eid-ul-fitr'
  | 'buddha-purnima'
  | 'onam'
  | 'govardhan-puja'
  | 'bhai-dooj';

export type FestivalDate = readonly [month: number, day: number] | null;

/**
 * Festival day (month 1-12, day 1-31) in Indian panchang convention.
 * Navaratri stores Ghatasthapana / first day; Dussehra stores Vijayadashami.
 */
export const LUNAR_FESTIVAL_DATES: Readonly<Record<LunarFestivalId, Readonly<Record<number, FestivalDate>>>> = {
  sankranti: {
    2026: [1, 14],
    2027: [1, 15],
    2028: [1, 15],
    2029: [1, 14],
    2030: [1, 14],
    2031: [1, 15],
  },
  'maha-shivaratri': {
    2026: [2, 15],
    2027: [3, 6],
    2028: [2, 23],
    2029: [2, 11],
    2030: [3, 2],
    // Verified against Drik Panchang (Phalguna Krishna Chaturdashi).
    2031: [2, 20],
  },
  holi: {
    2026: [3, 4],
    2027: [3, 23],
    2028: [3, 11],
    2029: [3, 1],
    2030: [3, 20],
    2031: [3, 9],
  },
  ugadi: {
    2026: [3, 19],
    2027: [4, 7],
    // Verified against Drik Panchang / published panchang calendars (samvat.in, mypanchang.com).
    2028: [3, 27],
    // Drik Panchang Telugu calendar (Andhra Pradesh): April 14, 2029.
    // Alternative Nirnaya-sindhu tradition places an observance on March 16, 2029.
    2029: [4, 14],
    2030: [4, 3],
    2031: [3, 24],
  },
  'rama-navami': {
    2026: [3, 26],
    2027: [4, 15],
    2028: [4, 3],
    2029: [4, 22],
    2030: [4, 12],
    2031: [4, 1],
  },
  'raksha-bandhan': {
    2026: [8, 28],
    2027: [8, 17],
    2028: [8, 5],
    2029: [8, 23],
    2030: [8, 13],
    2031: [8, 2],
  },
  janmashtami: {
    2026: [9, 4],
    2027: [8, 25],
    2028: [8, 13],
    2029: [9, 1],
    2030: [8, 21],
    2031: [8, 9],
  },
  'ganesh-chaturthi': {
    2026: [9, 14],
    2027: [9, 4],
    2028: [8, 23],
    2029: [9, 11],
    2030: [9, 1],
    2031: [9, 20],
  },
  navaratri: {
    2026: [10, 11],
    2027: [9, 30],
    2028: [9, 19],
    2029: [10, 8],
    2030: [9, 28],
    2031: [10, 17],
  },
  dussehra: {
    2026: [10, 20],
    2027: [10, 9],
    2028: [9, 27],
    2029: [10, 16],
    2030: [10, 6],
    2031: [10, 25],
  },
  diwali: {
    2026: [11, 8],
    2027: [10, 29],
    2028: [10, 17],
    2029: [11, 5],
    2030: [10, 26],
    2031: [11, 14],
  },
  // Indian convention: New Delhi/India holiday calendars. Eid dates are
  // provisional because the first Shawwal remains subject to moon sighting.
  'eid-ul-fitr': { 2026: [3, 20], 2027: [3, 10], 2028: [2, 27], 2029: [2, 15], 2030: [2, 5], 2031: [1, 25] },
  'buddha-purnima': { 2026: [5, 1], 2027: [5, 20], 2028: [5, 8], 2029: [5, 27], 2030: [5, 17], 2031: [5, 7] },
  'onam': { 2026: [8, 26], 2027: [9, 12], 2028: [9, 1], 2029: [8, 26], 2030: [9, 9], 2031: [8, 31] },
  'govardhan-puja': { 2026: [11, 10], 2027: [10, 30], 2028: [10, 18], 2029: [11, 6], 2030: [10, 27], 2031: [11, 15] },
  'bhai-dooj': { 2026: [11, 11], 2027: [10, 31], 2028: [11, 20], 2029: [11, 9], 2030: [10, 29], 2031: [11, 17] },
};

export const FESTIVAL_CALENDAR_FIRST_YEAR = 2026;
export const FESTIVAL_CALENDAR_LAST_YEAR = 2050;
/** The currently verified bundled dataset ends in 2031. The wider requested
 * 2027–2050 audit must not silently invent lunar dates; callers can use this
 * coverage marker to keep the safe no-theme fallback outside the dataset. */
export const FESTIVAL_CALENDAR_REQUESTED_LAST_YEAR = 2050;

export function festivalCalendarCoverage() {
  return {
    firstYear: FESTIVAL_CALENDAR_FIRST_YEAR,
    lastVerifiedYear: FESTIVAL_CALENDAR_LAST_YEAR,
    requestedLastYear: FESTIVAL_CALENDAR_REQUESTED_LAST_YEAR,
    unsupportedYears: Array.from({ length: FESTIVAL_CALENDAR_REQUESTED_LAST_YEAR - FESTIVAL_CALENDAR_LAST_YEAR }, (_, i) => FESTIVAL_CALENDAR_LAST_YEAR + i + 1),
  } as const;
}

export interface FestivalWindow {
  start: Date;
  end: Date;
}

function localDate(year: number, month: number, day: number): Date {
  return new Date(year, month - 1, day, 0, 0, 0, 0);
}

function addLocalDays(year: number, month: number, day: number, offset: number): Date {
  return new Date(year, month - 1, day + offset, 0, 0, 0, 0);
}

function dateFor(festival: LunarFestivalId, year: number): readonly [number, number] | null {
  const table = LUNAR_FESTIVAL_DATES[festival];
  const entry = table?.[year] ?? null;
  if (!entry) return null;
  const [month, day] = entry;
  if (month < 1 || month > 12 || day < 1 || day > 31) return null;
  return entry;
}

/**
 * Build the activation window for a festival occurrence starting in `year`.
 * Windows are half-open [start, end) in the user's local time zone.
 */
export function getFestivalOccurrenceWindow(
  festival: LunarFestivalId,
  year: number,
): FestivalWindow | null {
  // The supplied research projection is authoritative for 2032–2050. The
  // legacy 2026–2031 table remains in place to preserve Aqua's validated
  // current-season convention and compatibility exceptions.
  if (year >= 2032 && year <= 2050) {
    const occurrence = BUNDLED_FESTIVAL_OCCURRENCES.find(item => item.festivalId === festival && item.year === year);
    if (occurrence) {
      const start = localDateFromIsoString(occurrence.activationStart);
      const end = localDateFromIsoString(occurrence.activationEnd);
      return { start, end: addLocalDaysFromDate(end, 1) };
    }
  }
  const date = dateFor(festival, year);
  if (!date) return null;
  const [month, day] = date;
  const make = (offset: number) => addLocalDays(year, month, day, offset);

  switch (festival) {
    case 'sankranti':
      // Bhogi, Makar Sankranti / Pongal, Kanuma, Kaanum (4 days).
      return { start: make(-1), end: make(3) };
    case 'maha-shivaratri':
    case 'ugadi':
    case 'rama-navami':
    case 'raksha-bandhan':
    case 'janmashtami':
      // Day before + festival day.
      return { start: make(-1), end: make(1) };
    case 'holi':
      // Day before through day after (Holika Dahan, Holi, Rangwali).
      return { start: make(-1), end: make(2) };
    case 'ganesh-chaturthi':
      // Festival day + following two days.
      return { start: make(0), end: make(3) };
    case 'navaratri': {
      const dussehra = dateFor('dussehra', year);
      if (!dussehra) return null;
      const end = localDate(year, dussehra[0], dussehra[1]);
      const start = localDate(year, month, day);
      return end.getTime() > start.getTime() ? { start, end } : null;
    }
    case 'dussehra':
      return { start: make(0), end: make(1) };
    case 'diwali':
      // Two days before through two days after.
      return { start: make(-2), end: make(3) };
    case 'eid-ul-fitr':
      // India moon-sighting convention; keep a one-day local observance
      // window and document that the civil date can move by one day.
      return { start: make(0), end: make(1) };
    case 'buddha-purnima':
    case 'onam':
    case 'govardhan-puja':
    case 'bhai-dooj':
      return { start: make(0), end: make(1) };
    default:
      return null;
  }
}

function localDateFromIsoString(value: string): Date {
  const [year, month, day] = value.split('-').map(Number);
  return new Date(year, month - 1, day, 0, 0, 0, 0);
}

function addLocalDaysFromDate(date: Date, offset: number): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + offset, 0, 0, 0, 0);
}

/**
 * All locally calculated windows for a lunar festival that can affect `atYear`.
 * Neighbouring years are included so cross-year windows and exact transition
 * timers stay correct around New Year.
 */
export function getFestivalWindowsForYear(
  festival: LunarFestivalId,
  atYear: number,
): FestivalWindow[] {
  const windows: FestivalWindow[] = [];
  for (let year = atYear - 1; year <= atYear + 2; year++) {
    if (year < FESTIVAL_CALENDAR_FIRST_YEAR || year > FESTIVAL_CALENDAR_LAST_YEAR) continue;
    const window = getFestivalOccurrenceWindow(festival, year);
    if (window) windows.push(window);
  }
  return windows;
}

/** Whether a lunar festival has a verified date for at least one year in range. */
export function isFestivalSupported(festival: LunarFestivalId): boolean {
  for (let year = FESTIVAL_CALENDAR_FIRST_YEAR; year <= FESTIVAL_CALENDAR_LAST_YEAR; year++) {
    if (dateFor(festival, year) || BUNDLED_FESTIVAL_OCCURRENCES.some(item => item.festivalId === festival && item.year === year)) return true;
  }
  return false;
}
