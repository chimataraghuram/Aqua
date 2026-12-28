import { describe, expect, it } from 'vitest';
import { codingActivity } from '../src/shared/activity';
import { achievementSnapshot } from '../src/shared/achievements';
import { mergeProgress, type ProgressEntry } from '../src/backend/progress';
import { aggregateTopicsAndLanguages } from '../src/shared/readme-theme';
import { calculateRoadmapProgress } from '../src/shared/roadmap';

const platforms = ['leetcode', 'geeksforgeeks', 'codechef', 'hackerrank', 'codeforces', 'code360', 'takeuforward', 'neetcode'] as const;
const languages = ['Python', 'JavaScript', 'C++17', 'Java 17', 'MySQL', 'PostgreSQL', 'C#', 'Rust'];

function fixture(size: number): ProgressEntry[] {
  return Array.from({ length: size }, (_, index) => {
    const platform = platforms[index % platforms.length];
    const language = languages[index % languages.length];
    const timestampKind = index % 19 === 0 ? 'unavailable' as const : index % 5 === 0 ? 'live-observed' as const : 'verified-acceptance' as const;
    const timestamp = Date.UTC(2025, 0, 1) + (index % 365) * 86_400_000;
    return {
      id: `device-a-${index}`, platform, slug: `problem-${index}`, title: `Problem ${index}`,
      url: `https://example.test/${platform}/problem-${index}`, language,
      path: `${platform}/problem-${index}/solution.${language.includes('SQL') ? 'sql' : 'py'}`,
      timestamp, timestampKind, acceptanceTimestamp: timestampKind === 'verified-acceptance' ? timestamp : undefined,
      tags: index % 2 ? ['arrays', 'dynamic programming'] : ['graphs'],
    };
  });
}

describe('large repository scalability fixtures', () => {
  it.each([100, 500, 1_000, 5_000, 10_000])('processes %s unique problems without truncation', size => {
    const remote = fixture(size);
    const local = remote.map(entry => ({ ...entry, id: `device-b-${entry.id}` }));
    const started = performance.now();
    const merged = mergeProgress(remote, local);
    const reconciledMs = performance.now() - started;
    const activityStarted = performance.now();
    const activity = codingActivity(merged, Date.UTC(2026, 0, 1), 'UTC');
    const achievements = achievementSnapshot(merged, Date.UTC(2026, 0, 1), 'UTC');
    const topics = aggregateTopicsAndLanguages(merged);
    const roadmapStarted = performance.now();
    const roadmap = calculateRoadmapProgress({ id: 'fixture', name: 'Fixture', source: 'local-fixture', members: merged.filter((_, index) => index % 10 === 0).map(entry => `${entry.platform}:${entry.slug}`) }, merged);
    const roadmapMs = performance.now() - roadmapStarted;
    const processingMs = performance.now() - activityStarted;
    const serializedBytes = Buffer.byteLength(JSON.stringify({ entries: merged }), 'utf8');

    expect(merged).toHaveLength(size);
    expect(topics.totalUnique).toBe(size);
    expect(achievements.solved).toBe(size);
    expect(roadmap.completed).toBe(Math.ceil(size / 10));
    expect(activity.counts.size).toBeGreaterThan(0);
    // These are measurements, not machine-dependent pass/fail thresholds.
    console.info(JSON.stringify({ size, reconciledMs: Number(reconciledMs.toFixed(2)), processingMs: Number(processingMs.toFixed(2)), roadmapMs: Number(roadmapMs.toFixed(2)), serializedBytes }));
  });
});
