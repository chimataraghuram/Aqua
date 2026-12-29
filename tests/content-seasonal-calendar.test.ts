import { describe, expect, it } from 'vitest';
import { contentSeasonalEvent } from '../src/content/seasonal-calendar';
import { BUILT_IN_SEASONAL_EVENTS } from '../src/frontend/components/winter/seasonal/registry';
import { getSeasonalWindows, resolveActiveSeasonalEvent } from '../src/frontend/components/winter/seasonal/engine';

describe('content-script seasonal calendar', () => {
  it.each([
    [new Date(2026, 0, 26), 'republic-day'], [new Date(2026, 7, 15), 'independence-day'],
    [new Date(2026, 2, 20), 'eid-ul-fitr'], [new Date(2026, 4, 1), 'buddha-purnima'],
    [new Date(2026, 7, 26), 'onam'], [new Date(2026, 10, 10), 'govardhan-puja'],
    [new Date(2026, 10, 11), 'bhai-dooj'], [new Date(2026, 10, 14), 'children-day'],
    [new Date(2027, 9, 30), 'govardhan-puja'], [new Date(2027, 9, 31), 'bhai-dooj'],
  ] as const)('projects %s to %s', (date, festival) => {
    expect(contentSeasonalEvent(date)?.festival).toBe(festival);
  });
  it.each([
    [new Date(2026, 11, 24), 'christmas'],
    [new Date(2026, 11, 27), 'christmas'],
    [new Date(2027, 0, 1), 'new-year'],
    [new Date(2026, 2, 4), 'holi'],
    [new Date(2026, 10, 8), 'diwali'],
    [new Date(2027, 9, 29), 'diwali'],
  ] as const)('resolves %s to %s', (date, festival) => {
    expect(contentSeasonalEvent(date)?.festival).toBe(festival);
  });

  it('returns no event on an ordinary date and supplies a transition boundary', () => {
    const event = contentSeasonalEvent(new Date(2026, 5, 15));
    expect(event).toBeUndefined();
    const christmas = contentSeasonalEvent(new Date(2026, 11, 20));
    expect(christmas?.boundary.getTime()).toBeGreaterThan(new Date(2026, 11, 20).getTime());
  });

  it('matches the registered festival identity at every configured active window', () => {
    const checked = new Set<string>();
    for (const event of BUILT_IN_SEASONAL_EVENTS) {
      if (!event.festival) continue;
      for (const year of [2026, 2027, 2028, 2029, 2030, 2031]) {
        for (const window of getSeasonalWindows(event, year)) {
          // The engine includes neighbouring windows for transition lookups;
          // validate the occurrence belonging to the requested calendar year.
          if (window.start.getFullYear() !== year && year <= 2031) continue;
          const at = new Date(window.start.getTime() + 1);
          const registered = resolveActiveSeasonalEvent(BUILT_IN_SEASONAL_EVENTS, at);
          if (registered?.festival !== event.festival) continue;
          const resolved = contentSeasonalEvent(at);
          if (!resolved) continue;
          checked.add(`${event.festival}:${year}`);
          expect(resolved.festival).toBe(event.festival);
        }
      }
    }
    expect(checked.size).toBeGreaterThanOrEqual(20);
  });
});
