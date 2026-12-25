import type { Platform, SyncRecord } from './types';
import {
  README_PLATFORM_REGISTRY,
  normalizeLanguageName,
  normalizeTopicName,
} from './readme-theme';

export const CATALOG_ROOT = '.aqua/catalog';
export const CATALOG_INDEX_PATH = `${CATALOG_ROOT}/index.md`;
export const CATALOG_PAGE_BUDGET_BYTES = 128 * 1024;
export const CATALOG_MARKER = '<!-- aqua:managed-catalog -->';

export interface CatalogProblemEntry {
  key: string;
  platform: Platform;
  platformName: string;
  slug: string;
  id?: string;
  title: string;
  url: string;
  difficulty: 'Easy' | 'Medium' | 'Hard' | 'Unknown';
  topics: string[];
  languages: Array<{ label: string; path?: string }>;
  timestamp: number;
}

export interface GeneratedCatalog {
  files: Array<{ path: string; content: string }>;
  totalUnique: number;
  platformCounts: Array<{ id: Platform; name: string; count: number; path?: string }>;
  difficultyCounts: Array<{ label: 'Easy' | 'Medium' | 'Hard' | 'Unknown'; count: number; path?: string }>;
  topicCounts: Array<{ label: string; count: number; path: string }>;
  languageCounts: Array<{ label: string; count: number; path: string }>;
}

const utf8Bytes = (text: string) => new TextEncoder().encode(text).byteLength;

function escapeMd(value: string): string {
  return value.replace(/[\r\n]+/g, ' ').replaceAll('|', '\\|').replaceAll('[', '\\[').replaceAll(']', '\\]');
}

function encodeRepoPath(repoPath: string): string {
  return repoPath.split('/').map(encodeURIComponent).join('/');
}

function platformDisplayName(platform: Platform): string {
  return README_PLATFORM_REGISTRY.find(p => p.id === platform)?.name ?? platform;
}

function normalizeDifficulty(raw?: string): 'Easy' | 'Medium' | 'Hard' | 'Unknown' {
  const k = (raw || '').toLowerCase();
  if (k.includes('easy')) return 'Easy';
  if (k.includes('medium')) return 'Medium';
  if (k.includes('hard')) return 'Hard';
  return 'Unknown';
}

function safeSlug(label: string, used: Map<string, string>): string {
  const base = label
    .toLowerCase()
    .replaceAll('++', '-pp')
    .replaceAll('#', '-sharp')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'item';

  const existing = used.get(base);
  if (!existing || existing === label) {
    used.set(base, label);
    return base;
  }
  let suffix = 2;
  while (used.has(`${base}-${suffix}`) && used.get(`${base}-${suffix}`) !== label) {
    suffix++;
  }
  const unique = `${base}-${suffix}`;
  used.set(unique, label);
  return unique;
}

const dateFormatters = new Map<string, Intl.DateTimeFormat>();

function formatDate(timestamp: number, timeZone = 'UTC'): string {
  if (!Number.isFinite(timestamp) || timestamp <= 0) return '—';
  let formatter = dateFormatters.get(timeZone);
  if (!formatter) {
    try {
      formatter = new Intl.DateTimeFormat('en-CA', { year: 'numeric', month: '2-digit', day: '2-digit', timeZone });
    } catch {
      formatter = new Intl.DateTimeFormat('en-CA', { year: 'numeric', month: '2-digit', day: '2-digit', timeZone: 'UTC' });
    }
    dateFormatters.set(timeZone, formatter);
  }
  return formatter.format(timestamp);
}

export function normalizeCatalogProblems(records: SyncRecord[]): CatalogProblemEntry[] {
  const map = new Map<string, CatalogProblemEntry>();
  for (const r of records) {
    if (r.status !== 'success') continue;
    const platform = (r.submission.platform || 'leetcode') as Platform;
    const slug = r.submission.slug.toLowerCase();
    const key = `${platform}:${slug}`;
    const langLabel = normalizeLanguageName(r.submission.language || '');
    const tags = (r.submission.tags ?? []).map(normalizeTopicName).filter(Boolean);
    const diff = normalizeDifficulty(r.submission.difficulty);
    const ts = Number.isFinite(r.submission.timestamp) && r.submission.timestamp > 0 ? r.submission.timestamp : 0;

    const existing = map.get(key);
    if (!existing) {
      map.set(key, {
        key,
        platform,
        platformName: platformDisplayName(platform),
        slug,
        id: r.submission.id,
        title: r.submission.title,
        url: r.submission.url,
        difficulty: diff,
        topics: [...new Set(tags)].sort((a, b) => a.localeCompare(b, 'en')),
        languages: [{ label: langLabel, path: r.path }],
        timestamp: ts,
      });
    } else {
      if (existing.difficulty === 'Unknown' && diff !== 'Unknown') existing.difficulty = diff;
      if (ts > existing.timestamp) existing.timestamp = ts;
      const mergedTopics = new Set([...existing.topics, ...tags]);
      existing.topics = [...mergedTopics].sort((a, b) => a.localeCompare(b, 'en'));
      if (!existing.languages.some(l => l.label === langLabel && l.path === r.path)) {
        if (!existing.languages.some(l => l.label === langLabel)) {
          existing.languages.push({ label: langLabel, path: r.path });
        }
      }
    }
  }

  return [...map.values()].sort((a, b) =>
    b.timestamp - a.timestamp ||
    a.platformName.localeCompare(b.platformName, 'en') ||
    a.title.localeCompare(b.title, 'en') ||
    a.slug.localeCompare(b.slug, 'en'),
  );
}

