import type { Auth } from '../../shared/types';

const api = 'https://api.github.com';
const refreshEndpoint = 'https://github.com/login/oauth/access_token';
const refreshLeadTime = 5 * 60_000;
let refreshInFlight: Promise<Auth | null> | undefined;
let refreshSuppressedUntil = 0;
let refreshSuppressedToken: string | undefined;
let refreshTemporaryFailure = false;
let recentlyRefreshedToken: string | undefined;
let recentlyRefreshedAt = 0;
const inFlightReads = new Map<string, Promise<unknown>>();

function tokenFingerprint(token: string) {
  let hash = 2166136261;
  for (let index = 0; index < token.length; index += 1) {
    hash ^= token.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0).toString(16);
}

async function storedAuth() {
  return (await import('../storage')).storage.auth();
}

async function saveStoredAuth(auth: Auth) {
  await (await import('../storage')).storage.saveAuth(auth);
}

async function storedClientId() {
  return (await import('../storage')).storage.settings().then(settings => settings.githubClientId);
}

export class GitHubError extends Error {
  constructor(readonly status: number, message: string, readonly branchProtected = false, readonly retryAt?: number) {
    super(message);
  }
}

type GitHubFile = { sha: string; content: string };
export type GitTreeEntry = { path: string; sha: string; type: 'blob' | 'tree' | 'commit'; mode: string };
type GitTree = { sha: string; tree: GitTreeEntry[]; truncated: boolean };

async function refreshStoredAuth(expectedToken: string): Promise<Auth | null> {
  const current = await storedAuth();
  if (!current) return null;
  // A concurrent request may already have rotated the pair.
  if (current.token !== expectedToken) return current;
  // Do not rotate a token again when several original requests receive the
  // same 401 while the first refresh/retry is still settling.
  if (recentlyRefreshedToken === expectedToken && recentlyRefreshedAt + 60_000 > Date.now()) return current;
  if (!current.refreshToken || current.refreshTokenExpiresAt !== undefined && current.refreshTokenExpiresAt <= Date.now()) return null;
  if (refreshSuppressedToken === expectedToken && refreshSuppressedUntil > Date.now()) {
    if (refreshTemporaryFailure) throw new GitHubError(503, 'GitHub connection recovery is temporarily unavailable. Aqua will retry.');
    return null;
  }
  if (refreshInFlight) return refreshInFlight;

  refreshInFlight = (async () => {
    try {
      const response = await fetch(refreshEndpoint, {
        method: 'POST',
        redirect: 'error',
        headers: { Accept: 'application/json', 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
          client_id: await storedClientId(),
          grant_type: 'refresh_token',
          refresh_token: current.refreshToken!,
        }),
        signal: AbortSignal.timeout(12_000),
      });
      const result = await response.json() as {
        error?: string;
        access_token?: string;
        refresh_token?: string;
        expires_in?: number;
        refresh_token_expires_in?: number;
      };
      if (result.error === 'bad_refresh_token' || result.error === 'expired_token') {
        throw new GitHubError(401, 'GitHub connection interrupted. Reconnect GitHub to resume syncing.');
      }
      if (!response.ok || !result.access_token) throw new GitHubError(503, 'GitHub connection recovery is temporarily unavailable. Aqua will retry.');
      const latest = await storedAuth();
      if (!latest || latest.token !== expectedToken) return latest;
      const refreshed: Auth = {
        ...latest,
        token: result.access_token,
        // Keep known expiry metadata if GitHub omits it in a rotated response;
        // clearing it would silently disable the next proactive refresh.
        expiresAt: typeof result.expires_in === 'number' ? Date.now() + result.expires_in * 1000 : latest.expiresAt,
        refreshToken: result.refresh_token ?? latest.refreshToken,
        refreshTokenExpiresAt: typeof result.refresh_token_expires_in === 'number'
          ? Date.now() + result.refresh_token_expires_in * 1000
          : latest.refreshTokenExpiresAt,
      };
      await saveStoredAuth(refreshed);
      recentlyRefreshedToken = refreshed.token;
      recentlyRefreshedAt = Date.now();
      refreshTemporaryFailure = false;
      return refreshed;
    } catch (error) {
      refreshSuppressedToken = expectedToken;
      refreshSuppressedUntil = Date.now() + 60_000;
      refreshTemporaryFailure = !(error instanceof GitHubError && error.status === 401);
      if (refreshTemporaryFailure) throw new GitHubError(503, 'GitHub connection recovery is temporarily unavailable. Aqua will retry.');
      return null;
    } finally {
      refreshInFlight = undefined;
    }
  })();
  return refreshInFlight;
}

