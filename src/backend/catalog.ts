import type { Platform, SyncDestination } from '../shared/types';
import { languageExtensions, languageLabel, safePath, slugify } from '../shared/utils';
import { GitHubClient, GitHubError, type GitTreeEntry } from './github/client';
import { mergeProgress, progressKey, recoverDifficulty, type ProgressEntry } from './progress';

type Problem = { platform: Platform; slug: string; url: string };

const platforms: Platform[] = ['leetcode', 'geeksforgeeks', 'codechef', 'hackerrank', 'codeforces'];
const extensions = new Set([...Object.values(languageExtensions), '.txt']);

export function problemFromUrl(input: string): Problem | undefined {
  try {
    const url = new URL(input);
    if (url.protocol !== 'https:') return;
    const domains = {
      'leetcode.com': 'leetcode',
      'www.leetcode.com': 'leetcode',
      'www.geeksforgeeks.org': 'geeksforgeeks',
      'practice.geeksforgeeks.org': 'geeksforgeeks',
      'www.codechef.com': 'codechef',
      'www.hackerrank.com': 'hackerrank',
      'codeforces.com': 'codeforces',
      'www.naukri.com': 'code360',
      'naukri.com': 'code360',
      'www.code360.com': 'code360',
      'code360.com': 'code360',
      'takeuforward.org': 'takeuforward',
      'www.takeuforward.org': 'takeuforward',
      'neetcode.io': 'neetcode',
      'www.neetcode.io': 'neetcode',
    } as const;
    const platform = domains[url.hostname as keyof typeof domains];
    if (!platform) return;
    const routes = {
      leetcode: /^\/problems\/([^/]+)/,
      geeksforgeeks: /^\/problems\/([^/]+)/,
      codechef: /\/(?:problems|submit)\/([^/]+)/,
      hackerrank: /^\/challenges\/([^/]+)/,
      codeforces: /^\/problemset\/problem\/(\d+\/[^/]+)/,
      code360: /^\/(?:code360\/)?(?:[^/]+\/)*([^/]+)\/?$/,
      takeuforward: /^\/(?:[^/]+\/)*([^/]+)\/?$/,
      neetcode: /^\/problems\/([^/]+)/,
    };
    const name = url.pathname.match(routes[platform])?.[1];
    const slug = platform === 'codeforces' && name
      ? slugify(decodeURIComponent(name).replace('/', ''))
      : name && slugify(decodeURIComponent(name));
    if (slug) return { platform, slug, url: `${url.origin}${url.pathname}` };
  } catch {
    return;
  }
}

export const problemId = (problem: Pick<Problem, 'platform' | 'slug'>) => `${problem.platform}:${slugify(problem.slug)}`;

