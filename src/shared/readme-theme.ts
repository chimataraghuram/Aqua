export type ReadmeThemeName = 'dark' | 'light';

export interface ReadmeThemeTokens {
  readonly bg: string;
  readonly surface: string;
  readonly surfaceAlt: string;
  readonly border: string;
  readonly accent: string;
  readonly accentSoft: string;
  readonly text: string;
  readonly muted: string;
  readonly badgeBg: string;
  readonly badgeBorder: string;
  readonly badgeText: string;
  readonly privateBg: string;
  readonly privateBorder: string;
  readonly privateText: string;
  readonly divider: string;
}

export const README_THEMES: Record<ReadmeThemeName, ReadmeThemeTokens> = {
  dark: {
    bg: '#08111f',
    surface: '#0d1b2e',
    surfaceAlt: '#10243d',
    border: '#1e3a5f',
    accent: '#38bdf8',
    accentSoft: '#2dd4bf',
    text: '#f8fafc',
    muted: '#94a3b8',
    badgeBg: '#0c2338',
    badgeBorder: '#1f4d73',
    badgeText: '#bae6fd',
    privateBg: '#2e1a47',
    privateBorder: '#7c3aed',
    privateText: '#ede9fe',
    divider: '#1e3a5f',
  },
  light: {
    bg: '#f8fafc',
    surface: '#ffffff',
    surfaceAlt: '#f0f9ff',
    border: '#cbd5e1',
    accent: '#0284c7',
    accentSoft: '#0d9488',
    text: '#0f172a',
    muted: '#475569',
    badgeBg: '#e0f2fe',
    badgeBorder: '#7dd3fc',
    badgeText: '#0369a1',
    privateBg: '#f3e8ff',
    privateBorder: '#c084fc',
    privateText: '#6b21a8',
    divider: '#e2e8f0',
  },
};

export const HERO_HEADER_PATHS = {
  dark: '.aqua/hero-header-dark.svg',
  light: '.aqua/hero-header-light.svg',
} as const;

export const OVERVIEW_PATHS = {
  dark: '.aqua/coding-overview-dark.svg',
  light: '.aqua/coding-overview-light.svg',
} as const;

export const PLATFORMS_PATHS = {
  dark: '.aqua/platforms-progress-dark.svg',
  light: '.aqua/platforms-progress-light.svg',
} as const;

export const ACTIVITY_PATHS = {
  dark: '.aqua/coding-activity-dark.svg',
  light: '.aqua/coding-activity-light.svg',
} as const;

export const MILESTONES_PATHS = {
  dark: '.aqua/coding-milestones-dark.svg',
  light: '.aqua/coding-milestones-light.svg',
} as const;

export const TOPICS_LANGUAGES_PATHS = {
  dark: '.aqua/topics-languages-dark.svg',
  light: '.aqua/topics-languages-light.svg',
} as const;

export const PORTFOLIO_OVERVIEW_PATHS = {
  dark: '.aqua/portfolio/overview-dark.svg',
  light: '.aqua/portfolio/overview-light.svg',
} as const;
export const PORTFOLIO_DIFFICULTY_PATHS = {
  dark: '.aqua/portfolio/difficulty-dark.svg',
  light: '.aqua/portfolio/difficulty-light.svg',
} as const;
export const PORTFOLIO_LANGUAGES_PATHS = {
  dark: '.aqua/portfolio/languages-dark.svg',
  light: '.aqua/portfolio/languages-light.svg',
} as const;

const TOPIC_NORMALIZATION: Readonly<Record<string, string>> = {
  array: 'Arrays',
  arrays: 'Arrays',
  string: 'Strings',
  strings: 'Strings',
  graph: 'Graphs',
  graphs: 'Graphs',
  dp: 'Dynamic Programming',
  'dynamic programming': 'Dynamic Programming',
  tree: 'Trees',
  trees: 'Trees',
  'hash table': 'Hash Table',
  'hash map': 'Hash Table',
  hashmap: 'Hash Table',
  'linked list': 'Linked List',
  'binary search': 'Binary Search',
  'two pointers': 'Two Pointers',
  greedy: 'Greedy',
  backtracking: 'Backtracking',
  stack: 'Stack',
  queue: 'Queue',
  heap: 'Heap',
  'priority queue': 'Heap',
  math: 'Math',
  sorting: 'Sorting',
};

export function normalizeTopicName(raw: string): string {
  const cleaned = raw.trim().replace(/\s+/g, ' ');
  if (!cleaned) return '';
  return TOPIC_NORMALIZATION[cleaned.toLowerCase()] ?? cleaned;
}

const LANGUAGE_NORMALIZATION: Readonly<Record<string, string>> = {
  python: 'Python',
  python2: 'Python',
  'python 2': 'Python',
  python3: 'Python',
  'python 3': 'Python',
  py: 'Python',
  pypy: 'Python',
  pypy3: 'Python',
  'pypy 3': 'Python',
  cpp: 'C++',
  'c++': 'C++',
  'c++11': 'C++',
  'c++14': 'C++',
  'c++17': 'C++',
  'c++20': 'C++',
  'c++23': 'C++',
  cpp11: 'C++',
  cpp14: 'C++',
  cpp17: 'C++',
  cpp20: 'C++',
  cpp23: 'C++',
  'gnu c++': 'C++',
  'gnu c++11': 'C++',
  'gnu c++14': 'C++',
  'gnu c++17': 'C++',
  'gnu c++20': 'C++',
  c: 'C',
  'gnu c': 'C',
  c99: 'C',
  c11: 'C',
  c17: 'C',
  java: 'Java',
  'java 8': 'Java',
  'java 11': 'Java',
  'java 17': 'Java',
  'java 21': 'Java',
  java8: 'Java',
  java11: 'Java',
  java17: 'Java',
  java21: 'Java',
  'java (8)': 'Java',
  'java (11)': 'Java',
  'java (17)': 'Java',
  'java (21)': 'Java',
  javascript: 'JavaScript',
  'javascript (node.js)': 'JavaScript',
  nodejs: 'JavaScript',
  'node.js': 'JavaScript',
  node: 'JavaScript',
  js: 'JavaScript',
  typescript: 'TypeScript',
  ts: 'TypeScript',
  go: 'Go',
  golang: 'Go',
  rust: 'Rust',
  ruby: 'Ruby',
  kotlin: 'Kotlin',
  swift: 'Swift',
  php: 'PHP',
  dart: 'Dart',
  scala: 'Scala',
  csharp: 'C#',
  'c sharp': 'C#',
  'c#': 'C#',
  sql: 'SQL',
  mysql: 'SQL',
  postgresql: 'SQL',
  postgres: 'SQL',
  mssql: 'SQL',
  'ms sql server': 'SQL',
  oraclesql: 'SQL',
  sqlite: 'SQL',
  sqlite3: 'SQL',
  'sql server': 'SQL',
  'microsoft sql server': 'SQL',
  sqlserver: 'SQL',
  't-sql': 'SQL',
  tsql: 'SQL',
  'oracle sql': 'SQL',
  'pl/sql': 'SQL',
  plsql: 'SQL',
  'postgresql (psql)': 'SQL',
  'mysql 8': 'SQL',
  'postgresql 15': 'SQL',
};

