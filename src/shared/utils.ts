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
  `# [${s.title}](${s.url})\n\n### ${s.difficulty || 'Unknown'} · ${s.language} · ${platformLabel(s.platform)}\n\n${s.description ? `${s.description}\n\n` : ''}## Solution\n\nThe solution is available in [\`${path.split('/').pop()}\`](./${path.split('/').pop()}).\n`;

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
  records: SyncRecord[] = []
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
  const platCount = (p: Platform) =>
    list.filter((r) => (r.submission.platform || 'leetcode') === p).length;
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

  const platImg = (name: string, file: string) =>
    `<img src="https://raw.githubusercontent.com/chimataraghuram/Aqua/chimataraghuram-dev/public/images/platforms/${file}" alt="${name}" width="16" height="16" align="absmiddle" />`;

  return `<div align="center">

# 💻 ${repoTitle}

**Maintained by** <a href="https://github.com/chimataraghuram/Aqua"><img src="https://raw.githubusercontent.com/chimataraghuram/Aqua/main/public/icon128.png" alt="Aqua" width="84" height="58" align="absmiddle" /></a>

Get Aqua from <a href="https://chromewebstore.google.com/"><img src="https://raw.githubusercontent.com/chimataraghuram/Aqua/chimataraghuram-dev/public/images/ui/chrome-web-store.png" alt="Chrome Web Store" width="18" height="18" align="absmiddle" /> **Chrome Web Store**</a>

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
| ${platImg('LeetCode', 'leetcode.png')} LeetCode | [LeetCode/](LeetCode/) | ${platCount('leetcode')} | ${platCount('leetcode') > 0 ? '🟢 Active' : '🟡 Ready'} |
| ${platImg('HackerRank', 'hackerrank.png')} HackerRank | [HackerRank/](HackerRank/) | ${platCount('hackerrank')} | ${platCount('hackerrank') > 0 ? '🟢 Active' : '🟡 Ready'} |
| ${platImg('GeeksforGeeks', 'gfg.png')} GeeksforGeeks | [GeeksforGeeks/](GeeksforGeeks/) | ${platCount('geeksforgeeks')} | ${platCount('geeksforgeeks') > 0 ? '🟢 Active' : '🟡 Ready'} |
| ${platImg('CodeChef', 'codechef.png')} CodeChef | [CodeChef/](CodeChef/) | ${platCount('codechef')} | ${platCount('codechef') > 0 ? '🟢 Active' : '🟡 Ready'} |

</td>
<td width="50%" valign="top">

| ${platImg('LeetCode', 'leetcode.png')} LeetCode | Solved | Ratio | Progress Bar |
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

<details>
<summary align="center">🏷️ Click to browse problems by Platform</summary>

<h3 align="center">Platforms</h3>

<table width="100%">
<tr>
${(() => {
  const cols: Array<{ heading: string; items: SyncRecord[] }> = [];
  for (const plat of ['leetcode', 'geeksforgeeks', 'codechef', 'hackerrank'] as Platform[]) {
    const items = list.filter((r) => (r.submission.platform || 'leetcode') === plat);
    const label = platformLabel(plat);
    if (items.length === 0) {
      cols.push({ heading: label, items: [] });
    } else {
      for (let i = 0; i < items.length; i += 10) {
        cols.push({
          heading: i === 0 ? label : `${label} (cont.)`,
          items: items.slice(i, i + 10),
        });
      }
    }
  }
  return cols
    .map((c) => {
      const body = c.items.length
        ? c.items
            .map((r) => {
              const name = r.submission.id
                ? `${String(r.submission.id).padStart(4, '0')}-${r.submission.slug}`
                : r.submission.slug || r.submission.title;
              return `| [${name}](${r.path || r.submission.url}) |`;
            })
            .join('\n')
        : '| *No problems synced yet* |';
      return `<td valign="top">\n\n#### ${c.heading}\n\n| Problem |\n| --- |\n${body}\n\n</td>`;
    })
    .join('\n');
})()}
</tr>
</table>

</details>

---

<div align="center">

<img src="https://raw.githubusercontent.com/chimataraghuram/Aqua/main/public/icon128.png" alt="Aqua" width="96" height="66" />

### Managed & Auto-Synced by [Aqua](https://github.com/chimataraghuram/Aqua)

*⚡ Solve More. Code More. Manage Less ⚡*

Get Aqua from <a href="https://chromewebstore.google.com/"><img src="https://raw.githubusercontent.com/chimataraghuram/Aqua/chimataraghuram-dev/public/images/ui/chrome-web-store.png" alt="Chrome Web Store" width="16" height="16" align="absmiddle" /> **Chrome Web Store**</a>

---

<img src="https://readme-typing-svg.demolab.com?font=Fira+Code&weight=700&size=14&pause=10000&color=EF4444&center=true&vCenter=true&width=240&height=28&lines=COOKED+BY+AQUA+%E2%9D%A4%EF%B8%8F" alt="COOKED BY AQUA ❤️" />

</div>
`;
};
