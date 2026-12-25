import { describe, expect, it, vi } from 'vitest';
import { CodeChefAdapter } from '../src/content/codechef/adapter';
import { GeeksforGeeksAdapter } from '../src/content/geeksforgeeks/adapter';
import { HackerRankAdapter } from '../src/content/hackerrank/adapter';
import { LeetCodeAdapter } from '../src/content/leetcode/adapter';
import { defaults, type Platform, type Submission } from '../src/shared/types';
import { commitMessage, portfolioAssets, portfolioMetadata, portfolioMetadataPath, readme, repoReadme, solutionPath } from '../src/shared/utils';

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
  it.each([
    [new LeetCodeAdapter(), '[data-e2e-locator="submission-result"]', 'Accepted'],
    [new GeeksforGeeksAdapter(), '[class*="problems_problem_solved_successfully__"] h3', 'Problem Solved Successfully'],
    [new CodeChefAdapter(), '[class*="_run__container_"]:has(a[href*="/viewsolution/"]) [class*="_status__container_"] > span', 'Correct Answer'],
    [new HackerRankAdapter(), '.submission-wrapper .congrats-heading', 'Congratulations'],
  ] as const)('captures a fresh accepted result on $platform', (adapter, verdictSelector, verdict) => {
    let status = '';
    let onMutation = () => {};
    let onClick = (_event: { target: object }) => {};
    let onSubmittedCode = (_event: { detail: string }) => {};
    class SubmitButton {
      textContent = 'Submit';
      closest() { return this; }
      getAttribute() { return null; }
    }
    const send = vi.fn();
    const submission = sample(adapter.platform);
    const usesSubmittedCode = adapter.platform === 'leetcode' || adapter.platform === 'hackerrank';
    const capture = vi.spyOn(adapter, 'submission').mockReturnValue({
      ...submission,
      code: usesSubmittedCode ? '' : submission.code,
    });
    const isPage = vi.spyOn(adapter, 'isPage').mockReturnValue(true);
    vi.stubGlobal('location', { pathname: '/problems/two-sum/' });
    vi.stubGlobal('Element', SubmitButton);
    vi.stubGlobal('HTMLSelectElement', class {});
    vi.stubGlobal('MutationObserver', class {
      constructor(callback: () => void) { onMutation = callback; }
      observe() {}
      disconnect() {}
    });
    vi.stubGlobal('document', {
      body: { innerText: '' },
      querySelector: (selector: string) => selector === verdictSelector ? { textContent: status } : null,
      addEventListener: (name: string, listener: typeof onClick | typeof onSubmittedCode) => {
        if (name === 'click') onClick = listener as typeof onClick;
        if (name === 'aqua:submitted-code') onSubmittedCode = listener as typeof onSubmittedCode;
      },
      dispatchEvent: () => {},
      removeEventListener: () => {},
    });

    try {
      const stop = adapter.observe(send, vi.fn());
      status = verdict;
      onMutation();
      expect(send).not.toHaveBeenCalled();

      onClick({ target: new SubmitButton() });
      if (usesSubmittedCode) onSubmittedCode({ detail: submission.code });
      onMutation();
      expect(send).not.toHaveBeenCalled();

      status = '';
      onMutation();
      status = verdict;
      onMutation();
      onMutation();
      expect(send).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ code: submission.code }));
      stop();
    } finally {
      capture.mockRestore();
      isPage.mockRestore();
      vi.unstubAllGlobals();
    }
  });

  it('builds platform-specific folder paths', () => {
    const legacySettings = { ...defaults, platformFolders: false };
    expect(solutionPath(sample('leetcode', { id: '1' }), legacySettings)).toBe(
      'LeetCode/0001-two-sum/0001-two-sum.cpp'
    );
    expect(solutionPath(sample('geeksforgeeks'), legacySettings)).toBe(
      'GeeksforGeeks/two-sum/two-sum.cpp'
    );
    expect(solutionPath(sample('codechef', { language: 'Python3' }), legacySettings)).toBe(
      'CodeChef/two-sum/two-sum.py'
    );
    expect(solutionPath(sample('hackerrank', { language: 'Java' }), legacySettings)).toBe(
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
    const browse = md.split('Browse by Platform')[1];
    expect(browse).toMatch(/<tr>[\s\S]*#### 🟠 \[LeetCode\]\(LeetCode\/[\s\S]*#### 🟤 \[CodeChef\]\(CodeChef\/[\s\S]*<\/tr>/);
    expect(browse).toContain('#### 🟩 [HackerRank](HackerRank/)');
    expect(browse).toContain('#### 🟢 [GeeksforGeeks](GeeksforGeeks/)');
    expect(md).toContain('Maintained by');
    expect(md).toContain('Solve More. Code More. Manage Less');
  });

  it('adds searchable metadata groups to the managed README', () => {
    const submission = sample('leetcode', { title: 'Two Sum', difficulty: 'Easy', tags: ['Array', 'array'], language: 'Python3' });
    const markdown = repoReadme('owner', 'owner/solutions', [
      { id: 'fixture', timestamp: 1, status: 'success', submission, path: 'LeetCode/0001-two-sum/0001-two-sum.py' },
      { id: 'retry', timestamp: 2, status: 'success', submission, path: 'LeetCode/0001-two-sum/0001-two-sum.py' },
    ]);
    expect(markdown).toContain('<h4 align="center">Smart Problem Search</h4>');
    expect(markdown).toContain('<summary align="center">🟢 Easy (1)</summary>');
    expect(markdown).toContain('<summary align="center">Array (1)</summary>');
    expect(markdown).toContain('<summary align="center">🐍 Python (1)</summary>');
    expect(markdown).toContain('| [Two Sum](LeetCode/0001-two-sum/0001-two-sum.py) | LeetCode |');
    expect(markdown).toContain('Browse by Platform');
    expect(markdown.match(/Smart Problem Search/g)).toHaveLength(1);
    expect(markdown.match(/>🟢 Easy \(1\)<\/summary>/g)).toHaveLength(1);
    expect(markdown).toContain('\n---\n\n<h3>📚 Solved Problems Catalog');
    expect(repoReadme('owner', 'owner/solutions')).not.toContain('Smart Problem Search');
  });

  it('keeps recently solved IDs readable and renders milestone percentages without Markdown artifacts', () => {
    const markdown = repoReadme('owner', 'owner/solutions', [
      { id: 'recent', timestamp: 2, status: 'success', submission: sample('leetcode', {
        id: '2060', title: '2060. 2060. Check if an Original String Exists Given Two Encoded Strings',
      }), path: 'LeetCode/2060-solution/solution.py' },
    ]);
    const recent = markdown.split('⚡ Recently Solved')[1].split('📚 Solved Problems Catalog')[0];
    expect(recent).toContain('2060. Check if an Original String Exists Given Two Encoded Strings');
    expect(recent).not.toContain('2060. 2060.');
    expect(markdown).not.toContain('</code> **');
  });

  it('emits deterministic versioned portfolio metadata and keeps the 10,000 milestone available', () => {
    const record = { id: 'fixture', timestamp: 1, status: 'success' as const,
      submission: sample('leetcode', { difficulty: 'Easy', language: 'Python' }), path: 'LeetCode/fixture.py' };
    const first = portfolioMetadata('owner', 'owner/solutions', [record]);
    expect(first).toBe(portfolioMetadata('owner', 'owner/solutions', [record]));
    expect(first).toContain('"schemaVersion": 1');
    expect(first).toContain('"generatorVersion": "1.5.0"');
    expect(portfolioMetadataPath).toBe('.aqua/portfolio-metadata.json');
    expect(portfolioAssets('owner', 'owner/solutions', [record])['.aqua/coding-milestones.svg']).toContain('10K');
    expect(repoReadme('owner', 'owner/solutions', [record])).toContain('.aqua/coding-milestones.svg');
  });

  it('sanitizes problem IDs and gives distinct file types their own paths', () => {
    const problem = sample('codechef', { id: 'ROUND:42/1', slug: 'sample-problem' });
    expect(solutionPath({ ...problem, language: ' Python3 ' }, defaults))
      .toBe('CodeChef/round-42-1-sample-problem/round-42-1-sample-problem.py');
    expect(solutionPath({ ...problem, language: 'Java' }, defaults)).toMatch(/\.java$/);
    expect(solutionPath({ ...problem, language: 'Other / Language' }, defaults)).toMatch(/-other-language\.txt$/);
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
    const [beforeAll, allCatalog] = markdown.split('View All 35 Solved Problems');
    const [overviewAndCatalog, browse] = beforeAll.split('Browse by Platform');
    expect(allCatalog).toMatch(/\| 10 \| \[fixture-10\][\s\S]*<\/td>\s*<td valign="top">[\s\S]*\| 11 \| \[fixture-11\]/);
    expect(browse.match(/#### 🟠 \[LeetCode\]\([^\n]+\) \(cont\.\)/g)).toHaveLength(3);
    expect(browse).toContain('[fixture-35](https://leetcode.com/problems/fixture-35/)');
    expect(overviewAndCatalog).toContain('<th align="left">Platform</th><th align="right">Solved</th><th align="left">Share of solved</th>');
    expect(overviewAndCatalog).toContain('<a href="LeetCode/">LeetCode/ ↗</a>');
    expect(overviewAndCatalog).toContain('<strong>HackerRank</strong>');
    expect(overviewAndCatalog).toContain('⚪ No solutions yet');
    expect(overviewAndCatalog).toContain('<th align="left">Difficulty</th><th align="right">Solved</th>');
    expect(markdown).not.toContain('README before Aqua');
    expect(markdown).toContain(`<!-- aqua:previous-readme ${'a'.repeat(40)} -->`);
    const storeHref = 'href="https://chromewebstore.google.com/detail/ihemjdjhpfjjmemggbpdpiajijhaonbi"';
    expect(markdown.split(storeHref)).toHaveLength(3);
    expect(markdown).toContain('Chrome Web Store ↗');
    expect(markdown).toContain('Get Aqua Extension · Chrome Web Store ↗');
    expect(markdown).toContain('<strong>COOKED BY AQUA ❤️</strong>');
    expect(markdown).toContain('Automated coding portfolio for students & developers.');
    expect(markdown).toContain('href="https://github.com/chimataraghuram/Aqua"');
    expect(markdown).toContain('Maintained by <a href="https://github.com/chimataraghuram/Aqua">Aqua</a>');
    expect(markdown.match(/<hr>/g)).toHaveLength(1);
    expect(markdown).not.toContain('img.shields.io');
    expect(markdown).not.toContain('readme-typing-svg');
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