export function normalizeLanguageName(raw: string): string {
  const cleaned = raw.trim().replace(/\s+/g, ' ');
  if (!cleaned) return 'Unknown';
  return LANGUAGE_NORMALIZATION[cleaned.toLowerCase()] ?? cleaned;
}

/**
 * Stable internal language identity. Display statistics intentionally group
 * SQL under one label, but repository progress must retain a verified dialect
 * when the platform exposes one so MySQL and PostgreSQL cannot overwrite each
 * other merely because both use the `.sql` extension.
 */
export function languageIdentity(raw: string): string {
  const cleaned = raw.trim().replace(/\s+/g, ' ').toLowerCase();
  const compact = cleaned.replace(/[()\s-]+/g, '');
  const dialect =
    compact === 'mysql' ? 'mysql' :
      compact === 'postgresql' || compact === 'postgres' || compact === 'postgresqlpsql' ? 'postgresql' :
        compact === 'mssql' || compact === 'mssqlserver' || compact === 'sqlserver' || compact === 'tsql' || compact === 'microsoftsqlserver' ? 'mssql' :
          compact === 'oraclesql' || compact === 'oracle' || compact === 'plsql' ? 'oracle' :
            compact === 'sqlite' || compact === 'sqlite3' ? 'sqlite' : undefined;
  return dialect ? `SQL:${dialect}` : normalizeLanguageName(raw).toLowerCase();
}

export interface TopicOrLanguageStat {
  readonly label: string;
  readonly count: number;
}

export interface TopicsLanguagesSummary {
  readonly totalUnique: number;
  readonly topics: readonly TopicOrLanguageStat[];
  readonly languages: readonly TopicOrLanguageStat[];
  readonly missingTopicCount: number;
}

const LANGUAGE_COLORS: Readonly<Record<string, string>> = {
  Python: '#3b82f6',
  Java: '#f97316',
  'C++': '#60a5fa',
  C: '#94a3b8',
  JavaScript: '#eab308',
  TypeScript: '#0ea5e9',
  Go: '#06b6d4',
  Rust: '#ea580c',
  Ruby: '#e11d48',
  Kotlin: '#a855f7',
  PHP: '#818cf8',
  'C#': '#10b981',
  SQL: '#14b8a6',
};

/**
 * Aggregate top 5 unique-problem topics and top 5 unique-problem languages
 * deterministically (never fabricating topics or inflating counts).
 */
export function aggregateTopicsAndLanguages(
  records: ReadonlyArray<{ platform: string; slug: string; language: string; tags?: readonly string[] }>,
): TopicsLanguagesSummary {
  const uniqueProblems = new Set<string>();
  const topicSets = new Map<string, Set<string>>();
  const languageSets = new Map<string, Set<string>>();
  const hasTopic = new Set<string>();

  for (const r of records) {
    const key = `${r.platform || 'leetcode'}:${r.slug.toLowerCase()}`;
    uniqueProblems.add(key);

    const lang = normalizeLanguageName(r.language);
    if (!languageSets.has(lang)) languageSets.set(lang, new Set());
    languageSets.get(lang)!.add(key);

    const tags = (r.tags ?? []).map(normalizeTopicName).filter(Boolean);
    if (tags.length > 0) {
      hasTopic.add(key);
      for (const tag of tags) {
        if (!topicSets.has(tag)) topicSets.set(tag, new Set());
        topicSets.get(tag)!.add(key);
      }
    }
  }

  const sortTop5 = (map: Map<string, Set<string>>): TopicOrLanguageStat[] =>
    [...map.entries()]
      .map(([label, set]) => ({ label, count: set.size }))
      .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label, 'en'))
      .slice(0, 5);

  return {
    totalUnique: uniqueProblems.size,
    topics: sortTop5(topicSets),
    languages: sortTop5(languageSets),
    missingTopicCount: Math.max(0, uniqueProblems.size - hasTopic.size),
  };
}

export const PROBLEM_MILESTONE_TIERS = [1, 10, 25, 50, 100, 250, 500, 1000, 2500, 5000, 10000] as const;
export const STREAK_MILESTONE_TIERS = [3, 7, 14, 30, 50, 100, 365] as const;

export interface EarnedMilestone {
  readonly id: string;
  readonly badgeValue: string;
  readonly title: string;
  readonly description: string;
  readonly color: 'aqua' | 'gold' | 'purple' | 'emerald';
  readonly category: 'problems' | 'streak' | 'diversity';
}

export interface MilestoneInput {
  total: number;
  longestStreak: number;
  activePlatforms: number;
  hardSolved: number;
}

/**
 * Compute all earned milestones deterministically from canonical verified data.
 * Never awards difficulty achievements from Unknown records.
 */
export function selectMilestones(input: MilestoneInput): {
  featured: EarnedMilestone[];
  allEarned: EarnedMilestone[];
} {
  const safeTotal = Math.max(0, Math.floor(input.total));
  const safeStreak = Math.max(0, Math.floor(input.longestStreak));
  const safePlatforms = Math.max(0, Math.floor(input.activePlatforms));
  const safeHard = Math.max(0, Math.floor(input.hardSolved));

  const formatShort = (n: number) => (n >= 1000 ? `${n / 1000}K` : String(n));

  const problemMilestones: EarnedMilestone[] = PROBLEM_MILESTONE_TIERS
    .filter(tier => safeTotal >= tier)
    .map(tier => ({
      id: `problems-${tier}`,
      badgeValue: formatShort(tier),
      title: `${tier.toLocaleString('en-US')} Problem${tier === 1 ? '' : 's'}`,
      description: `Solved ${tier.toLocaleString('en-US')} unique problem${tier === 1 ? '' : 's'}`,
      color: tier >= 250 ? 'gold' : 'aqua',
      category: 'problems',
    }));

  const streakMilestones: EarnedMilestone[] = STREAK_MILESTONE_TIERS
    .filter(tier => safeStreak >= tier)
    .map(tier => ({
      id: `streak-${tier}`,
      badgeValue: `${tier}d`,
      title: `${tier}-Day Streak`,
      description: `Coded for ${tier} consecutive days`,
      color: 'purple',
      category: 'streak',
    }));

  const diversityMilestones: EarnedMilestone[] = [];
  if (safePlatforms >= 2) {
    diversityMilestones.push({
      id: `platforms-${safePlatforms >= 4 ? 4 : 2}`,
      badgeValue: `${safePlatforms >= 4 ? 4 : 2}P`,
      title: safePlatforms >= 4 ? 'All Platforms' : 'Multi-Platform',
      description: safePlatforms >= 4 ? 'Active across all 4 platforms' : `Active on ${safePlatforms} coding platforms`,
      color: 'emerald',
      category: 'diversity',
    });
  }
  if (safeHard >= 10) {
    const hardTier = safeHard >= 50 ? 50 : safeHard >= 25 ? 25 : 10;
    diversityMilestones.push({
      id: `hard-${hardTier}`,
      badgeValue: `${hardTier}H`,
      title: `${hardTier} Hard Solved`,
      description: `Cleared ${hardTier} Hard-rated problems`,
      color: 'gold',
      category: 'diversity',
    });
  }

  const allEarned = [...problemMilestones, ...streakMilestones, ...diversityMilestones];
  const featured: EarnedMilestone[] = [];

  if (problemMilestones.length) featured.push(problemMilestones[problemMilestones.length - 1]);
  if (streakMilestones.length) featured.push(streakMilestones[streakMilestones.length - 1]);
  if (diversityMilestones.length && featured.length < 3) {
    featured.push(diversityMilestones[0]);
  }
  if (featured.length < 3 && diversityMilestones.length > 1 && !featured.includes(diversityMilestones[1])) {
    featured.push(diversityMilestones[1]);
  }

  return { featured: featured.slice(0, 3), allEarned };
}