export function problemReadmeHeading(markdown: string) {
  const heading = markdown.match(/^\s*#{1,2}\s+\[([^\]]+)\]\(([^)]+)\)/);
  const html = !heading && markdown.match(/^\s*<h[12]>\s*<a\s+href=["']([^"']+)["'][^>]*>([^<]+)<\/a>/i);
  const url = heading?.[2] || (html && html[1]);
  const problem = url && problemFromUrl(url);
  if (problem) return { problem, title: heading?.[1] || (html && html[2]) || problem.slug };
}

interface Catalog {
  sha: string;
  etag?: string;
  files: Map<string, GitTreeEntry>;
  occupied: Set<string>;
  solves: Map<string, ProgressEntry>;
  unlabelled: Map<string, string[]>;
}

let lastCatalog: { key: string; catalog: Catalog } | undefined;

async function allFiles(client: GitHubClient, repo: string, root: string) {
  const files: GitTreeEntry[] = [];
  const folders = [{ sha: root, prefix: '' }];
  while (folders.length) {
    await Promise.all(folders.splice(0, 8).map(async ({ sha, prefix }) => {
      const part = await client.repositoryTree(repo, sha, false);
      if (!part || part.truncated) throw new Error('GitHub could not verify the complete repository tree.');
      for (const entry of part.tree) {
        if (entry.type === 'tree') folders.push({ sha: entry.sha, prefix: `${prefix}${entry.path}/` });
        else files.push({ ...entry, path: prefix + entry.path });
      }
    }));
  }
  return files;
}

function legacyEntry(problem: Problem, path: string, title: string): ProgressEntry {
  return { ...problem, id: `repository:${problemId(problem)}`, title, path, language: languageLabel(undefined, path), timestamp: 0 };
}

function knownProblem(platform: Platform, slug: string): Problem {
  const urls = {
    leetcode: `https://leetcode.com/problems/${slug}/`,
    geeksforgeeks: `https://www.geeksforgeeks.org/problems/${slug}/1`,
    codechef: `https://www.codechef.com/problems/${slug.toUpperCase()}`,
    hackerrank: `https://www.hackerrank.com/challenges/${slug}/problem`,
    codeforces: (() => {
      const match = slug.match(/^(\d+)([a-z][a-z0-9]*)$/i);
      return match ? `https://codeforces.com/problemset/problem/${match[1]}/${match[2]}` : `https://codeforces.com/problemset/problem/${slug}`;
    })(),
    code360: `https://www.naukri.com/code360/problems/${slug}`,
    takeuforward: `https://takeuforward.org/data-structure/${slug}/`,
    neetcode: `https://neetcode.io/problems/${slug}`,
  };
  return { platform, slug, url: urls[platform] };
}

function isSolutionPath(path: string) {
  return !path.startsWith('.') && extensions.has(path.slice(path.lastIndexOf('.')).toLowerCase());
}

function resolveRepoRelativePath(sourceFilePath: string, rawHref: string): string | null {
  const baseParts = sourceFilePath.includes('/')
    ? sourceFilePath.slice(0, sourceFilePath.lastIndexOf('/')).split('/').filter(Boolean)
    : [];
  const relParts = rawHref.split('/');
  const resolved = [...baseParts];
  for (const part of relParts) {
    if (!part || part === '.') continue;
    if (part === '..') {
      if (resolved.length === 0) return null; // Reject path escaping repo root.
      resolved.pop();
    } else {
      resolved.push(part);
    }
  }
  const result = resolved.join('/');
  if (!result || result.startsWith('.aqua/')) return null;
  return result;
}

function catalogLinks(markdown: string, target: SyncDestination, files: Map<string, GitTreeEntry>, solves: Map<string, ProgressEntry>, sourceFilePath = 'README.md') {
  for (const line of markdown.split('\n')) {
    if (!/^\s*(\||[-*]\s|\d+\.\s)/.test(line)) continue;
    const links = [...line.matchAll(/\[([^\]]+)\]\(<?([^)>]+)>?\)/g)];
    const challenges = links.flatMap(link => {
      const problem = problemFromUrl(link[2]);
      return problem ? [{ problem, title: link[1] }] : [];
    });
    if (challenges.length !== 1) continue;
    const { problem, title } = challenges[0];
    for (const link of links) {
      try {
        let relative = decodeURIComponent(link[2].split('#', 1)[0]);
        if (relative.startsWith('https://github.com/')) {
          const prefix = `https://github.com/${target.repository}/blob/${target.branch}/`;
          if (!relative.startsWith(prefix)) continue;
          relative = relative.slice(prefix.length);
        } else {
          const resolved = resolveRepoRelativePath(sourceFilePath, relative);
          if (!resolved) continue;
          relative = resolved;
        }
        if (/^[a-z][a-z\d+.-]*:/i.test(relative) || relative.startsWith('/')) continue;
        const path = safePath(relative);
        if (!files.has(path) || !isSolutionPath(path)) continue;
        const key = problemId(problem);
        if (!solves.has(key)) solves.set(key, legacyEntry(problem, path, title));
        break;
      } catch {
        continue;
      }
    }
  }
}

