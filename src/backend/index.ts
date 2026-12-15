import { defaults, isMessage, matchesSyncDestination, type Auth, type Message, type Settings, type Submission, type SyncDestination, type SyncRecord } from '../shared/types';
import { storage } from './storage';
import { GitHubClient, GitHubError } from './github/client';
import { cancelGitHubConnection, githubConnectionState, startGitHubConnection } from './github/connect';
import { fetchProgress, localProgress, mergeProgress, progressKey, progressRecords, publishProgress, solutionUrl } from './progress';
import { findCatalogProblem, problemFromUrl, problemId, progressWithCatalog, readSolutionCatalog } from './catalog';
import { commitMessage, readme, repoReadme, solutionPath } from '../shared/utils';

const notify = async (title: string, message: string) =>
  chrome.notifications.create({ type: 'basic', iconUrl: 'icon128.png', title, message });
chrome.notifications.onClicked.addListener(() => chrome.runtime.openOptionsPage());

let syncQueue: Promise<unknown> = Promise.resolve();

function serialize<T>(operation: () => Promise<T>): Promise<T> {
  const result = syncQueue.then(operation);
  syncQueue = result.catch(() => {});
  return result;
}

async function sync(submission: Submission) {
  const settings = await storage.settings();
  const auth = await storage.auth();
  if (!auth) throw new Error('Connect your GitHub account first.');
  if (!settings.repository || !settings.branch) {
    throw new Error('Select a GitHub repository and branch first.');
  }

  const record: SyncRecord = {
    id: crypto.randomUUID(),
    submission,
    status: 'pending',
    timestamp: Date.now(),
    path: solutionPath(submission, settings),
    destination: { login: auth.login, repository: settings.repository, branch: settings.branch },
  };
  await storage.savePending(record);
  return syncPending(record, settings, auth);
}

async function existingSolution(client: GitHubClient, destination: SyncDestination, url: string, path?: string) {
  const problem = problemFromUrl(url);
  if (problem) {
    const key = problemId(problem);
    const progress = await fetchProgress(client, destination);
    const entry = progress.entries.find(item => problemId(item) === key);
    if (entry) return { path: entry.path, confirmed: true };
  }
  const catalog = await readSolutionCatalog(client, destination);
  const entry = problem && await findCatalogProblem(client, destination, catalog, problem);
  if (entry) return { path: entry.path, confirmed: true };
  if (path && catalog.files.has(path)) return { path, confirmed: false };
}

async function skipExisting(record: SyncRecord, destination: SyncDestination, found: { path: string; confirmed: boolean }) {
  await storage.removePending(record.id);
  return {
    id: record.id,
    status: 'skipped',
    reason: found.confirmed ? 'already-solved' : 'path-in-use',
    commitUrl: solutionUrl(destination, found.path),
  } as const;
}

async function syncPending(record: SyncRecord, settings: Settings, auth: Auth) {
  const destination = record.destination;
  if (!destination) {
    throw new Error('This older pending sync has no saved destination. Resubmit it on the coding site to sync it.');
  }
  if (!matchesSyncDestination(destination, auth.login, settings)) {
    throw new Error(`Reconnect as ${destination.login} and select ${destination.repository} (${destination.branch}) to retry.`);
  }

  const { repository, branch: baseBranch } = destination;
  const { submission } = record;
  const client = new GitHubClient(auth.token);
  const message = commitMessage(settings.commitTemplate, submission);
  const path = record.path ?? solutionPath(submission, settings);
  record.error = undefined;
  try {
    if (!record.commitSha) {
      const existing = await existingSolution(client, destination, submission.url, path);
      if (existing) return skipExisting(record, destination, existing);
      let result;
      try {
        result = await client.putOnce(repository, path, record.writeBranch ?? baseBranch, submission.code, message);
      } catch (error) {
        const putMessage = error instanceof Error ? error.message : String(error);
        if (record.writeBranch || /401|reconnect|Failed to fetch|NetworkError/i.test(putMessage)) throw error;
        if (error instanceof GitHubError && [409, 422].includes(error.status)) {
          const raced = await existingSolution(client, destination, submission.url, path);
          if (raced) return skipExisting(record, destination, raced);
        }
        if (error instanceof GitHubError && error.status === 409) {
          result = await client.putOnce(repository, path, baseBranch, submission.code, message);
        } else {
          const branch = `aqua/${submission.slug}-${Date.now().toString(36)}`;
          await client.createBranch(repository, branch, baseBranch);
          record.writeBranch = branch;
          await storage.savePending(record);
          result = await client.putOnce(repository, path, branch, submission.code, message);
        }
      }

      record.path = path;
      record.commitSha = result.commit.sha;
      record.commitUrl ||= result.content?.html_url || result.commit.html_url;
      // A retry after an optional README error can resume from this successful solution write.
      await storage.savePending(record);
    }
    if (settings.includeReadme && !record.problemReadmeWritten) {
      const targetPath = record.path ?? path;
      const branch = record.writeBranch ?? baseBranch;
      const readmePath = targetPath.replace(/\/[^/]+$/, '/README.md');
      const file = await client.file(repository, readmePath, branch).catch(() => null);
      await client.put(repository, readmePath, branch, readme(submission, targetPath), message, file?.sha);
      record.problemReadmeWritten = true;
      await storage.savePending(record);
    }
    const completed = { ...record, status: 'success', writeBranch: undefined } as const;
    const prior = record.writeBranch ? [] : await storage.history();
    const progressBranch = record.writeBranch ?? baseBranch;
    await publishProgress(client, destination, localProgress([completed, ...prior], destination), progressBranch);
    if (record.writeBranch && !record.commitUrl?.includes('/pull/')) {
      await updateProgressReadme(client, destination, progressBranch).catch(() => {});
      const pr = await client.createPr(repository, message, record.writeBranch, baseBranch);
      record.commitUrl = pr.html_url;
    }
  } catch (error) {
    const detail = error instanceof Error ? error.message : 'Sync failed';
    await storage.savePending({ ...record, status: 'pending', error: detail });
    await storage.add({ ...record, status: 'failed', error: detail });
    if (settings.notifyFailure) {
      await notify("Aqua couldn't sync", `${submission.title}: ${detail}`).catch(() => {});
    }
    throw error;
  }

  record.status = 'success';
  await storage.add(record);
  await storage.removePending(record.id);
  if (!record.writeBranch) {
    await ensureRepoReady(client, repository, baseBranch, auth.login, settings.rootFolder).catch(() => {});
  }
  if (settings.notifySuccess) {
    await notify('Aqua synced', `Aqua synced ${submission.title} to GitHub.`).catch(() => {});
  }
  return record;
}