export interface PlatformRegistryEntry {
  readonly id: 'leetcode' | 'geeksforgeeks' | 'codechef' | 'hackerrank' | 'codeforces' | 'code360' | 'takeuforward' | 'neetcode';
  readonly name: string;
  readonly directory: string;
  readonly accent: string;
  readonly supported: boolean;
  /** Create an empty placeholder folder during initial repository setup (default: false / on-demand). */
  readonly defaultFolder?: boolean;
}

export const README_PLATFORM_REGISTRY: readonly PlatformRegistryEntry[] = [
  { id: 'leetcode', name: 'LeetCode', directory: 'LeetCode', accent: '#f59e0b', supported: true, defaultFolder: true },
  { id: 'geeksforgeeks', name: 'GeeksforGeeks', directory: 'GeeksforGeeks', accent: '#16a34a', supported: true, defaultFolder: true },
  { id: 'codechef', name: 'CodeChef', directory: 'CodeChef', accent: '#c28b5a', supported: true, defaultFolder: true },
  { id: 'hackerrank', name: 'HackerRank', directory: 'HackerRank', accent: '#10b981', supported: true, defaultFolder: true },
  { id: 'codeforces', name: 'Codeforces', directory: 'Codeforces', accent: '#3b82f6', supported: true, defaultFolder: false },
  { id: 'code360', name: 'Code360', directory: 'Code360', accent: '#f97316', supported: true, defaultFolder: false },
  { id: 'takeuforward', name: 'Take You Forward', directory: 'TakeYouForward', accent: '#ef4444', supported: true, defaultFolder: false },
  { id: 'neetcode', name: 'NeetCode', directory: 'NeetCode', accent: '#6366f1', supported: true, defaultFolder: false },
];

/** Conservative rendered README size budget (GitHub truncates at ~500 KiB). */
export const README_SIZE_BUDGET_BYTES = 200 * 1024;

/**
 * Strip illegal XML 1.0 control characters and escape markup entities.
 * Safe for repository names, branch names, and user-supplied metadata.
 */
export function xmlEscape(value: string): string {
  const cleaned = value.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '');
  return cleaned
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&apos;');
}

export function truncateText(value: string, maxLength: number): string {
  const trimmed = value.trim();
  if (trimmed.length <= maxLength) return trimmed;
  return `${trimmed.slice(0, Math.max(1, maxLength - 1)).trimEnd()}…`;
}

/**
 * Compute Git blob SHA-1 hash matching GitHub's Git Data API tree entries.
 */
export async function gitBlobSha(content: string): Promise<string> {
  const encoder = new TextEncoder();
  const body = encoder.encode(content);
  const header = encoder.encode(`blob ${body.byteLength}\0`);
  const combined = new Uint8Array(header.byteLength + body.byteLength);
  combined.set(header, 0);
  combined.set(body, header.byteLength);
  const digest = new Uint8Array(await crypto.subtle.digest('SHA-1', combined));
  return Array.from(digest, byte => byte.toString(16).padStart(2, '0')).join('');
}

