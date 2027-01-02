import { afterEach, describe, expect, it, vi } from 'vitest';
import { GitHubClient } from '../src/backend/github/client';
import { fetchProgress, localProgress, mergeProgress, progressIdentity, progressRecords, publishProgress } from '../src/backend/progress';
import type { SyncDestination, SyncRecord } from '../src/shared/types';

const target: SyncDestination = { login: 'FixtureUser', repository: 'owner/practice', branch: 'main' };
const client = new GitHubClient('test-token');

function sample(id: string, timestamp: number, changes: Partial<SyncRecord> = {}): SyncRecord {
  return {
    id, timestamp, status: 'success', destination: target, path: `LeetCode/${id}/${id}.py`,
    submission: {
      platform: 'leetcode', title: id, slug: id, url: `https://leetcode.com/problems/${id}/`,
      language: 'python', code: 'sample source omitted from the progress file', timestamp,
    },
    ...changes,
  };
}

function content(entries: ReturnType<typeof localProgress>, sha = 'test-sha', etag = '"test-etag"') {
  const bytes = Buffer.from(JSON.stringify({ version: 1, entries }), 'utf8');
  return Response.json({ sha, content: bytes.toString('base64') }, { headers: { ETag: etag } });
}

afterEach(() => vi.unstubAllGlobals());

