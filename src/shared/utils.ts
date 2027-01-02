import { acceptedTimestamp, type Platform, type Settings, type Submission, type SyncRecord } from './types';
import { activityPath, codingActivity, type codingActivity as CodingActivity } from './activity';
import { aquaIdentity } from './identity';
import { CATALOG_INDEX_PATH, generateSolvedCatalog } from './catalog-generator';
import type { ProgressEntry } from '../backend/progress';
import { ACHIEVEMENTS, type StoredAchievement } from './achievements';
import { progressStats, type ProgressStats } from './progress-stats';
import { ACTIVITY_PATHS, HERO_HEADER_PATHS, PORTFOLIO_DIFFICULTY_PATHS, PORTFOLIO_LANGUAGES_PATHS, PORTFOLIO_OVERVIEW_PATHS, MILESTONES_PATHS, OVERVIEW_PATHS, PLATFORMS_PATHS, TOPICS_LANGUAGES_PATHS, README_PLATFORM_REGISTRY, aggregateTopicsAndLanguages, normalizeLanguageName, selectMilestones, themedPicture } from './readme-theme';

export const languageExtensions: Record<string, string> = {
  python: '.py',
  python2: '.py',
  python3: '.py',
  'python 2': '.py',
  'python 3': '.py',
  pypy: '.py',
  pypy3: '.py',
  py: '.py',
  java: '.java',
  java8: '.java',
  java11: '.java',
  java17: '.java',
  java21: '.java',
  'java 8': '.java',
  'java 11': '.java',
  'java 17': '.java',
  'java 21': '.java',
  'c++': '.cpp',
  cpp: '.cpp',
  cpp11: '.cpp',
  cpp14: '.cpp',
  cpp17: '.cpp',
  cpp20: '.cpp',
  cpp23: '.cpp',
  'gnuc++': '.cpp',
  'gnuc++11': '.cpp',
  'gnuc++14': '.cpp',
  'gnuc++17': '.cpp',
  'gnuc++20': '.cpp',
  'c++11': '.cpp',
  'c++14': '.cpp',
  'c++17': '.cpp',
  'c++20': '.cpp',
  'c++23': '.cpp',
  c: '.c',
  gnuc: '.c',
  c99: '.c',
  c11: '.c',
  c17: '.c',
  javascript: '.js',
  'javascript(node.js)': '.js',
  js: '.js',
  node: '.js',
  nodejs: '.js',
  'node.js': '.js',
  typescript: '.ts',
  ts: '.ts',
  go: '.go',
  golang: '.go',
  rust: '.rs',
  kotlin: '.kt',
  swift: '.swift',
  php: '.php',
  ruby: '.rb',
  'c#': '.cs',
  csharp: '.cs',
  dart: '.dart',
  scala: '.scala',
  sql: '.sql',
  mysql: '.sql',
  postgresql: '.sql',
  postgres: '.sql',
  mssql: '.sql',
  mssqlserver: '.sql',
  oraclesql: '.sql',
  sqlite: '.sql',
  sqlite3: '.sql',
  sqlserver: '.sql',
  'sql-server': '.sql',
  'microsoftsqlserver': '.sql',
  'microsoft-sql-server': '.sql',
  tsql: '.sql',
  't-sql': '.sql',
  'oracle sql': '.sql',
  plsql: '.sql',
  'pl/sql': '.sql',
  bash: '.sh',
  sh: '.sh',
  shell: '.sh',
};

const platformNames: Record<Platform, string> = {
  leetcode: 'LeetCode',
  geeksforgeeks: 'GeeksforGeeks',
  codechef: 'CodeChef',
  hackerrank: 'HackerRank',
  codeforces: 'Codeforces',
  code360: 'Code360',
  takeuforward: 'Take You Forward',
  neetcode: 'NeetCode',
};

export const platformLabel = (platform?: Platform): string =>
  platform ? platformNames[platform] : 'LeetCode';

export const slugify = (s: string) =>
  s
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');

const stableSegmentHash = (value: string) => {
  let hash = 2166136261;
  for (const char of value) {
    hash ^= char.codePointAt(0) ?? 0;
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0).toString(16).padStart(8, '0');
};

const safeProblemSegment = (value: string, fallback: string) => {
  const segment = value || fallback;
  return /^(?:con|prn|aux|nul|com[1-9]|lpt[1-9])(?:\..*)?$/i.test(segment)
    ? `${segment}-solution`
    : segment;
};