export function svgDocument(
  width: number,
  height: number,
  title: string,
  description: string,
  theme: ReadmeThemeName,
  body: string,
): string {
  const t = README_THEMES[theme];
  return [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-labelledby="aqua-title aqua-desc">`,
    `<title id="aqua-title">${xmlEscape(title)}</title>`,
    `<desc id="aqua-desc">${xmlEscape(description)}</desc>`,
    `<style>text{font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif}.t{fill:${t.text}}.m{fill:${t.muted}}.a{fill:${t.accent}}</style>`,
    body,
    `</svg>\n`,
  ].join('');
}

export function themedPicture(
  lightPath: string,
  darkPath: string,
  alt: string,
  width = '100%',
): string {
  const safeAlt = xmlEscape(alt);
  return [
    '<picture>',
    `  <source media="(prefers-color-scheme: dark)" srcset="${darkPath}" />`,
    `  <source media="(prefers-color-scheme: light)" srcset="${lightPath}" />`,
    `  <img alt="${safeAlt}" src="${lightPath}" width="${width}" />`,
    '</picture>',
  ].join('\n');
}

export interface HeroHeaderOptions {
  repository: string;
  login?: string;
  displayName?: string;
  repositoryPrivate?: boolean;
}

/**
 * Render the Aqua v2.0 centered Hero Header SVG (no external resource fetches).
 */
export function renderHeroHeaderSvg(options: HeroHeaderOptions, theme: ReadmeThemeName): string {
  const t = README_THEMES[theme];
  const rawName = options.repository.split('/')[1] || options.repository || 'Coding Portfolio';
  const repoName = truncateText(rawName, 36);
  const titleFontSize = repoName.length > 26 ? 30 : repoName.length > 18 ? 36 : 42;
  const cx = 600;
  const displayName = truncateText(options.displayName?.trim() || options.login || '', 44);
  const identityLine = displayName
    ? `<text x="${cx}" y="151" text-anchor="middle" font-size="15" font-weight="600" class="m">${xmlEscape(displayName)}${options.login ? ` · @${xmlEscape(options.login)}` : ''}</text>`
    : options.login ? `<text x="${cx}" y="151" text-anchor="middle" font-size="15" font-weight="600" class="m">@${xmlEscape(options.login)}</text>` : '';

  // Compact inline Aqua waterwave "A" mark (zero external refs)
  const logoMark = [
    `<g transform="translate(${cx - 28}, 20)">`,
    `<rect x="0" y="0" width="56" height="56" rx="16" fill="${t.surfaceAlt}" stroke="${t.accent}" stroke-opacity="0.45" stroke-width="1.5"/>`,
    `<path d="M28 11 L43 43 H36.2 L33 36 H23 L19.8 43 H13 L28 11 Z M28 21 L24.9 29.8 H31.1 L28 21 Z" fill="${t.accent}"/>`,
    `<path d="M15 39 Q21.5 34.5 28 38.5 T41 37.5" fill="none" stroke="${t.accentSoft}" stroke-width="2.4" stroke-linecap="round"/>`,
    `</g>`,
  ].join('');

  const privatePill = options.repositoryPrivate
    ? [
        `<g transform="translate(${cx + 150}, 208)">`,
        `<rect x="0" y="0" width="76" height="28" rx="14" fill="${t.privateBg}" stroke="${t.privateBorder}" stroke-width="1.2"/>`,
        `<text x="38" y="18" text-anchor="middle" font-size="12" font-weight="600" fill="${t.privateText}">Private</text>`,
        `</g>`,
      ].join('')
    : '';

  const badgeGroupX = options.repositoryPrivate ? cx - 226 : cx - 184;
  const badges = [
    `<g transform="translate(${badgeGroupX}, 208)">`,
    `<rect x="0" y="0" width="142" height="28" rx="14" fill="${t.badgeBg}" stroke="${t.badgeBorder}" stroke-width="1.2"/>`,
    `<circle cx="18" cy="14" r="4" fill="${t.accentSoft}"/>`,
    `<text x="78" y="18" text-anchor="middle" font-size="12.5" font-weight="600" fill="${t.badgeText}">Auto Sync</text>`,
    `</g>`,
    `<g transform="translate(${badgeGroupX + 156}, 208)">`,
    `<rect x="0" y="0" width="170" height="28" rx="14" fill="${t.badgeBg}" stroke="${t.badgeBorder}" stroke-width="1.2"/>`,
    `<text x="85" y="18" text-anchor="middle" font-size="12.5" font-weight="600" fill="${t.badgeText}">&lt;/&gt; Coding Portfolio</text>`,
    `</g>`,
    privatePill,
  ].join('');

  const body = [
    `<rect x="4" y="4" width="1192" height="240" rx="20" fill="${t.surface}" stroke="${t.border}" stroke-width="1.5"/>`,
    logoMark,
    `<text x="${cx}" y="105" text-anchor="middle" font-size="${titleFontSize}" font-weight="800" letter-spacing="-0.02em" class="t">${xmlEscape(repoName)}</text>`,
    identityLine,
    `<text x="${cx}" y="173" text-anchor="middle" font-size="13.5" class="m">My coding portfolio — accepted solutions, practice and progress</text>`,
    `<text x="${cx}" y="190" text-anchor="middle" font-size="13.5" class="m">across multiple platforms, automatically maintained by <tspan class="a" font-weight="700">Aqua</tspan>.</text>`,
    badges,
  ].join('');

  return svgDocument(
    1200,
    248,
    `${repoName} — Powered by Aqua`,
    `Automatically synchronised coding portfolio for ${options.repository}`,
    theme,
    body,
  );
}

export interface OverviewSvgOptions {
  total: number;
  currentStreak: number;
  activePlatforms: number;
  easy: number;
  medium: number;
  hard: number;
  unknown: number;
}

/**
 * Render the Aqua v2.0 Coding Overview + integrated horizontal Difficulty
 * Distribution SVG (light and dark variants, zero external resource fetches).
 */
export function renderOverviewSvg(options: OverviewSvgOptions, theme: ReadmeThemeName): string {
  const t = README_THEMES[theme];
  const isDark = theme === 'dark';
  const fmt = (n: number) => Math.max(0, Math.round(n)).toLocaleString('en-US');

  const statValue = (n: number) => {
    const s = fmt(n);
    return s.length > 7 ? 28 : s.length > 5 ? 34 : 40;
  };

  const diffColors = {
    easy: { bg: isDark ? '#0d3326' : '#dcfce7', border: isDark ? '#16a34a' : '#86efac', text: isDark ? '#4ade80' : '#166534' },
    medium: { bg: isDark ? '#3a2c0c' : '#fef3c7', border: isDark ? '#d97706' : '#fcd34d', text: isDark ? '#fbbf24' : '#92400e' },
    hard: { bg: isDark ? '#3b151e' : '#fee2e2', border: isDark ? '#dc2626' : '#fca5a5', text: isDark ? '#f87171' : '#991b1b' },
    unknown: { bg: isDark ? '#1e293b' : '#f1f5f9', border: isDark ? '#475569' : '#cbd5e1', text: isDark ? '#cbd5e1' : '#475569' },
  };

  const heading = [
    `<g transform="translate(0, 14)">`,
    `<rect x="498" y="6" width="4" height="10" rx="1.5" fill="${t.accent}"/>`,
    `<rect x="505" y="2" width="4" height="14" rx="1.5" fill="${t.accentSoft}"/>`,
    `<rect x="512" y="8" width="4" height="8" rx="1.5" fill="${t.accent}"/>`,
    `<text x="526" y="16" font-size="22" font-weight="800" class="t">Coding Overview</text>`,
    `</g>`,
  ].join('');

  const kpis = [
    {
      x: 220,
      icon: `<path d="M-12 -5 L-18 0 L-12 5 M12 -5 L18 0 L12 5 M4 -7 L-4 7" fill="none" stroke="${t.accent}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>`,
      value: fmt(options.total),
      size: statValue(options.total),
      label: 'Solved',
    },
    {
      x: 600,
      icon: `<path d="M0 -10 C6 -3 9 2 7 8 C5 12 -5 12 -7 8 C-9 2 -5 -2 -3 -5 C-2 -1 1 -1 0 -10 Z" fill="${t.accent}" fill-opacity="0.22" stroke="${t.accent}" stroke-width="2.2" stroke-linejoin="round"/>`,
      value: fmt(options.currentStreak),
      size: statValue(options.currentStreak),
      label: 'Day Streak',
    },
    {
      x: 980,
      icon: `<path d="M0 -9 L12 -3 L0 3 L-12 -3 Z M-12 2 L0 8 L12 2 M-12 7 L0 13 L12 7" fill="none" stroke="${t.accent}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>`,
      value: fmt(options.activePlatforms),
      size: statValue(options.activePlatforms),
      label: 'Platforms',
    },
  ];

  const kpiMarkup = kpis.map(k => [
    `<g transform="translate(${k.x}, 78)">`,
    k.icon,
    `<text x="0" y="42" text-anchor="middle" font-size="${k.size}" font-weight="800" fill="${t.accent}">${xmlEscape(k.value)}</text>`,
    `<text x="0" y="64" text-anchor="middle" font-size="15" font-weight="600" class="m">${xmlEscape(k.label)}</text>`,
    `</g>`,
  ].join('')).join('');

  const dividers = [
    `<line x1="410" y1="68" x2="410" y2="146" stroke="${t.divider}" stroke-width="1.5"/>`,
    `<line x1="790" y1="68" x2="790" y2="146" stroke="${t.divider}" stroke-width="1.5"/>`,
  ].join('');

  const items: Array<{ label: string; count: number; style: typeof diffColors.easy }> = [
    { label: 'Easy', count: options.easy, style: diffColors.easy },
    { label: 'Medium', count: options.medium, style: diffColors.medium },
    { label: 'Hard', count: options.hard, style: diffColors.hard },
  ];
  if (options.unknown > 0) {
    items.push({ label: 'Unknown', count: options.unknown, style: diffColors.unknown });
  }

  const slotW = items.length === 4 ? 190 : 210;
  const totalBarW = 140 + items.length * slotW;
  const barX = Math.round((1200 - totalBarW) / 2);
  const diffLabelX = barX + 28;
  const diffItemsMarkup = items.map((item, idx) => {
    const ix = barX + 128 + idx * slotW;
    const pillW = item.label === 'Medium' || item.label === 'Unknown' ? 80 : 62;
    const sep = idx < items.length - 1
      ? `<line x1="${ix + slotW - 18}" y1="183" x2="${ix + slotW - 18}" y2="205" stroke="${t.divider}" stroke-width="1.2"/>`
      : '';
    return [
      `<rect x="${ix}" y="180" width="${pillW}" height="28" rx="14" fill="${item.style.bg}" stroke="${item.style.border}" stroke-width="1.2"/>`,
      `<text x="${ix + pillW / 2}" y="198" text-anchor="middle" font-size="12.5" font-weight="700" fill="${item.style.text}">${xmlEscape(item.label)}</text>`,
      `<text x="${ix + pillW + 12}" y="199" font-size="16" font-weight="800" class="t">${xmlEscape(fmt(item.count))}</text>`,
      sep,
    ].join('');
  }).join('');

  const diffBar = [
    `<rect x="${barX}" y="170" width="${totalBarW}" height="48" rx="12" fill="${t.surfaceAlt}" stroke="${t.border}" stroke-width="1.3"/>`,
    `<text x="${diffLabelX}" y="199" font-size="14" font-weight="700" class="m">Difficulty:</text>`,
    diffItemsMarkup,
  ].join('');

  const body = [
    heading,
    kpiMarkup,
    dividers,
    diffBar,
  ].join('');

  return svgDocument(
    1200,
    236,
    'Coding Overview and Difficulty Distribution',
    `Solved: ${fmt(options.total)}, Day Streak: ${fmt(options.currentStreak)}, Platforms: ${fmt(options.activePlatforms)}. Easy: ${fmt(options.easy)}, Medium: ${fmt(options.medium)}, Hard: ${fmt(options.hard)}${options.unknown > 0 ? `, Unknown: ${fmt(options.unknown)}` : ''}.`,
    theme,
    body,
  );
}

