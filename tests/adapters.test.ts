import { describe, expect, it, vi } from 'vitest';
import { CodeChefAdapter } from '../src/content/codechef/adapter';
import { GeeksforGeeksAdapter } from '../src/content/geeksforgeeks/adapter';
import { HackerRankAdapter } from '../src/content/hackerrank/adapter';
import { LeetCodeAdapter } from '../src/content/leetcode/adapter';
import { CodeforcesAdapter, codeforcesProblemFromUrl, isCodeforcesContestUrl, isCodeforcesGymUrl, isVerifiedCodeforcesAcceptance, parseCodeforcesTimestamp } from '../src/content/codeforces/adapter';
import { Code360Adapter } from '../src/content/code360/adapter';
import { TakeYouForwardAdapter } from '../src/content/takeuforward/adapter';
import { problemKey } from '../src/content/observe-submission';
import { defaults, isMessage, type Platform, type Submission } from '../src/shared/types';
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
    ['https://leetcode.com/problems/two-sum/description/', 'two-sum'],
    ['https://www.leetcode.com/problems/two-sum/description/', 'two-sum'],
    ['https://www.geeksforgeeks.org/problems/two-sum/1', 'two-sum'],
    ['https://www.codechef.com/problems/TEST', 'TEST'],
    ['https://www.hackerrank.com/challenges/two-sum/problem', 'two-sum'],
    ['https://codeforces.com/problemset/problem/1/A', '1A'],
    ['https://neetcode.io/problems/dynamic-array/question', 'dynamic-array'],
    ['https://takeuforward.org/problems/two-sum', 'two-sum'],
    ['https://code360.com/problems/two-sum', 'two-sum'],
  ])('resolves a stable entry key for %s', (url, expected) => {
    vi.stubGlobal('location', new URL(url));
    expect(problemKey()).toBe(expected);
    vi.unstubAllGlobals();
  });
  it('keeps Code360 and Take You Forward scoped to coding routes', () => {
    vi.stubGlobal('location', new URL('https://code360.com/settings'));
    expect(new Code360Adapter().isPage()).toBe(false);
    vi.stubGlobal('location', new URL('https://code360.com/problems/two-sum'));
    expect(new Code360Adapter().isPage()).toBe(true);
    vi.stubGlobal('location', new URL('https://takeuforward.org/dashboard'));
    expect(new TakeYouForwardAdapter().isPage()).toBe(false);
    vi.stubGlobal('location', new URL('https://takeuforward.org/problems/two-sum'));
    expect(new TakeYouForwardAdapter().isPage()).toBe(true);
    vi.stubGlobal('location', new URL('https://www.leetcode.com/problems/two-sum/description/'));
    expect(new LeetCodeAdapter().isPage()).toBe(true);
    vi.unstubAllGlobals();
  });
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
    expect(md).toContain('Browse by platform');
    expect(md).toContain('[LeetCode (1)](.aqua/catalog/platforms/leetcode.md)');
    expect(md).toContain('[CodeChef (1)](.aqua/catalog/platforms/codechef.md)');
    expect(md).toContain('HackerRank (0)');
    expect(md).toContain('GeeksforGeeks (0)');
    expect(md).toContain('Managed by');
    expect(md).toContain('Solve More. Code More. Manage Less');
  });

  it('adds searchable metadata groups to the managed README', () => {
    const submission = sample('leetcode', { title: 'Two Sum', difficulty: 'Easy', tags: ['Array', 'array'], language: 'Python3' });
    const markdown = repoReadme('owner', 'owner/solutions', [
      { id: 'fixture', timestamp: 1, status: 'success', submission, path: 'LeetCode/0001-two-sum/0001-two-sum.py' },
      { id: 'retry', timestamp: 2, status: 'success', submission, path: 'LeetCode/0001-two-sum/0001-two-sum.py' },
    ]);
    expect(markdown).toContain('<details><summary>Browse by difficulty</summary>');
    expect(markdown).toContain('[Easy (1)](.aqua/catalog/difficulty/easy.md)');
    expect(markdown).toContain('[Arrays (1)](.aqua/catalog/topics/arrays.md)');
    expect(markdown).toContain('[Python (1)](.aqua/catalog/languages/python.md)');
    expect(markdown).toContain('View complete problem index →');
    expect(markdown).toContain('\n---\n\n<h3 align="center">📚 Solved Problems Catalog');
    expect(repoReadme('owner', 'owner/solutions')).toContain('No verified topic metadata recorded yet.');
  });

  it('keeps recently solved IDs readable and renders milestone percentages without Markdown artifacts', () => {
    const markdown = repoReadme('owner', 'owner/solutions', [
      { id: 'recent', timestamp: 2, status: 'success', submission: sample('leetcode', {
        id: '2060', title: '2060. 2060. Check if an Original String Exists Given Two Encoded Strings',
      }), path: 'LeetCode/2060-solution/solution.py' },
    ]);
    const recent = markdown.split('🕒 Recently Solved')[1].split('📚 Solved Problems Catalog')[0];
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
    expect(first).toContain('"generatorVersion": "2.0.0"');
    expect(portfolioMetadataPath).toBe('.aqua/portfolio-metadata.json');
    expect(portfolioAssets('owner', 'owner/solutions', [record])['.aqua/coding-milestones.svg']).toContain('10K');
    expect(repoReadme('owner', 'owner/solutions', [record])).toContain('.aqua/coding-milestones-dark.svg');
    expect(repoReadme('owner', 'owner/solutions', [record])).toContain('.aqua/coding-milestones-light.svg');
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
    expect(markdown).toContain('<a href=".aqua/catalog/index.md"><strong>View complete problem index →</strong></a>');
    expect(markdown).toContain('[LeetCode (35)](.aqua/catalog/platforms/leetcode.md)');
    expect(markdown).toContain('<th align="left">Platform</th><th align="right">Solved</th><th align="left">Share of solved</th>');
    expect(markdown).toContain('<a href="LeetCode/">LeetCode/ ↗</a>');
    expect(markdown).toContain('<strong>HackerRank</strong>');
    expect(markdown).toContain('⚪ No solutions yet');
    expect(markdown).toContain('Easy / Medium / Hard / Unknown');
    expect(markdown).not.toContain('README before Aqua');
    expect(markdown).toContain(`<!-- aqua:previous-readme ${'a'.repeat(40)} -->`);
    const storeHref = 'href="https://chromewebstore.google.com/detail/ihemjdjhpfjjmemggbpdpiajijhaonbi"';
    expect(markdown.split(storeHref)).toHaveLength(2);
    expect(markdown).toContain('Chrome Web Store');
    expect(markdown).toContain('Built by an 🇮🇳 Indian student developer — A student never wants your data.');
    expect(markdown).toContain('href="https://techboy.bbroot.com/"');
    expect(markdown).toContain('href="https://github.com/chimataraghuram/Aqua"');
    expect(markdown).toContain('Managed by <a href="https://github.com/chimataraghuram/Aqua">Aqua</a>');
    expect(markdown).not.toContain('<hr>');
    expect(markdown).not.toContain('difficulty-distribution.svg');
    expect(markdown).not.toContain('language-progress.svg');
    expect(markdown).not.toContain('readme-typing-svg');
    expect(markdown.match(/<details><summary>Browse by /g)?.length).toBe(4);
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

    vi.stubGlobal('location', { hostname: 'codeforces.com', pathname: '/problemset/problem/4/A', search: '' });
    expect(new CodeforcesAdapter().isPage()).toBe(true);
    expect(codeforcesProblemFromUrl('https://codeforces.com/problemset/problem/4/A')).toMatchObject({ contestId: '4', problemIndex: 'A', problemId: '4A' });
    // Contest routes are intentionally outside the regular-practice adapter;
    // they must not be captured as ordinary eligible submissions.
    vi.stubGlobal('location', { hostname: 'codeforces.com', pathname: '/contest/4/problem/A', search: '' });
    expect(new CodeforcesAdapter().isPage()).toBe(false);
    expect(isCodeforcesContestUrl('https://codeforces.com/contest/4/problem/A')).toBe(true);
    expect(isCodeforcesGymUrl('https://codeforces.com/gym/4/problem/A')).toBe(true);
    vi.stubGlobal('location', { hostname: 'codeforces.com', pathname: '/gym/4/problem/A', search: '' });
    expect(new CodeforcesAdapter().isPage()).toBe(false);
    expect(isCodeforcesGymUrl()).toBe(true);
    vi.stubGlobal('location', { hostname: 'codeforces.com', pathname: '/problemset/submit', search: '' });
    expect(new CodeforcesAdapter().isPage()).toBe(true);
    vi.stubGlobal('location', { hostname: 'codeforces.com', pathname: '/problemset/status', search: '?my=on' });
    expect(new CodeforcesAdapter().isStatusPage()).toBe(true);
    expect(parseCodeforcesTimestamp('Dec/26/2026 19:15UTC+5.5')).toBe(Date.UTC(2026, 11, 26, 13, 45));
    expect(isVerifiedCodeforcesAcceptance('OK', 'false')).toBe(true);
    expect(isVerifiedCodeforcesAcceptance('OK', 'true')).toBe(false);
    expect(isVerifiedCodeforcesAcceptance(undefined, 'false')).toBe(false);
    expect(isVerifiedCodeforcesAcceptance('Happy New Year!', 'false')).toBe(false);
    expect(isMessage({ type: 'CODEFORCES_STATUS', candidates: [{ submissionId: '123', contestId: '4', problemIndex: 'A', language: 'C++23', verdict: 'OK', waiting: 'false', submittedAt: Date.now() }] })).toBe(true);
    expect(isMessage({ type: 'CODEFORCES_STATUS', candidates: [{ submissionId: '', contestId: '4', problemIndex: 'A', language: 'C++23', submittedAt: Date.now() }] })).toBe(false);

    vi.unstubAllGlobals();
  });
});