export async function readSolutionCatalog(client: GitHubClient, target: SyncDestination): Promise<Catalog> {
  const key = progressKey(target);
  const cached = lastCatalog?.key === key ? lastCatalog.catalog : undefined;
  const snapshot = await client.repositoryTree(target.repository, target.branch, true, cached?.etag).catch(error => {
    if (error instanceof GitHubError && error.status === 409) {
      return { sha: '', tree: [], truncated: false };
    }
    throw error;
  });
  if (!snapshot || snapshot.sha === cached?.sha) {
    if (cached) return cached;
    throw new Error('GitHub did not return a repository tree.');
  }

  const entries = snapshot.truncated ? await allFiles(client, target.repository, snapshot.sha) : snapshot.tree;
  const occupied = new Set(entries.filter(entry => entry.type !== 'tree').map(entry => entry.path));
  const files = new Map(entries.filter(entry => entry.type === 'blob' && entry.mode !== '120000').map(entry => [entry.path, entry]));
  const solves = new Map<string, ProgressEntry>();
  const readme = files.get('README.md');
  if (readme) catalogLinks(await client.readBlob(target.repository, readme.sha), target, files, solves);
  for (const [path, entry] of files) {
    if (path.startsWith('.aqua/catalog/all/') && path.endsWith('.md')) {
      catalogLinks(await client.readBlob(target.repository, entry.sha), target, files, solves, path);
    }
  }
  const documented = new Set([...solves.values()].map(entry => entry.path));
  const unlabelled = new Map<string, string[]>();
  for (const path of files.keys()) {
    if (!isSolutionPath(path) || documented.has(path)) continue;
    const parts = path.split('/');
    const file = parts.pop()!;
    const folder = parts.pop();
    const basename = file.slice(0, file.lastIndexOf('.')).toLowerCase();
    if (!folder) continue;
    const slug = slugify(folder.replace(/^\d{4,}-/, ''));
    if (!slug) continue;
    const platform = parts.reverse().map(part => part.toLowerCase())
      .find((part): part is Platform => platforms.includes(part as Platform));
    if (basename !== folder.toLowerCase() && basename.replace(/-v\d+$/, '') !== folder.toLowerCase()) {
      const sibling = files.get(path.slice(0, path.lastIndexOf('/')) + '/README.md');
      if (!platform || !sibling) continue;
      const markdown = await client.readBlob(target.repository, sibling.sha);
      const identity = problemReadmeHeading(markdown)?.problem;
      if (!identity || identity.platform !== platform || identity.slug !== slug || !markdown.includes('./' + file)) continue;
    }
    if (platform) {
      const problem = knownProblem(platform, slug);
      const key = problemId(problem);
      if (!solves.has(key)) solves.set(key, legacyEntry(problem, path, slug.replaceAll('-', ' ')));
    } else if (files.has(`${path.slice(0, path.lastIndexOf('/'))}/README.md`)) {
      const candidates = unlabelled.get(slug) ?? [];
      candidates.push(path);
      unlabelled.set(slug, candidates);
    }
  }

  const catalog = { sha: snapshot.sha, etag: 'etag' in snapshot ? snapshot.etag : undefined, files, occupied, solves, unlabelled };
  lastCatalog = { key, catalog };
  return catalog;
}

export function progressWithCatalog(entries: ProgressEntry[], discovered: ProgressEntry[]): ProgressEntry[] {
  const recovered = entries.map(recoverDifficulty);
  const dated = new Set(recovered.map(problemId));
  return mergeProgress(recovered, discovered.filter(entry => !dated.has(problemId(entry))).map(recoverDifficulty));
}

export async function findCatalogProblem(client: GitHubClient, target: SyncDestination, catalog: Catalog, problem: Problem) {
  const key = problemId(problem);
  const known = catalog.solves.get(key);
  if (known) return known;
  for (const path of catalog.unlabelled.get(problem.slug) ?? []) {
    const readme = catalog.files.get(`${path.slice(0, path.lastIndexOf('/'))}/README.md`)!;
    const markdown = await client.readBlob(target.repository, readme.sha);
    const heading = problemReadmeHeading(markdown);
    if (heading && problemId(heading.problem) === key) {
      const entry = legacyEntry(heading.problem, path, heading.title);
      catalog.solves.set(key, entry);
      return entry;
    }
  }
}
