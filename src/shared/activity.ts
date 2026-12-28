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
    const timestamp = entry.timestampKind === 'verified-acceptance'
      ? (entry.acceptanceTimestamp ?? entry.timestamp)
      : entry.timestamp;
    if (entry.timestampKind === 'capture-estimate' || entry.timestampKind === 'unavailable' ||
        !Number.isFinite(timestamp) || timestamp <= 0 || timestamp > now) {
      undated.add(key);
      continue;
    }
    firstDates.set(key, Math.min(firstDates.get(key) ?? Infinity, calendarDay(timestamp)));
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
  const step = 17;
  const gridX = 68;
  const gridY = 70;
  for (let day = first; day <= today; day++) {
    const col = Math.floor((day - firstSunday) / 7);
    const x = gridX + col * step;
    const date = new Date(day * dayMs);
    if ((day === first || date.getUTCDate() <= 7) && x - lastMonthX >= 38) {
      labels.push('<text x="' + x + '" y="54">' + months.format(date) + '</text>');
      lastMonthX = x;
    }
    const count = counts.get(day) ?? 0;
    const level = count === 0 ? 0 : count === 1 ? 1 : count <= 3 ? 2 : count <= 5 ? 3 : 4;
    cells.push('<rect x="' + x + '" y="' + (gridY + date.getUTCDay() * step) + '" width="13" height="13" rx="3" fill="' +
      colors[level] + '"><title>' + dayLabel(day) + ' · ' + count + ' solved</title></rect>');
  }
  const weekdays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((label, row) =>
    '<text x="16" y="' + (gridY + 10 + row * step) + '">' + label + '</text>');
  const legend = colors.map((color, level) =>
    '<rect x="' + (720 + level * 18) + '" y="184" width="13" height="13" rx="3" fill="' + color + '"/>');
  const year = new Date(today * dayMs).getUTCFullYear();
  const card = (x: number, accent: string, icon: string, label: string, value: string, subtitle: string) =>
    `<rect x="${x}" y="218" width="285" height="78" rx="16" fill="#0e2237" stroke="${accent}" stroke-width="2"/><text x="${x + 20}" y="${245}" font-size="25" fill="${accent}">${icon}</text><text x="${x + 60}" y="${242}" class="cardLabel">${label}</text><text x="${x + 60}" y="${273}" class="cardValue">${value}</text><text x="${x + 164}" y="${273}" class="cardSub">${subtitle}</text>`;
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 320" role="img" aria-labelledby="title desc">' +
    '<title id="title">Coding activity over the previous 12 months</title>' +
    '<desc id="desc">Daily accepted problems. Levels are zero, one, two to three, four to five, and six or more.</desc>' +
    '<rect x="4" y="4" width="1192" height="312" rx="18" fill="#0b1728" stroke="#2d9edb" stroke-width="2"/>' +
    '<style>text{font-family:Inter,Segoe UI,Arial,sans-serif;fill:#d9e6f4}.heading{font-size:22px;font-weight:700}.muted{fill:#9fb0c8;font-size:12px}.cardLabel{fill:#d9e6f4;font-size:13px;font-weight:700}.cardValue{fill:#f6fbff;font-size:25px;font-weight:800}.cardSub{fill:#9fb0c8;font-size:11px}@media(prefers-color-scheme:dark){text{fill:#d9e6f4}}</style>' +
    `<text x="28" y="34" class="heading">📅 Coding Activity Heatmap</text><rect x="1038" y="16" width="130" height="28" rx="14" fill="#132d49" stroke="#6fc9f5"/><text x="1103" y="35" text-anchor="middle" class="muted">${year} ▾</text>` +
    [...labels, ...weekdays, ...cells, '<text x="630" y="195" class="muted">Less</text>', ...legend, '<text x="830" y="195" class="muted">More</text>',
      card(120, '#29a9ff', '▣', 'Active Coding Days', `${activity.active}`, 'last 12 months'),
      card(440, '#ff9d3f', '🔥', 'Current Streak', `${Math.max(0, activity.current)} Days`, ''),
      card(760, '#ffd12b', '🏆', 'Longest Streak', `${Math.max(0, activity.longest)} Days`, 'all time')].join('') +
    '</svg>\n';
}