export const safePath = (p: string) => {
  const x = p.replace(/\\/g, '/').split('/').filter(Boolean);
  if (x.some((v) => v === '.' || v === '..' || /[<>:"|?*\x00-\x1f]/.test(v))) {
    throw new Error('Invalid GitHub path');
  }
  return x.join('/');
};

export const solutionPath = (s: Submission, c: Settings) => {
  const sourceIdentity = s.id || s.slug || s.url || s.title || 'solution';
  const slug = safeProblemSegment(slugify(s.slug), s.id
    ? `problem-${stableSegmentHash(s.id)}`
    : slugify(s.title) || `problem-${stableSegmentHash(sourceIdentity)}`);
  const problemId = s.id && safeProblemSegment(slugify(s.id), `id-${stableSegmentHash(s.id)}`);
  let folder =
    c.includeId && problemId && problemId !== slug
      ? `${/^\d+$/.test(problemId) ? problemId.padStart(4, '0') : problemId}-${slug}`
      : slug;
  if (c.difficultyFolders && s.difficulty) {
    folder = `${slugify(s.difficulty)}/${folder}`;
  }
  if (c.languageFolders) {
    folder = `${slugify(s.language)}/${folder}`;
  }
  folder = `${platformLabel(s.platform)}/${folder}`;
  const fileName = folder.split('/').pop() || slug;
  const language = s.language.trim().toLowerCase();
  const compactLanguage = language.replace(/\s+/g, '');
  const extension = Object.hasOwn(languageExtensions, compactLanguage) ? languageExtensions[compactLanguage] : '';
  const suffix = extension || `-${slugify(language) || 'text'}.txt`;
  return safePath(`${c.rootFolder}/${folder}/${fileName}${suffix}`);
};

export const readme = (s: Submission, path: string) =>
  `# [${s.title}](${s.url})\n\n### ${s.difficulty || 'Unknown'} · ${s.language} · ${platformLabel(s.platform)}\n\n${s.id ? `Problem ID: ${s.id}\n\n` : ''}## Solution\n\nThe solution is available in [\`${path.split('/').pop()}\`](./${path.split('/').pop()}).\n`;

export const commitMessage = (t: string, s: Submission) => {
  const cleanTitle = (s.title || '')
    .replace(/\s+/g, ' ')
    .replace(/^(\d+\.\s+)\1+/, '$1')
    .trim();
  const cleanLang = (s.language || '').replace(/\s+/g, ' ').trim() || 'code';
  const knownPlatform = s.platform ? platformLabel(s.platform).toLowerCase() : '';
  const isDefaultTemplate = t.trim() === 'feat({platform}): add {problem} solution';

  if (isDefaultTemplate) {
    if (!knownPlatform) {
      const msg = cleanTitle ? `feat: add ${cleanTitle} solution` : 'feat: add coding solution';
      return msg.length > 100 ? `${msg.slice(0, 97).trimEnd()}...` : msg;
    }
    const msg = cleanTitle
      ? `feat(${knownPlatform}): add ${cleanTitle} solution`
      : `feat(${knownPlatform}): add solution`;
    return msg.length > 100 ? `${msg.slice(0, 97).trimEnd()}...` : msg;
  }

  const raw = t
    .replaceAll('{problem}', cleanTitle || 'solution')
    .replaceAll('{language}', cleanLang)
    .replaceAll('{platform}', knownPlatform || 'coding')
    .replace(/\s+/g, ' ')
    .trim();
  return raw.length > 100 ? `${raw.slice(0, 97).trimEnd()}...` : raw;
};

const EXT_TO_LANG: Record<string, string> = {
  py: 'Python',
  python: 'Python',
  python3: 'Python',
  cpp: 'C++',
  'c++': 'C++',
  cc: 'C++',
  c: 'C',
  java: 'Java',
  js: 'JavaScript',
  javascript: 'JavaScript',
  ts: 'TypeScript',
  typescript: 'TypeScript',
  go: 'Go',
  golang: 'Go',
  rs: 'Rust',
  rust: 'Rust',
  cs: 'C#',
  'c#': 'C#',
  kt: 'Kotlin',
  kotlin: 'Kotlin',
  swift: 'Swift',
  rb: 'Ruby',
  ruby: 'Ruby',
  php: 'PHP',
  sql: 'SQL',
};

export const languageLabel = (lang?: string, path?: string): string => {
  const ext = path?.split('.').pop()?.toLowerCase();
  if (ext && Object.hasOwn(EXT_TO_LANG, ext)) return EXT_TO_LANG[ext];
  const key = (lang || '').trim().toLowerCase();
  if (Object.hasOwn(EXT_TO_LANG, key)) return EXT_TO_LANG[key];
  return lang && lang !== 'text' ? lang : 'Code';
};

export const aquaChromeWebStoreUrl = aquaIdentity.store;
/** Machine-readable, versioned companion state for the managed README. */
export const portfolioMetadataPath = '.aqua/portfolio-metadata.json';
export const portfolioAssetPaths = {
  header: '.aqua/portfolio-header.svg',
  overview: '.aqua/coding-overview.svg',
  difficulty: '.aqua/difficulty-distribution.svg',
  languages: '.aqua/language-progress.svg',
  milestones: '.aqua/coding-milestones.svg',
} as const;
export const aquaBranding = Object.freeze({
  productName: 'Aqua',
  logoAsset: portfolioAssetPaths.header,
  tagline: 'Solve More. Code More. Manage Less.',
  description: 'Automated coding portfolio for students & developers.',
  chromeWebStoreUrl: aquaChromeWebStoreUrl,
  githubUrl: aquaIdentity.repository,
  techboyUrl: 'https://techboy.bbroot.com/',
  attribution: '✦ 👨‍💻 Built by an 🇮🇳 Indian student developer — A student never wants your data. 🔒\uFE0E',
  templateVersion: 2,
});
export const CODING_MILESTONES = Object.freeze([1, 10, 25, 50, 100, 250, 500, 1000, 2000, 5000, 10000]);
export type PortfolioProfile = { displayName?: string; avatarUrl?: string; repositoryPrivate?: boolean };

const svgText = (value: string) => value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;').replaceAll("'", '&apos;');
const svgShell = (width: number, height: number, title: string, body: string) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" role="img" aria-labelledby="title desc"><title id="title">${svgText(title)}</title><desc id="desc">Aqua generated portfolio visual</desc><style>text{font-family:Inter,Segoe UI,Arial,sans-serif}.muted{fill:#9fb0c8}.panel{fill:#0b1728;stroke:#2d4a68}.accent{fill:#29a9ff}.value{fill:#f6fbff;font-weight:700}.label{fill:#d9e6f4}</style>${body}</svg>\n`;
const portfolioUnique = (records: SyncRecord[]) => {
  const unique = new Map<string, SyncRecord>();
  for (const record of records) {
    if (record.status !== 'success') continue;
    const key = `${record.submission.platform || 'leetcode'}:${slugify(record.submission.slug)}`;
    if (!unique.has(key)) unique.set(key, record);
  }
  return [...unique.values()];
};
export const portfolioAssets = (login: string, repo: string, records: SyncRecord[], activity?: ReturnType<typeof codingActivity>, profile?: PortfolioProfile) => {
  const list = portfolioUnique(records);
  const total = list.length;
  const counts = { easy: 0, medium: 0, hard: 0, unknown: 0 };
  const languages = new Map<string, number>();
  for (const item of list) {
    const d = (item.submission.difficulty || '').toLowerCase();
    counts[d === 'easy' || d === 'medium' || d === 'hard' ? d : 'unknown']++;
    const language = languageLabel(item.submission.language, item.path);
    languages.set(language, (languages.get(language) || 0) + 1);
  }
  const primaryLanguage = [...languages.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'en'))[0]?.[0] || '—';
  const languageIcon = (language: string) => {
    const key = language.toLowerCase();
    if (key.includes('python')) return '🐍';
    if (key === 'java') return '☕';
    if (key.includes('javascript')) return 'JS';
    if (key.includes('typescript')) return 'TS';
    if (key.includes('c++')) return 'C++';
    if (key === 'c#' || key.includes('csharp')) return 'C#';
    if (key === 'go' || key.includes('golang')) return 'Go';
    if (key.includes('rust')) return '🦀';
    if (key.includes('ruby')) return '💎';
    if (key.includes('kotlin')) return 'K';
    if (key.includes('php')) return 'php';
    return '</>';
  };
  const cards = [
    ['</>', 'Problems Solved', `${total}`, '#25e58a'],
    [languageIcon(primaryLanguage), 'Primary Language', primaryLanguage, '#36b9ff'],
    ['🔥', 'Current Streak', activity ? `${Math.max(0, activity.current)} Days` : '0 Days', '#ff9a3d'],
    ['🏆', 'Longest Streak', activity ? `${Math.max(0, activity.longest)} Days` : '0 Days', '#d48cff'],
  ];
  const repoTitle = repo.split('/')[1] || 'Coding Portfolio';
  const displayName = profile?.displayName && profile.displayName.trim().toLowerCase() !== login.trim().toLowerCase() ? profile.displayName.trim() : '';
  const avatarUrl = profile?.avatarUrl?.trim();
  const badges = [['⚡', 'LeetCode', '#f8bd35'], ['∞', 'GeeksforGeeks', '#28d66f'], ['♟', 'CodeChef', '#ffab7a'], ['H', 'HackerRank', '#28b8ff']].map(([icon, label, color], i) => `<rect x="${198 + i * 145}" y="173" width="132" height="30" rx="15" fill="${color}"/><text x="${211 + i * 145}" y="193" font-size="13" fill="#07111e" font-weight="800">${icon}</text><text x="${267 + i * 145}" y="193" text-anchor="middle" font-size="12" fill="#07111e" font-weight="700">${label}</text>`).join('');
  const avatar = avatarUrl
    ? `<image href="${svgText(avatarUrl)}" x="35" y="35" width="116" height="116" preserveAspectRatio="xMidYMid slice" clip-path="url(#avatarClip)"/>`
    : `<text x="93" y="112" text-anchor="middle" font-size="42" fill="#d9e6f4">${svgText((login || '?').slice(0, 1).toUpperCase())}</text>`;
  const identity = displayName ? `<text x="198" y="111" font-size="22" class="accent">${svgText(displayName)} · Coding Portfolio</text><text x="198" y="137" font-size="15" class="muted">@${svgText(login)}</text>` : `<text x="198" y="118" font-size="22" class="accent">${svgText(login)} · Coding Portfolio</text>`;
  const privacyTag = profile?.repositoryPrivate ? `<rect x="${Math.min(600, 198 + repoTitle.length * 18)}" y="42" width="82" height="26" rx="13" fill="#5b2cbf" stroke="#b78cff"/><text x="${Math.min(641, 239 + repoTitle.length * 18)}" y="60" text-anchor="middle" font-size="12" fill="#fff" font-weight="700">Private</text>` : '';
  const header = svgShell(1200, 240, `${repoTitle} coding portfolio`, `<defs><clipPath id="avatarClip"><circle cx="93" cy="93" r="58"/></clipPath><linearGradient id="headerSurface" x1="0" x2="1"><stop stop-color="#07172a"/><stop offset=".7" stop-color="#0b2440"/><stop offset="1" stop-color="#102d55"/></linearGradient></defs><rect x="4" y="4" width="1192" height="232" rx="24" fill="url(#headerSurface)" stroke="#20bfff" stroke-width="2"/><path d="M760 236c145-72 206-40 436-178v178z" fill="#1465d8" opacity=".34"/><circle cx="93" cy="93" r="59" fill="#152942" stroke="#7fd9ff" stroke-width="3"/>${avatar}<line x1="178" y1="38" x2="178" y2="154" stroke="#9fb0c8" stroke-width="2" opacity=".7"/><text x="198" y="66" font-size="30" class="value">${svgText(repoTitle)}</text>${privacyTag}${identity}<text x="198" y="158" font-size="16" class="muted">My problem-solving journey, automatically maintained by Aqua.</text>${badges}<line x1="820" y1="38" x2="820" y2="184" stroke="#9fb0c8" stroke-width="2" opacity=".7"/><text x="1000" y="78" text-anchor="middle" font-size="42" fill="#19c7ff" font-weight="700">Aqua</text><text x="1000" y="111" text-anchor="middle" font-size="15" class="label">Maintained by Aqua</text><text x="1000" y="139" text-anchor="middle" font-size="14" class="muted">● Auto-syncs accepted solutions</text>`);
  const overviewDefs = `<defs><linearGradient id="overviewGreen" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#073c34"/><stop offset="1" stop-color="#06251f"/></linearGradient><linearGradient id="overviewBlue" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#073d68"/><stop offset="1" stop-color="#071f3c"/></linearGradient><linearGradient id="overviewOrange" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#66340d"/><stop offset="1" stop-color="#351b0b"/></linearGradient><linearGradient id="overviewPurple" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#4c1e68"/><stop offset="1" stop-color="#271434"/></linearGradient></defs>`;
  const overview = svgShell(1200, 190, 'Coding overview', `${overviewDefs}<text x="28" y="34" font-size="20" class="label" font-weight="700">📊 Coding Overview</text>${cards.map(([icon, label, value, accent], i) => { const x = 20 + i * 295; const gradient = ['overviewGreen', 'overviewBlue', 'overviewOrange', 'overviewPurple'][i]; const valueSize = value.length > 16 ? 20 : 26; return `<rect x="${x}" y="52" width="275" height="116" rx="18" fill="url(#${gradient})" stroke="${accent}" stroke-width="2"/><text x="${x + 22}" y="88" font-size="28" fill="${accent}" font-weight="800">${svgText(icon)}</text><text x="${x + 22}" y="114" font-size="14" class="label" font-weight="700">${svgText(label)}</text><text x="${x + 22}" y="149" font-size="${valueSize}" class="value">${svgText(value)}</text>`; }).join('')}`);
  const colors = ['#36d66b', '#ffd12b', '#ff5364', '#aebdce'];
  const labels = [['Easy', counts.easy], ['Medium', counts.medium], ['Hard', counts.hard], ['Unknown', counts.unknown]] as const;
  const circumference = 2 * Math.PI * 58;
  let offset = 0;
  const ringCenterX = 150;
  const ringCenterY = 135;
  const arcs = total ? labels.map(([label, count], index) => { const length = circumference * count / total; const arc = `<circle cx="${ringCenterX}" cy="${ringCenterY}" r="58" fill="none" stroke="${colors[index]}" stroke-width="24" stroke-linecap="butt" stroke-dasharray="${length} ${circumference - length}" stroke-dashoffset="${-offset}" transform="rotate(-90 ${ringCenterX} ${ringCenterY})"/>`; offset += length; return arc; }).join('') : `<circle cx="${ringCenterX}" cy="${ringCenterY}" r="58" fill="none" stroke="#34495f" stroke-width="24"/>`;
  const difficultyRows = labels.map(([label, count], i) => { const y = 76 + i * 38; return `<circle cx="360" cy="${y - 5}" r="7" fill="${colors[i]}"/><text x="380" y="${y}" font-size="16" class="label">${label}</text><text x="790" y="${y}" font-size="16" class="value">${count}</text><text x="900" y="${y}" font-size="16" class="muted">${total ? ((count / total) * 100).toFixed(1) : '0.0'}%</text>`; }).join('');
  const difficulty = svgShell(1200, 250, 'Difficulty distribution', `<text x="28" y="34" font-size="20" class="label" font-weight="700">🎯 Difficulty Distribution</text><circle cx="${ringCenterX}" cy="${ringCenterY}" r="58" fill="none" stroke="#24384e" stroke-width="24"/>${arcs}<text x="${ringCenterX}" y="${ringCenterY - 2}" text-anchor="middle" font-size="25" class="value">${total}</text><text x="${ringCenterX}" y="${ringCenterY + 22}" text-anchor="middle" font-size="13" class="muted">Solved</text>${difficultyRows}`);
  const languagePalette: Record<string, string> = { python: '#3776ab', java: '#f89820', javascript: '#f7df1e', typescript: '#3178c6', 'c++': '#659ad2', c: '#5c8dbc', rust: '#dea584', go: '#00add8', ruby: '#cc342d', kotlin: '#a97bff', php: '#777bb4' };
  const languageGlyph = (language: string) => {
    const key = language.toLowerCase();
    if (key.includes('python')) return '🐍';
    if (key === 'java') return '☕';
    if (key.includes('javascript')) return 'JS';
    if (key.includes('typescript')) return 'TS';
    if (key.includes('c++')) return 'C++';
    if (key === 'c#' || key.includes('csharp')) return 'C#';
    if (key.includes('rust')) return '🦀';
    return '</>';
  };
  const languageBars = [...languages.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'en')).map(([language, count], i) => { const y = 70 + i * 42; const width = total ? Math.round(430 * count / total) : 0; const key = language.toLowerCase(); const color = languagePalette[key] || ['#2da8ff', '#39d98a', '#a78bfa', '#ffb84d'][i % 4]; return `<text x="32" y="${y}" font-size="22" class="label">${svgText(languageGlyph(language))}</text><text x="72" y="${y}" font-size="16" class="label">${svgText(language)}</text><rect x="260" y="${y - 15}" width="430" height="15" rx="7" fill="#1b2d43"/><rect x="260" y="${y - 15}" width="${width}" height="15" rx="7" fill="${color}"/><text x="720" y="${y}" font-size="15" class="value">${count} (${total ? ((count / total) * 100).toFixed(1) : '0.0'}%)</text>`; }).join('') || '<text x="32" y="70" class="muted">No recorded languages</text>';
  const languageSvg = svgShell(1000, Math.max(130, 90 + languages.size * 42), 'Programming languages', `<text x="28" y="34" font-size="20" class="label" font-weight="700">💻 Programming Languages</text>${languageBars}`);
  const next = CODING_MILESTONES.find(m => total < m);
  const shortMilestone = (m: number) => (m >= 1000 ? `${m / 1000}K` : String(m));
  const milestoneCardW = 94;
  const milestoneGap = 11;
  const milestoneStartX = 28;
  const milestoneCards = CODING_MILESTONES.map((milestone, i) => {
    const x = milestoneStartX + i * (milestoneCardW + milestoneGap);
    const y = 60;
    const achieved = total >= milestone;
    const isNext = !achieved && milestone === next;
    const fill = achieved ? '#103c31' : isNext ? '#073b61' : '#152338';
    const stroke = achieved ? '#36e27c' : isNext ? '#29c7ff' : '#48627f';
    const icon = achieved ? '✓' : isNext ? '🎯' : '🔒';
    const label = achieved ? 'Solved' : isNext ? 'Next' : 'Locked';
    return `<rect x="${x}" y="${y}" width="${milestoneCardW}" height="74" rx="12" fill="${fill}" stroke="${stroke}" stroke-width="${isNext ? 2.4 : 1.5}"/><text x="${x + milestoneCardW / 2}" y="${y + 24}" text-anchor="middle" font-size="14" fill="${stroke}" font-weight="800">${icon}</text><text x="${x + milestoneCardW / 2}" y="${y + 46}" text-anchor="middle" font-size="16" class="value">${shortMilestone(milestone)}</text><text x="${x + milestoneCardW / 2}" y="${y + 64}" text-anchor="middle" font-size="10.5" fill="${isNext ? '#9ee8ff' : achieved ? '#8df0af' : '#9fb0c8'}">${label}</text>`;
  }).join('');
  const progress = next ? Math.min(100, Math.max(0, total / next * 100)) : 100;
  const leftLabel = next ? `Next milestone: ${next.toLocaleString()} problems` : 'All milestones achieved!';
  const rightLabel = next ? `${total.toLocaleString()} / ${next.toLocaleString()} (${progress.toFixed(1)}%)` : '100%';
  const remainingLabel = next ? `${Math.max(0, next - total).toLocaleString()} more problems to reach your next milestone.` : 'You unlocked every configured milestone 🎉';
  const milestoneSvg = svgShell(1200, 212, 'Coding milestones', `<text x="28" y="34" font-size="20" class="label" font-weight="700">🏆 Coding Milestones</text><text x="1172" y="34" text-anchor="end" font-size="14" class="accent" font-weight="700">${total.toLocaleString()} Problems Solved</text>${milestoneCards}<text x="28" y="164" font-size="13.5" class="label" font-weight="700">${svgText(leftLabel)}</text><text x="1172" y="164" text-anchor="end" font-size="13.5" class="value">${svgText(rightLabel)}</text><rect x="28" y="174" width="1144" height="10" rx="5" fill="#1b2d43"/><rect x="28" y="174" width="${Math.round(1144 * progress / 100)}" height="10" rx="5" fill="#22d875"/><text x="600" y="200" text-anchor="middle" font-size="12" class="muted">${svgText(remainingLabel)}</text>`);
  return { [portfolioAssetPaths.header]: header, [portfolioAssetPaths.overview]: overview, [portfolioAssetPaths.difficulty]: difficulty, [portfolioAssetPaths.languages]: languageSvg, [portfolioAssetPaths.milestones]: milestoneSvg } as Record<string, string>;
};
export const portfolioMetadata = (login: string, repo: string, records: SyncRecord[]) => {
  const unique = new Map<string, SyncRecord>();
  for (const record of records) {
    if (record.status !== 'success') continue;
    const key = `${record.submission.platform || 'leetcode'}:${slugify(record.submission.slug)}`;
    if (!unique.has(key)) unique.set(key, record);
  }
  const entries = [...unique.values()];
  const difficulty: Record<string, number> = { easy: 0, medium: 0, hard: 0, unknown: 0 };
  const languages: Record<string, number> = Object.create(null);
  const platforms: Record<string, number> = {};
  for (const entry of entries) {
    const d = (entry.submission.difficulty || '').toLowerCase();
    difficulty[d === 'easy' || d === 'medium' || d === 'hard' ? d : 'unknown']++;
    const language = languageLabel(entry.submission.language, entry.path);
    languages[language] = (languages[language] || 0) + 1;
    const platform = entry.submission.platform || 'leetcode';
    platforms[platform] = (platforms[platform] || 0) + 1;
  }
  const sortCounts = (value: Record<string, number>) => Object.fromEntries(Object.entries(value).sort(([a], [b]) => a.localeCompare(b)));
  return JSON.stringify({
    schemaVersion: 1,
    generator: 'Aqua',
    generatorVersion: '2.0.0',
    brandingTemplateVersion: aquaBranding.templateVersion,
    repository: repo,
    account: login,
    uniqueProblems: entries.length,
    difficulty: sortCounts(difficulty),
    languages: sortCounts(languages),
    platforms: sortCounts(platforms),
  }, null, 2) + '\n';
};

