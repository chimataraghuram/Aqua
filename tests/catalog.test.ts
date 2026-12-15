import { afterEach, describe, expect, it, vi } from 'vitest';
import { findCatalogProblem, readSolutionCatalog, problemFromUrl } from '../src/backend/catalog';
import { GitHubClient } from '../src/backend/github/client';

const target = { login: 'owner', repository: 'owner/practice', branch: 'main' };
const client = new GitHubClient('test-token');
const file = (path: string, sha = path) => ({ path, sha, type: 'blob', mode: '100644' });

afterEach(() => vi.unstubAllGlobals());

describe('Aqua repository catalog', () => {
  it('uses existing code files to confirm links in a managed README and rejects orphan links', async () => {
    vi.stubGlobal('fetch', vi.fn()
      .mockResolvedValueOnce(Response.json({ sha: 'catalog-1', tree: [
        file('README.md', 'root'), file('custom/two-sum.py'), file('LeetCode/0001-two-sum/0001-two-sum.js'),
        file('my solutions/older.py'),
        { ...file('HackerRank/fixture/fixture.py'), mode: '120000' },
      ] }))
      .mockResolvedValueOnce(new Response([
        '| 1 | [Two Sum](https://www.geeksforgeeks.org/problems/two-sum/1) | GeeksforGeeks | Easy | [Python](custom/two-sum.py) |',
        '| 2 | [Deleted](https://leetcode.com/problems/deleted/) | LeetCode | Easy | [Python](missing.py) |',
        '- [Saved code](my%20solutions/older.py) — [Older problem](https://www.codechef.com/problems/OLDER)',
      ].join('\n'))));
    const catalog = await readSolutionCatalog(client, target);
    expect([...catalog.solves.keys()].sort()).toEqual(['codechef:older', 'geeksforgeeks:two-sum', 'leetcode:two-sum']);
    expect(catalog.solves.get('codechef:older')).toMatchObject({ path: 'my solutions/older.py', timestamp: 0 });
    expect(catalog.solves.get('geeksforgeeks:two-sum')).toMatchObject({ path: 'custom/two-sum.py', timestamp: 0 });
  });

  it('uses a sibling problem README to identify a solution saved without a platform folder', async () => {
    vi.stubGlobal('fetch', vi.fn()
      .mockResolvedValueOnce(Response.json({ sha: 'catalog-2', tree: [
        file('python/fixture/fixture-v2.py'), file('python/fixture/README.md', 'problem'),
      ] }))
      .mockResolvedValueOnce(new Response('# [Fixture](https://www.codechef.com/problems/FIXTURE)')));
    const catalog = await readSolutionCatalog(client, target);
    expect(await findCatalogProblem(client, target, catalog, problemFromUrl('https://www.codechef.com/submit/fixture')!))
      .toMatchObject({ path: 'python/fixture/fixture-v2.py', platform: 'codechef', timestamp: 0 });
    expect(catalog.solves.has('leetcode:fixture')).toBe(false);
  });

  it('walks GitHub subtrees when the recursive response is truncated', async () => {
    vi.stubGlobal('fetch', vi.fn()
      .mockResolvedValueOnce(Response.json({ sha: 'root-tree', tree: [], truncated: true }))
      .mockResolvedValueOnce(Response.json({ sha: 'root-tree', tree: [{ path: 'HackerRank', sha: 'platform-tree', type: 'tree' }] }))
      .mockResolvedValueOnce(Response.json({ sha: 'platform-tree', tree: [{ path: 'fixture', sha: 'problem-tree', type: 'tree' }] }))
      .mockResolvedValueOnce(Response.json({ sha: 'problem-tree', tree: [file('fixture.py')] })));
    const catalog = await readSolutionCatalog(client, target);
    expect(catalog.solves.get('hackerrank:fixture')).toMatchObject({ path: 'HackerRank/fixture/fixture.py' });
  });
});