export interface PlatformProgressRow {
  readonly id: string;
  readonly name: string;
  readonly accent: string;
  readonly solved: number;
}

function platformInlineMark(id: string, accent: string, isDark: boolean): string {
  if (id === 'leetcode') {
    return `<rect x="0" y="0" width="24" height="24" rx="6" fill="${isDark ? '#1e293b' : '#fff7ed'}" stroke="${accent}" stroke-opacity="0.45" stroke-width="1"/><path d="M14.5 7 L8.5 12 L14.5 17 M11 12 H17" fill="none" stroke="${accent}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>`;
  }
  if (id === 'geeksforgeeks') {
    return `<rect x="0" y="0" width="24" height="24" rx="6" fill="${isDark ? '#0b2b1d' : '#f0fdf4'}" stroke="${accent}" stroke-opacity="0.45" stroke-width="1"/><text x="12" y="16" text-anchor="middle" font-size="11" font-weight="800" fill="${accent}">G</text>`;
  }
  if (id === 'codechef') {
    return `<rect x="0" y="0" width="24" height="24" rx="6" fill="${isDark ? '#2d2118' : '#fefce8'}" stroke="${accent}" stroke-opacity="0.45" stroke-width="1"/><text x="12" y="16" text-anchor="middle" font-size="11" font-weight="800" fill="${accent}">C</text>`;
  }
  if (id === 'hackerrank') {
    return `<rect x="0" y="0" width="24" height="24" rx="6" fill="${isDark ? '#0b2c22' : '#ecfdf5'}" stroke="${accent}" stroke-opacity="0.55" stroke-width="1"/><text x="12" y="16" text-anchor="middle" font-size="12" font-weight="800" fill="${accent}">H</text>`;
  }
  const initial = xmlEscape((id[0] || '?').toUpperCase());
  return `<rect x="0" y="0" width="24" height="24" rx="6" fill="${isDark ? '#1e293b' : '#f1f5f9'}" stroke="${accent}" stroke-width="1"/><text x="12" y="16" text-anchor="middle" font-size="11" font-weight="800" fill="${accent}">${initial}</text>`;
}

/**
 * Render the Aqua v2.0 Platforms & Progress table SVG (light & dark variants,
 * zero external image references or scripts).
 */
export function renderPlatformsSvg(
  rows: readonly PlatformProgressRow[],
  total: number,
  theme: ReadmeThemeName,
): string {
  const t = README_THEMES[theme];
  const isDark = theme === 'dark';
  const rowH = 44;
  const tableTop = 58;
  const headerH = 38;
  const tableH = headerH + rows.length * rowH;
  const totalH = tableTop + tableH + 18;
  const tableX = 40;
  const tableW = 1120;
  const barX = 470;
  const barW = 590;
  const safeTotal = total > 0 ? total : 0;

  const heading = [
    `<g transform="translate(0, 12)">`,
    `<rect x="468" y="4" width="20" height="14" rx="2.5" fill="none" stroke="${t.accent}" stroke-width="2"/>`,
    `<line x1="464" y1="21" x2="492" y2="21" stroke="${t.accent}" stroke-width="2" stroke-linecap="round"/>`,
    `<text x="502" y="18" font-size="22" font-weight="800" class="t">Platforms &amp; Progress</text>`,
    `</g>`,
  ].join('');

  const tableHeader = [
    `<rect x="${tableX}" y="${tableTop}" width="${tableW}" height="${tableH}" rx="12" fill="${t.surface}" stroke="${t.border}" stroke-width="1.4"/>`,
    `<line x1="${tableX}" y1="${tableTop + headerH}" x2="${tableX + tableW}" y2="${tableTop + headerH}" stroke="${t.divider}" stroke-width="1.2"/>`,
    `<text x="${tableX + 20}" y="${tableTop + 24}" font-size="13.5" font-weight="700" class="m">Platform</text>`,
    `<text x="410" y="${tableTop + 24}" text-anchor="end" font-size="13.5" font-weight="700" class="m">Solved</text>`,
    `<text x="${barX}" y="${tableTop + 24}" font-size="13.5" font-weight="700" class="m">Progress</text>`,
  ].join('');

  const trackFill = isDark ? '#16273c' : '#e2e8f0';
  const rowsMarkup = rows.map((row, idx) => {
    const ry = tableTop + headerH + idx * rowH;
    const midY = ry + rowH / 2;
    const pctNum = safeTotal > 0 ? Math.min(100, Math.max(0, (row.solved / safeTotal) * 100)) : 0;
    const pctLabel = `${pctNum.toFixed(1)}%`;
    const fillW = pctNum > 0 ? Math.max(8, Math.round((barW * pctNum) / 100)) : 0;
    const divider = idx < rows.length - 1
      ? `<line x1="${tableX + 16}" y1="${ry + rowH}" x2="${tableX + tableW - 16}" y2="${ry + rowH}" stroke="${t.divider}" stroke-width="1"/>`
      : '';
    return [
      `<g transform="translate(${tableX + 20}, ${midY - 12})">${platformInlineMark(row.id, row.accent, isDark)}</g>`,
      `<text x="${tableX + 54}" y="${midY + 5}" font-size="14.5" font-weight="700" class="t">${xmlEscape(row.name)}</text>`,
      `<text x="410" y="${midY + 5}" text-anchor="end" font-size="14.5" font-weight="700" class="t">${xmlEscape(Math.max(0, Math.round(row.solved)).toLocaleString('en-US'))}</text>`,
      `<rect x="${barX}" y="${midY - 6}" width="${barW}" height="12" rx="6" fill="${trackFill}"/>`,
      fillW > 0 ? `<rect x="${barX}" y="${midY - 6}" width="${fillW}" height="12" rx="6" fill="${t.accent}"/>` : '',
      `<text x="${tableX + tableW - 22}" y="${midY + 5}" text-anchor="end" font-size="13.5" font-weight="700" class="m">${xmlEscape(pctLabel)}</text>`,
      divider,
    ].join('');
  }).join('');

  return svgDocument(
    1200,
    totalH,
    'Platforms and Progress',
    rows.map(r => `${r.name}: ${r.solved}`).join(', '),
    theme,
    [heading, tableHeader, rowsMarkup].join(''),
  );
}