describe('shared GitHub progress', () => {
  it('keeps SQL dialects distinct while retaining stable aliases', () => {
    const mysql = { platform: 'leetcode' as const, slug: 'query', language: 'MySQL' };
    const postgres = { ...mysql, language: 'PostgreSQL' };
    const mysqlAlias = { ...mysql, language: 'mysql' };
    expect(progressIdentity(mysql)).not.toBe(progressIdentity(postgres));
    expect(progressIdentity(mysql)).toBe(progressIdentity(mysqlAlias));
  });

  it('carries original solve dates across browsers and scopes legacy records to a known destination', () => {
    const original = 1713038400000;
    const entries = localProgress([
      sample('valid', original, { timestamp: original + 80000 }),
      sample('wrong-branch', original, { destination: { ...target, branch: 'other' } }),
      sample('wrong-user', original, { destination: { ...target, login: 'somebody-else' } }),
      sample('open-pr', original, { writeBranch: 'aqua/a-pr' }),
      sample('legacy-unknown', original, { destination: undefined }),
      sample('legacy-confirmed', original, {
        destination: undefined,
        commitUrl: 'https://github.com/owner/practice/blob/main/LeetCode/legacy-confirmed/legacy-confirmed.py',
      }),
    ], target);
    expect(entries.map(entry => entry.id)).toEqual(['valid', 'legacy-confirmed']);
    expect(progressRecords(entries, target)).toMatchObject([
      { timestamp: original, submission: { code: '', timestamp: original }, status: 'success' },
      { timestamp: original, submission: { code: '' }, status: 'success' },
    ]);
    expect(JSON.stringify(entries)).not.toContain('sample source');
    expect(mergeProgress(entries, entries)).toHaveLength(2);
  });

  it('reuses the browser cache on a conditional 304 and retains data when a cached file is unavailable', async () => {
    const entries = localProgress([sample('edge-solved', 1713038400000)], target);
    const fetch = vi.fn()
      .mockResolvedValueOnce(content(entries))
      .mockResolvedValueOnce(new Response(null, { status: 304 }))
      .mockResolvedValueOnce(new Response(null, { status: 404 }));
    vi.stubGlobal('fetch', fetch);

    const cache = await fetchProgress(client, target);
    expect(await fetchProgress(client, target, cache)).toBe(cache);
    expect(fetch).toHaveBeenNthCalledWith(2,
      'https://api.github.com/repos/owner/practice/contents/.aqua/progress/fixtureuser/main.json?ref=main',
      expect.objectContaining({ headers: expect.objectContaining({ 'If-None-Match': '"test-etag"' }) }),
    );
    await expect(fetchProgress(client, target, cache)).rejects.toThrow('unavailable');
  });

  it('re-reads and merges the other browser’s entry after a write conflict', async () => {
    const edge = localProgress([sample('edge-solved', 1713038400000)], target);
    const chrome = localProgress([sample('chrome-solved', 1713124800000)], target);
    const fetch = vi.fn()
      .mockResolvedValueOnce(new Response(null, { status: 404 }))
      .mockResolvedValueOnce(new Response(null, { status: 409 }))
      .mockResolvedValueOnce(content(edge, 'edge-sha'))
      .mockResolvedValueOnce(Response.json({ commit: { sha: 'both' } }, { status: 200 }));
    vi.stubGlobal('fetch', fetch);

    const result = await publishProgress(client, target, chrome);
    expect(result.map(entry => entry.id)).toEqual(['chrome-solved', 'edge-solved']);
    const write = JSON.parse(fetch.mock.calls[3][1].body);
    expect(write.sha).toBe('edge-sha');
    expect(JSON.parse(Buffer.from(write.content, 'base64').toString('utf8')).entries).toEqual(result);
  });

  it('restores repository-backed achievement dates and unlock state when local browser storage is empty', async () => {
    const earnedAt = Date.now() - 24 * 60 * 60 * 1000;
    const state = {
      version: 1,
      dashboardUnlocked: true,
      records: [{
        id: `FixtureUser:${JSON.stringify(['fixtureuser', 'owner/practice', 'main'])}:solution-milestone:5`,
        account: 'FixtureUser', scope: JSON.stringify(['fixtureuser', 'owner/practice', 'main']),
        category: 'solution-milestone', threshold: 5, earnedAt,
      }],
    };
    const bytes = Buffer.from(JSON.stringify({ version: 1, entries: [], achievementState: state }), 'utf8');
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(Response.json({ sha: 'restore', content: bytes.toString('base64') })));

    const restored = await fetchProgress(client, target);
    expect(restored.achievementState).toEqual(state);
  });

  it('reads a large progress file by its immutable Git blob SHA', async () => {
    const entries = localProgress([sample('large-file-solve', 1713038400000)], target);
    const fetch = vi.fn()
      .mockResolvedValueOnce(Response.json({ sha: 'large-blob', encoding: 'none', content: '' }, { headers: { ETag: '"large"' } }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ version: 1, entries })));
    vi.stubGlobal('fetch', fetch);

    expect(await fetchProgress(client, target)).toEqual({ entries, etag: '"large"' });
    expect(fetch.mock.calls[1][0]).toBe('https://api.github.com/repos/owner/practice/git/blobs/large-blob');
  });

  it('avoids repeating a GitHub write after progress for the same operation is already present', async () => {
    const entries = localProgress([sample('solved', 1713038400000)], target);
    const fetch = vi.fn().mockResolvedValueOnce(content(entries));
    vi.stubGlobal('fetch', fetch);
    expect(await publishProgress(client, target, entries)).toEqual(entries);
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it('backs up earned achievement dates and the permanent dashboard unlock with the selected branch progress', async () => {
    const firstActivity = Date.now() - 10 * 24 * 60 * 60 * 1000;
    const entries = localProgress(Array.from({ length: 5 }, (_, index) => {
      const timestamp = firstActivity + index * 24 * 60 * 60 * 1000;
      return sample(`milestone-${index}`, timestamp);
    }), target);
    const fetch = vi.fn()
      .mockResolvedValueOnce(new Response(null, { status: 404 }))
      .mockResolvedValueOnce(Response.json({ commit: { sha: 'achievement-backup' } }, { status: 200 }));
    vi.stubGlobal('fetch', fetch);
    await publishProgress(client, target, entries);
    const write = JSON.parse(fetch.mock.calls[1][1].body);
    const remote = JSON.parse(Buffer.from(write.content, 'base64').toString('utf8'));
    const earnedAt = entries.at(-1)?.timestamp;
    expect(remote.achievementState.dashboardUnlocked).toBe(true);
    expect(remote.achievementState.records).toEqual(expect.arrayContaining([
      expect.objectContaining({ category: 'solution-milestone', threshold: 5, earnedAt }),
      expect.objectContaining({ category: 'coding-days-milestone', threshold: 5, earnedAt }),
    ]));
    expect(remote.entries).toEqual(entries);
  });

  it('reconciles independent device IDs by stable problem/language identity', () => {
    const remote = localProgress([sample('remote-id', 1713038400000)], target)[0];
    const local = localProgress([{ ...sample('remote-id', 1713038400000), id: 'local-id' }], target)[0];
    expect(progressIdentity(remote)).toBe(progressIdentity(local));
    expect(mergeProgress([remote], [local])).toHaveLength(1);
  });

  it('keeps verified provenance over a later live-observed duplicate', () => {
    const verified = { ...localProgress([sample('verified', 1713038400000)], target)[0], timestampKind: 'verified-acceptance' as const };
    const live = { ...verified, id: 'live', timestampKind: 'live-observed' as const, timestamp: verified.timestamp + 1000 };
    expect(mergeProgress([verified], [live])[0].timestampKind).toBe('verified-acceptance');
  });

  it('preserves trusted paths and descriptions when a newer record is partial', () => {
    const previous = {
      id: 'remote', platform: 'leetcode' as const, slug: 'two-sum', title: 'Two Sum',
      url: 'https://leetcode.com/problems/two-sum/', language: 'Python',
      path: 'LeetCode/two-sum/two-sum.py', timestamp: 100, timestampKind: 'live-observed' as const,
    };
    const newer = { ...previous, id: 'local', title: '', url: '', path: '', timestamp: 101, timestampKind: 'verified-acceptance' as const };
    expect(mergeProgress([previous], [newer])[0]).toMatchObject({
      title: 'Two Sum', url: previous.url, path: previous.path, timestamp: 101,
      timestampKind: 'verified-acceptance',
    });
  });
});
