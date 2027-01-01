import { describe, expect, it } from 'vitest';
import {
  ACTIVITY_PATHS,
  HERO_HEADER_PATHS,
  MILESTONES_PATHS,
  OVERVIEW_PATHS,
  PLATFORMS_PATHS,
  README_PLATFORM_REGISTRY,
  README_SIZE_BUDGET_BYTES,
  TOPICS_LANGUAGES_PATHS,
  aggregateTopicsAndLanguages,
  gitBlobSha,
  normalizeLanguageName,
  normalizeTopicName,
  renderActivitySvg,
  renderHeroHeaderSvg,
  renderMilestonesSvg,
  renderOverviewSvg,
  renderPlatformsSvg,
  renderTopicsLanguagesSvg,
  selectMilestones,
  themedPicture,
  truncateText,
  xmlEscape,
} from '../src/shared/readme-theme';
import { codingActivity } from '../src/shared/activity';
import { repoReadme } from '../src/shared/utils';

describe('Aqua v2.0 Stage 0 & Stage 1 README foundation', () => {
  it('escapes XML special characters and strips invalid XML control bytes', () => {
    const dirty = 'my<repo>&"name"\'\u0000\u0007\u000B';
    expect(xmlEscape(dirty)).toBe('my&lt;repo&gt;&amp;&quot;name&quot;&apos;');
  });

  it('truncates excessively long repository names gracefully', () => {
    const longName = 'very-long-coding-interview-preparation-portfolio-2026';
    const result = truncateText(longName, 36);
    expect(result.length).toBeLessThanOrEqual(36);
    expect(result.endsWith('…')).toBe(true);
  });

  it('computes the exact Git blob SHA-1 hash for a file payload', async () => {
    // Verified Git blob hash for "hello\n": ce013625030ba8dba906f756967f9e9ca394464a
    expect(await gitBlobSha('hello\n')).toBe('ce013625030ba8dba906f756967f9e9ca394464a');
  });

  it('keeps conservative 200 KiB README size budget', () => {
    expect(README_SIZE_BUDGET_BYTES).toBe(200 * 1024);
  });

  it('renders light and dark hero header SVGs with no external refs or scripts', () => {
    const dark = renderHeroHeaderSvg({ repository: 'alice/algo-vault', repositoryPrivate: true }, 'dark');
    const light = renderHeroHeaderSvg({ repository: 'alice/algo-vault', repositoryPrivate: false }, 'light');

    expect(dark).toContain('algo-vault');
    expect(dark).toContain('Powered by');
    expect(dark).toContain('Auto Sync');
    expect(dark).toContain('Coding Portfolio');
    expect(dark).toContain('Private');
    expect(dark).not.toContain('CodingHub');
    expect(dark).not.toContain('<script');
    expect(dark).not.toContain('https://');
    expect(dark).not.toContain('<image');

    expect(light).toContain('algo-vault');
    expect(light).not.toContain('Private');
    expect(light).not.toBe(dark);
  });

  it('generates GitHub-compatible themed <picture> markup', () => {
    const picture = themedPicture(HERO_HEADER_PATHS.light, HERO_HEADER_PATHS.dark, 'alice/algo-vault');
    expect(picture).toContain('<picture>');
    expect(picture).toContain('prefers-color-scheme: dark');
    expect(picture).toContain(HERO_HEADER_PATHS.dark);
    expect(picture).toContain('prefers-color-scheme: light');
    expect(picture).toContain(HERO_HEADER_PATHS.light);
    expect(picture).toContain('</picture>');
  });

  it('embeds schema=2 and themed hero header picture in repoReadme without hardcoding CodingHub', () => {
    const md = repoReadme('alice', 'alice/algo-vault', []);
    expect(md).toContain('schema=2');
    expect(md).toContain(HERO_HEADER_PATHS.dark);
    expect(md).toContain(HERO_HEADER_PATHS.light);
    expect(md).toContain(OVERVIEW_PATHS.dark);
    expect(md).toContain(OVERVIEW_PATHS.light);
    expect(md).toContain('href="https://github.com/alice/algo-vault"');
    expect(md).not.toContain('<h3><a href="https://github.com/alice/algo-vault">');
    expect(md).not.toContain('CodingHub');
  });

  it('renders Stage 2 Coding Overview SVGs accurately across edge cases', () => {
    const zero = renderOverviewSvg({ total: 0, currentStreak: 0, activePlatforms: 0, easy: 0, medium: 0, hard: 0, unknown: 0 }, 'dark');
    expect(zero).toContain('Coding Overview');
    expect(zero).toContain('Solved');
    expect(zero).toContain('Day Streak');
    expect(zero).toContain('Platforms');
    expect(zero).not.toContain('>Unknown<');
    expect(zero).not.toContain('<script');
    expect(zero).not.toContain('https://');

    const withUnknownDark = renderOverviewSvg({ total: 350, currentStreak: 24, activePlatforms: 4, easy: 150, medium: 120, hard: 40, unknown: 40 }, 'dark');
    const withUnknownLight = renderOverviewSvg({ total: 350, currentStreak: 24, activePlatforms: 4, easy: 150, medium: 120, hard: 40, unknown: 40 }, 'light');
    expect(withUnknownDark).toContain('350');
    expect(withUnknownDark).toContain('24');
    expect(withUnknownDark).toContain('Unknown');
    expect(withUnknownDark).not.toBe(withUnknownLight);

    const large = renderOverviewSvg({ total: 12345, currentStreak: 365, activePlatforms: 4, easy: 4000, medium: 5000, hard: 3345, unknown: 0 }, 'dark');
    expect(large).toContain('12,345');
  });

  it('renders Stage 3 Platforms & Progress SVGs accurately and supports registry extensibility', () => {
    const empty = renderPlatformsSvg(
      README_PLATFORM_REGISTRY.map(p => ({ id: p.id, name: p.name, accent: p.accent, solved: 0 })),
      0,
      'dark',
    );
    expect(empty).toContain('Platforms &amp; Progress');
    expect(empty).toContain('0%');
    expect(empty).not.toContain('NaN');
    expect(empty).not.toContain('<script');
    expect(empty).not.toContain('https://');

    const rows = [
      { id: 'leetcode', name: 'LeetCode', accent: '#f59e0b', solved: 180 },
      { id: 'geeksforgeeks', name: 'GeeksforGeeks', accent: '#16a34a', solved: 110 },
      { id: 'codechef', name: 'CodeChef', accent: '#c28b5a', solved: 35 },
      { id: 'hackerrank', name: 'HackerRank', accent: '#10b981', solved: 25 },
    ];
    const dark = renderPlatformsSvg(rows, 350, 'dark');
    const light = renderPlatformsSvg(rows, 350, 'light');
    expect(dark).toContain('180');
    expect(dark).toContain('51.4%');
    expect(dark).toContain('31.4%');
    expect(dark).toContain('10.0%');
    expect(dark).toContain('7.1%');
    expect(dark).not.toBe(light);

    const extended = renderPlatformsSvg([...rows, { id: 'codeforces', name: 'Codeforces', accent: '#3b82f6', solved: 10 }], 360, 'dark');
    expect(extended).toContain('Codeforces');

    const emptyReadme = repoReadme('alice', 'alice/algo-vault', []);
    expect(emptyReadme).toContain(PLATFORMS_PATHS.dark);
    expect(emptyReadme).toContain(PLATFORMS_PATHS.light);
    expect(emptyReadme).not.toContain('Folders:');
  });

  it('renders Stage 4 Coding Activity Heatmap SVGs across empty, populated, and undated cases', () => {
    const emptyActivity = codingActivity([], Date.UTC(2026, 11, 25), 'UTC');
    const emptySvg = renderActivitySvg(emptyActivity, 'dark');
    expect(emptySvg).toContain('Coding Activity');
    expect(emptySvg).toContain('Less');
    expect(emptySvg).toContain('More');
    expect(emptySvg).toContain('Active Coding Days (12 mo)');
    expect(emptySvg).toContain('Mon');
    expect(emptySvg).toContain('Sun');
    expect(emptySvg).not.toContain('<script');
    expect(emptySvg).not.toContain('https://');

    const lightSvg = renderActivitySvg(emptyActivity, 'light');
    expect(lightSvg).not.toBe(emptySvg);

    const populatedActivity = codingActivity([
      { id: '1', platform: 'leetcode', slug: 'a', title: 'A', url: 'https://leetcode.com/problems/a/', language: 'python', path: 'LeetCode/a.py', timestamp: Date.UTC(2026, 11, 24) },
      { id: '2', platform: 'leetcode', slug: 'b', title: 'B', url: 'https://leetcode.com/problems/b/', language: 'python', path: 'LeetCode/b.py', timestamp: Date.UTC(2026, 11, 25) },
      { id: '3', platform: 'leetcode', slug: 'c', title: 'C', url: 'https://leetcode.com/problems/c/', language: 'python', path: 'LeetCode/c.py', timestamp: 0 },
    ], Date.UTC(2026, 11, 25), 'UTC');
    expect(populatedActivity.active).toBe(2);
    expect(populatedActivity.current).toBe(2);
    expect(populatedActivity.longest).toBe(2);
    expect(populatedActivity.undated).toBe(1);

    const md = repoReadme('alice', 'alice/algo-vault', [], { activity: populatedActivity });
    expect(md).toContain(ACTIVITY_PATHS.dark);
    expect(md).toContain(ACTIVITY_PATHS.light);
    expect(md).toContain('1 saved problem(s) have no recorded acceptance date and are excluded.');
  });

  it('selects and renders Stage 5 Coding Milestones deterministically across edge cases', () => {
    const empty = selectMilestones({ total: 0, longestStreak: 0, activePlatforms: 0, hardSolved: 0 });
    expect(empty.featured).toEqual([]);
    const emptySvg = renderMilestonesSvg(empty.featured, 'dark');
    expect(emptySvg).toContain('No milestones unlocked yet');
    expect(emptySvg).not.toContain('<script');
    expect(emptySvg).not.toContain('https://');

    const rich = selectMilestones({ total: 350, longestStreak: 14, activePlatforms: 4, hardSolved: 15 });
    expect(rich.featured).toHaveLength(3);
    expect(rich.featured.map(m => m.id)).toEqual(['problems-250', 'streak-14', 'platforms-4']);

    const darkSvg = renderMilestonesSvg(rich.featured, 'dark');
    const lightSvg = renderMilestonesSvg(rich.featured, 'light');
    expect(darkSvg).toContain('250 Problems');
    expect(darkSvg).toContain('14-Day Streak');
    expect(darkSvg).toContain('All Platforms');
    expect(darkSvg).not.toBe(lightSvg);

    const unknownOnly = selectMilestones({ total: 50, longestStreak: 0, activePlatforms: 1, hardSolved: 0 });
    expect(unknownOnly.featured.map(m => m.id)).toEqual(['problems-50']);

    const md = repoReadme('alice', 'alice/algo-vault', []);
    expect(md).toContain(MILESTONES_PATHS.dark);
    expect(md).toContain(MILESTONES_PATHS.light);
  });

  it('normalizes, aggregates, and renders Stage 6 Topics & Languages accurately', () => {
    expect(normalizeTopicName('array')).toBe('Arrays');
    expect(normalizeTopicName('DP')).toBe('Dynamic Programming');
    expect(normalizeTopicName('graph')).toBe('Graphs');
    expect(normalizeTopicName('string')).toBe('Strings');
    expect(normalizeLanguageName('Python3')).toBe('Python');
    expect(normalizeLanguageName('c')).toBe('C');
    expect(normalizeLanguageName('cpp')).toBe('C++');
    expect(normalizeLanguageName('')).toBe('Unknown');

    const summary = aggregateTopicsAndLanguages([
      { platform: 'leetcode', slug: 'two-sum', language: 'Python3', tags: ['array', 'Hash Map'] },
      // Duplicate submission in same language should NOT inflate counts
      { platform: 'leetcode', slug: 'two-sum', language: 'python', tags: ['Arrays'] },
      // Same problem in a different language counts once in Java too
      { platform: 'leetcode', slug: 'two-sum', language: 'Java', tags: ['Arrays'] },
      { platform: 'codechef', slug: 'dp-1', language: 'cpp', tags: ['DP'] },
      { platform: 'hackerrank', slug: 'no-tags', language: 'C', tags: [] },
    ]);
    expect(summary.totalUnique).toBe(3);
    expect(summary.missingTopicCount).toBe(1);
    expect(summary.topics.find(t => t.label === 'Arrays')?.count).toBe(1);
    expect(summary.topics.find(t => t.label === 'Dynamic Programming')?.count).toBe(1);
    expect(summary.languages.find(l => l.label === 'Python')?.count).toBe(1);
    expect(summary.languages.find(l => l.label === 'Java')?.count).toBe(1);
    expect(summary.languages.find(l => l.label === 'C++')?.count).toBe(1);
    expect(summary.languages.find(l => l.label === 'C')?.count).toBe(1);

    const dark = renderTopicsLanguagesSvg(summary, 'dark');
    const light = renderTopicsLanguagesSvg(summary, 'light');
    expect(dark).toContain('Top Topics');
    expect(dark).toContain('Languages');
    expect(dark).toContain('Arrays');
    expect(dark).toContain('Dynamic Programming');
    expect(dark).not.toContain('<script');
    expect(dark).not.toContain('https://');
    expect(dark).not.toBe(light);

    const md = repoReadme('alice', 'alice/algo-vault', []);
    expect(md).toContain(TOPICS_LANGUAGES_PATHS.dark);
    expect(md).toContain(TOPICS_LANGUAGES_PATHS.light);
    expect(md.indexOf(MILESTONES_PATHS.dark)).toBeLessThan(md.indexOf(TOPICS_LANGUAGES_PATHS.dark));
    expect(md.indexOf(TOPICS_LANGUAGES_PATHS.dark)).toBeLessThan(md.indexOf('Recently Solved'));
  });

  it('renders Stage 7 Recently Solved native table with max 5 unique rows and YYYY-MM-DD dates', () => {
    const emptyMd = repoReadme('alice', 'alice/algo-vault', []);
    expect(emptyMd).toContain('🕒 Recently Solved');
    expect(emptyMd).toContain('No accepted solutions synced yet.');

    const mk = (i: number, lang: string, path: string, ts: number, difficulty = 'Easy', title = `Problem ${i}`) => ({
      id: `${i}-${lang}`,
      status: 'success' as const,
      timestamp: ts,
      path,
      submission: {
        id: String(i),
        platform: 'leetcode' as const,
        slug: `problem-${i}`,
        title,
        url: `https://leetcode.com/problems/problem-${i}/`,
        language: lang,
        difficulty,
        code: 'pass',
        timestamp: ts,
      },
    });

    const records = [
      mk(1, 'python3', 'LeetCode/p1.py', Date.UTC(2026, 11, 20), 'Easy', 'Two <Sum> & Café'),
      mk(1, 'java', 'LeetCode/p1.java', Date.UTC(2026, 11, 21), 'Easy', 'Two <Sum> & Café'),
      mk(2, 'python', 'LeetCode/p2.py', Date.UTC(2026, 11, 22), 'Medium'),
      mk(3, 'cpp', 'LeetCode/p3.cpp', Date.UTC(2026, 11, 23), 'Hard'),
      mk(4, 'go', 'LeetCode/p4.go', Date.UTC(2026, 11, 24), ''),
      mk(5, 'rust', 'LeetCode/p5.rs', Date.UTC(2026, 11, 25), 'Easy'),
      mk(6, 'c', 'LeetCode/p6.c', Date.UTC(2026, 11, 26), 'Easy'),
      mk(7, 'python', 'LeetCode/p7.py', 0, 'Easy', 'Undated Problem'),
    ];
    const md = repoReadme('alice', 'alice/algo-vault', records);
    const section = md.split('🕒 Recently Solved')[1].split('Solved Problems Catalog')[0];
    expect(section).toContain('<th align="left">Problem</th><th>Platform</th><th>Difficulty</th><th>Language</th><th>Solved On</th>');
    expect(section).toContain('2026-12-26');
    expect(section).toContain('⚪ Unknown');
    expect(section).not.toContain('Undated Problem');
    expect(section).not.toContain('1. Two');
    expect(section.match(/<tr><td align="left">/g)).toHaveLength(5);
    expect(section).toContain('Browse all solved problems ↓');
    expect(md.indexOf(TOPICS_LANGUAGES_PATHS.dark)).toBeLessThan(md.indexOf('🕒 Recently Solved'));
    expect(md.indexOf('🕒 Recently Solved')).toBeLessThan(md.indexOf('Solved Problems Catalog'));
  });
});