export interface ActivityHeatmapInput {
  first: number;
  today: number;
  counts: Map<number, number>;
  active: number;
  current: number;
  longest: number;
  undated: number;
  timeZone: string;
}

/**
 * Render the Aqua v2.0 dual-theme Coding Activity Heatmap SVG
 * (rolling 12 months, 7 weekday rows, dynamic week columns, 5 levels,
 * Less-to-More legend, and 3 KPI stats below). Zero external refs or scripts.
 */
export function renderActivitySvg(activity: ActivityHeatmapInput, theme: ReadmeThemeName): string {
  const t = README_THEMES[theme];
  const isDark = theme === 'dark';
  const dayMs = 86_400_000;
  const dayLabel = (day: number) => new Date(day * dayMs).toISOString().slice(0, 10);
  const monthFmt = new Intl.DateTimeFormat('en', { month: 'short', timeZone: 'UTC' });

  const levelColors = isDark
    ? ['#162436', '#0e4429', '#006d32', '#26a641', '#39d353']
    : ['#ebedf0', '#9be9a8', '#40c463', '#30a14e', '#216e39'];

  const { first, today, counts } = activity;
  // Monday-first (0 = Mon ... 6 = Sun) matching the v2.0 reference design
  const weekdayIdx = (day: number) => (new Date(day * dayMs).getUTCDay() + 6) % 7;
  const firstMonday = first - weekdayIdx(first);
  const totalCols = Math.max(1, Math.floor((today - firstMonday) / 7) + 1);

  const cellSize = 15;
  const gap = 4;
  const step = cellSize + gap;
  const gridW = totalCols * step - gap;
  const gridX = Math.max(76, Math.round((1200 - gridW) / 2) + 16);
  const gridY = 82;

  const heading = [
    `<g transform="translate(0, 14)">`,
    `<rect x="498" y="4" width="18" height="16" rx="3" fill="none" stroke="${t.accent}" stroke-width="2"/>`,
    `<line x1="498" y1="9" x2="516" y2="9" stroke="${t.accent}" stroke-width="1.6"/>`,
    `<line x1="503" y1="1.5" x2="503" y2="5" stroke="${t.accent}" stroke-width="2" stroke-linecap="round"/>`,
    `<line x1="511" y1="1.5" x2="511" y2="5" stroke="${t.accent}" stroke-width="2" stroke-linecap="round"/>`,
    `<text x="526" y="18" font-size="22" font-weight="800" class="t">Coding Activity</text>`,
    `</g>`,
  ].join('');

  const monthLabels: string[] = [];
  const cells: string[] = [];
  let lastMonthX = -Infinity;
  for (let day = first; day <= today; day++) {
    const col = Math.floor((day - firstMonday) / 7);
    const x = gridX + col * step;
    const row = weekdayIdx(day);
    const y = gridY + row * step;
    const date = new Date(day * dayMs);
    if ((day === first || date.getUTCDate() <= 7) && x - lastMonthX >= 42) {
      monthLabels.push(`<text x="${x}" y="${gridY - 12}" font-size="13.5" font-weight="700" class="m">${xmlEscape(monthFmt.format(date))}</text>`);
      lastMonthX = x;
    }
    const count = counts.get(day) ?? 0;
    const level = count === 0 ? 0 : count === 1 ? 1 : count <= 3 ? 2 : count <= 5 ? 3 : 4;
    cells.push(`<rect x="${x}" y="${y}" width="${cellSize}" height="${cellSize}" rx="3" fill="${levelColors[level]}"><title>${xmlEscape(`${dayLabel(day)} · ${count} solved`)}</title></rect>`);
  }

  const weekdays = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(
    (label, row) => `<text x="${gridX - 10}" y="${gridY + row * step + 12}" text-anchor="end" font-size="13" font-weight="600" class="m">${label}</text>`,
  );

  const legendY = gridY + 7 * step + 12;
  const legendStartX = 530;
  const legend = [
    `<text x="${legendStartX - 10}" y="${legendY + 11}" text-anchor="end" font-size="11.5" class="m">Less</text>`,
    ...levelColors.map((color, lvl) => `<rect x="${legendStartX + lvl * 18}" y="${legendY}" width="13" height="13" rx="3" fill="${color}"/>`),
    `<text x="${legendStartX + levelColors.length * 18 + 6}" y="${legendY + 11}" font-size="11.5" class="m">More</text>`,
  ].join('');

  const kpiY = legendY + 42;
  const fmt = (n: number) => Math.max(0, Math.round(n)).toLocaleString('en-US');
  const kpis = [
    { x: 240, value: fmt(activity.active), label: 'Active Coding Days (12 mo)' },
    { x: 600, value: fmt(activity.current), label: 'Current Streak (days)' },
    { x: 960, value: fmt(activity.longest), label: 'Longest Streak (all time)' },
  ];
  const kpiMarkup = kpis.map(k => [
    `<g transform="translate(${k.x}, ${kpiY})">`,
    `<text x="0" y="24" text-anchor="middle" font-size="30" font-weight="800" fill="${t.accent}">${xmlEscape(k.value)}</text>`,
    `<text x="0" y="45" text-anchor="middle" font-size="13" font-weight="500" class="m">${xmlEscape(k.label)}</text>`,
    `</g>`,
  ].join('')).join('');

  const dividers = [
    `<line x1="420" y1="${kpiY + 4}" x2="420" y2="${kpiY + 48}" stroke="${t.divider}" stroke-width="1.3"/>`,
    `<line x1="780" y1="${kpiY + 4}" x2="780" y2="${kpiY + 48}" stroke="${t.divider}" stroke-width="1.3"/>`,
  ].join('');

  const totalH = kpiY + 68;
  return svgDocument(
    1200,
    totalH,
    'Coding Activity Heatmap',
    `Active Coding Days (last 12 months): ${activity.active}, Current Streak: ${Math.max(0, activity.current)} days, Longest Streak: ${Math.max(0, activity.longest)} days. Time zone: ${activity.timeZone}.${activity.undated ? ` ${activity.undated} undated problem(s) excluded.` : ''}`,
    theme,
    [heading, ...monthLabels, ...weekdays, ...cells, legend, kpiMarkup, dividers].join(''),
  );
}

/**
 * Render the Aqua v2.0 dual-theme Coding Milestones SVG (up to 3 hexagonal
 * achievement badges, clean empty state when zero earned). Zero external refs.
 */
