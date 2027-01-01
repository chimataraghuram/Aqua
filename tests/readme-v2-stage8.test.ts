import { describe, expect, it } from 'vitest';
import {
  CATALOG_INDEX_PATH,
  CATALOG_MARKER,
  CATALOG_PAGE_BUDGET_BYTES,
  generateSolvedCatalog,
} from '../src/shared/catalog-generator';
import { README_SIZE_BUDGET_BYTES } from '../src/shared/readme-theme';
import { repoReadme } from '../src/shared/utils';
import type { Platform, SyncRecord } from '../src/shared/types';

function makeFixtureRecords(count: number): SyncRecord[] {
  const platforms: Platform[] = ['leetcode', 'geeksforgeeks', 'codechef', 'hackerrank'];
  const diffs = ['Easy', 'Medium', 'Hard', ''];
  const langs = ['python3', 'cpp', 'c', 'java'];
  const records: SyncRecord[] = [];
  for (let i = 1; i <= count; i++) {
    const platform = platforms[i % platforms.length];
    const lang = langs[i % langs.length];
    records.push({
      id: `p-${i}`,
      status: 'success',
      timestamp: Date.UTC(2026, 0, 1) + i * 3_600_000,
      path: `${platform}/problem-${i}/solution.${lang === 'python3' ? 'py' : lang === 'cpp' ? 'cpp' : lang === 'c' ? 'c' : 'java'}`,
      submission: {
        id: String(i),
        platform,
        slug: `problem-${i}`,
        title: `Sample Problem ${i}`,
        url: `https://example.com/${platform}/problem-${i}`,
        language: lang,
        difficulty: diffs[i % diffs.length],
        tags: i % 5 === 0 ? ['array', 'DP'] : ['graph'],
        code: 'pass',
        timestamp: Date.UTC(2026, 0, 1) + i * 3_600_000,
      },
    });
  }
  return records;
}

describe('Aqua v2.0 Stage 8 — Solved Problems Catalog', () => {
  it('generates clean empty catalog with ownership markers and no broken links', () => {
    const bundle = generateSolvedCatalog([]);
    expect(bundle.totalUnique).toBe(0);
    expect(bundle.files.every(f => f.content.startsWith(CATALOG_MARKER))).toBe(true);
    expect(bundle.files.some(f => f.path === CATALOG_INDEX_PATH)).toBe(true);

    const md = repoReadme('alice', 'alice/vault', []);
    expect(md).toContain('Browse by platform');
    expect(md).toContain('Browse by difficulty');
    expect(md).toContain('Browse by topic');
    expect(md).toContain('Browse by language');
    expect(md).toContain(CATALOG_INDEX_PATH);
    expect(md.indexOf('🕒 Recently Solved')).toBeLessThan(md.indexOf('Solved Problems Catalog'));
    expect(md.indexOf('Solved Problems Catalog')).toBeLessThan(md.indexOf('Indian student developer'));
    expect(md).toContain('Your coding journey starts here.');
    expect(repoReadme('alice', 'alice/vault', [])).toBe(md);

    const populated = repoReadme('alice', 'alice/vault', makeFixtureRecords(1));
    expect(populated).not.toContain('Your coding journey starts here.');
  });

  it('preserves C vs C++ and avoids slug collisions', () => {
    const records = makeFixtureRecords(8);
    const bundle = generateSolvedCatalog(records);
    const langPaths = bundle.languageCounts.map(l => l.path);
    expect(new Set(langPaths).size).toBe(langPaths.length);
    expect(bundle.languageCounts.some(l => l.label === 'C')).toBe(true);
    expect(bundle.languageCounts.some(l => l.label === 'C++')).toBe(true);
  });

  it('scales cleanly at 100, 1,000, and 10,000 problems with paginated catalog files', () => {
    for (const size of [100, 1000]) {
      const records = makeFixtureRecords(size);
      const bundle = generateSolvedCatalog(records);
      const md = repoReadme('alice', 'alice/vault', records);
      expect(bundle.totalUnique).toBe(size);
      expect(new TextEncoder().encode(md).byteLength).toBeLessThan(README_SIZE_BUDGET_BYTES);
      for (const file of bundle.files) {
        expect(new TextEncoder().encode(file.content).byteLength).toBeLessThanOrEqual(CATALOG_PAGE_BUDGET_BYTES);
      }
    }

    const huge = makeFixtureRecords(10_000);
    const hugeBundle = generateSolvedCatalog(huge);
    const hugeReadme = repoReadme('alice', 'alice/vault', huge);
    expect(hugeBundle.totalUnique).toBe(10_000);
    expect(new TextEncoder().encode(hugeReadme).byteLength).toBeLessThan(README_SIZE_BUDGET_BYTES);
    expect(hugeBundle.files.some(f => f.path.includes('all-page-2.md'))).toBe(true);
    const page1 = hugeBundle.files.find(f => f.path.endsWith('all-page-1.md'))!;
    expect(page1.content).toContain('Next ›');
    expect(page1.content).toContain('← Catalog Index');
    expect(page1.content).toContain('↑ Back to README');
  }, 20_000);

  it('is byte-for-byte deterministic across repeated regenerations', () => {
    const records = makeFixtureRecords(40);
    const a = generateSolvedCatalog(records);
    const b = generateSolvedCatalog(records);
    expect(a.files).toEqual(b.files);
  });
});