function contentsPath(repo: string, path: string) {
  return "/repos/" + repo + "/contents/" + path.split('/').map(encodeURIComponent).join('/');
}

export class GitHubClient {
  constructor(private credentials: string | Auth) {}

  private authCheck?: Promise<void>;

  private async verifySignIn() {
    const probe = await this.fetch('/user', { signal: AbortSignal.timeout(8000) });
    if (probe.status === 401 || probe.status === 403 || probe.status === 429) {
      try {
        await this.check(probe, true);
      } catch (error) {
        if (error instanceof GitHubError && error.status !== 403) throw error;
        throw new GitHubError(502, 'GitHub sign-in could not be verified. Try again.');
      }
    }
    const profile = probe.ok ? await probe.json().catch(() => null) : null;
    if (typeof profile?.login !== 'string' || !profile.login) {
      throw new GitHubError(502, 'GitHub sign-in could not be verified. Try again.');
    }
  }

  private async currentToken() {
    if (typeof this.credentials === 'string') return this.credentials;
    const current = await storedAuth();
    // A client retained by an older task must not resurrect signed-out credentials.
    if (!current) throw new GitHubError(401, 'GitHub connection interrupted. Reconnect GitHub to resume syncing.');
    const auth = current;
    if (auth.expiresAt !== undefined && auth.expiresAt <= Date.now() + refreshLeadTime && auth.refreshToken) {
      const refreshed = await refreshStoredAuth(auth.token);
      if (refreshed) return refreshed.token;
    }
    return auth.token;
  }

  private async fetch(path: string, init: RequestInit = {}, canRetryAuth = true): Promise<Response> {
    const token = await this.currentToken();
    const response = await fetch(api + path, {
      ...init,
      signal: init.signal ?? AbortSignal.timeout(12_000),
      ...(init.method && init.method !== 'GET' ? { redirect: 'manual' as const } : {}),
      headers: {
        Accept: 'application/vnd.github+json',
        'X-GitHub-Api-Version': '2022-11-28',
        Authorization: 'Bearer ' + token,
        ...init.headers,
      },
    });
    if (response.status === 401 && canRetryAuth && typeof this.credentials !== 'string') {
      const refreshed = await refreshStoredAuth(token);
      if (refreshed) return this.fetch(path, init, false);
    }
    return response;
  }

  private async check(response: Response, accountEndpoint = false) {
    if (response.ok) return;
    const status = response.status;
    if (response.type === 'opaqueredirect' || status >= 300 && status < 400) {
      throw new GitHubError(460, 'GitHub redirected this repository request. Select the current repository before syncing.');
    }
    if (status === 401) {
      if (accountEndpoint) {
        throw new GitHubError(401, 'GitHub rejected the saved sign-in (account check HTTP 401). Reconnect GitHub in Aqua.');
      }
      this.authCheck ??= this.verifySignIn().finally(() => { this.authCheck = undefined; });
      await this.authCheck;
      throw new GitHubError(403, 'GitHub accepted the account sign-in but denied the repository request. Check repository access and reconnect it in Aqua.');
    }
    if (status === 404) throw new GitHubError(status, 'Repository or branch unavailable. It may have moved, been deleted, or be inaccessible. Link an available repository and branch in the Aqua page.');
    const retry = response.headers.get('Retry-After');
    const reset = response.headers.get('X-RateLimit-Reset');
    const secondaryLimit = status === 403 && !retry && response.headers.get('X-RateLimit-Remaining') !== '0'
      && /rate limit/i.test((await response.clone().json().catch(() => null))?.message ?? '');
    if (status === 429 || status === 403 && (retry || response.headers.get('X-RateLimit-Remaining') === '0' || secondaryLimit)) {
      const at = retry && /^\d+$/.test(retry) ? Date.now() + Number(retry) * 1000
        : retry ? Date.parse(retry) : Number(reset) * 1000;
      throw new GitHubError(429, 'GitHub is limiting requests. Aqua will retry after the limit resets.', false,
        Number.isFinite(at) && at > Date.now() ? at : Date.now() + 300_000);
    }
    if (status === 403) throw new GitHubError(status, 'GitHub denied access. Check your permissions and reconnect the repository.');
    throw new GitHubError(status, 'GitHub API error (' + status + ')');
  }

