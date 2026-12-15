import type { Platform, Settings, Submission, SyncRecord } from './types';

export const languageExtensions: Record<string, string> = {
  python: '.py',
  python3: '.py',
  pypy: '.py',
  pypy3: '.py',
  java: '.java',
  'c++': '.cpp',
  cpp: '.cpp',
  'c++17': '.cpp',
  'c++20': '.cpp',
  c: '.c',
  javascript: '.js',
  typescript: '.ts',
  go: '.go',
  rust: '.rs',
  kotlin: '.kt',
  swift: '.swift',
  php: '.php',
  ruby: '.rb',
  'c#': '.cs',
  csharp: '.cs',
  dart: '.dart',
  scala: '.scala',
};

const platformNames: Record<Platform, string> = {
  leetcode: 'LeetCode',
  geeksforgeeks: 'GeeksforGeeks',
  codechef: 'CodeChef',
  hackerrank: 'HackerRank',
};

export const platformLabel = (platform?: Platform): string =>
  platform ? platformNames[platform] : 'LeetCode';

export const slugify = (s: string) =>
  s
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');

export const safePath = (p: string) => {
  const x = p.replace(/\\/g, '/').split('/').filter(Boolean);
  if (x.some((v) => v === '.' || v === '..' || /[<>:"|?*\x00-\x1f]/.test(v))) {
    throw new Error('Invalid GitHub path');
  }
  return x.join('/');
};

export const solutionPath = (s: Submission, c: Settings) => {
  let folder =
    c.includeId && s.id
      ? `${s.id.padStart(4, '0')}-${slugify(s.slug)}`
      : slugify(s.slug);
  if (c.difficultyFolders && s.difficulty) {
    folder = `${slugify(s.difficulty)}/${folder}`;
  }
  if (c.languageFolders) {
    folder = `${slugify(s.language)}/${folder}`;
  }
  if (c.platformFolders) {
    folder = `${platformLabel(s.platform)}/${folder}`;
  }
  const fileName = folder.split('/').pop() || slugify(s.slug);
  const ext = languageExtensions[s.language.toLowerCase()] || '.txt';
  return safePath(`${c.rootFolder}/${folder}/${fileName}${ext}`);
};

export const readme = (s: Submission, path: string) =>
  `# [${s.title}](${s.url})\n\n### ${s.difficulty || 'Unknown'} · ${s.language} · ${platformLabel(s.platform)}\n\n${s.id ? `Problem ID: ${s.id}\n\n` : ''}## Solution\n\nThe solution is available in [\`${path.split('/').pop()}\`](./${path.split('/').pop()}).\n`;

export const commitMessage = (t: string, s: Submission) =>
  t
    .replaceAll('{problem}', s.title)
    .replaceAll('{language}', s.language)
    .replaceAll('{platform}', platformLabel(s.platform).toLowerCase());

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
};

export const languageLabel = (lang?: string, path?: string): string => {
  const ext = path?.split('.').pop()?.toLowerCase();
  if (ext && EXT_TO_LANG[ext]) return EXT_TO_LANG[ext];
  const key = (lang || '').trim().toLowerCase();
  if (EXT_TO_LANG[key]) return EXT_TO_LANG[key];
  return lang && lang !== 'text' ? lang : 'Code';
};

export const repoReadme = (
  login: string,
  repo: string,
  records: SyncRecord[] = [],
  readmeOptions: { previousReadme?: string; rootFolder?: string } = {},
) => {
  const unique = new Map<string, SyncRecord>();
  for (const r of records) {
    if (r.status === 'success') {
      const k = `${r.submission.platform || 'leetcode'}:${slugify(r.submission.slug)}`;
      if (!unique.has(k)) unique.set(k, r);
    }
  }
  const list = Array.from(unique.values());
  const total = list.length;
  const platforms = (['leetcode', 'geeksforgeeks', 'codechef', 'hackerrank'] as const)
    .map(platform => {
      const items = list.filter(record => (record.submission.platform || 'leetcode') === platform);
      const lastActive = items.reduce((latest, item) => Math.max(latest, item.timestamp), 0);
      return { platform, items, lastActive };
    })
    .filter(group => group.items.length)
    .sort((a, b) => b.lastActive - a.lastActive || b.items.length - a.items.length);
  const pathLink = (path: string) => path.split('/').map(encodeURIComponent).join('/');
  const diffCount = (d: string) =>
    list.filter((r) =>
      (r.submission.difficulty || '').toLowerCase().includes(d)
    ).length;
  const pct = (n: number) => (total ? `${((n / total) * 100).toFixed(1)}%` : '0.0%');
  const easy = diffCount('easy');
  const medium = diffCount('medium');
  const hard = diffCount('hard');

  const bar = (n: number) => {
    const filled = total ? Math.round((n / total) * 6) : 0;
    return `${'█'.repeat(filled)}${'░'.repeat(6 - filled)}`;
  };
  const lastSynced = new Date().toISOString().slice(0, 10);

  const langCounts = new Map<string, number>();
  for (const r of list) {
    const lang = languageLabel(r.submission.language, r.path);
    langCounts.set(lang, (langCounts.get(lang) || 0) + 1);
  }
  const topLang = [...langCounts.entries()].sort((a, b) => b[1] - a[1])[0]?.[0];

  const diffBadge = (d?: string) => {
    const k = (d || '').toLowerCase();
    if (k === 'easy') return '🟢 Easy';
    if (k === 'medium') return '🟡 Medium';
    if (k === 'hard') return '🔴 Hard';
    return `⚪ ${d || 'Unknown'}`;
  };

  const rows = list
    .map((r, i) => {
      const p = platformLabel(r.submission.platform);
      const d = diffBadge(r.submission.difficulty);
      const lang = languageLabel(r.submission.language, r.path);
      const sol = r.path ? `[${lang}](${r.path.split('/').map(encodeURIComponent).join('/')})` : lang;
      const tags = r.submission.tags?.length
        ? r.submission.tags.map((t) => `\`${t}\``).join(', ')
        : '-';
      return `| ${i + 1} | [${r.submission.title}](${r.submission.url}) | ${p} | ${d} | ${sol} | ${tags} |`;
    })
    .join('\n');

  const repoTitle = repo.split('/')[1] || 'Coding Solutions & Algorithms';

  const previousReadme = readmeOptions.previousReadme;
  const previous = previousReadme
    ? `<!-- aqua:previous-readme ${previousReadme} -->\n\n[README before Aqua](https://github.com/${repo}/blob/${previousReadme}/README.md)\n\n`
    : '';
  const platformDirectory = (platform: Platform) => {
    const label = platformLabel(platform);
    return [readmeOptions.rootFolder?.replace(/\/+$/, ''), label].filter(Boolean).join('/');
  };

  return `<!-- aqua:managed-readme -->
${previous}<div align="center">

# 💻 ${repoTitle}

**Maintained by** <a href="https://github.com/chimataraghuram/Aqua"><img src="https://raw.githubusercontent.com/chimataraghuram/Aqua/main/public/icon128.png" alt="Aqua" width="84" height="58" align="absmiddle" /></a>

Get Aqua release updates for the <a href="https://github.com/chimataraghuram/Aqua/blob/main/docs/installation.md"><img src="https://raw.githubusercontent.com/chimataraghuram/Aqua/chimataraghuram-dev/public/images/ui/chrome-web-store.png" alt="Chrome Web Store" width="18" height="18" align="absmiddle" /> **Chrome Web Store**</a>

<p>
  <a href="https://leetcode.com/"><img src="https://img.shields.io/badge/LEETCODE-FFA116?style=for-the-badge&logo=leetcode&logoColor=white" alt="LeetCode" /></a>
  <a href="https://www.geeksforgeeks.org/"><img src="https://img.shields.io/badge/GEEKSFORGEEKS-2F8D46?style=for-the-badge&logo=geeksforgeeks&logoColor=white" alt="GeeksforGeeks" /></a>
  <a href="https://www.codechef.com/"><img src="https://img.shields.io/badge/CODECHEF-5B4638?style=for-the-badge&logo=codechef&logoColor=white" alt="CodeChef" /></a>
  <a href="https://www.hackerrank.com/"><img src="https://img.shields.io/badge/HACKERRANK-00EA64?style=for-the-badge&logo=hackerrank&logoColor=black" alt="HackerRank" /></a>
</p>

<p>
  <img src="https://img.shields.io/badge/Total%20Solved-${total}-0284c7?style=flat-square" alt="Total Solved" />
  <img src="https://img.shields.io/badge/Easy-${easy}-00b8a3?style=flat-square" alt="Easy" />
  <img src="https://img.shields.io/badge/Medium-${medium}-ffc01e?style=flat-square" alt="Medium" />
  <img src="https://img.shields.io/badge/Hard-${hard}-ff375f?style=flat-square" alt="Hard" />${topLang ? `\n  <img src="https://img.shields.io/badge/${encodeURIComponent(topLang)}-${langCounts.get(topLang) || 0}-3776ab?style=flat-square&logo=${encodeURIComponent(topLang.toLowerCase().replace(/\d+$/, ''))}&logoColor=white" alt="${topLang}" />` : ''}
  <img src="https://img.shields.io/badge/Last%20Synced-${lastSynced.replace(/-/g, '--')}-65a30d?style=flat-square" alt="Last Synced" />
</p>

> 🚀 A centralized, multi-platform repository for Coding solutions across **LeetCode**, **HackerRank**, **GeeksforGeeks**, and **CodeChef**.

</div>

<h3 align="center">📊 Platforms & Progress</h3>

<table width="100%">
<tr>
<td width="50%" valign="top">

| Platform | Directory | Solved | Status |
| --- | --- | ---: | --- |
${platforms.map(({ platform, items }) => {
    const directory = platformDirectory(platform);
    const link = items.every(record => record.path?.startsWith(`${directory}/`))
      ? `[${platformLabel(platform)}/](${pathLink(directory)}/)`
      : 'See problem links below';
    return `| ${platformLabel(platform)} | ${link} | ${items.length} | 🟢 Active |`;
  }).join('\n') || '| No solves yet | — | 0 | — |'}

</td>
<td width="50%" valign="top">

| Difficulty | Solved | Ratio | Progress Bar |
| --- | ---: | ---: | --- |
| 🟢 Easy | ${easy} | ${pct(easy)} | \`${bar(easy)}\` |
| 🟡 Medium | ${medium} | ${pct(medium)} | \`${bar(medium)}\` |
| 🔴 Hard | ${hard} | ${pct(hard)} | \`${bar(hard)}\` |
| 🏆 **Total** | **${total}** | **100%** | **${topLang ? `${topLang} Solutions` : 'All Solutions'}** |

</td>
</tr>
</table>

<h3 align="center">📚 Solved Problems Catalog</h3>

<details>
<summary align="center">Click to view all ${total} solved problems</summary>

<table width="100%">
<tr>
<td>

| # | Title | Platform | Difficulty | Solution | Tags |
| ---: | --- | --- | --- | --- | --- |
${rows || '| - | No problems synced yet | - | - | - | - |'}

</td>
</tr>
</table>

</details>

${platforms.length ? `<details>
<summary align="center">🏷️ Click to browse problems by Platform</summary>

<table width="100%">
<tr>
${platforms.map(({ platform, items }) => {
    const body = items.map(record => {
      const { title, url, language, id } = record.submission;
      const solution = record.path ? `[${languageLabel(language, record.path)}](${pathLink(record.path)})` : '—';
      const problem = id ? `${id}. ${title}` : title;
      return `| [${problem}](${url}) | ${solution} |`;
    }).join('\n');
    return `<td valign="top">\n\n#### ${platformLabel(platform)}\n\n| Problem | Solution |\n| --- | --- |\n${body}\n\n</td>`;
  }).join('\n')}
</tr>
</table>

</details>

` : ''}
---

<div align="center">

<img src="https://raw.githubusercontent.com/chimataraghuram/Aqua/main/public/icon128.png" alt="Aqua" width="96" height="66" />

### Managed & Auto-Synced by [Aqua](https://github.com/chimataraghuram/Aqua)

*⚡ Solve More. Code More. Manage Less ⚡*

Get Aqua release updates for the <a href="https://github.com/chimataraghuram/Aqua/blob/main/docs/installation.md"><img src="https://raw.githubusercontent.com/chimataraghuram/Aqua/chimataraghuram-dev/public/images/ui/chrome-web-store.png" alt="Chrome Web Store" width="16" height="16" align="absmiddle" /> **Chrome Web Store**</a>

---

<img src="https://readme-typing-svg.demolab.com?font=Fira+Code&weight=700&size=14&pause=10000&color=EF4444&center=true&vCenter=true&width=240&height=28&lines=COOKED+BY+AQUA+%E2%9D%A4%EF%B8%8F" alt="COOKED BY AQUA ❤️" />

</div>
`;
};