async function retryPending(id: string) {
  const record = (await storage.pending()).find(item => item.id === id);
  if (!record) throw new Error('Pending sync not found.');
  const auth = await storage.auth();
  if (!auth) throw new Error('Connect your GitHub account first.');
  return syncPending(record, await storage.settings(), auth);
}

async function retryAllPending(settings: Settings, auth: Auth) {
  if (!settings.autoSync) return;
  for (const record of await storage.pending()) {
    const platform = record.submission.platform || 'leetcode';
    if (settings.enabledPlatforms?.[platform] !== false && matchesSyncDestination(record.destination, auth.login, settings)) {
      await syncPending(record, settings, auth).catch(() => {});
    }
  }
}
const CODING_HOSTS=['leetcode.com','geeksforgeeks.org','codechef.com','hackerrank.com','github.com'];
const isCoding=(url?:string)=>{if(!url)return false;try{const h=new URL(url).hostname;return CODING_HOSTS.some(d=>h===d||h.endsWith(`.${d}`))}catch{return false}};
const updateIcon=(tabId:number,url?:string)=>{try{if(isCoding(url)){chrome.action.setBadgeText({tabId,text:''});chrome.action.setTitle({tabId,title:'Aqua by TechBoy — Active'})}else{chrome.action.setBadgeText({tabId,text:'🔒'});chrome.action.setBadgeBackgroundColor({tabId,color:'#64748b'});chrome.action.setTitle({tabId,title:'Aqua — Privacy Zone (works only on coding sites)'})}}catch{}};
chrome.runtime.onInstalled.addListener(async details => {
  try { await chrome.runtime.setUninstallURL('https://chimataraghuram.github.io/Aqua/uninstall.html'); } catch {}
  if (details.reason === 'install') {
    try { await chrome.tabs.create({ url: chrome.runtime.getURL('welcome.html') }); } catch {}
  }

  await serialize(async () => {
    let settings = await storage.settings();
    if (settings.rootFolder === 'Coding-Solutions') {
      settings = { ...settings, rootFolder: '' };
      await storage.saveSettings(settings);
    }
    const auth = await storage.auth();
    const destination = selectedDestination(auth, settings);
    if (!auth || !destination) return;

    const client = new GitHubClient(auth.token);
    const entries = localProgress(await storage.history(), destination);
    if (entries.length) {
      await publishProgress(client, destination, entries).catch(() => {});
    }
    await ensureRepoReady(client, destination.repository, destination.branch, auth.login, settings.rootFolder).catch(() => {});
  });
});
let updatePending=false;
const tryReloadUpdate=()=>{if(!updatePending)return;chrome.tabs.query({},tabs=>{if(!tabs.some(t=>isCoding(t.url)))chrome.runtime.reload()})};
chrome.runtime.onUpdateAvailable?.addListener(()=>{updatePending=true;tryReloadUpdate()});
chrome.tabs.onRemoved.addListener(()=>{if(updatePending)tryReloadUpdate()});
chrome.tabs.onUpdated.addListener((tabId,info,tab)=>{if(info.url||info.status==='complete'){updateIcon(tabId,tab.url);if(updatePending)tryReloadUpdate()}});
chrome.tabs.onActivated.addListener(({tabId})=>{chrome.tabs.get(tabId,tab=>{if(tab)updateIcon(tabId,tab.url)})});

