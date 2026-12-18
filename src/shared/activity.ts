import type { ProgressEntry } from '../backend/progress';

export const activityPath = '.aqua/coding-activity.svg';
const dayMs = 86_400_000;
const dayOf = (time: number) => Math.floor(time / dayMs);
const dayLabel = (day: number) => new Date(day * dayMs).toISOString().slice(0, 10);
const months = new Intl.DateTimeFormat('en', { month: 'short', timeZone: 'UTC' });
const colors = ['#89929f', '#a0dbad', '#49a864', '#208344', '#00d85c'];

export function codingActivity(entries: ProgressEntry[], now = Date.now(), zone = 'UTC') {
  let formatter: Intl.DateTimeFormat;
  try {
    formatter = new Intl.DateTimeFormat('en-CA', { timeZone: zone, year: 'numeric', month: '2-digit', day: '2-digit' });
  } catch {
    zone = 'UTC';
    formatter = new Intl.DateTimeFormat('en-CA', { timeZone: zone, year: 'numeric', month: '2-digit', day: '2-digit' });
  }
  const calendarDay = (time: number) => {
    const parts = formatter.formatToParts(time);
    const field = (name: 'year' | 'month' | 'day') => Number(parts.find(part => part.type === name)?.value);
    return dayOf(Date.UTC(field('year'), field('month') - 1, field('day')));
  };
  const today = calendarDay(now);
  const start = new Date(today * dayMs);
  const anniversary = new Date(Date.UTC(start.getUTCFullYear() - 1, start.getUTCMonth(), 1));
  const lastDay = new Date(Date.UTC(anniversary.getUTCFullYear(), anniversary.getUTCMonth() + 1, 0)).getUTCDate();
  anniversary.setUTCDate(Math.min(start.getUTCDate(), lastDay));
  const first = dayOf(anniversary.getTime()) + 1;
  const firstDates = new Map<string, number>();
  const undated = new Set<string>();
  for (const entry of entries) {
    const key = entry.platform + ':' + entry.slug.toLowerCase();
    if (!Number.isFinite(entry.timestamp) || entry.timestamp <= 0 || entry.timestamp > now) {
      undated.add(key);
      continue;
    }
    firstDates.set(key, Math.min(firstDates.get(key) ?? Infinity, calendarDay(entry.timestamp)));
  }
  const counts = new Map<number, number>();
  for (const [key, day] of firstDates) {
    undated.delete(key);
    counts.set(day, (counts.get(day) ?? 0) + 1);
  }
  const days = [...counts.keys()].sort((a, b) => a - b);
  let longest = 0;
  let run = 0;
  let previous = -Infinity;
  for (const day of days) {
    run = day === previous + 1 ? run + 1 : 1;
    longest = Math.max(run, longest);
    previous = day;
  }
  return {
    first, today, counts, longest, timeZone: zone, current: previous >= today - 1 ? run : 0,
    active: days.filter(day => day >= first).length, undated: undated.size,
  };
}

export function activitySvg(activity: ReturnType<typeof codingActivity>) {
  const { first, today, counts } = activity;
  const firstSunday = first - new Date(first * dayMs).getUTCDay();
  const labels: string[] = [];
  const cells: string[] = [];
  let lastMonthX = -Infinity;
  for (let day = first; day <= today; day++) {
    const col = Math.floor((day - firstSunday) / 7);
    const x = 39 + col * 13;
    const date = new Date(day * dayMs);
    if ((day === first || date.getUTCDate() <= 7) && x - lastMonthX >= 38) {
      labels.push('<text x="' + x + '" y="18">' + months.format(date) + '</text>');
      lastMonthX = x;
    }
    const count = counts.get(day) ?? 0;
    const level = count === 0 ? 0 : count === 1 ? 1 : count <= 3 ? 2 : count <= 5 ? 3 : 4;
    cells.push('<rect x="' + x + '" y="' + (26 + date.getUTCDay() * 13) + '" width="10" height="10" rx="2" fill="' +
      colors[level] + '"><title>' + dayLabel(day) + ' · ' + count + ' solved</title></rect>');
  }
  const weekdays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((label, row) =>
    '<text x="5" y="' + (34 + row * 13) + '">' + label + '</text>');
  const legend = colors.map((color, level) =>
    '<rect x="' + (611 + level * 14) + '" y="124" width="10" height="10" rx="2" fill="' + color + '"/>');
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 730 143" role="img" aria-labelledby="title desc">' +
    '<title id="title">Coding activity over the previous 12 months</title>' +
    '<desc id="desc">Daily accepted problems. Levels are zero, one, two to three, four to five, and six or more.</desc>' +
    '<rect width="730" height="143" rx="9" fill="#f6f8fa" class="panel"/>' +
    '<style>text{fill:#24292f;font:10px sans-serif}@media(prefers-color-scheme:dark){.panel{fill:#161b22}text{fill:#f0f6fc}}</style>' +
    [...labels, ...weekdays, ...cells, '<text x="580" y="133">Less</text>', ...legend, '<text x="684" y="133">More</text>'].join('') +
    '</svg>\n';
}
