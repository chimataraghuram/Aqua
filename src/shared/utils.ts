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
  const slug = slugify(s.slug) || slugify(s.title) || 'solution';
  const problemId = s.id && slugify(s.id);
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

export const repoReadme = (
  login: string,
  repo: string,
  records: SyncRecord[] = [],
  readmeOptions: { previousReadme?: string; rootFolder?: string; activity?: ReturnType<typeof codingActivity> } = {},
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
  const platforms = (['leetcode', 'geeksforgeeks', 'codechef', 'hackerrank'] as const)
    .map(platform => {
      const items = list.filter(record => (record.submission.platform || 'leetcode') === platform);
      const lastActive = items.reduce((latest, item) => Math.max(latest, item.timestamp), 0);
      return { platform, items, lastActive };
    })
    .filter(({ items }) => items.length > 0)
    .sort((a, b) => b.lastActive - a.lastActive || b.items.length - a.items.length);
  const supportedPlatforms = ['leetcode', 'geeksforgeeks', 'codechef', 'hackerrank'] as const;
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

  const lastSyncTime = records.reduce((latest, record) => Math.max(latest, record.syncedAt ?? 0), 0);
  const lastSynced = lastSyncTime ? new Date(lastSyncTime).toISOString().slice(0, 10) : 'Unavailable';

  const langCounts = new Map<string, number>();
  for (const r of list) {
    const lang = languageLabel(r.submission.language, r.path);
    langCounts.set(lang, (langCounts.get(lang) || 0) + 1);
  }
  const topLang = [...langCounts.entries()].sort((a, b) => b[1] - a[1])[0]?.[0];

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
      const table = ['| Solution | Platform |', '| :--- | :---: |', ...rows].join('\n');
      return centeredCatalog(`${htmlText(group.label)} (${rows.length})`, table);
    });
    return centeredCatalog(label, sections.join('\n\n'));
  };
  const searchSection = list.length ? [
    '<h4 align="center">Smart Problem Search</h4>',
    '<p align="center">Open the full catalog and use your browser’s Find command to look up a problem by name.</p>',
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
  const platformRows = supportedPlatforms.map(platform => {
    const items = platforms.find(entry => entry.platform === platform)?.items ?? [];
    const directory = platformDirectory(platform);
    const folder = items.length > 0 && items.every(record => record.path?.startsWith(`${directory}/`))
      ? `[\`${platformLabel(platform)}/\`](${pathLink(directory)}/)`
      : items.length > 0 ? 'See problem links below' : '—';
    const icon = `<img src="${assetBase}/images/platforms/${platformIcons[platform]}" width="16" height="16" align="absmiddle" alt="" />`;
    const status = items.length > 0 ? '🟢 Active' : '⚪ No recorded solutions';
    return `| ${icon} **${platformLabel(platform)}** | ${folder} | ${items.length} | ${status} |`;
  }).join('\n');
  const progressBar = (count: number) => {
    const filled = total ? Math.round(count / total * 6) : 0;
    return `\`${'█'.repeat(filled)}${'░'.repeat(6 - filled)}\``;
  };
  const milestones = [1, 10, 25, 50, 100, 250, 500, 1000, 2000, 5000];
  const nextMilestone = milestones.find(m => total < m);
  const milestoneRows = milestones
    .filter(m => m <= total || m === nextMilestone || m <= 100)
    .slice(0, 8)
    .map(m => (total >= m ? `<td><strong>✅ ${m}</strong><br /><sub>Achieved</sub></td>` : `<td>${m}<br /><sub>Upcoming</sub></td>`))
    .join('');
  const milestoneBar = nextMilestone
    ? (() => {
        const filled = Math.min(12, Math.round((total / nextMilestone) * 12));
        return `\`${'█'.repeat(filled)}${'░'.repeat(12 - filled)}\` <strong>${((total / nextMilestone) * 100).toFixed(1)}%</strong>`;
      })()
    : '';
  const milestoneSection = `---

<h3 align="center">🏆 Coding Milestones</h3>

<table align="center"><tr>${milestoneRows}</tr></table>
${nextMilestone ? `<p align="center">Next milestone: <strong>${nextMilestone} problems</strong> — ${milestoneBar}<br /><sub>${nextMilestone - total} more problem(s) to reach your next milestone.</sub></p>` : '<p align="center">All milestones achieved! 🎉</p>'}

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
    .sort((a, b) => (b.syncedAt ?? b.timestamp ?? 0) - (a.syncedAt ?? a.timestamp ?? 0))
    .slice(0, 5);
  const recentSection = recentList.length ? `---

<h3 align="center">⚡ Recently Solved</h3>

<table align="center">
<tr><th align="left">Problem</th><th>Platform</th><th>Language</th><th>Solution</th></tr>
${recentList.map(record => {
  const { title, url, platform, id } = record.submission;
  const label = htmlText(id ? `${id}. ${cleanProblemTitle(title, id)}` : title);
  const lang = languageLabel(record.submission.language, record.path);
  const codeLink = record.path ? `<a href="${pathLink(record.path)}">View code</a>` : '—';
  return `<tr><td><a href="${url}">${label}</a></td><td align="center">${platformLabel(platform)}</td><td align="center">${lang}</td><td align="center">${codeLink}</td></tr>`;
}).join('\n')}
</table>

` : '';
  const profileUrl = login ? `https://github.com/${encodeURIComponent(login)}` : '';
  const profileLine = login
    ? `<p><a href="${profileUrl}"><img src="${profileUrl}.png?size=96" width="64" height="64" alt="${htmlText(login)}" /></a></p>\n\n## <a href="${profileUrl}">${htmlText(login)}</a>&apos;s Coding Portfolio\n\n*My problem-solving journey, automatically maintained by Aqua.*\n\n`
    : '';
  const unknownNote = unknown
    ? `\n<p align="center"><sub>${unknown} historical problem(s) do not have recorded difficulty information.</sub></p>\n`
    : '';
  const activity = readmeOptions.activity;
  const overviewSection = `---

<h3 align="center">📊 Coding Overview</h3>

<table align="center">
<tr><th>Problems Solved</th><th>Primary Language</th><th>Current Streak</th><th>Longest Streak</th></tr>
<tr><td align="center"><strong>${total}</strong></td><td align="center"><strong>${topLang || '—'}</strong></td><td align="center"><strong>${activity ? `${activity.current} days` : '—'}</strong></td><td align="center"><strong>${activity ? `${activity.longest} days` : '—'}</strong></td></tr>
</table>

`;
  const activitySection = activity ? `---

<h3 align="center">📅 Coding Activity Heatmap</h3>

<p align="center"><img src="${activityPath}" alt="Daily accepted problems over the previous 12 months" /></p>

<table align="center">
<tr><th>Active Coding Days (last 12 months)</th><th>Current Coding Streak</th><th>Longest Coding Streak</th></tr>
<tr><td align="center">${activity.active}</td><td align="center">${activity.current} days</td><td align="center">${activity.longest} days</td></tr>
</table>

<p align="center">Counts unique problems with recorded acceptance dates across supported platforms. Calendar time zone: ${activity.timeZone}. Streaks use all recorded dates.${activity.undated ? ` ${activity.undated} saved problem(s) have no recorded acceptance date.` : ''}</p>

` : '';

  return `<!-- aqua:managed-readme -->
${previous}<div align="center">

# 💻 ${repoTitle}

${profileLine}<a href="${aquaChromeWebStoreUrl}"><img src="${assetBase}/images/brand/aqua-logo.png" alt="Aqua" width="220" /></a>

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
  <img src="https://img.shields.io/badge/Hard-${hard}-ff375f?style=flat-square" alt="Hard" />${unknown ? `\n  <img src="https://img.shields.io/badge/Unknown-${unknown}-64748b?style=flat-square" alt="Unknown" />` : ''}${topLang ? `\n  <img src="https://img.shields.io/badge/${encodeURIComponent(topLang)}-${langCounts.get(topLang) || 0}-3776ab?style=flat-square&logo=${encodeURIComponent(topLang.toLowerCase().replace(/\d+$/, ''))}&logoColor=white" alt="${topLang}" />` : ''}
  <img src="https://img.shields.io/badge/Last%20Synced-${lastSynced.replace(/-/g, '--')}-65a30d?style=flat-square" alt="Last Synced" />
</p>

> 🚀 A centralized, multi-platform repository for Coding solutions across **LeetCode**, **HackerRank**, **GeeksforGeeks**, and **CodeChef**.

</div>

${overviewSection}---

<h3 align="center">🌐 Platforms &amp; Progress</h3>

| Platform | Directory | Solved | Status |
| :--- | :--- | ---: | :--- |
${platformRows}

---

<h3 align="center">🎯 Difficulty Distribution</h3>

| Difficulty | Solved | Ratio | Progress |
| :--- | ---: | ---: | :--- |
| 🟢 Easy | ${easy} | ${pct(easy)} | ${progressBar(easy)} |
| 🟡 Medium | ${medium} | ${pct(medium)} | ${progressBar(medium)} |
| 🔴 Hard | ${hard} | ${pct(hard)} | ${progressBar(hard)} |${unknown ? `\n| ⚪ Unknown | ${unknown} | ${pct(unknown)} | ${progressBar(unknown)} |` : ''}
| 🏆 Total | ${total} | ${pct(total)} | — |${unknownNote}

---

<h3 align="center">💻 Programming Languages</h3>

| Language | Problems | Ratio | Progress |
| :--- | ---: | ---: | :--- |
${languageRows}

${activitySection}${milestoneSection}${recentSection}---

<h3 align="center">📚 Solved Problems Catalog</h3>

${searchSection}${searchSection ? '---\n\n' : ''}${centeredCatalog(`Click to view all ${total} solved problems`, catalogTable(allColumns) || 'No problems synced yet.')}

${platformColumns.length ? `---

${centeredCatalog('🏷️ Click to browse problems by Platform', catalogTable(platformColumns))}

` : ''}---

<div align="center">

<sub>Automatically maintained by <a href="https://github.com/chimataraghuram/Aqua">Aqua</a> · <em>⚡ Solve More. Code More. Manage Less ⚡</em> · <a href="${aquaChromeWebStoreUrl}">Get Aqua Extension</a></sub>

<img src="https://readme-typing-svg.demolab.com?font=Fira+Code&amp;weight=700&amp;size=14&amp;pause=10000&amp;color=EF4444&amp;center=true&amp;vCenter=true&amp;width=240&amp;height=28&amp;lines=COOKED+BY+AQUA+%E2%9D%A4%EF%B8%8F" alt="COOKED BY AQUA ❤️" />

</div>
`;
};
