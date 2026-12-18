import { describe, expect, it, vi } from 'vitest';
import { organizationPlan } from '../src/backend/organize';
import { GitHubClient } from '../src/backend/github/client';
import { defaults } from '../src/shared/types';

describe('repository organization', () => {
  it('previews identified legacy solutions without moving unrelated files', async () => {
    const contents: Record<string, string> = {
      root: '# Practice',
      problem: '<h2><a href="https://leetcode.com/problems/two-sum/">Two Sum</a></h2>',
    };
    const files = [
      { path: 'README.md', sha: 'root' },
      { path: 'Python3/two-sum/README.md', sha: 'problem' },
      { path: 'Python3/two-sum/two-sum.py', sha: 'code' },
      { path: 'notes.txt', sha: 'notes' },
      { path: 'CodeChef/.gitkeep', sha: 'e69de29bb2d1d6434b8b29ae775ad8c2e48c5391' },
      { path: 'HackerRank/.gitkeep', sha: 'e69de29bb2d1d6434b8b29ae775ad8c2e48c5391' },
      { path: 'HackerRank/notes.txt', sha: 'notes' },
    ].map(file => ({ ...file, type: 'blob', mode: '100644' }));
    const client = {
      branchHead: vi.fn(async () => 'a'.repeat(40)),
      repositoryTree: vi.fn(async () => ({ sha: 'tree', tree: files, truncated: false })),
      readBlob: vi.fn(async (_repo: string, sha: string) => contents[sha]),
      conditionalFile: vi.fn(async () => ({ status: 'missing' })),
    } as unknown as GitHubClient;
    const plan = await organizationPlan(client, { login: 'owner', repository: 'owner/practice', branch: 'main' }, defaults);
    expect(plan.moves.map(move => [move.from, move.to])).toEqual([
      ['Python3/two-sum/README.md', 'LeetCode/two-sum/README.md'],
      ['Python3/two-sum/two-sum.py', 'LeetCode/two-sum/two-sum.py'],
    ]);
    expect(plan.placeholders).toEqual(['CodeChef/.gitkeep']);
  });
});
