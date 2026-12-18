import type { Platform, Settings, Submission, SyncRecord } from './types';
import { activityPath, type codingActivity } from './activity';

export const languageExtensions: Record<string, string> = {
  python: '.py',
  python3: '.py',
  pypy: '.py',
  pypy3: '.py',
  java: '.java',
  'c++': '.cpp',
  cpp: '.cpp',
  'c++11': '.cpp',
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
  folder = `${platformLabel(s.platform)}/${folder}`;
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

export const aquaChromeWebStoreUrl = 'https://chromewebstore.google.com/detail/ihemjdjhpfjjmemggbpdpiajijhaonbi';

const problemsPerColumn = 10;

function catalogTable(columns: { heading?: string; table: string }[]) {
  if (!columns.length) return '';
  const cells = columns.map(({ heading, table }) =>
    `<td valign="top">\n\n${heading ? `#### ${heading}\n\n` : ''}${table}\n\n</td>`).join('\n');
  return `<table align="center">\n<tr>\n${cells}\n</tr>\n</table>`;
}

function centeredCatalog(label: string, contents: string) {
  return `<table align="center">
<tr><td align="center">

<details>
<summary align="center">${label}</summary>

${contents}

</details>

</td></tr>
</table>`;
}

export const repoReadme = (
  login: string,
  repo: string,
  records: SyncRecord[] = [],
  readmeOptions: { previousReadme?: string; rootFolder?: string; activity?: ReturnType<typeof codingActivity> } = {},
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
    .filter(({ items }) => items.length > 0)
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

  const solutionLink = (record: SyncRecord) => {
    const lang = languageLabel(record.submission.language, record.path);
    return record.path ? `[${lang}](${pathLink(record.path)})` : lang;
  };

  const markdownText = (text: string) => text.replace(/[\r\n]+/g, ' ').replace(/[\\<>[\]*_`]/g, '\\$&');
  const htmlText = (text: string) => text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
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
      const links = group.records.map(record => {
        const title = markdownText(record.submission.title);
        const link = record.path ? `[${title}](${pathLink(record.path)})` : title;
        return `- ${link} · ${platformLabel(record.submission.platform)}`;
      });
      return `<details>\n<summary>${htmlText(group.label)} (${links.length})</summary>\n\n${links.join('\n')}\n\n</details>`;
    });
    return `<details>\n<summary>${label}</summary>\n\n${sections.join('\n\n')}\n\n</details>`;
  };
  const searchSection = list.length ? [
    '#### Smart Problem Search',
    'Open the full catalog and use your browser’s Find command to look up a problem by name. Use the groups below to browse by difficulty, topic, or language, or open the platform catalog.',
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
      return `| ${start + index + 1} | [${title.replaceAll('|', '\\|')}](${url}) | ${platformLabel(platform)} | ${diffBadge(difficulty)} | ${solutionLink(record)} | ${tagList} |`;
    });
    allColumns.push({
      table: ['| # | Problem | Platform | Difficulty | Solution | Tags |', '| ---: | --- | --- | --- | --- | --- |', ...rows].join('\n'),
    });
  }

  const platformColumns: { heading: string; table: string }[] = [];
  for (const { platform, items } of platforms) {
    for (let start = 0; start < items.length; start += problemsPerColumn) {
      const rows = items.slice(start, start + problemsPerColumn).map(record => {
        const { title, url, id } = record.submission;
        const label = id ? `${id}. ${title}` : title;
        return `| [${label.replaceAll('|', '\\|')}](${url}) | ${solutionLink(record)} |`;
      });
      platformColumns.push({
        heading: `${platformLabel(platform)}${start ? ' (cont.)' : ''}`,
        table: ['| Problem | Solution |', '| --- | --- |', ...rows].join('\n'),
      });
    }
  }

  const repoTitle = repo.split('/')[1] || 'Coding Solutions & Algorithms';

  const previousReadme = readmeOptions.previousReadme;
  const previous = previousReadme
    ? `<!-- aqua:previous-readme ${previousReadme} -->\n`
    : '';
  const platformDirectory = (platform: Platform) => {
    const label = platformLabel(platform);
    return [readmeOptions.rootFolder?.replace(/\/+$/, ''), label].filter(Boolean).join('/');
  };

  const assetBase = 'https://raw.githubusercontent.com/chimataraghuram/Aqua/main/public';
  const storeLink = `<p align="center">Get Aqua extension from <a href="${aquaChromeWebStoreUrl}">Chrome&nbsp;Web&nbsp;Store&nbsp;<img src="${assetBase}/images/ui/chrome-web-store.png" width="24" height="24" align="absmiddle" alt="" /></a></p>`;
  const platformIcons: Record<Platform, string> = {
    leetcode: 'leetcode.png',
    geeksforgeeks: 'gfg.png',
    codechef: 'codechef.png',
    hackerrank: 'hackerrank.png',
  };
  const platformRows = platforms.map(({ platform, items }) => {
    const directory = platformDirectory(platform);
    const folder = items.every(record => record.path?.startsWith(`${directory}/`))
      ? `[\`${platformLabel(platform)}/\`](${pathLink(directory)}/)`
      : 'See problem links below';
    const icon = `<img src="${assetBase}/images/platforms/${platformIcons[platform]}" width="16" height="16" align="absmiddle" alt="" />`;
    return `| ${icon} **${platformLabel(platform)}** | ${folder} | ${items.length} | 🟢 Active |`;
  }).join('\n') || '| No solutions yet | — | 0 | — |';
  const progressBar = (count: number) => {
    const filled = total ? Math.round(count / total * 6) : 0;
    return `\`${'█'.repeat(filled)}${'░'.repeat(6 - filled)}\``;
  };
  const activity = readmeOptions.activity;
  const activitySection = activity ? `<h3 align="center">📅 Coding Activity Heatmap</h3>

![Daily accepted problems over the previous 12 months, in UTC](${activityPath})

| Active Coding Days (last 12 months) | Current Coding Streak | Longest Coding Streak |
| :---: | :---: | :---: |
| ${activity.active} | ${activity.current} days | ${activity.longest} days |

Counts unique problems with recorded acceptance dates across supported platforms. Dates use UTC. Streaks use all recorded dates.${activity.undated ? ` ${activity.undated} saved problem(s) have no recorded acceptance date.` : ''}

` : '';

  return `<!-- aqua:managed-readme -->
${previous}<div align="center">

# 💻 ${repoTitle}

<a href="${aquaChromeWebStoreUrl}"><img src="${assetBase}/images/brand/aqua-logo.png" alt="Aqua" width="220" /></a>

Maintained by the Aqua extension

<p>
  <a href="${aquaChromeWebStoreUrl}"><img src="https://img.shields.io/badge/Get_Aqua_Extension-Chrome_Web_Store-0ea5e9?style=for-the-badge&logo=googlechromewebstore&logoColor=white" alt="Get Aqua extension from Chrome Web Store" /></a>
</p>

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

<table align="center">
<tr>
<td align="center" valign="top">

| Platform | Directory | Solved | Status |
| :--- | :--- | ---: | :--- |
${platformRows}

</td>
<td align="center" valign="top">

| Difficulty | Solved | Ratio | Progress |
| :--- | ---: | ---: | :--- |
| 🟢 Easy | ${easy} | ${pct(easy)} | ${progressBar(easy)} |
| 🟡 Medium | ${medium} | ${pct(medium)} | ${progressBar(medium)} |
| 🔴 Hard | ${hard} | ${pct(hard)} | ${progressBar(hard)} |
| 🏆 Total | ${total} | ${pct(total)} | ${topLang || '—'} |

</td>
</tr>
</table>

${activitySection}<h3 align="center">📚 Solved Problems Catalog</h3>

${searchSection}${centeredCatalog(`Click to view all ${total} solved problems`, catalogTable(allColumns) || 'No problems synced yet.')}

${platformColumns.length ? `${centeredCatalog('🏷️ Click to browse problems by Platform', catalogTable(platformColumns))}

` : ''}---

<div align="center">

<a href="${aquaChromeWebStoreUrl}"><img src="${assetBase}/images/brand/aqua-logo.png" alt="Aqua" width="240" /></a>

### Managed & Auto-Synced by [Aqua](https://github.com/chimataraghuram/Aqua) extension

*⚡ Solve More. Code More. Manage Less ⚡*

<p>
  <a href="${aquaChromeWebStoreUrl}"><img src="https://img.shields.io/badge/Get_Aqua_Extension-Chrome_Web_Store-0ea5e9?style=for-the-badge&logo=googlechromewebstore&logoColor=white" alt="Get Aqua extension from Chrome Web Store" /></a>
</p>

---

<img src="https://readme-typing-svg.demolab.com?font=Fira+Code&amp;weight=700&amp;size=14&amp;pause=10000&amp;color=EF4444&amp;center=true&amp;vCenter=true&amp;width=240&amp;height=28&amp;lines=COOKED+BY+AQUA+%E2%9D%A4%EF%B8%8F" alt="COOKED BY AQUA ❤️" />

</div>
`;
};
