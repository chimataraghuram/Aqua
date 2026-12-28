import { readFileSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { aquaIdentity } from '../src/shared/identity';
import { aquaRelease } from '../src/shared/release';
import { languageLabel, portfolioAssets, portfolioAssetPaths, portfolioMetadata, repoReadme } from '../src/shared/utils';
import type { Platform, SyncRecord } from '../src/shared/types';

const record = (slug: string, platform: Platform = 'leetcode', language = 'Python'): SyncRecord => ({
  id: `${platform}:${slug}:${language}`, status: 'success', timestamp: 0,
  path: `${platform}/${slug}/solution.txt`,
  submission: { platform, slug, title: slug, language, code: '', timestamp: 0,
    url: `https://leetcode.com/problems/${slug}/` },
});
const metadata = (records: SyncRecord[]) => JSON.parse(portfolioMetadata('tester', 'tester/practice', records));

describe('v2.0.0 local release contract', () => {
  it('keeps every browser version and identity aligned with one four-point announcement', () => {
    const pkg = JSON.parse(readFileSync('package.json', 'utf8'));
    const lock = JSON.parse(readFileSync('package-lock.json', 'utf8'));
    expect(pkg.version).toBe('2.0.0');
    expect(lock.version).toBe(pkg.version);
    expect(lock.packages[''].version).toBe(pkg.version);
    expect(aquaRelease.version).toBe(pkg.version);
    expect(aquaRelease.highlights).toHaveLength(4);
    for (const name of readdirSync('manifest')) {
      const manifest = JSON.parse(readFileSync(`manifest/${name}`, 'utf8'));
      expect(manifest.version, name).toBe(pkg.version);
      expect(manifest.name, name).toBe(aquaIdentity.extensionName);
      expect(manifest.short_name, name).toBe(aquaIdentity.shortName);
      expect(manifest.homepage_url, name).toBe(aquaIdentity.product);
      expect(manifest.permissions, name).not.toContain('clipboardWrite');
      expect(manifest.permissions, name).not.toContain('offscreen');
    }
  });
});

describe('existing managed portfolio data integrity', () => {
  it('counts unique accepted problems separately by platform and excludes failed or pending uploads', () => {
    const first = record('same');
    const records = [first, record('same', 'leetcode', 'Java'), record('same', 'codechef'),
      { ...record('queued'), status: 'pending' as const }, { ...record('failed'), status: 'failed' as const }];
    expect(metadata(records)).toMatchObject({ uniqueProblems: 2, platforms: { leetcode: 1, codechef: 1 },
      languages: { Python: 2 }, difficulty: { easy: 0, medium: 0, hard: 0, unknown: 2 } });
    const assets = portfolioAssets('tester', 'tester/practice', records);
    expect(assets[portfolioAssetPaths.overview]).toContain('>2</text>');
    expect(metadata(records).uniqueProblems).toBe(2);
  });

  it.each([0, 156, 10001])('generates repeatable statistics and assets for %i undated imported problems', count => {
    const records = Array.from({ length: count }, (_, i) => record(`problem-${i}`));
    const before = structuredClone(records);
    expect(metadata(records).uniqueProblems).toBe(count);
    const assets = portfolioAssets('tester', 'tester/practice', records);
    expect(assets).toEqual(portfolioAssets('tester', 'tester/practice', records));
    expect(portfolioMetadata('tester', 'tester/practice', records)).toBe(portfolioMetadata('tester', 'tester/practice', records));
    expect(Object.values(assets).join('')).not.toMatch(/NaN|undefined|foreignObject|<script/);
    expect(assets[portfolioAssetPaths.overview]).toContain('>0 Days</text>');
    expect(records).toEqual(before);
  });

  it.each(['constructor', '__proto__', 'toString'])('handles unknown language %s without object-key collisions', language => {
    expect(languageLabel(language)).toBe(language);
    const result = metadata([record('one', 'leetcode', language), record('two', 'codechef', language)]);
    expect(Object.hasOwn(result.languages, language)).toBe(true);
    expect(result.languages[language]).toBe(2);
    expect(() => portfolioAssets('tester', 'tester/practice', [record('one', 'leetcode', language)])).not.toThrow();
  });

  it('escapes user text in SVG and retains the original README revision marker across regeneration', () => {
    const records = [record('test<script>', 'leetcode', '<img onerror="x">')];
    const assets = portfolioAssets('A&B', 'tester/<script>', records);
    expect(assets[portfolioAssetPaths.header]).toContain('&lt;script&gt;');
    expect(Object.values(assets).join('')).not.toMatch(/<script>|<img /);
    const sha = 'a'.repeat(40);
    const markdown = repoReadme('tester', 'tester/practice', records, { previousReadme: sha });
    expect(markdown).toContain(`<!-- aqua:previous-readme ${sha} -->`);
  });
});