  private async request<T>(path: string, init?: RequestInit): Promise<T> {
    // Only coalesce reads that have no caller-owned abort signal. Writes and
    // independently cancellable reads must never share a request lifecycle.
    const canCoalesce = init === undefined;
    const auth = typeof this.credentials === 'string' ? undefined : this.credentials;
    const key = canCoalesce && auth ? `${auth.login.toLowerCase()}\u0000${tokenFingerprint(auth.token)}\u0000${path}` : undefined;
    if (key) {
      const existing = inFlightReads.get(key) as Promise<T> | undefined;
      if (existing) return existing;
      const request = this.requestUncoalesced<T>(path, init);
      inFlightReads.set(key, request);
      const cleanup = () => {
        if (inFlightReads.get(key) === request) inFlightReads.delete(key);
      };
      void request.then(cleanup, cleanup);
      return request;
    }
    return this.requestUncoalesced<T>(path, init);
  }

  private async requestUncoalesced<T>(path: string, init?: RequestInit): Promise<T> {
    const response = await this.fetch(path, init);
    await this.check(response, path === '/user');
    return response.json() as Promise<T>;
  }

  async repositoryTree(repo: string, ref: string, recursive: boolean, etag?: string) {
    const response = await this.fetch(`/repos/${repo}/git/trees/${encodeURIComponent(ref)}${recursive ? '?recursive=1' : ''}`, {
      headers: etag ? { 'If-None-Match': etag } : undefined,
      signal: AbortSignal.timeout(8000),
    });
    if (response.status === 304) return null;
    await this.check(response);
    if (response.redirected && !response.url.includes('/repos/' + repo + '/git/trees/')) {
      throw new GitHubError(460, 'GitHub redirected this repository request. Select the current repository before syncing.');
    }
    const tree = await response.json() as GitTree;
    if (!Array.isArray(tree.tree) || typeof tree.sha !== 'string') throw new Error('GitHub did not return a repository tree.');
    return { ...tree, etag: response.headers.get('ETag') ?? undefined };
  }

  async readBlob(repo: string, sha: string) {
    const response = await this.fetch(`/repos/${repo}/git/blobs/${sha}`, {
      headers: { Accept: 'application/vnd.github.raw+json' },
      signal: AbortSignal.timeout(8000),
    });
    await this.check(response);
    return response.text();
  }

  async branchHead(repo: string, branch: string) {
    const ref = await this.request<{ object: { sha: string } }>(
      `/repos/${repo}/git/ref/heads/${encodeURIComponent(branch)}`,
      { signal: AbortSignal.timeout(8000) },
    );
    return ref.object.sha;
  }

