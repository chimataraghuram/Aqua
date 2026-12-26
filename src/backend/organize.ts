import type { Settings, SyncDestination, Submission } from '../shared/types';
import { languageLabel, platformLabel, safePath, solutionPath } from '../shared/utils';
import { readSolutionCatalog, problemReadmeHeading, problemId } from './catalog';
import { fetchProgress } from './progress';
import { GitHubClient } from './github/client';

// Only relocate solutions whose platform is independently identified by the catalog.
export async function organizationPlan(client: GitHubClient, destination: SyncDestination, settings: Settings) {
  const head = await client.branchHead(destination.repository, destination.branch);
  const [catalog, progress] = await Promise.all([
    readSolutionCatalog(client, destination), fetchProgress(client, destination),
  ]);
  const tracked = new Set(progress.entries.map(entry => entry.path));
  const used = new Set<string>();
  const moves: { from: string; to: string; sha: string; mode: string }[] = [];
  const labels = ['leetcode', 'geeksforgeeks', 'codechef', 'hackerrank', 'codeforces'];
  const identified = new Map(catalog.solves);
  for (const paths of catalog.unlabelled.values()) {
    for (const path of paths) {
      const sibling = catalog.files.get(path.slice(0, path.lastIndexOf('/')) + '/README.md');
      if (!sibling) continue;
      const markdown = await client.readBlob(destination.repository, sibling.sha);
      const heading = problemReadmeHeading(markdown);
      const problem = heading?.problem;
      const folderSlug = path.split('/').at(-2)?.replace(/^\d{4,}-/, '').toLowerCase();
      if (problem && heading && folderSlug === problem.slug && !identified.has(problemId(problem))) {
        identified.set(problemId(problem), {
          ...problem, id: 'repository:' + problemId(problem), title: heading.title,
          path, language: languageLabel(undefined, path), timestamp: 0,
        });
      }
    }
  }
  for (const entry of identified.values()) {
    const from = entry.path;
    if (from.split('/').some(part => labels.includes(part.toLowerCase())) || tracked.has(from)) continue;
    const file = catalog.files.get(from);
    if (!file || file.mode !== '100644') continue;
    const number = from.split('/').at(-2)?.match(/^(\d{4,})-/)?.[1];
    const submission: Submission = { ...entry, id: entry.problemNumber || number, code: '', timestamp: entry.timestamp };
    const target = solutionPath(submission, settings);
    const folder = target.slice(0, target.lastIndexOf('/'));
    const originalFolder = from.includes('/') ? from.slice(0, from.lastIndexOf('/')) : '';
    const name = from.slice(from.lastIndexOf('/') + 1);
    const sibling = originalFolder ? catalog.files.get(`${originalFolder}/README.md`) : undefined;
    const to = sibling ? `${folder}/${name}` : target;
    const conflicts = (path: string) => used.has(path) || [...catalog.occupied].some(existing =>
      existing === path || existing.startsWith(path + '/') || path.startsWith(existing + '/'));
    if (conflicts(to) || used.has(from)) continue;
    if (sibling) {
      const siblings = [...catalog.occupied].filter(path => path.startsWith(originalFolder + '/'));
      if (sibling.mode !== '100644' || siblings.length !== 2 || conflicts(folder + '/README.md')) continue;
      const markdown = await client.readBlob(destination.repository, sibling.sha);
      const problem = problemReadmeHeading(markdown)?.problem;
      if (!problem || problemId(problem) !== problemId(entry)) continue;
      const links = markdown.matchAll(/\]\(\s*<?([^\s)>]+)|(?:href|src)=["']([^"']+)/gi);
      if ([...links].some(link => {
        const target = link[1] || link[2];
        return !/^(?:https?:\/\/|#)/i.test(target) && target.replace(/^\.\//, '').split('#')[0] !== name;
      })) continue;
      moves.push({ from: `${originalFolder}/README.md`, to: `${folder}/README.md`, sha: sibling.sha, mode: sibling.mode });
      used.add(`${folder}/README.md`);
    } else if (originalFolder && [...catalog.occupied].some(path => path !== from && path.startsWith(originalFolder + '/'))) {
      continue;
    }
    moves.push({ from, to, sha: file.sha, mode: file.mode });
    used.add(to);
    used.add(from);
  }
  const placeholders = Object.keys(settings.enabledPlatforms).flatMap(platform => {
    const folder = safePath(settings.rootFolder + '/' + platformLabel(platform as keyof Settings['enabledPlatforms']));
    const path = folder + '/.gitkeep';
    const marker = catalog.files.get(path);
    // The blob hash identifies the empty placeholder created by older Aqua builds.
    if (marker?.sha !== 'e69de29bb2d1d6434b8b29ae775ad8c2e48c5391' || marker.mode !== '100644') return [];
    return [...catalog.occupied].some(other => other !== path && other.startsWith(folder + '/')) ? [] : [path];
  });
  if (await client.branchHead(destination.repository, destination.branch) !== head) throw new Error('The branch changed. Scan again.');
  return { head, moves, placeholders };
}
