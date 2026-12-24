import { describe, expect, it } from 'vitest';
import { END_OF_DAY_URGENCY_START_HOUR, isEndOfDayUrgency } from '../src/shared/reminder';

const local = (hour: number, minute = 0, second = 0) =>
  new Date(2026, 11, 23, hour, minute, second, 0);

describe('daily streak end-of-day urgency', () => {
  it('starts in the final hours of the local day', () => {
    expect(END_OF_DAY_URGENCY_START_HOUR).toBe(22);
    expect(isEndOfDayUrgency(local(21, 59, 59))).toBe(false);
    expect(isEndOfDayUrgency(local(22, 0, 0))).toBe(true);
    expect(isEndOfDayUrgency(local(23, 59, 59))).toBe(true);
  });

  it('is inactive for the rest of the day, including just after midnight', () => {
    expect(isEndOfDayUrgency(local(0, 0, 0))).toBe(false);
    expect(isEndOfDayUrgency(local(9, 30, 0))).toBe(false);
    expect(isEndOfDayUrgency(local(15, 0, 0))).toBe(false);
  });
});