export function renderMilestonesSvg(
  featured: readonly EarnedMilestone[],
  theme: ReadmeThemeName,
): string {
  const t = README_THEMES[theme];
  const isDark = theme === 'dark';

  const palette: Record<EarnedMilestone['color'], { fill: string; stroke: string; text: string }> = {
    aqua: { fill: isDark ? '#0c2b40' : '#e0f2fe', stroke: isDark ? '#38bdf8' : '#0284c7', text: isDark ? '#bae6fd' : '#0369a1' },
    gold: { fill: isDark ? '#3b2b0a' : '#fef3c7', stroke: isDark ? '#fbbf24' : '#d97706', text: isDark ? '#fde68a' : '#92400e' },
    purple: { fill: isDark ? '#2c1848' : '#f3e8ff', stroke: isDark ? '#a855f7' : '#7c3aed', text: isDark ? '#e9d5ff' : '#6b21a8' },
    emerald: { fill: isDark ? '#0a3326' : '#d1fae5', stroke: isDark ? '#34d399' : '#059669', text: isDark ? '#a7f3d0' : '#065f46' },
  };

  const heading = [
    `<g transform="translate(0, 14)">`,
    `<circle cx="504" cy="12" r="7.5" fill="none" stroke="${t.accent}" stroke-width="2"/>`,
    `<path d="M500 18 L498 25 L504 22 L510 25 L508 18" fill="none" stroke="${t.accent}" stroke-width="1.8" stroke-linejoin="round"/>`,
    `<text x="522" y="18" font-size="22" font-weight="800" class="t">Coding Milestones</text>`,
    `</g>`,
  ].join('');

  if (!featured.length) {
    const empty = [
      `<rect x="260" y="64" width="680" height="58" rx="14" fill="${t.surfaceAlt}" stroke="${t.border}" stroke-width="1.3"/>`,
      `<text x="600" y="99" text-anchor="middle" font-size="14" font-weight="600" class="m">No milestones unlocked yet — solve your first accepted problem to earn a badge.</text>`,
    ].join('');
    return svgDocument(1200, 144, 'Coding Milestones', 'No milestones earned yet.', theme, [heading, empty].join(''));
  }

  const count = featured.length;
  const colW = 350;
  const gap = 30;
  const totalW = count * colW + (count - 1) * gap;
  const startX = Math.round((1200 - totalW) / 2);

  const hexPath = 'M30 0 L60 17 L60 51 L30 68 L0 51 L0 17 Z';
  const itemsMarkup = featured.map((m, i) => {
    const x = startX + i * (colW + gap);
    const c = palette[m.color];
    return [
      `<g transform="translate(${x}, 60)">`,
      `<rect x="0" y="0" width="${colW}" height="86" rx="14" fill="${t.surface}" stroke="${t.border}" stroke-width="1.2"/>`,
      `<g transform="translate(18, 9)">`,
      `<path d="${hexPath}" fill="${c.fill}" stroke="${c.stroke}" stroke-width="2.2" stroke-linejoin="round"/>`,
      `<text x="30" y="40" text-anchor="middle" font-size="${m.badgeValue.length > 3 ? 15 : 18}" font-weight="800" fill="${c.text}">${xmlEscape(m.badgeValue)}</text>`,
      `</g>`,
      `<text x="96" y="40" font-size="16" font-weight="800" class="t">${xmlEscape(m.title)}</text>`,
      `<text x="96" y="61" font-size="12.5" class="m">${xmlEscape(m.description)}</text>`,
      `</g>`,
    ].join('');
  }).join('');

  return svgDocument(
    1200,
    166,
    'Coding Milestones',
    featured.map(m => `${m.title}: ${m.description}`).join('; '),
    theme,
    [heading, itemsMarkup].join(''),
  );
}

/**
 * Render the Aqua v2.0 dual-theme Topics & Languages two-column SVG.
 * Zero external refs or scripts, safe truncation for long labels.
 */
export function renderTopicsLanguagesSvg(
  summary: TopicsLanguagesSummary,
  theme: ReadmeThemeName,
): string {
  const t = README_THEMES[theme];
  const isDark = theme === 'dark';
  const trackFill = isDark ? '#16273c' : '#e2e8f0';
  const rows = Math.max(summary.topics.length, summary.languages.length, 1);
  const rowH = 38;
  const colTop = 62;
  const colH = 44 + rows * rowH + 14;
  const totalH = colTop + colH + 16;
  const colW = 545;
  const leftX = 40;
  const rightX = 615;
  const safeTotal = summary.totalUnique > 0 ? summary.totalUnique : 0;

  const heading = [
    `<g transform="translate(0, 14)">`,
    `<path d="M490 8 L502 2 L514 8 L502 14 Z M490 13 L502 19 L514 13" fill="none" stroke="${t.accent}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>`,
    `<text x="524" y="18" font-size="22" font-weight="800" class="t">Topics &amp; Languages</text>`,
    `</g>`,
  ].join('');

  const renderColumn = (
    x: number,
    title: string,
    icon: string,
    items: readonly TopicOrLanguageStat[],
    emptyText: string,
    colorFn: (label: string, idx: number) => string,
  ) => {
    const header = [
      `<rect x="${x}" y="${colTop}" width="${colW}" height="${colH}" rx="14" fill="${t.surface}" stroke="${t.border}" stroke-width="1.3"/>`,
      `<g transform="translate(${x + 20}, ${colTop + 14})">${icon}</g>`,
      `<text x="${x + 48}" y="${colTop + 28}" font-size="15.5" font-weight="800" class="t">${xmlEscape(title)}</text>`,
      `<line x1="${x + 16}" y1="${colTop + 42}" x2="${x + colW - 16}" y2="${colTop + 42}" stroke="${t.divider}" stroke-width="1"/>`,
    ].join('');

    if (!items.length) {
      return header + `<text x="${x + colW / 2}" y="${colTop + 74}" text-anchor="middle" font-size="13" class="m">${xmlEscape(emptyText)}</text>`;
    }

    const barX = x + 230;
    const barW = 228;
    const body = items.map((item, idx) => {
      const y = colTop + 48 + idx * rowH;
      const midY = y + 20;
      const pct = safeTotal > 0 ? Math.min(100, (item.count / safeTotal) * 100) : 0;
      const fillW = pct > 0 ? Math.max(8, Math.round((barW * pct) / 100)) : 0;
      const barColor = colorFn(item.label, idx);
      return [
        `<text x="${x + 20}" y="${midY + 4}" font-size="13.5" font-weight="600" class="t">${xmlEscape(truncateText(item.label, 22))}</text>`,
        `<rect x="${barX}" y="${midY - 5}" width="${barW}" height="10" rx="5" fill="${trackFill}"/>`,
        fillW > 0 ? `<rect x="${barX}" y="${midY - 5}" width="${fillW}" height="10" rx="5" fill="${barColor}"/>` : '',
        `<text x="${x + colW - 20}" y="${midY + 4}" text-anchor="end" font-size="13" font-weight="700" class="m">${xmlEscape(item.count.toLocaleString('en-US'))}</text>`,
      ].join('');
    }).join('');

    return header + body;
  };

  const topicIcon = `<path d="M4 6 L0 10 L4 14 M14 6 L18 10 L14 14 M11 4 L7 16" fill="none" stroke="${t.accent}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>`;
  const langIcon = `<path d="M2 5 L8 10 L2 15 M10 15 H18" fill="none" stroke="${t.accentSoft}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>`;

  const leftCol = renderColumn(
    leftX,
    'Top Topics',
    topicIcon,
    summary.topics,
    'No verified topic metadata recorded yet',
    () => t.accent,
  );
  const rightCol = renderColumn(
    rightX,
    'Languages',
    langIcon,
    summary.languages,
    'No recorded programming languages yet',
    (label, idx) => LANGUAGE_COLORS[label] ?? [t.accent, t.accentSoft, '#a855f7', '#f59e0b', '#34d399'][idx % 5],
  );

  return svgDocument(
    1200,
    totalH,
    'Topics and Languages',
    `Topics: ${summary.topics.map(x => `${x.label} (${x.count})`).join(', ') || 'none'}. Languages: ${summary.languages.map(x => `${x.label} (${x.count})`).join(', ') || 'none'}.`,
    theme,
    [heading, leftCol, rightCol].join(''),
  );
}