const problemsPerColumn = 10;

function catalogTable(columns: { heading?: string; table: string }[]) {
  if (!columns.length) return '';
  const cells = columns.map(({ heading, table }) =>
    `<td valign="top">\n\n${heading ? `#### ${heading}\n\n` : ''}${table}\n\n</td>`).join('\n');
  return `<table align="center">\n<tr>\n${cells}\n</tr>\n</table>`;
}

function centeredCatalog(label: string, contents: string) {
  return `<div align="center">
<table align="center">
<tr><td align="center">

<details>
<summary align="center">${label}</summary>

${contents}

</details>

</td></tr>
</table>
</div>`;
}

export const repoReadmeLegacy = (
  login: string,
  repo: string,
  records: SyncRecord[] = [],
  readmeOptions: { previousReadme?: string; rootFolder?: string; activity?: ReturnType<typeof codingActivity>; profile?: PortfolioProfile } = {},
) => {
  const unique = new Map<string, SyncRecord>();
  const alternatives = new Map<string, SyncRecord[]>();
  for (const r of records) {
    if (r.status === 'success') {
      const k = `${r.submission.platform || 'leetcode'}:${slugify(r.submission.slug)}`;
      if (!unique.has(k)) unique.set(k, r);
      const files = alternatives.get(k) ?? [];
      if (r.path && !files.some(item => item.path === r.path)) {
        files.push(r);
        alternatives.set(k, files);
      }
    }
  }
  const list = Array.from(unique.values());
  const total = list.length;
  const platforms = (['leetcode', 'geeksforgeeks', 'codechef', 'hackerrank', 'codeforces'] as const)
    .map(platform => {
      const items = list.filter(record => (record.submission.platform || 'leetcode') === platform);
      const lastActive = items.reduce((latest, item) => Math.max(latest, acceptedTimestamp(item.submission)), 0);
      return { platform, items, lastActive };
    })
    .filter(({ items }) => items.length > 0)
    .sort((a, b) => b.lastActive - a.lastActive || b.items.length - a.items.length);
  const supportedPlatforms = ['leetcode', 'geeksforgeeks', 'codechef', 'hackerrank', 'codeforces'] as const;
  const pathLink = (path: string) => path.split('/').map(encodeURIComponent).join('/');
  const diffCount = (d: string) =>
    list.filter((r) =>
      (r.submission.difficulty || '').toLowerCase().includes(d)
    ).length;
  const pct = (n: number) => (total ? `${((n / total) * 100).toFixed(1)}%` : '0.0%');
  const easy = diffCount('easy');
  const medium = diffCount('medium');
  const hard = diffCount('hard');
  const unknown = Math.max(0, total - easy - medium - hard);


  const langCounts = new Map<string, number>();
  for (const r of list) {
    const lang = languageLabel(r.submission.language, r.path);
    langCounts.set(lang, (langCounts.get(lang) || 0) + 1);
  }
  const topLang = [...langCounts.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'en'))[0]?.[0];

  const diffBadge = (d?: string) => {
    const k = (d || '').toLowerCase();
    if (k === 'easy') return '<kbd>🟢 Easy</kbd>';
    if (k === 'medium') return '<kbd>🟡 Medium</kbd>';
    if (k === 'hard') return '<kbd>🔴 Hard</kbd>';
    return '<kbd>⚪ Unknown</kbd>';
  };

  const solutionLink = (record: SyncRecord) => {
    const key = `${record.submission.platform || 'leetcode'}:${slugify(record.submission.slug)}`;
    return (alternatives.get(key) ?? [record]).map(item => {
      const lang = languageLabel(item.submission.language, item.path);
      return item.path ? `[${lang}](${pathLink(item.path)})` : lang;
    }).join(' · ');
  };

  const markdownText = (text: string) => text.replace(/[\r\n]+/g, ' ').replace(/[\\<>[\]*_`]/g, '\\$&');
  const htmlText = (text: string) => text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
  const formatAcceptedDate = (timestamp: number) => {
    if (!Number.isFinite(timestamp) || timestamp <= 0) return '—';
    try {
      return new Intl.DateTimeFormat('en-GB', { day: '2-digit', month: 'short', year: 'numeric', timeZone: readmeOptions.activity?.timeZone || 'UTC' }).format(timestamp);
    } catch {
      return new Intl.DateTimeFormat('en-GB', { day: '2-digit', month: 'short', year: 'numeric', timeZone: 'UTC' }).format(timestamp);
    }
  };
  const catalogLanguageGlyph = (language: string) => {
    const key = language.toLowerCase();
    if (key.includes('python')) return '🐍';
    if (key === 'java') return '☕';
    if (key.includes('javascript')) return 'JS';
    if (key.includes('typescript')) return 'TS';
    if (key.includes('rust')) return '🦀';
    if (key.includes('ruby')) return '💎';
    if (key.includes('c++')) return 'C++';
    return '</>';
  };
  const browseGroups = (label: string, values: (record: SyncRecord) => string[]) => {
    const groups = new Map<string, { label: string; records: SyncRecord[] }>();
    for (const record of list) {
      const seen = new Set<string>();
      for (const name of values(record).map(value => value.trim())) {
        const value = name.toLowerCase();
        if (!value || seen.has(value)) continue;
        seen.add(value);
        const group = groups.get(value) || { label: name, records: [] };
        group.records.push(record);
        groups.set(value, group);
      }
    }
    if (!groups.size) return '';
    const sections = [...groups.values()].sort((a, b) => a.label.localeCompare(b.label, 'en')).map(group => {
      const rows = group.records.map(record => {
        const title = markdownText(record.submission.title);
        const link = record.path ? `[${title}](${pathLink(record.path)})` : title;
        return `| ${link.replaceAll('|', '\\|')} | ${platformLabel(record.submission.platform)} |`;
      });
      const groupLabel = label === 'Browse by difficulty'
        ? `${group.label.toLowerCase() === 'easy' ? '🟢' : group.label.toLowerCase() === 'medium' ? '🟡' : group.label.toLowerCase() === 'hard' ? '🔴' : '⚪'} ${htmlText(group.label)}`
        : label === 'Browse by language' ? `${catalogLanguageGlyph(group.label)} ${htmlText(group.label)}` : htmlText(group.label);
      const table = ['| Solution | Platform |', '| :--- | :---: |', ...rows].join('\n');
      return centeredCatalog(`${groupLabel} (${rows.length})`, table);
    });
    return centeredCatalog(label, sections.join('\n\n'));
  };
  const searchSection = list.length ? [
    '<h4 align="center">Smart Problem Search</h4>',
    '<p align="center">Expand the complete catalog and use <kbd>Ctrl + F</kbd> (Windows/Linux) or <kbd>Cmd + F</kbd> (Mac) to find a problem by name or number.</p>',
    browseGroups('Browse by difficulty', record => record.submission.difficulty ? [record.submission.difficulty] : []),
    browseGroups('Browse by topic', record => record.submission.tags ?? []),
    browseGroups('Browse by language', record => [languageLabel(record.submission.language, record.path)]),
  ].filter(Boolean).join('\n\n') + '\n\n' : '';

  const allColumns: { table: string }[] = [];
  for (let start = 0; start < list.length; start += problemsPerColumn) {
    const end = Math.min(start + problemsPerColumn, list.length);
    const rows = list.slice(start, end).map((record, index) => {
      const { title, url, platform, difficulty, tags } = record.submission;
      const tagList = tags?.length ? tags.map(tag => `\`${tag.replaceAll('|', '\\|')}\``).join(', ') : '—';
      return `| ${start + index + 1} | [${title.replaceAll('|', '\\|')}](${url}) | ${platformLabel(platform)} | ${diffBadge(difficulty)} | ${languageLabel(record.submission.language, record.path)} | ${formatAcceptedDate(record.submission.timestamp)} | ${solutionLink(record)} | ${tagList} |`;
    });
    allColumns.push({
      table: ['| # | Problem | Platform | Difficulty | Language | Solved on | Solution | Tags |', '| ---: | --- | --- | --- | --- | --- | --- | --- |', ...rows].join('\n'),
    });
  }

  const platformColumns: { heading: string; table: string }[] = [];
  const platformDirectory = (platform: Platform) => {
    const label = platformLabel(platform);
    return [readmeOptions.rootFolder?.replace(/\/+$/, ''), label].filter(Boolean).join('/');
  };
  const catalogPlatformGlyph = (platform: Platform) => ({
    leetcode: '🟠', geeksforgeeks: '🟢', codechef: '🟤', hackerrank: '🟩', codeforces: '🔵', code360: '🟧', takeuforward: '🟥', neetcode: '🟪',
  } as Record<Platform, string>)[platform];
  for (const platform of supportedPlatforms) {
    const items = platforms.find(entry => entry.platform === platform)?.items ?? [];
    for (let start = 0; start < items.length; start += problemsPerColumn) {
      const rows = items.slice(start, start + problemsPerColumn).map(record => {
        const { title, url, id } = record.submission;
        const label = id ? `${id}. ${title}` : title;
        return `| [${label.replaceAll('|', '\\|')}](${url}) | ${solutionLink(record)} |`;
      });
      platformColumns.push({
        heading: `${catalogPlatformGlyph(platform)} [${platformLabel(platform)}](${pathLink(platformDirectory(platform))}/)${start ? ' (cont.)' : ''}`,
        table: ['| Problem | Solution |', '| --- | --- |', ...rows].join('\n'),
      });
    }
    if (!items.length) platformColumns.push({
      heading: `${catalogPlatformGlyph(platform)} [${platformLabel(platform)}](${pathLink(platformDirectory(platform))}/)`,
      table: `No solved problems recorded for this platform yet. Browse the [${platformLabel(platform)} directory](${pathLink(platformDirectory(platform))}/) when solutions are added.`,
    });
  }

  const repoTitle = repo.split('/')[1] || 'Coding Solutions & Algorithms';

  const previousReadme = readmeOptions.previousReadme;
  const previous = previousReadme
    ? `<!-- aqua:previous-readme ${previousReadme} -->\n`
    : '';
  const platformRows = supportedPlatforms.map(platform => {
    const items = platforms.find(entry => entry.platform === platform)?.items ?? [];
    const directory = platformDirectory(platform);
    const folder = items.length > 0 && items.every(record => record.path?.startsWith(`${directory}/`))
      ? `[\`${platformLabel(platform)}/\`](${pathLink(directory)}/)`
      : items.length > 0 ? 'See problem links below' : '—';
    const icon = ({ leetcode: '🟠', geeksforgeeks: '🟢', codechef: '🟤', hackerrank: '🟩', codeforces: '🔵', code360: '🟧', takeuforward: '🟥', neetcode: '🟪' } as Record<Platform, string>)[platform];
    const status = items.length > 0 ? '🟢 Active' : '⚪ No recorded solutions';
    return `| ${icon} **${platformLabel(platform)}** | ${folder} | ${items.length} | ${status} |`;
  }).join('\n');
  const progressBar = (count: number) => {
    const filled = total ? Math.round(count / total * 6) : 0;
    return `\`${'█'.repeat(filled)}${'░'.repeat(6 - filled)}\``;
  };
  const nextMilestone = CODING_MILESTONES.find(m => total < m);
  const milestoneRows = CODING_MILESTONES.map(milestone => {
    const status = total >= milestone ? '✅ Solved' : milestone === nextMilestone ? '🎯 Next' : '🔒 Upcoming';
    return `| ${milestone.toLocaleString()} | ${status} |`;
  }).join('\n');
  const { featured: featuredMilestones, allEarned: allEarnedMilestones } = selectMilestones({
    total,
    longestStreak: readmeOptions.activity ? Math.max(0, readmeOptions.activity.longest) : 0,
    activePlatforms: platforms.length,
    hardSolved: hard,
  });
  const milestonesPicture = themedPicture(
    MILESTONES_PATHS.light,
    MILESTONES_PATHS.dark,
    featuredMilestones.length
      ? `Coding Milestones: ${featuredMilestones.map(m => m.title).join(', ')}`
      : 'Coding Milestones: No milestones unlocked yet',
  );
  const earnedRows = allEarnedMilestones.length
    ? allEarnedMilestones.map(m => `| **${m.title}** | ${m.description} |`).join('\n')
    : '| — | No milestones unlocked yet. |';
  const milestoneSection = `---

<div align="center">
${milestonesPicture}
</div>

`;
  const languageRows = [...langCounts.entries()]
    .sort((a, b) => b[1] - a[1])
    .map(([lang, count]) => `| **${lang}** | ${count} | ${pct(count)} | ${progressBar(count)} |`)
    .join('\n') || '| — | 0 | 0.0% | — |';
  const cleanProblemTitle = (title: string, id?: string) => {
    if (!id) return title;
    const escaped = id.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    return title.replace(new RegExp(`^(?:\\s*${escaped}\\.\\s*)+`, 'i'), '');
  };
  const recentList = [...list]
    .filter(record => acceptedTimestamp(record.submission) > 0)
    .sort((a, b) => acceptedTimestamp(b.submission) - acceptedTimestamp(a.submission) || a.id.localeCompare(b.id))
    .slice(0, 5);
  const profileUrl = login ? `https://github.com/${encodeURIComponent(login)}` : '';
  const unknownNote = unknown
    ? `\n<p align="center"><sub>${unknown} historical problem(s) do not have recorded difficulty information.</sub></p>\n`
    : '';
  const activity = readmeOptions.activity;
  const portfolioPlatforms = supportedPlatforms.map(platform => {
    const items = platforms.find(entry => entry.platform === platform)?.items ?? [];
    const directory = platformDirectory(platform);
    const link = `<a href="${pathLink(directory)}/">${platformLabel(platform)}/ ↗</a>`;
    const share = total ? (items.length / total) * 100 : 0;
    const progress = total ? Math.max(0, Math.min(100, Math.round(share))) : 0;
    const status = items.length ? '<strong>🟢 Active</strong>' : '<span>⚪ No solutions yet</span>';
    return `<tr><td><strong>${platformLabel(platform)}</strong></td><td align="right">${items.length}</td><td><code>${'█'.repeat(Math.round(progress / 10))}${'░'.repeat(10 - Math.round(progress / 10))}</code> ${share.toFixed(1)}%</td><td>${status}</td><td>${link}</td></tr>`;
  }).join('\n');
  const difficultyRows = ([
    ['🟢 Easy', easy], ['🟡 Medium', medium], ['🔴 Hard', hard], ['⚪ Unknown', unknown],
  ] as Array<[string, number]>).map(([label, count]) => `<tr><td>${label}</td><td align="right"><strong>${count}</strong></td><td align="right">${pct(count)}</td></tr>`).join('\n');
  const languageTableRows = [...langCounts.entries()]
    .sort((a, b) => b[1] - a[1])
    .map(([lang, count]) => `<tr><td><strong>${htmlText(lang)}</strong></td><td align="right">${count}</td><td align="right">${pct(count)}</td><td>${progressBar(count)}</td></tr>`)
    .join('\n') || '<tr><td>—</td><td align="right">0</td><td align="right">0.0%</td><td>—</td></tr>';
  const platformBadge = (platform?: Platform) => ({
    leetcode: '🟠 LeetCode', geeksforgeeks: '🟢 GeeksforGeeks', codechef: '🟤 CodeChef', hackerrank: '🟩 HackerRank', codeforces: '🔵 Codeforces', code360: '🟧 Code360', takeuforward: '🟥 Take You Forward', neetcode: '🟪 NeetCode',
  } as Record<Platform, string>)[platform || 'leetcode'];
  const languageBadge = (language: string) => {
    const key = language.toLowerCase();
    const icon = key.includes('python') ? '🐍' : key === 'java' ? '☕' : key.includes('javascript') ? 'JS' : key.includes('typescript') ? 'TS' : key.includes('rust') ? '🦀' : key.includes('ruby') ? '💎' : key.includes('c++') ? 'C++' : '</>';
    return `${icon} ${language}`;
  };
  const formatIsoDate = (timestamp: number) => {
    if (!Number.isFinite(timestamp) || timestamp <= 0) return '—';
    try {
      return new Intl.DateTimeFormat('en-CA', { year: 'numeric', month: '2-digit', day: '2-digit', timeZone: readmeOptions.activity?.timeZone || 'UTC' }).format(timestamp);
    } catch {
      return new Intl.DateTimeFormat('en-CA', { year: 'numeric', month: '2-digit', day: '2-digit', timeZone: 'UTC' }).format(timestamp);
    }
  };
  const recentRows = recentList.map((record) => {
    const { title, url, platform, id, difficulty, slug } = record.submission;
    const key = `${platform || 'leetcode'}:${slugify(slug)}`;
    const altFiles = alternatives.get(key) ?? [record];
    const cleanLabel = htmlText(id ? `${id}. ${cleanProblemTitle(title, id)}` : title);
    const problemCell = record.path
      ? `<a href="${pathLink(record.path)}">${cleanLabel}</a>`
      : cleanLabel;
    const platformName = platformLabel(platform);
    const platformCell = url && /^https?:\/\//i.test(url)
      ? `<a href="${url}">${platformName}</a>`
      : platformName;
    const langCell = altFiles.map(item => {
      const normalized = normalizeLanguageName(languageLabel(item.submission.language, item.path));
      return altFiles.length > 1 && item.path
        ? `<a href="${pathLink(item.path)}">${htmlText(normalized)}</a>`
        : htmlText(normalized);
    }).join(' · ');
    return `<tr><td align="left">${problemCell}</td><td align="center">${platformCell}</td><td align="center">${diffBadge(difficulty)}</td><td align="center">${langCell}</td><td align="center">${formatIsoDate(acceptedTimestamp(record.submission))}</td></tr>`;
  }).join('\n');
  const recentSection = recentList.length ? `---

<h3 align="center">🕒 Recently Solved</h3>

<table width="100%">
<tr><th align="left">Problem</th><th>Platform</th><th>Difficulty</th><th>Language</th><th>Solved On</th></tr>
${recentRows}
</table>

<p align="center"><sub><a href="#-solved-problems-catalog">Browse all solved problems ↓</a></sub></p>

` : list.length ? `---

<h3 align="center">🕒 Recently Solved</h3>

<p align="center"><sub>No recorded acceptance dates are available for the saved solutions yet. They remain in the complete catalog below.</sub></p>

` : `---

<h3 align="center">🕒 Recently Solved</h3>

<p align="center"><sub>No accepted solutions synced yet.</sub></p>

`;
  const assetImage = (path: string, alt: string) => `<p align="center"><img src="${path}" alt="${alt}" /></p>`;
  const overviewPicture = themedPicture(
    OVERVIEW_PATHS.light,
    OVERVIEW_PATHS.dark,
    `Coding Overview: ${total} Solved, ${activity ? Math.max(0, activity.current) : 0} Day Streak, ${platforms.length} Platforms. Easy: ${easy}, Medium: ${medium}, Hard: ${hard}${unknown ? `, Unknown: ${unknown}` : ''}`,
  );
  const overviewSection = `---

<div align="center">
${overviewPicture}
</div>
${unknownNote}
`;
  const activityPicture = activity ? themedPicture(
    ACTIVITY_PATHS.light,
    ACTIVITY_PATHS.dark,
    `Coding Activity: ${activity.active} active days (last 12 months), ${Math.max(0, activity.current)} day current streak, ${Math.max(0, activity.longest)} day longest streak`,
  ) : '';
  const activitySection = activity ? `---

<div align="center">
${activityPicture}
</div>

<p align="center"><sub>Counts unique problems with recorded acceptance dates across supported platforms. Calendar time zone: ${activity.timeZone}. Streaks use all recorded dates and refresh when Aqua syncs.${activity.undated ? ` ${activity.undated} saved problem(s) have no recorded acceptance date and are excluded.` : ''}</sub></p>

` : '';

  const platformBadges = [
    ['https://leetcode.com/problemset/', '🟠 LeetCode'],
    ['https://www.geeksforgeeks.org/explore', '🟢 GeeksforGeeks'],
    ['https://www.codechef.com/practice', '🟤 CodeChef'],
    ['https://www.hackerrank.com/dashboard', '🟩 HackerRank'],
  ].map(([url, label]) => `<a href="${url}"><strong>${label}</strong></a>`).join(' · ');
  const generatedCatalog = generateSolvedCatalog(records, readmeOptions.activity?.timeZone || 'UTC');
  const platformCatalogList = generatedCatalog.platformCounts
    .map(p => (p.path ? `- [${p.name} (${p.count})](${p.path})` : `- ${p.name} (0)`))
    .join('\n');
  const difficultyCatalogList = generatedCatalog.difficultyCounts
    .map(d => (d.path ? `- [${d.label} (${d.count})](${d.path})` : `- ${d.label} (0)`))
    .join('\n');
  const topicCatalogList = generatedCatalog.topicCounts.length
    ? generatedCatalog.topicCounts.map(t => `- [${htmlText(t.label)} (${t.count})](${t.path})`).join('\n')
    : '- No verified topic metadata recorded yet.';
  const languageCatalogList = generatedCatalog.languageCounts.length
    ? generatedCatalog.languageCounts.map(l => `- [${htmlText(l.label)} (${l.count})](${l.path})`).join('\n')
    : '- No recorded programming languages yet.';
  const consolidatedCatalog = [
    `<details><summary>Browse by platform</summary>\n\n${platformCatalogList}\n\n</details>`,
    `<details><summary>Browse by difficulty</summary>\n\n${difficultyCatalogList}\n\n</details>`,
    `<details><summary>Browse by topic</summary>\n\n${topicCatalogList}\n\n</details>`,
    `<details><summary>Browse by language</summary>\n\n${languageCatalogList}\n\n</details>`,
  ].join('\n\n');
  const footerBadges = [
    `<a href="${aquaBranding.chromeWebStoreUrl}"><strong>🧩 Chrome Web Store</strong></a>`,
    `<a href="${aquaBranding.githubUrl}"><strong>💻 GitHub</strong></a>`,
    `<a href="${aquaBranding.techboyUrl}"><strong>🌐 TechBoy</strong></a>`,
  ].join(' &nbsp;·&nbsp; ');
  const footer = `<div align="center">\n\n<p><strong>Managed by <a href="${aquaBranding.githubUrl}">${aquaBranding.productName}</a></strong><br /><sub>${aquaBranding.tagline}</sub></p>\n\n<p>${footerBadges}</p>\n\n<p><sub>${aquaBranding.attribution}</sub></p>\n\n</div>`;

  const heroPicture = themedPicture(
    HERO_HEADER_PATHS.light,
    HERO_HEADER_PATHS.dark,
    `${repoTitle} — Powered by Aqua`,
  );
  const repoUrl = `https://github.com/${repo}`;

  const platformsPicture = themedPicture(
    PLATFORMS_PATHS.light,
    PLATFORMS_PATHS.dark,
    `Platforms & Progress: ${supportedPlatforms.map(p => `${platformLabel(p)} ${(platforms.find(e => e.platform === p)?.items.length ?? 0)}`).join(', ')}`,
  );
  const activeFolderLinks = supportedPlatforms
    .map(p => {
      const items = platforms.find(e => e.platform === p)?.items ?? [];
      if (!items.length) return '';
      const dir = platformDirectory(p);
      return `<a href="${pathLink(dir)}/">${platformLabel(p)}/</a>`;
    })
    .filter(Boolean)
    .join(' · ');

  const topicsSummary = aggregateTopicsAndLanguages(
    records
      .filter(r => r.status === 'success')
      .map(r => ({
        platform: r.submission.platform || 'leetcode',
        slug: r.submission.slug,
        language: languageLabel(r.submission.language, r.path),
        tags: r.submission.tags,
      })),
  );
  const topicsPicture = themedPicture(
    TOPICS_LANGUAGES_PATHS.light,
    TOPICS_LANGUAGES_PATHS.dark,
    `Topics & Languages: ${topicsSummary.topics.map(t => `${t.label} (${t.count})`).join(', ') || 'No topics yet'}. Languages: ${topicsSummary.languages.map(l => `${l.label} (${l.count})`).join(', ') || 'None'}`,
  );
  const topicsRows = topicsSummary.topics.length
    ? topicsSummary.topics.map(t => `| ${htmlText(t.label)} | ${t.count} |`).join('\n')
    : '| — | 0 |';
  const langRows = topicsSummary.languages.length
    ? topicsSummary.languages.map(l => `| ${htmlText(l.label)} | ${l.count} |`).join('\n')
    : '| — | 0 |';
  const topicsSection = `---

<div align="center">
${topicsPicture}
</div>
${topicsSummary.missingTopicCount ? `\n<p align="center"><sub>${topicsSummary.missingTopicCount} problem(s) do not have recorded topic metadata. Bars reflect share of unique solved problems; categories may overlap.</sub></p>\n` : ''}
`;

  const accessibleSummary = `<details><summary>Accessible portfolio statistics</summary>

| Statistic | Value |
| :--- | ---: |
| Problems solved | **${total}** |
| Current streak | **${activity ? `${Math.max(0, activity.current)} days` : '0 days'}** |
| Longest streak (all time) | **${activity ? `${Math.max(0, activity.longest)} days` : '0 days'}** |
| Active coding days (12 mo) | **${activity ? activity.active : 0}** |
| Easy / Medium / Hard / Unknown | **${easy} / ${medium} / ${hard} / ${unknown}** |

<table width="100%">
<tr><th align="left">Platform</th><th align="right">Solved</th><th align="left">Share of solved</th><th align="left">Status</th><th align="left">Directory</th></tr>
${portfolioPlatforms}
</table>

| Achievement | Description |
| :--- | :--- |
${earnedRows}

| Top Topic | Unique Problems |
| :--- | ---: |
${topicsRows}

| Language | Unique Problems |
| :--- | ---: |
${langRows}

</details>`;

  return `<!-- aqua:managed-readme -->
<!-- aqua:metadata ${portfolioMetadataPath} schema=2 -->
${previous}<div align="center">

<a href="${repoUrl}">
${heroPicture}
</a>

<p>${platformBadges}</p>
${total === 0 ? '\n<p><sub>Your coding journey starts here. Accepted solutions will appear automatically as you solve problems.</sub></p>\n' : ''}
</div>

${overviewSection}---

<div align="center">
${platformsPicture}
${activeFolderLinks ? `<p><sub>Folders: ${activeFolderLinks}</sub></p>` : ''}
</div>

${activitySection}${milestoneSection}${topicsSection}${recentSection}---

<h3 align="center">📚 Solved Problems Catalog <code>${total.toLocaleString('en-US')} Problems</code></h3>

<p align="center"><sub>Explore coding solutions across platforms, difficulty levels, topics and languages.</sub></p>

${consolidatedCatalog}

<p align="center"><a href="${CATALOG_INDEX_PATH}"><strong>View complete problem index →</strong></a></p>

${accessibleSummary}

---

${footer}
`;
};