function selectedDestination(auth: Auth | null, settings: Settings): SyncDestination | undefined {
  if (auth && settings.repository) {
    return { login: auth.login, repository: settings.repository, branch: settings.branch || 'main' };
  }
}

async function updateProgressReadme(client: GitHubClient, destination: SyncDestination, branch = destination.branch) {
  const { login, repository } = destination;
  for (let attempt = 0; ; attempt++) {
    const file = await client.conditionalFile(repository, 'README.md', branch);
    const [shared, catalog] = await Promise.all([
      fetchProgress(client, destination, undefined, branch),
      readSolutionCatalog(client, { ...destination, branch }),
    ]);
    const entries = progressWithCatalog(mergeProgress(shared.entries, localProgress(await storage.history(), destination)), [...catalog.solves.values()]);
    const markdown = repoReadme(login, repository, progressRecords(entries, destination));
    if (file.status === 'found' && file.text === markdown) return;
    try {
      await client.putOnce(repository, 'README.md', branch, markdown, 'docs: update Aqua progress README', file.status === 'found' ? file.sha : undefined);
      return;
    } catch (error) {
      if (!(error instanceof GitHubError) || ![409, 422].includes(error.status) || attempt === 2) throw error;
    }
  }
}

async function ensureRepoReady(client: GitHubClient, repository: string, branch: string, login: string, rootFolder: string) {
  await client.updateRepoAbout(repository, '⚡ Managed & Auto-Synced by Aqua — LeetCode, GeeksforGeeks, CodeChef & HackerRank solutions', 'https://github.com/chimataraghuram/Aqua').catch(() => {});
  await client.updateTopics(repository, ['leetcode', 'geeksforgeeks', 'codechef', 'hackerrank', 'dsa', 'competitive-programming']).catch(() => {});
  await updateProgressReadme(client, { login, repository, branch });
  const prefix = rootFolder ? rootFolder.replace(/\/+$/, '') + '/' : '';
  for (const platform of ['LeetCode', 'GeeksforGeeks', 'CodeChef', 'HackerRank']) {
    const path = prefix + platform + '/.gitkeep';
    if (!(await client.file(repository, path, branch).catch(() => null))) {
      await client.put(repository, path, branch, '', 'chore: initialize platform folder');
    }
  }
}

async function refreshProgress() {
  const [auth, settings] = await Promise.all([storage.auth(), storage.settings()]);
  const destination = selectedDestination(auth, settings);
  if (!auth || !destination) throw new Error('Connect GitHub and select a repository first.');
  const key = progressKey(destination);
  const client = new GitHubClient(auth.token);
  const cached = await storage.progress(key);
  const [snapshot, discovered] = await Promise.all([
    fetchProgress(client, destination, cached),
    readSolutionCatalog(client, destination).then(result => [...result.solves.values()]).catch(() => undefined),
  ]);
  let local = localProgress(await storage.history(), destination);
  const catalog = discovered ?? cached?.catalog ?? [];
  if (!discovered && !catalog.length && !snapshot.entries.length && !local.length) {
    throw new Error('GitHub could not verify the repository inventory.');
  }
  const remoteIds = new Set(snapshot.entries.map(entry => entry.id));
  if (local.some(entry => !remoteIds.has(entry.id))) {
    // Publish prior successful local solves during the first refresh after an upgrade.
    const published = await serialize(async () => {
      const currentAuth = await storage.auth();
      const active = selectedDestination(currentAuth, await storage.settings());
      if (currentAuth?.token !== auth.token || !active || progressKey(active) !== key) return undefined;
      local = localProgress(await storage.history(), destination);
      return publishProgress(client, destination, local);
    }).catch(() => undefined);
    if (published) {
      await storage.saveProgress(key, { entries: published, catalog }).catch(() => {});
      return { key, progress: progressRecords(progressWithCatalog(published, catalog), destination), added: Math.max(0, published.length - (cached?.entries.length ?? 0)) };
    }
  }
  await storage.saveProgress(key, { ...snapshot, catalog }).catch(() => {});
  return {
    key,
    progress: progressRecords(progressWithCatalog(mergeProgress(snapshot.entries, local), catalog), destination),
    added: Math.max(0, snapshot.entries.length - (cached?.entries.length ?? 0)),
  };
}

