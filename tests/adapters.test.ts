import { describe, expect, it, vi } from 'vitest';
import { CodeChefAdapter } from '../src/content/codechef/adapter';
import { GeeksforGeeksAdapter } from '../src/content/geeksforgeeks/adapter';
import { HackerRankAdapter } from '../src/content/hackerrank/adapter';
import { LeetCodeAdapter } from '../src/content/leetcode/adapter';
import { defaults, type Platform, type Submission } from '../src/shared/types';
import { commitMessage, readme, repoReadme, solutionPath } from '../src/shared/utils';

const sample = (platform: Platform, overrides: Partial<Submission> = {}): Submission => ({
  platform,
  title: 'Two Sum',
  slug: 'two-sum',
  url: `https://example.com/${platform}/two-sum`,
  difficulty: 'Easy',
  language: 'C++',
  code: 'int main() { return 0; }',
  timestamp: 1700000000000,
  ...overrides,
});

describe('multi-platform sync helpers', () => {
  it('builds platform-specific folder paths', () => {
    expect(solutionPath(sample('leetcode', { id: '1' }), defaults)).toBe(
      'LeetCode/0001-two-sum/0001-two-sum.cpp'
    );
    expect(solutionPath(sample('geeksforgeeks'), defaults)).toBe(
      'GeeksforGeeks/two-sum/two-sum.cpp'
    );
    expect(solutionPath(sample('codechef', { language: 'Python3' }), defaults)).toBe(
      'CodeChef/two-sum/two-sum.py'
    );
    expect(solutionPath(sample('hackerrank', { language: 'Java' }), defaults)).toBe(
      'HackerRank/two-sum/two-sum.java'
    );
  });

  it('includes the platform name in README and commit messages', () => {
    const sub = sample('geeksforgeeks', { title: 'Indexes of Subarray Sum' });
    const path = solutionPath(sub, defaults);
    expect(readme(sub, path)).toContain('GeeksforGeeks');
    expect(commitMessage(defaults.commitTemplate, sub)).toBe(
      'feat(geeksforgeeks): add Indexes of Subarray Sum solution'
    );
  });

  it('formats LeetCode README header and solution link', () => {
    const sub = sample('leetcode', { id: '1', description: 'Full question text' });
    const md = readme(sub, solutionPath(sub, defaults));
    expect(md).toContain('# [Two Sum]');
    expect(md).toContain('### Easy · C++ · LeetCode');
    expect(md).toContain('0001-two-sum.cpp');
    expect(md).toContain('Problem ID: 1');
    expect(md).not.toContain('Full question text');
  });

  it('renders populated platforms horizontally in activity order', () => {
    const md = repoReadme('owner', 'owner/solutions', [
      { id: 'a', timestamp: 1, status: 'success', submission: sample('leetcode'), path: 'LeetCode/example.cpp' },
      { id: 'b', timestamp: 2, status: 'success', submission: sample('codechef'), path: 'CodeChef/example.cpp' },
    ]);
    const browse = md.split('Click to browse problems by Platform')[1];
    expect(browse).toMatch(/<tr>[\s\S]*#### CodeChef[\s\S]*#### LeetCode[\s\S]*<\/tr>/);
    expect(browse).not.toContain('#### HackerRank');
    expect(browse).not.toContain('#### GeeksforGeeks');
    expect(md).toContain('Managed & Auto-Synced by');
    expect(md).toContain('Solve More. Code More. Manage Less');
  });

  it('lays out large catalogs in one horizontal strip per section and keeps the original README link hidden', () => {
    const records = Array.from({ length: 35 }, (_, index) => {
      const slug = `fixture-${index + 1}`;
      return {
        id: slug, timestamp: index, status: 'success' as const,
        submission: sample('leetcode', { title: slug, slug, url: `https://leetcode.com/problems/${slug}/` }),
        path: `LeetCode/${slug}/solution.cpp`,
      };
    });
    const markdown = repoReadme('owner', 'owner/solutions', records, { previousReadme: 'a'.repeat(40) });
    const [overviewAndCatalog, browse] = markdown.split('Click to browse problems by Platform');
    expect(overviewAndCatalog).toMatch(/\| 10 \| \[fixture-10\][\s\S]*<\/td>\s*<td valign="top">[\s\S]*\| 11 \| \[fixture-11\]/);
    expect(browse.match(/#### LeetCode \(cont\.\)/g)).toHaveLength(3);
    expect(browse).toContain('[fixture-35](https://leetcode.com/problems/fixture-35/)');
    expect(overviewAndCatalog).toMatch(/\| Platform \| Directory \| Solved \| Status \|[\s\S]*HackerRank[\s\S]*0 \| 🟡 Ready \|/);
    expect(overviewAndCatalog).toContain('| Difficulty | Solved | Ratio | Progress |');
    expect(markdown).not.toContain('README before Aqua');
    expect(markdown).toContain(`<!-- aqua:previous-readme ${'a'.repeat(40)} -->`);
    expect(markdown.match(/href="https:\/\/chromewebstore\.google\.com\//g)).toHaveLength(4);
    expect(markdown.match(/images\/ui\/chrome-web-store\.png/g)).toHaveLength(2);
    expect(markdown.match(/Get Aqua extension from <a [^\n]*Chrome&nbsp;Web&nbsp;Store&nbsp;<img/g)).toHaveLength(2);
    expect(markdown.match(/href="https:\/\/chromewebstore\.google\.com\/"><img [^\n]*alt="Aqua"/g)).toHaveLength(2);
    expect(markdown).toContain('color=EF4444');
    expect(markdown).toContain('alt="COOKED BY AQUA ❤️"');
    expect(markdown.match(/<table align="center">/g)?.length).toBeGreaterThan(3);
  });

  it('detects supported problem pages via isPage()', () => {
    vi.stubGlobal('location', { hostname: 'leetcode.com', pathname: '/problems/two-sum/' });
    expect(new LeetCodeAdapter().isPage()).toBe(true);

    vi.stubGlobal('location', { hostname: 'www.geeksforgeeks.org', pathname: '/problems/palindrome-string/1' });
    expect(new GeeksforGeeksAdapter().isPage()).toBe(true);

    vi.stubGlobal('location', { hostname: 'www.codechef.com', pathname: '/problems/FLOW001' });
    expect(new CodeChefAdapter().isPage()).toBe(true);

    vi.stubGlobal('location', { hostname: 'www.hackerrank.com', pathname: '/challenges/solve-me-first/problem' });
    expect(new HackerRankAdapter().isPage()).toBe(true);

    vi.unstubAllGlobals();
  });
});