const README_MANAGED_START = '<!-- aqua:managed-content:start -->';
const README_MANAGED_END = '<!-- aqua:managed-content:end -->';
export const README_LEGACY_BACKUP_PATH = '.aqua/portfolio/legacy-readme-before-v3.md';

export interface RepositoryReadmeOptions {
  previousReadme?: string;
  rootFolder?: string;
  activity?: CodingActivity;
  profile?: PortfolioProfile;
  stats?: ProgressStats;
  achievements?: readonly Pick<StoredAchievement, 'category' | 'threshold' | 'earnedAt'>[];
  legacyReadmePath?: string;
}

function progressEntriesForReadme(records: readonly SyncRecord[]): ProgressEntry[] {
  return records.filter(record => record.status === 'success').map(record => ({
    id: record.id,
    platform: record.submission.platform || 'leetcode',
    slug: record.submission.slug,
    title: record.submission.title,
    url: record.submission.url,
    language: record.submission.language,
    problemNumber: record.submission.id,
    difficulty: record.submission.difficulty,
    difficultySource: record.submission.difficultySource,
    path: record.path || '',
    timestamp: acceptedTimestamp(record.submission),
    timestampKind: record.submission.timestampKind,
    acceptanceTimestamp: record.submission.acceptanceTimestamp,
    capturedAt: record.submission.capturedAt,
  }));
}