  async commitFiles(
    repo: string,
    branch: string,
    head: string,
    files: Array<{ path: string; content: string } | { path: string; contentBase64: string }>,
    message: string,
  ): Promise<{ sha: string; commitUrl: string }> {
    if (!files.length) return { sha: head, commitUrl: `https://github.com/${repo}/commit/${head}` };
    const commit = await this.request<{ tree: { sha: string } }>(`/repos/${repo}/git/commits/${head}`, {
      signal: AbortSignal.timeout(8000),
    });
    const treeEntries = await Promise.all(files.map(async file => {
      if ('content' in file) return { path: file.path, mode: '100644', type: 'blob', content: file.content };
      const blob = await this.request<{ sha: string }>(`/repos/${repo}/git/blobs`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content: file.contentBase64, encoding: 'base64' }),
        signal: AbortSignal.timeout(12_000),
      });
      return { path: file.path, mode: '100644', type: 'blob', sha: blob.sha };
    }));
    const tree = await this.request<{ sha: string }>(`/repos/${repo}/git/trees`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ base_tree: commit.tree.sha, tree: treeEntries }),
      signal: AbortSignal.timeout(12_000),
    });
    const next = await this.request<{ sha: string; html_url?: string }>(`/repos/${repo}/git/commits`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message, tree: tree.sha, parents: [head] }),
      signal: AbortSignal.timeout(10_000),
    });
    await this.request(`/repos/${repo}/git/refs/heads/${encodeURIComponent(branch)}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ sha: next.sha, force: false }),
      signal: AbortSignal.timeout(8000),
    });
    return {
      sha: next.sha,
      commitUrl: next.html_url ?? `https://github.com/${repo}/commit/${next.sha}`,
    };
  }

  async moveFiles(repo: string, branch: string, head: string, moves: { from: string; to: string; sha: string; mode: string }[], placeholders: string[]) {
    const commit = await this.request<{ tree: { sha: string } }>(`/repos/${repo}/git/commits/${head}`);
    const tree = await this.request<{ sha: string }>(`/repos/${repo}/git/trees`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ base_tree: commit.tree.sha, tree: [
        ...moves.flatMap(({ from, to, sha, mode }) => [
          { path: from, mode, type: 'blob', sha: null }, { path: to, mode, type: 'blob', sha },
        ]),
        ...placeholders.map(path => ({ path, mode: '100644', type: 'blob', sha: null })),
      ] }),
    });
    const next = await this.request<{ sha: string }>(`/repos/${repo}/git/commits`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: 'chore(aqua): organize existing solutions by platform', tree: tree.sha, parents: [head] }),
    });
    await this.request(`/repos/${repo}/git/refs/heads/${encodeURIComponent(branch)}`, {
      method: 'PATCH', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ sha: next.sha, force: false }),
    });
  }

  async conditionalFile(repo: string, path: string, branch: string, etag?: string) {
    const response = await this.fetch(contentsPath(repo, path) + '?ref=' + encodeURIComponent(branch), {
      cache: etag ? 'no-cache' : 'no-store',
      headers: {
        Accept: 'application/vnd.github.object+json',
        ...(etag ? { 'If-None-Match': etag } : {}),
      },
      signal: AbortSignal.timeout(8000),
    });
    if (response.status === 304) return { status: 'unchanged' } as const;
    if (response.status === 404) return { status: 'missing' } as const;
    await this.check(response);
    const file = await response.json() as GitHubFile & { encoding?: string };
    let text;
    if (file.encoding === 'none') {
      text = await this.readBlob(repo, file.sha);
    } else if (typeof file.content === 'string') {
      text = new TextDecoder().decode(Uint8Array.from(atob(file.content), char => char.charCodeAt(0)));
    }
    return {
      status: 'found', sha: file.sha, text, etag: response.headers.get('ETag') || undefined,
    } as const;
  }
  private async listPages<T>(path: string): Promise<T[]> {
    const result: T[] = [];
    const seen = new Set<string>();
    let nextPath = path;
    // GitHub's Link header is authoritative. The length fallback keeps this
    // compatible with mocked/older endpoints, while the cap prevents a bad
    // response from leaving the worker in an endless pagination loop.
    for (let page = 1; page <= 1000; page++) {
      const separator = nextPath.includes('?') ? '&' : '?';
      const pagePath = `${nextPath}${separator}per_page=100${nextPath.includes('page=') ? '' : `&page=${page}`}`;
      if (seen.has(pagePath)) throw new GitHubError(460, 'GitHub returned a repeated pagination link.');
      seen.add(pagePath);
      const response = await this.fetch(pagePath, {
        signal: AbortSignal.timeout(12_000),
      });
      await this.check(response);
      const items = await response.json() as T[];
      if (!Array.isArray(items)) throw new Error('GitHub returned an invalid paginated response.');
      result.push(...items);
      const link = response.headers.get('Link') ?? '';
      const nextMatch = link.match(/<([^>]+)>\s*;\s*rel=["']next["']/i);
      if (!nextMatch) {
        if (items.length < 100) return result;
        nextPath = path;
        continue;
      }
      let nextUrl: URL;
      try { nextUrl = new URL(nextMatch[1], api); } catch { throw new GitHubError(460, 'GitHub returned an invalid pagination link.'); }
      const baseUrl = new URL(api + path);
      if (nextUrl.origin !== baseUrl.origin || nextUrl.pathname !== baseUrl.pathname) {
        throw new GitHubError(460, 'GitHub returned an untrusted pagination link.');
      }
      nextPath = nextUrl.pathname + nextUrl.search;
    }
    throw new GitHubError(460, 'GitHub returned too many pages to process safely.');
  }

  user(signal?: AbortSignal) { return this.request<{ login: string; name?: string | null; avatar_url?: string }>('/user', { signal }); }

  repos() {
    return this.listPages<{ full_name: string; private: boolean; default_branch: string }>('/user/repos?sort=updated');
  }

  repository(repo: string) {
    return this.request<{ id?: number; full_name: string; default_branch: string; private?: boolean; archived?: boolean; permissions?: { push?: boolean } }>(`/repos/${repo}`, {
      signal: AbortSignal.timeout(12_000),
    });
  }

  async createRepo(name: string, isPrivate: boolean) {
    const response = await this.fetch('/user/repos', {
      method: 'POST',
      body: JSON.stringify({ name, private: isPrivate, auto_init: true }),
      headers: { 'Content-Type': 'application/json' },
      signal: AbortSignal.timeout(15_000),
    });
    if (response.status === 422) {
      const details = await response.json().catch(() => null);
      const errors: unknown[] = Array.isArray(details?.errors) ? details.errors : [];
      const duplicate = errors.some(error => {
        if (!error || typeof error !== 'object') return false;
        const field = error as { field?: string; code?: string; message?: string };
        return field.field === 'name' && (field.code === 'already_exists' || /already exists/.test(field.message ?? ''));
      });
      throw new Error(duplicate ? 'A repository with this name already exists.' : 'GitHub could not create this repository. Check the name and try again.');
    }
    try {
      await this.check(response, true);
    } catch (error) {
      if (error instanceof GitHubError && error.status === 403) throw new Error('GitHub denied permission to create this repository. Check your account access.');
      throw error;
    }
    return response.json() as Promise<{ id?: number; full_name: string; private: boolean; default_branch: string }>;
  }

  updateRepoAbout(repo: string, description: string, homepage: string) {
    return this.request(`/repos/${repo}`, {
      method: 'PATCH',
      body: JSON.stringify({ description, homepage }),
      headers: { 'Content-Type': 'application/json' },
    });
  }

  updateTopics(repo: string, names: string[]) {
    return this.request(`/repos/${repo}/topics`, {
      method: 'PUT',
      body: JSON.stringify({ names }),
      headers: { 'Content-Type': 'application/json' },
    });
  }

  async createBranch(repo: string, branch: string, fromBranch: string) {
    const ref = await this.request<{ object: { sha: string } }>(`/repos/${repo}/git/ref/heads/${encodeURIComponent(fromBranch)}`);
    return this.request(`/repos/${repo}/git/refs`, {
      method: 'POST',
      body: JSON.stringify({ ref: `refs/heads/${branch}`, sha: ref.object.sha }),
      headers: { 'Content-Type': 'application/json' },
    });
  }

  createPr(repo: string, title: string, head: string, base: string) {
    return this.request<{ html_url: string }>(`/repos/${repo}/pulls`, {
      method: 'POST',
      body: JSON.stringify({ title, head, base, body: 'Auto-synced by Aqua by TechBoy' }),
      headers: { 'Content-Type': 'application/json' },
    });
  }
  branches(repo: string) {
    return this.listPages<{ name: string }>(`/repos/${repo}/branches`);
  }
  file(repo:string,path:string,branch:string){return this.request<{sha:string;content:string}>(`/repos/${repo}/contents/${path.split('/').map(encodeURIComponent).join('/')}?ref=${encodeURIComponent(branch)}`)}
  async putOnce(repo: string, path: string, branch: string, content: string, message: string, sha?: string) {
    const response = await this.fetch(
      contentsPath(repo, path),
      {
        method: 'PUT',
        body: JSON.stringify({ message, content: btoa(unescape(encodeURIComponent(content))), branch, sha }),
        headers: { 'Content-Type': 'application/json' },
      },
    );
    if (response.status === 403 || response.status === 422) {
      const details = await response.clone().json().catch(() => null) as { message?: string } | null;
      if (/protected branch|repository rule violations|through a pull request/i.test(details?.message ?? '')) {
        throw new GitHubError(response.status, 'GitHub branch rules require a pull request.', true);
      }
    }
    await this.check(response);
    return response.json() as Promise<{ commit: { sha: string; html_url?: string }; content?: { html_url?: string } }>;
  }

  async putBinaryOnce(repo: string, path: string, branch: string, contentBase64: string, message: string, sha?: string) {
    const response = await this.fetch(contentsPath(repo, path), {
      method: 'PUT',
      body: JSON.stringify({ message, content: contentBase64, branch, sha }),
      headers: { 'Content-Type': 'application/json' },
    });
    if (response.status === 403 || response.status === 422) {
      const details = await response.clone().json().catch(() => null) as { message?: string } | null;
      if (/protected branch|repository rule violations|through a pull request/i.test(details?.message ?? '')) {
        throw new GitHubError(response.status, 'GitHub branch rules require a pull request.', true);
      }
    }
    await this.check(response);
    return response.json() as Promise<{ commit: { sha: string; html_url?: string }; content?: { html_url?: string } }>;
  }

  async put(repo: string, path: string, branch: string, content: string, message: string, sha?: string) {
    try {
      return await this.putOnce(repo, path, branch, content, message, sha);
    } catch (error) {
      if (!(error instanceof GitHubError) || error.status !== 409) throw error;
      const latest = await this.file(repo, path, branch).catch(() => null);
      return this.putOnce(repo, path, branch, content, message, latest?.sha);
    }
  }
}