function renderProblemRow(entry: CatalogProblemEntry, depthToRoot: string, timeZone: string): string {
  const titleText = escapeMd(entry.id ? `${entry.id}. ${entry.title}` : entry.title);
  const problemCell = entry.url && /^https?:\/\//i.test(entry.url)
    ? `[${titleText}](${entry.url})`
    : titleText;
  const solutions = entry.languages
    .map(l => (l.path ? `[${escapeMd(l.label)}](${depthToRoot}${encodeRepoPath(l.path)})` : escapeMd(l.label)))
    .join(' · ');
  return `| ${problemCell} | ${entry.platformName} | ${entry.difficulty} | ${solutions} | ${formatDate(entry.timestamp, timeZone)} |`;
}

function paginateRows(
  title: string,
  baseDir: string,
  baseName: string,
  entries: CatalogProblemEntry[],
  timeZone: string,
  depthToRoot: string,
  indexRelPath: string,
): Array<{ path: string; content: string }> {
  const headerTable = '| Problem | Platform | Difficulty | Solutions | Date |\n| :--- | :---: | :---: | :--- | :---: |\n';
  const pages: string[][] = [[]];
  let currentBytes = 0;

  for (const entry of entries) {
    const row = renderProblemRow(entry, depthToRoot, timeZone);
    const rowBytes = utf8Bytes(row + '\n');
    const last = pages[pages.length - 1];
    if (last.length > 0 && currentBytes + rowBytes > CATALOG_PAGE_BUDGET_BYTES - 2048) {
      pages.push([row]);
      currentBytes = rowBytes;
    } else {
      last.push(row);
      currentBytes += rowBytes;
    }
  }

  return pages.map((rows, i) => {
    const isSingle = pages.length === 1;
    const fileName = isSingle ? `${baseName}.md` : `${baseName}-page-${i + 1}.md`;
    const filePath = `${baseDir}/${fileName}`;
    const navParts: string[] = [
      `[← Catalog Index](${indexRelPath})`,
      `[↑ Back to README](${depthToRoot}README.md)`,
    ];
    if (!isSingle && i > 0) navParts.push(`[‹ Previous](${baseName}-page-${i}.md)`);
    if (!isSingle && i < pages.length - 1) navParts.push(`[Next ›](${baseName}-page-${i + 2}.md)`);

    const content = [
      CATALOG_MARKER,
      `# ${title}${isSingle ? '' : ` (Page ${i + 1} of ${pages.length})`}`,
      '',
      navParts.join(' · '),
      '',
      `Total unique problems: **${entries.length.toLocaleString('en-US')}**`,
      '',
      headerTable + rows.join('\n'),
      '',
      navParts.join(' · '),
      '',
    ].join('\n');

    return { path: filePath, content };
  });
}