function compareFirstAccepted(a: SyncRecord, b: SyncRecord): number {
  const first = acceptedTimestamp(a.submission);
  const second = acceptedTimestamp(b.submission);
  if (first > 0 && second <= 0) return -1;
  if (second > 0 && first <= 0) return 1;
  return first - second || a.submission.language.localeCompare(b.submission.language, 'en') || a.id.localeCompare(b.id);
}

function markdownLinkList(items: readonly { name: string; count: number; path?: string }[], empty: string): string {
  if (!items.length) return empty;
  return items.map(item => item.path
    ? `- [${item.name} (${item.count.toLocaleString('en-US')})](${item.path})`
    : `- ${item.name} (${item.count.toLocaleString('en-US')})`).join('\n');
}

/** Build the managed, portable GitHub portfolio using the shared progress projection. */
export const repoReadme = (
  login: string,
  repo: string,
  records: SyncRecord[] = [],
  readmeOptions: RepositoryReadmeOptions = {},
) => {
  const timeZone = readmeOptions.activity?.timeZone || 'UTC';
  const progressEntries = progressEntriesForReadme(records);
  const stats = readmeOptions.stats || progressStats(progressEntries, Date.now(), timeZone);
  const catalog = generateSolvedCatalog(records, timeZone);
  const total = catalog.totalUnique;
  const sourceRecords = records.filter(record => record.status === 'success').slice().sort(compareFirstAccepted);
  const uniqueByProblem = new Map<string, SyncRecord>();
  for (const record of sourceRecords) {
    const key = `${record.submission.platform || 'leetcode'}:${slugify(record.submission.slug).toLowerCase()}`;
    if (!uniqueByProblem.has(key)) uniqueByProblem.set(key, record);
  }
  const primaryLanguageCounts = new Map<string, number>();
  const platformUsed = new Set<string>();
  for (const record of uniqueByProblem.values()) {
    primaryLanguageCounts.set(normalizeLanguageName(languageLabel(record.submission.language, record.path)),
      (primaryLanguageCounts.get(normalizeLanguageName(languageLabel(record.submission.language, record.path))) || 0) + 1);
    platformUsed.add(record.submission.platform || 'leetcode');
  }
  const languages = [...primaryLanguageCounts.entries()].map(([label, count]) => ({ label, count }));
  const primaryLanguage = languages.slice().sort((a, b) => b.count - a.count || a.label.localeCompare(b.label, 'en'))[0]?.label || 'Unknown';
  const activity = readmeOptions.activity || codingActivity(progressEntries, Date.now(), timeZone);
  const repoTitle = htmlText(repo.split('/').filter(Boolean).at(-1) || 'Coding Portfolio');
  const previous = readmeOptions.previousReadme
    ? `\n<p><sub><a href="https://github.com/${repo.split('/').map(encodeURIComponent).join('/')}/blob/${readmeOptions.previousReadme}/README.md">View the README preserved before Aqua began managing this file.</a></sub></p>`
    : '';
  const picture = (dark: string, light: string, alt: string) => themedPicture(dark, light, alt);
  const overviewAlt = `Coding overview: ${stats.solved} problems solved, ${stats.codingDays} accumulated active coding days, primary language ${primaryLanguage}, ${platformUsed.size} of ${README_PLATFORM_REGISTRY.length} supported platforms used.`;
  const difficultyAlt = `Difficulty: ${stats.difficulty.easy} Easy, ${stats.difficulty.medium} Medium, ${stats.difficulty.hard} Hard, ${stats.difficulty.unknown} unknown out of ${stats.solved} unique problems.`;
  const languageAlt = languages.length
    ? `Programming languages, counted by each problem's earliest accepted saved solution: ${languages.map(item => `${item.label} ${item.count}`).join(', ')}.`
    : 'No recorded programming language data.';
  const heatmapAlt = `Coding activity during the rolling 12-month period, ${activity.active} active days. Time zone ${activity.timeZone}.`;
  const overview = picture(PORTFOLIO_OVERVIEW_PATHS.dark, PORTFOLIO_OVERVIEW_PATHS.light, overviewAlt);
  const difficulty = picture(PORTFOLIO_DIFFICULTY_PATHS.dark, PORTFOLIO_DIFFICULTY_PATHS.light, difficultyAlt);
  const languageChart = picture(PORTFOLIO_LANGUAGES_PATHS.dark, PORTFOLIO_LANGUAGES_PATHS.light, languageAlt);
  const heatmap = picture(ACTIVITY_PATHS.dark, ACTIVITY_PATHS.light, heatmapAlt);
  const percent = (count: number) => total ? `${(count / total * 100).toFixed(1)}%` : '0.0%';
  const difficulties = [
    ['Easy', stats.difficulty.easy], ['Medium', stats.difficulty.medium],
    ['Hard', stats.difficulty.hard], ['Unknown / Unclassified', stats.difficulty.unknown],
  ] as const;
  const difficultyText = difficulties.map(([label, count]) => `| ${label} | ${count.toLocaleString('en-US')} | ${percent(count)} |`).join('\n');
  const languageText = languages.slice().sort((a, b) => b.count - a.count || a.label.localeCompare(b.label, 'en'))
    .map(item => `| ${item.label.replaceAll('|', '\\|')} | ${item.count.toLocaleString('en-US')} | ${percent(item.count)} |`).join('\n') || '| No language data | 0 | 0.0% |';
  const platformOfficial: Record<string, string> = {
    leetcode: 'https://leetcode.com/', geeksforgeeks: 'https://www.geeksforgeeks.org/',
    codechef: 'https://www.codechef.com/', hackerrank: 'https://www.hackerrank.com/',
    codeforces: 'https://codeforces.com/', neetcode: 'https://neetcode.io/',
    takeuforward: 'https://takeuforward.org/', code360: 'https://www.naukri.com/code360/',
  };
  const platformCounts = new Map(catalog.platformCounts.map(item => [item.id, item]));
  const platformMarkup = README_PLATFORM_REGISTRY.map(platform => {
    const count = platformCounts.get(platform.id);
    const target = count?.path ? `./${count.path}` : platformOfficial[platform.id];
    const iconExt = platform.id === 'codeforces' ? 'svg' : 'png';
    const iconPath = `.aqua/assets/platforms/${platform.id}.${iconExt}`;
    const name = platform.id === 'takeuforward' ? 'TakeUForward' : platform.name;
    return `<a href="${target}"><img src="${iconPath}" alt="${htmlText(name)}" width="28" height="28" /></a> <a href="${target}">${htmlText(name)}</a>`;
  }).join(' &nbsp; · &nbsp;\n');
  const earnedById = new Map<string, Pick<StoredAchievement, 'category' | 'threshold' | 'earnedAt'>>();
  for (const record of readmeOptions.achievements || []) {
    if (ACHIEVEMENTS.some(item => item.category === record.category && item.threshold === record.threshold)) {
      earnedById.set(`${record.category}:${record.threshold}`, record);
    }
  }
  const earnedSolution = ACHIEVEMENTS.filter(item => item.category === 'solution-milestone' && earnedById.has(`${item.category}:${item.threshold}`));
  const earnedDays = ACHIEVEMENTS.filter(item => item.category === 'coding-days-milestone' && earnedById.has(`${item.category}:${item.threshold}`));
  const badgeSection = earnedById.size ? `
## Achievements

${[
  ['Problems Solved', earnedSolution], ['Coding Days', earnedDays],
].filter(([, items]) => items.length).map(([label, items]) => {
    const definitions = items as typeof ACHIEVEMENTS[number][];
    return `### ${label}\n\n<div align="center">\n${definitions.map(item => {
      const earned = earnedById.get(`${item.category}:${item.threshold}`)!;
      const dateNote = earned.earnedAt ? ` Earned ${new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone }).format(earned.earnedAt)}.` : '';
      return `<img src=".aqua/assets/achievements/${item.image}-front.png" alt="Earned Aqua ${item.title} achievement.${dateNote}" width="144" height="144" />`;
    }).join('\n')}\n</div>`;
  }).join('\n\n')}
` : '';
  const achievementSummary = earnedById.size
    ? `\n| Earned achievements | ${earnedById.size} |` : '';
  const dateRange = activity.first <= activity.today
    ? `${new Date(activity.first * 86_400_000).toISOString().slice(0, 10)} to ${new Date(activity.today * 86_400_000).toISOString().slice(0, 10)}`
    : 'No recorded activity dates';
  const activityText = `The heatmap covers **${dateRange}** using **${activity.timeZone}**. It counts unique accepted problems with reliable acceptance dates; ${activity.undated} saved problem(s) with unavailable dates are excluded. Intensity shows the count of unique accepted problems on each date.`;
  const catalogByDifficulty = markdownLinkList(catalog.difficultyCounts.map(item => ({ name: item.label, count: item.count, path: item.path })), 'No categorized problems yet.');
  const catalogByLanguage = markdownLinkList(catalog.languageCounts.map(item => ({ name: item.label, count: item.count, path: item.path })), 'No programming languages recorded yet.');
  const catalogByPlatform = markdownLinkList(catalog.platformCounts.map(item => ({ name: item.name, count: item.count, path: item.path })), 'No platform records yet.');
  const solvedIndex = catalog.files.find(file => file.path === '.aqua/catalog/all/all.md');
  const catalogLink = solvedIndex?.path || '.aqua/catalog/all/all.md';
  const archive = readmeOptions.legacyReadmePath
    ? `\n<details><summary>View the README saved during this layout update</summary>\n\n[Open saved README](${readmeOptions.legacyReadmePath})\n\n</details>\n`
    : '';
  const footer = `<div align="center">\n\n<img src=".aqua/assets/aqua-logo.png" alt="Aqua by TechBoy" width="64" height="64" />\n\n<strong>Maintained by <a href="${aquaIdentity.product}">Aqua</a></strong>\n\nAutomated coding portfolio for students &amp; developers.\n\n<em>Solve More. Code More. Manage Less.</em>\n\n<strong>COOKED BY AQUA ❤️</strong>\n\n</div>`;
  return `<!-- aqua:managed-readme -->
<!-- aqua:metadata ${portfolioMetadataPath} schema=3 -->
${readmeOptions.previousReadme ? `<!-- aqua:previous-readme ${readmeOptions.previousReadme} -->\n` : ''}${README_MANAGED_START}
# ${repoTitle}

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="${HERO_HEADER_PATHS.dark}" />
  <source media="(prefers-color-scheme: light)" srcset="${HERO_HEADER_PATHS.light}" />
  <img src="${HERO_HEADER_PATHS.light}" alt="${htmlText(repoTitle)} coding portfolio for @${htmlText(login)}, automatically maintained by Aqua." width="100%" />
</picture>

<p align="center"><strong>DSA</strong> &nbsp; · &nbsp; <strong>Problem Solving</strong> &nbsp; · &nbsp; <strong>Competitive Programming</strong> &nbsp; · &nbsp; <strong>Coding Practice</strong></p>

## Coding Overview

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="${PORTFOLIO_OVERVIEW_PATHS.dark}" />
  <source media="(prefers-color-scheme: light)" srcset="${PORTFOLIO_OVERVIEW_PATHS.light}" />
  <img src="${PORTFOLIO_OVERVIEW_PATHS.light}" alt="${htmlText(overviewAlt)}" width="100%" />
</picture>

| Problems solved | Accumulated active coding days | Primary language | Platforms used |
| ---: | ---: | :--- | ---: |
| ${stats.solved} | ${stats.codingDays} | ${primaryLanguage.replaceAll('|', '\\|')} | ${platformUsed.size} / ${README_PLATFORM_REGISTRY.length} |

## Difficulty Breakdown

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="${PORTFOLIO_DIFFICULTY_PATHS.dark}" />
  <source media="(prefers-color-scheme: light)" srcset="${PORTFOLIO_DIFFICULTY_PATHS.light}" />
  <img src="${PORTFOLIO_DIFFICULTY_PATHS.light}" alt="${htmlText(difficultyAlt)}" width="100%" />
</picture>

| Difficulty | Unique problems | Share |
| :--- | ---: | ---: |
${difficultyText}

## Programming Languages

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="${PORTFOLIO_LANGUAGES_PATHS.dark}" />
  <source media="(prefers-color-scheme: light)" srcset="${PORTFOLIO_LANGUAGES_PATHS.light}" />
  <img src="${PORTFOLIO_LANGUAGES_PATHS.light}" alt="${htmlText(languageAlt)}" width="100%" />
</picture>

Each unique problem is credited to the language of its earliest accepted saved solution. Additional language versions remain linked in the full catalog.

| Language | Problems | Share |
| :--- | ---: | ---: |
${languageText}

## Supported Coding Platforms

<div align="center">\n${platformMarkup}\n</div>

## Coding Activity

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="${ACTIVITY_PATHS.dark}" />
  <source media="(prefers-color-scheme: light)" srcset="${ACTIVITY_PATHS.light}" />
  <img src="${ACTIVITY_PATHS.light}" alt="${htmlText(heatmapAlt)}" width="100%" />
</picture>

${activityText}
${badgeSection}
## Solved Problems Catalog (${total.toLocaleString('en-US')} Problems)

Explore my coding solutions across platforms, programming languages and difficulty levels.

<details>
<summary>Browse by Difficulty</summary>

${catalogByDifficulty}

</details>

<details>
<summary>Browse by Language</summary>

${catalogByLanguage}

</details>

<details>
<summary>Browse by Platform</summary>

${catalogByPlatform}

</details>

<details>
<summary>View All Solved Problems (${total.toLocaleString('en-US')})</summary>

[Open the complete, paginated solved-problem catalog](${catalogLink})

</details>

<details>
<summary>Accessible Statistics</summary>

| Statistic | Value |
| :--- | ---: |
| Problems solved | ${stats.solved} |
| Accumulated coding days | ${stats.codingDays} |
| Easy / Medium / Hard / Unknown | ${stats.difficulty.easy} / ${stats.difficulty.medium} / ${stats.difficulty.hard} / ${stats.difficulty.unknown} |
| Supported platforms used | ${platformUsed.size} / ${README_PLATFORM_REGISTRY.length} |${achievementSummary}

</details>
${archive}${previous}
<hr />

${footer}
${README_MANAGED_END}
`;
};