export interface PortfolioOverviewSvgOptions {
  solved: number;
  codingDays: number;
  primaryLanguage: string;
  platformsUsed: number;
  platformsTotal: number;
}

/** Four README summary cards, using the same values as the progress projection. */
export function renderPortfolioOverviewSvg(options: PortfolioOverviewSvgOptions, theme: ReadmeThemeName): string {
  const t = README_THEMES[theme];
  const cards = [
    { label: 'Problems Solved', value: Math.max(0, options.solved).toLocaleString('en-US'), color: '#21c98b', icon: '<path d="M-11 -6 L-18 0 L-11 6 M11 -6 L18 0 L11 6 M4 -9 L-4 9" fill="none" stroke="currentColor" stroke-width="2.7" stroke-linecap="round" stroke-linejoin="round"/>' },
    { label: 'Active Coding Days', value: Math.max(0, options.codingDays).toLocaleString('en-US'), color: '#21b7ed', icon: '<rect x="-13" y="-11" width="26" height="23" rx="3" fill="none" stroke="currentColor" stroke-width="2.4"/><path d="M-13 -4 H13 M-7 -14 V-8 M7 -14 V-8" fill="none" stroke="currentColor" stroke-width="2.4"/>' },
    { label: 'Primary Language', value: truncateText(options.primaryLanguage || 'Unknown', 20), color: '#be7cf2', icon: '<path d="M-14 -10 H14 V9 H-14 Z M-9 -5 L-4 0 L-9 5 M0 5 H8" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>' },
    { label: 'Platforms Used', value: `${Math.max(0, options.platformsUsed)} / ${Math.max(0, options.platformsTotal)}`, color: '#f3aa38', icon: '<path d="M0 -14 L12 -8 V7 L0 14 L-12 7 V-8 Z M-5 0 H5 M0 -5 V5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>' },
  ];
  const cardMarkup = cards.map((card, index) => {
    const x = 18 + index * 291;
    const valueSize = card.value.length > 13 ? 25 : card.value.length > 8 ? 30 : 38;
    return `<g><rect x="${x}" y="14" width="276" height="130" rx="16" fill="${t.surface}" stroke="${card.color}" stroke-opacity=".85" stroke-width="1.6"/><g transform="translate(${x + 36},50)" style="color:${card.color}">${card.icon}</g><text x="${x + 22}" y="98" font-size="${valueSize}" font-weight="800" fill="${card.color}">${xmlEscape(card.value)}</text><text x="${x + 22}" y="124" font-size="14" font-weight="600" class="m">${xmlEscape(card.label)}</text></g>`;
  }).join('');
  return svgDocument(1180, 160, 'Coding overview', `Problems solved ${options.solved}; active coding days ${options.codingDays}; primary language ${options.primaryLanguage}; platforms used ${options.platformsUsed} of ${options.platformsTotal}.`, theme, cardMarkup);
}

export interface PortfolioDifficultySvgOptions {
  total: number;
  easy: number;
  medium: number;
  hard: number;
  unknown: number;
}

/** Compact donut with an accessible equivalent supplied alongside it in Markdown. */
export function renderPortfolioDifficultySvg(options: PortfolioDifficultySvgOptions, theme: ReadmeThemeName): string {
  const t = README_THEMES[theme];
  const rows = [
    { label: 'Easy', count: options.easy, color: '#22c779' },
    { label: 'Medium', count: options.medium, color: '#e9b521' },
    { label: 'Hard', count: options.hard, color: '#e65455' },
    { label: 'Unknown / Unclassified', count: options.unknown, color: '#8794a5' },
  ];
  const radius = 74;
  const circumference = 2 * Math.PI * radius;
  let offset = 0;
  const arcs = options.total > 0 ? rows.map(row => {
    const value = circumference * Math.max(0, row.count) / options.total;
    const markup = `<circle cx="146" cy="145" r="${radius}" fill="none" stroke="${row.color}" stroke-width="25" stroke-dasharray="${value} ${Math.max(0, circumference - value)}" stroke-dashoffset="${-offset}" transform="rotate(-90 146 145)"/>`;
    offset += value;
    return markup;
  }).join('') : `<circle cx="146" cy="145" r="${radius}" fill="none" stroke="${t.border}" stroke-width="25"/>`;
  const list = rows.map((row, index) => {
    const y = 71 + index * 43;
    const percentage = options.total ? (row.count / options.total * 100).toFixed(1) : '0.0';
    return `<circle cx="310" cy="${y - 5}" r="7" fill="${row.color}"/><text x="330" y="${y}" font-size="16" class="t">${xmlEscape(row.label)}</text><text x="780" y="${y}" text-anchor="end" font-size="16" font-weight="700" class="t">${Math.max(0, row.count).toLocaleString('en-US')}</text><text x="900" y="${y}" text-anchor="end" font-size="15" class="m">${percentage}%</text>`;
  }).join('');
  return svgDocument(940, 230, 'Solved problem difficulty breakdown', `${options.total} unique problems: ${rows.map(row => `${row.label} ${row.count}`).join(', ')}.`, theme,
    `<rect x="4" y="5" width="932" height="218" rx="15" fill="${t.surface}" stroke="${t.border}"/><circle cx="146" cy="145" r="${radius}" fill="none" stroke="${t.border}" stroke-width="25"/>${arcs}<text x="146" y="141" text-anchor="middle" font-size="28" font-weight="800" class="t">${Math.max(0, options.total).toLocaleString('en-US')}</text><text x="146" y="164" text-anchor="middle" font-size="13" class="m">Problems</text>${list}`);
}

export interface PortfolioLanguageSvgRow { label: string; count: number; }

/** Horizontal bars for every language assigned by the README's documented policy. */
export function renderPortfolioLanguagesSvg(rows: readonly PortfolioLanguageSvgRow[], total: number, theme: ReadmeThemeName): string {
  const t = README_THEMES[theme];
  const ordered = [...rows].sort((a, b) => b.count - a.count || a.label.localeCompare(b.label, 'en'));
  const height = Math.max(112, 54 + ordered.length * 34);
  const bars = ordered.map((row, index) => {
    const y = 40 + index * 34;
    const width = total > 0 ? Math.min(450, Math.max(0, Math.round(row.count / total * 450))) : 0;
    const percentage = total ? (row.count / total * 100).toFixed(1) : '0.0';
    return `<text x="20" y="${y + 4}" font-size="14" font-weight="600" class="t">${xmlEscape(truncateText(row.label, 26))}</text><rect x="290" y="${y - 10}" width="450" height="15" rx="7" fill="${t.surfaceAlt}"/><rect x="290" y="${y - 10}" width="${width}" height="15" rx="7" fill="${t.accent}"/><text x="766" y="${y + 4}" font-size="13" class="m">${row.count.toLocaleString('en-US')} · ${percentage}%</text>`;
  }).join('');
  return svgDocument(940, height, 'Programming language usage', ordered.length
    ? ordered.map(row => `${row.label}: ${row.count} problems`).join('; ')
    : 'No programming language data recorded.', theme,
  `<rect x="4" y="5" width="932" height="${height - 10}" rx="15" fill="${t.surface}" stroke="${t.border}"/>${bars || `<text x="24" y="62" font-size="15" class="m">No programming languages recorded yet.</text>`}`);
}