export function generateSolvedCatalog(records: SyncRecord[], timeZone = 'UTC'): GeneratedCatalog {
  const problems = normalizeCatalogProblems(records);
  const files: Array<{ path: string; content: string }> = [];

  // 1. Complete paginated index (.aqua/catalog/all/all.md or all-page-N.md)
  const allPages = problems.length
    ? paginateRows('Complete Problem Index', `${CATALOG_ROOT}/all`, 'all', problems, timeZone, '../../../', '../index.md')
    : [{
        path: `${CATALOG_ROOT}/all/all.md`,
        content: `${CATALOG_MARKER}\n# Complete Problem Index\n\n[← Catalog Index](../index.md) · [↑ Back to README](../../../README.md)\n\nNo solved problems recorded yet.\n`,
      }];
  files.push(...allPages);

  // 2. Platforms
  const platformCounts: GeneratedCatalog['platformCounts'] = README_PLATFORM_REGISTRY.map(p => {
    const items = problems.filter(item => item.platform === p.id);
    if (!items.length) return { id: p.id, name: p.name, count: 0 };
    const generated = paginateRows(`${p.name} Solutions`, `${CATALOG_ROOT}/platforms`, p.id, items, timeZone, '../../../', '../index.md');
    files.push(...generated);
    return { id: p.id, name: p.name, count: items.length, path: generated[0].path };
  });

  // 3. Difficulty
  const diffOrder: Array<'Easy' | 'Medium' | 'Hard' | 'Unknown'> = ['Easy', 'Medium', 'Hard', 'Unknown'];
  const difficultyCounts: GeneratedCatalog['difficultyCounts'] = diffOrder
    .map(label => {
      const items = problems.filter(item => item.difficulty === label);
      if (label === 'Unknown' && items.length === 0) return null;
      if (!items.length) return { label, count: 0 };
      const generated = paginateRows(`${label} Problems`, `${CATALOG_ROOT}/difficulty`, label.toLowerCase(), items, timeZone, '../../../', '../index.md');
      files.push(...generated);
      return { label, count: items.length, path: generated[0].path };
    })
    .filter((x): x is NonNullable<typeof x> => x !== null);

  // 4. Topics (collision-safe slugs)
  const topicUsed = new Map<string, string>();
  const topicMap = new Map<string, CatalogProblemEntry[]>();
  for (const p of problems) {
    for (const tag of p.topics) {
      if (!topicMap.has(tag)) topicMap.set(tag, []);
      topicMap.get(tag)!.push(p);
    }
  }
  const topicCounts: GeneratedCatalog['topicCounts'] = [...topicMap.entries()]
    .sort((a, b) => b[1].length - a[1].length || a[0].localeCompare(b[0], 'en'))
    .map(([label, items]) => {
      const slug = safeSlug(label, topicUsed);
      const generated = paginateRows(`Topic: ${label}`, `${CATALOG_ROOT}/topics`, slug, items, timeZone, '../../../', '../index.md');
      files.push(...generated);
      return { label, count: items.length, path: generated[0].path };
    });

  // 5. Languages (collision-safe slugs, C vs C++ preserved)
  const langUsed = new Map<string, string>();
  const langMap = new Map<string, CatalogProblemEntry[]>();
  for (const p of problems) {
    for (const l of p.languages) {
      if (!langMap.has(l.label)) langMap.set(l.label, []);
      langMap.get(l.label)!.push(p);
    }
  }
  const languageCounts: GeneratedCatalog['languageCounts'] = [...langMap.entries()]
    .sort((a, b) => b[1].length - a[1].length || a[0].localeCompare(b[0], 'en'))
    .map(([label, items]) => {
      const slug = safeSlug(label, langUsed);
      const generated = paginateRows(`Language: ${label}`, `${CATALOG_ROOT}/languages`, slug, items, timeZone, '../../../', '../index.md');
      files.push(...generated);
      return { label, count: items.length, path: generated[0].path };
    });

  // 6. Master catalog index (.aqua/catalog/index.md)
  const relFromIndex = (p: string) => p.replace(`${CATALOG_ROOT}/`, '');
  const indexContent = [
    CATALOG_MARKER,
    '# 📚 Solved Problems Catalog',
    '',
    `[↑ Back to README](../../README.md) · [Complete Problem Index (${problems.length.toLocaleString('en-US')})](${relFromIndex(allPages[0].path)})`,
    '',
    '## Platforms',
    ...platformCounts.map(p => (p.path ? `- [${p.name} (${p.count})](${relFromIndex(p.path)})` : `- ${p.name} (0)`)),
    '',
    '## Difficulty',
    ...difficultyCounts.map(d => (d.path ? `- [${d.label} (${d.count})](${relFromIndex(d.path)})` : `- ${d.label} (0)`)),
    '',
    '## Languages',
    ...(languageCounts.length
      ? languageCounts.map(l => `- [${l.label} (${l.count})](${relFromIndex(l.path)})`)
      : ['- No languages recorded yet.']),
    '',
    '## Topics',
    ...(topicCounts.length
      ? topicCounts.map(t => `- [${t.label} (${t.count})](${relFromIndex(t.path)})`)
      : ['- No verified topic metadata recorded yet.']),
    '',
  ].join('\n');

  files.unshift({ path: CATALOG_INDEX_PATH, content: indexContent });

  return {
    files,
    totalUnique: problems.length,
    platformCounts,
    difficultyCounts,
    topicCounts,
    languageCounts,
  };
}