/** Replace only Aqua's explicit region and keep all surrounding user Markdown byte-for-byte. */
export function mergeManagedReadme(current: string | undefined, generated: string, legacyBackupPath = README_LEGACY_BACKUP_PATH): { content: string; legacyContent?: string } {
  if (!current) return { content: generated };
  const currentStart = current.indexOf(README_MANAGED_START);
  const currentEnd = current.indexOf(README_MANAGED_END);
  const nextStart = generated.indexOf(README_MANAGED_START);
  const nextEnd = generated.indexOf(README_MANAGED_END);
  if (nextStart < 0 || nextEnd < nextStart) throw new Error('Generated README is missing Aqua managed-region markers.');
  const nextBlock = generated.slice(nextStart, nextEnd + README_MANAGED_END.length);
  if (currentStart >= 0 && currentEnd > currentStart) {
    return { content: `${current.slice(0, currentStart)}${nextBlock}${current.slice(currentEnd + README_MANAGED_END.length)}` };
  }
  if (current.includes('<!-- aqua:managed-readme -->')) {
    return { content: generated.replace(README_MANAGED_END, `${README_MANAGED_END}\n`), legacyContent: current };
  }
  return { content: `${generated}\n\n<!-- aqua:user-content:start -->\n${current}\n<!-- aqua:user-content:end -->\n` };
}