async function handleMessage(message: Message, sender: chrome.runtime.MessageSender): Promise<unknown> {
  switch (message.type) {
    case 'GET_STATE': {
      const [settings, auth, history, pending] = await Promise.all([
        storage.settings(), storage.auth(), storage.history(), storage.pending(),
      ]);
      const destination = selectedDestination(auth, settings);
      const key = destination && progressKey(destination);
      const cached = key ? await storage.progress(key) : undefined;
      const progress = destination
        ? progressRecords(progressWithCatalog(mergeProgress(cached?.entries ?? [], localProgress(history, destination)), cached?.catalog ?? []), destination)
        : [];
      return { settings, auth, history, pending, progress, progressKey: key, githubConnection: await githubConnectionState() };
    }
    case 'REFRESH_PROGRESS':
    case 'SYNC_FROM_GITHUB':
      return refreshProgress();
    case 'CHECK_PROBLEM': {
      if (typeof message.url !== 'string' || !problemFromUrl(message.url)) return {};
      const [auth, settings] = await Promise.all([storage.auth(), storage.settings()]);
      const destination = selectedDestination(auth, settings);
      if (!auth || !destination) return {};
      const existing = await existingSolution(new GitHubClient(auth.token), destination, message.url);
      return existing?.confirmed ? { commitUrl: solutionUrl(destination, existing.path) } : {};
    }
    case 'SAVE_SETTINGS':
      return serialize(async () => {
        const { settings } = message;
        await storage.saveSettings(settings);
        const auth = await storage.auth();
        if (auth && settings.repository) {
          const client = new GitHubClient(auth.token);
          await ensureRepoReady(client, settings.repository, settings.branch || 'main', auth.login, settings.rootFolder).catch(() => {});
          await retryAllPending(settings, auth);
        }
        return { ok: true };
      });
    case 'CONNECT_GITHUB': {
      const settings = await storage.settings();
      const hubTab = sender.url?.startsWith(chrome.runtime.getURL('options.html')) ? sender.tab?.id : undefined;
      return startGitHubConnection(settings.githubClientId || defaults.githubClientId, hubTab);
    }
    case 'CONNECT_PAT': {
      const token = message.token.trim();
      if (!token) throw new Error('Enter a GitHub Personal Access Token.');
      const { login } = await new GitHubClient(token).user();
      const auth = { token, login };
      await cancelGitHubConnection();
      await serialize(() => storage.saveAuth(auth));
      return { auth };
    }
    case 'DISCONNECT_GITHUB':
      await cancelGitHubConnection();
      await serialize(() => storage.saveAuth(null));
      return { ok: true };
    case 'GET_REPOS': {
      const auth = await storage.auth();
      if (!auth) throw new Error('Connect your GitHub account first.');
      return new GitHubClient(auth.token).repos();
    }
    case 'CREATE_REPO':
      return serialize(async () => {
        const auth = await storage.auth();
        if (!auth) throw new Error('Connect your GitHub account first.');
        const repo = await new GitHubClient(auth.token).createRepo(message.name, message.isPrivate);
        const settings = await storage.settings();
        await storage.saveSettings({ ...settings, repository: repo.full_name, branch: repo.default_branch });
        return repo;
      });
    case 'GET_BRANCHES': {
      const auth = await storage.auth();
      if (!auth) throw new Error('Connect your GitHub account first.');
      return new GitHubClient(auth.token).branches(message.repository);
    }
    case 'SYNC':
      return serialize(() => sync(message.submission));
    case 'RETRY':
      return serialize(() => retryPending(message.id));
    case 'CLEAR_PENDING':
      await serialize(() => storage.clearPending());
      return { ok: true };
    case 'CREATE_GIST': {
      const auth = await storage.auth();
      if (!auth) throw new Error('Connect your GitHub account first.');
      const { submission } = message;
      const filename = `${submission.slug}.${submission.language || 'txt'}`;
      const gist = await new GitHubClient(auth.token).createGist(
        filename, submission.code || `// ${submission.title}`, `Aqua: ${submission.title}`,
      );
      return { url: gist.html_url };
    }
    case 'SUBMISSION_ACCEPTED':
    case 'LEETCODE_ACCEPTED':
      return serialize(async () => {
        const settings = await storage.settings();
        const platform = message.submission.platform || 'leetcode';
        if (settings.enabledPlatforms?.[platform] === false) return { status: 'disabled' };
        if (!settings.autoSync) return { status: 'paused' };
        return sync(message.submission);
      });
  }
}

chrome.runtime.onMessage.addListener((raw, sender, respond) => {
  if (!isMessage(raw)) {
    respond({ error: 'Invalid message' });
    return;
  }
  handleMessage(raw, sender).then(respond, error => {
    respond({ error: error instanceof Error ? error.message : 'Unexpected error' });
  });
  return true;
});
