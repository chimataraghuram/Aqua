import { afterEach, describe, expect, it, vi } from 'vitest';
import { GitHubClient } from '../src/backend/github/client';

describe('GitHub pagination and request safety', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('follows the verified Link header beyond the first 100 repositories', async () => {
    const fetch = vi.fn(async (url: string) => {
      const page = Number(new URL(url).searchParams.get('page'));
      if (page === 1) {
        return new Response(JSON.stringify(Array.from({ length: 100 }, (_, i) => ({
          full_name: `owner/repo-${i}`, private: false, default_branch: 'main',
        }))), { headers: { Link: '<https://api.github.com/user/repos?page=2>; rel="next"' } });
      }
      return Response.json([{ full_name: 'owner/repo-100', private: false, default_branch: 'main' }]);
    });
    vi.stubGlobal('fetch', fetch);
    const repos = await new GitHubClient('fixture-token').repos();
    expect(repos).toHaveLength(101);
    expect(fetch).toHaveBeenCalledTimes(2);
  });

  it('does not loop when an endpoint returns exactly one full page without a next link', async () => {
    const fetch = vi.fn(async (url: string) => Number(new URL(url).searchParams.get('page')) === 1
      ? Response.json(Array.from({ length: 100 }, (_, i) => ({
        full_name: `owner/repo-${i}`, private: false, default_branch: 'main',
      })))
      : Response.json([]));
    vi.stubGlobal('fetch', fetch);
    const repos = await new GitHubClient('fixture-token').repos();
    expect(repos).toHaveLength(100);
    expect(fetch).toHaveBeenCalledTimes(2);
  });

  it.each([
    ['repeated', '<https://api.github.com/user/repos?page=1>; rel="next"'],
    ['external', '<https://evil.example/repos?page=2>; rel="next"'],
    ['malformed', '<not a url>; rel="next"'],
  ])('rejects a %s next link instead of treating the listing as complete', async (_kind, link) => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response('[]', { headers: { Link: link } })));
    await expect(new GitHubClient('fixture-token').repos()).rejects.toThrow(/pagination/i);
  });

  it('preserves structured rate-limit failures between pages', async () => {
    const fetch = vi.fn()
      .mockResolvedValueOnce(new Response(JSON.stringify([{ full_name: 'owner/one', private: false, default_branch: 'main' }]), {
        headers: { Link: '<https://api.github.com/user/repos?page=2>; rel="next"' },
      }))
      .mockResolvedValueOnce(new Response('{}', { status: 429, headers: { 'Retry-After': '30' } }));
    vi.stubGlobal('fetch', fetch);
    await expect(new GitHubClient('fixture-token').repos()).rejects.toMatchObject({ status: 429 });
  });
});
