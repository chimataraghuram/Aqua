import { describe, expect, it } from 'vitest';
import { activityPath, activitySvg, codingActivity } from '../src/shared/activity';
import { repoReadme } from '../src/shared/utils';
import type { ProgressEntry } from '../src/backend/progress';

const entry = (slug: string, date: string, platform: ProgressEntry['platform'] = 'leetcode'): ProgressEntry => ({
  id: slug + date, platform, slug, title: slug, url: 'https://leetcode.com/problems/' + slug,
  language: 'Python', path: 'LeetCode/' + slug + '.py', timestamp: Date.parse(date),
});
const now = Date.parse('2026-01-03T12:00:00Z');

describe('README coding activity', () => {
  it('uses the saved calendar zone across a daylight saving transition', () => {
    const result = codingActivity([
      entry('before', '2026-03-08T04:55:00Z'),
      entry('after', '2026-03-09T03:55:00Z'),
    ], Date.parse('2026-03-09T04:10:00Z'), 'America/New_York');
    expect(result).toMatchObject({ timeZone: 'America/New_York', active: 2, current: 2, longest: 2 });
  });
  it('uses first recorded dates, separates platforms, and handles offsets and year boundaries', () => {
    const result = codingActivity([
      entry('first', '2025-12-30T23:30:00-02:00'),
      entry('first', '2026-01-03T02:00:00Z'),
      entry('first', '2026-01-01T00:00:00Z', 'codechef'),
      entry('other', '2026-01-01T01:00:00Z'),
      entry('last', '2026-01-02T00:00:00Z'),
      { ...entry('imported', ''), timestamp: 0 },
      entry('invalid', ''),
      entry('future', '2026-01-05T00:00:00Z'),
    ], now);
    expect([...result.counts.values()]).toEqual([1, 2, 1]);
    expect(result).toMatchObject({ active: 3, current: 3, longest: 3, undated: 3 });
    expect(codingActivity([entry('old', '2025-10-01')], now)).toMatchObject({ current: 0, longest: 1 });
  });

  it('generates seven rows and a legend for an empty calendar with a 12-month leap boundary', () => {
    const activity = codingActivity([], Date.parse('2024-02-29T12:00:00Z'));
    expect(activity.today - activity.first + 1).toBe(366);
    expect(activity).toMatchObject({ active: 0, current: 0, longest: 0, undated: 0 });
    const svg = activitySvg(activity);
    expect(svg.match(/<title>\d{4}-/g)).toHaveLength(366);
    for (const label of ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Less', 'More']) {
      expect(svg).toContain('>' + label + '</text>');
    }
    expect(svg).toContain('prefers-color-scheme:dark');
    expect(activitySvg(activity)).toBe(svg);
  });

  it('regenerates a single section and relative SVG link between progress and catalog', () => {
    const activity = codingActivity([{ ...entry('legacy', ''), timestamp: 0 }], now);
    const render = () => repoReadme('owner', 'owner/practice', [], { activity });
    const readme = render();
    expect(render()).toBe(readme);
    expect(readme.match(/Coding Activity:/g)).toHaveLength(1);
    expect(readme.indexOf('Platforms & Progress')).toBeLessThan(readme.indexOf('Coding Activity:'));
    expect(readme.indexOf('Coding Activity:')).toBeLessThan(readme.indexOf('Solved Problems Catalog'));
    expect(readme).toContain('srcset=".aqua/coding-activity-dark.svg"');
    expect(readme).toContain('srcset=".aqua/coding-activity-light.svg"');
    expect(readme).toContain('1 saved problem(s) have no recorded acceptance date');
  });

  it('handles Asia/Kolkata midnight boundaries and preserves yesterday streak during today', () => {
    // 2026-01-01 23:50 IST == 2026-01-01T18:20:00Z
    // 2026-01-02 00:10 IST == 2026-01-01T18:40:00Z
    const istNow = Date.parse('2026-01-03T10:00:00Z'); // 2026-01-03 15:30 IST
    const res = codingActivity([
      entry('p1', '2026-01-01T18:20:00Z'),
      entry('p2', '2026-01-01T18:40:00Z'),
    ], istNow, 'Asia/Kolkata');
    expect(res).toMatchObject({ timeZone: 'Asia/Kolkata', active: 2, current: 2, longest: 2 });

    // Missing all of 2026-01-03 breaks the current streak on 2026-01-04 IST while preserving longest=2.
    const nextDay = codingActivity([
      entry('p1', '2026-01-01T18:20:00Z'),
      entry('p2', '2026-01-01T18:40:00Z'),
    ], Date.parse('2026-01-04T10:00:00Z'), 'Asia/Kolkata');
    expect(nextDay).toMatchObject({ timeZone: 'Asia/Kolkata', active: 2, current: 0, longest: 2 });
  });

  it('excludes capture estimates from accepted-day streaks but keeps verified acceptance time', () => {
    const estimated = { ...entry('estimated', '2026-01-03T10:00:00Z'), timestampKind: 'capture-estimate' as const };
    const verified = {
      ...entry('verified', '2026-01-03T10:00:00Z'),
      timestampKind: 'verified-acceptance' as const,
      acceptanceTimestamp: Date.parse('2026-01-02T23:30:00Z'),
      timestamp: Date.parse('2026-01-03T10:00:00Z'),
    };
    const result = codingActivity([estimated, verified], now, 'UTC');
    expect(result.active).toBe(1);
    expect(result.undated).toBe(1);
    expect(result.counts.has(Math.floor(Date.parse('2026-01-02T00:00:00Z') / 86_400_000))).toBe(true);
  });

  it('counts a directly observed live acceptance while still excluding unknown history', () => {
    const live = { ...entry('live', '2026-01-03T10:00:00Z'), timestampKind: 'live-observed' as const };
    const unknown = { ...entry('historical', '2026-01-03T10:00:00Z'), timestampKind: 'unavailable' as const };
    const result = codingActivity([live, unknown], now, 'UTC');
    expect(result.active).toBe(1);
    expect(result.undated).toBe(1);
    expect(result.current).toBe(1);
  });
});
