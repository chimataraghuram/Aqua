import { isMessage, matchesSyncDestination, type Auth, type Message, type Platform, type Settings, type Submission, type SyncRecord } from '../shared/types';
import { storage } from './storage';
import { deviceAuth, GitHubClient } from './github/client';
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
      let targetPath = path;
      let sha = (await client.file(repository, path, baseBranch).catch(() => null))?.sha;
      if (sha && settings.duplicateBehavior === 'skip') {
        record.status = 'skipped';
        await storage.add(record);
        await storage.removePending(record.id);
        return record;
      }
      if (sha && settings.duplicateBehavior === 'version') {
        for (let version = 2; ; version++) {
          const candidate = path.replace(/(\.[^.]+)$/, `-v${version}$1`);
          if (!(await client.file(repository, candidate, baseBranch).catch(() => null))) {
            targetPath = candidate;
            sha = undefined;
            break;
          }
        }
      }

      let result;
      try {
        result = await client.put(repository, targetPath, baseBranch, submission.code, message, sha);
      } catch (error) {
        const putMessage = error instanceof Error ? error.message : String(error);
        if (/401|reconnect|Failed to fetch|NetworkError/i.test(putMessage)) throw error;
        const branch = `aqua/${submission.slug}-${Date.now().toString(36)}`;
        await client.createBranch(repository, branch, baseBranch);
        result = await client.put(repository, targetPath, branch, submission.code, message, sha);
        const pr = await client.createPr(repository, message, branch, baseBranch);
        record.commitUrl = pr.html_url;
        record.writeBranch = branch;
      }

      record.path = targetPath;
      record.commitSha = result.commit.sha;
      record.commitUrl ||= result.content?.html_url || result.commit.html_url;
      // A retry after an optional README error can resume from this successful solution write.
      await storage.savePending(record);
    }
    if (settings.includeReadme) {
      const targetPath = record.path ?? path;
      const branch = record.writeBranch ?? baseBranch;
      const readmePath = targetPath.replace(/\/[^/]+$/, '/README.md');
      const file = await client.file(repository, readmePath, branch).catch(() => null);
      await client.put(repository, readmePath, branch, readme(submission, targetPath), message, file?.sha);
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
  await ensureRepoReady(client, repository, baseBranch, auth.login, settings.rootFolder).catch(() => {});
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
chrome.runtime.onInstalled.addListener(async(details)=>{try{chrome.runtime.setUninstallURL('https://chimataraghuram.github.io/Aqua/uninstall.html')}catch{}if(details?.reason==='install'){try{chrome.tabs.create({url:chrome.runtime.getURL('welcome.html')})}catch{}}let s=await storage.settings();if(s.rootFolder==='Coding-Solutions'){s={...s,rootFolder:''};await storage.saveSettings(s)}const a=await storage.auth();if(a&&s.repository){try{await ensureRepoReady(new GitHubClient(a.token),s.repository,s.branch||'main',a.login,s.rootFolder)}catch{}}});
let updatePending=false;
const tryReloadUpdate=()=>{if(!updatePending)return;chrome.tabs.query({},tabs=>{if(!tabs.some(t=>isCoding(t.url)))chrome.runtime.reload()})};
chrome.runtime.onUpdateAvailable?.addListener(()=>{updatePending=true;tryReloadUpdate()});
chrome.tabs.onRemoved.addListener(()=>{if(updatePending)tryReloadUpdate()});
chrome.tabs.onUpdated.addListener((tabId,info,tab)=>{if(info.url||info.status==='complete'){updateIcon(tabId,tab.url);if(updatePending)tryReloadUpdate()}});
chrome.tabs.onActivated.addListener(({tabId})=>{chrome.tabs.get(tabId,tab=>{if(tab)updateIcon(tabId,tab.url)})});
const ensureRepoReady=async(client:GitHubClient,repo:string,branch:string,login:string,rootFolder:string)=>{try{await client.updateRepoAbout(repo,'⚡ Managed & Auto-Synced by Aqua — LeetCode, GeeksforGeeks, CodeChef & HackerRank solutions','https://github.com/chimataraghuram/Aqua')}catch{}try{await client.updateTopics(repo,['leetcode','geeksforgeeks','codechef','hackerrank','dsa','competitive-programming'])}catch{}const all=await storage.history();let rootSha:string|undefined;try{rootSha=(await client.file(repo,'README.md',branch)).sha}catch{}await client.put(repo,'README.md',branch,repoReadme(login,repo,all),'docs: update Aqua progress README',rootSha);for(const p of ['LeetCode','GeeksforGeeks','CodeChef','HackerRank']){const gk=`${rootFolder?rootFolder.replace(/\/+$/,'')+'/':''}${p}/.gitkeep`;try{await client.file(repo,gk,branch)}catch{await client.put(repo,gk,branch,'','chore: initialize platform folder')}}};
let remoteCheckCache:{key:string;ts:number;val:boolean}|null=null;
const checkRemoteSolvedToday=async(authToken:string,repo:string,branch:string,history:SyncRecord[])=>{const now=new Date();const start=new Date(now.getFullYear(),now.getMonth(),now.getDate()).getTime();if(history.some(r=>r.status==='success'&&r.timestamp>=start))return true;const key=`${repo}:${branch}:${start}`;if(remoteCheckCache&&remoteCheckCache.key===key&&(Date.now()-remoteCheckCache.ts)<60000)return remoteCheckCache.val;const val=await new GitHubClient(authToken).hasCommitSince(repo,branch,new Date(start).toISOString());remoteCheckCache={key,ts:Date.now(),val};return val};

async function handleMessage(message: Message): Promise<unknown> {
  switch (message.type) {
    case 'GET_STATE': {
      const settings = await storage.settings();
      const auth = await storage.auth();
      const history = await storage.history();
      const pending = await storage.pending();
      const remoteSolvedToday = auth && settings.repository
        ? await checkRemoteSolvedToday(auth.token, settings.repository, settings.branch || 'main', history)
        : false;
      return { settings, auth, history, pending, remoteSolvedToday };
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
      const auth = await deviceAuth(settings.githubClientId);
      await serialize(() => storage.saveAuth(auth));
      return { auth };
    }
    case 'CONNECT_PAT': {
      const token = message.token.trim();
      if (!token) throw new Error('Enter a GitHub Personal Access Token.');
      const { login } = await new GitHubClient(token).user();
      const auth = { token, login };
      await serialize(() => storage.saveAuth(auth));
      return { auth };
    }
    case 'DISCONNECT_GITHUB':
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
    case 'SYNC_FROM_GITHUB':
      return serialize(importFromGitHub);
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

async function importFromGitHub() {
  const auth = await storage.auth();
  const settings = await storage.settings();
  const { repository } = settings;
  const branch = settings.branch || 'main';
  if (!auth || !repository) throw new Error('Connect GitHub and select a repository first.');

  const { tree } = await new GitHubClient(auth.token).tree(repository, branch);
  const history = await storage.history();
  const seen = new Set(history.map(({ submission }) => `${submission.platform || 'leetcode'}:${submission.slug}`));
  const platforms: Platform[] = ['leetcode', 'geeksforgeeks', 'codechef', 'hackerrank'];
  let added = 0;
  for (const item of tree) {
    if (item.type !== 'blob') continue;
    const parts = item.path.split('/');
    const file = parts[parts.length - 1];
    if (!file || file === 'README.md' || file === '.gitkeep') continue;
    const platform = parts.map(part => part.toLowerCase()).find(
      (part): part is Platform => platforms.includes(part as Platform),
    );
    if (!platform) continue;
    const folder = parts[parts.length - 2] || file.replace(/\.[^.]+$/, '');
    const slug = folder.replace(/^\d+-/, '');
    const key = `${platform}:${slug}`;
    if (seen.has(key)) continue;
    seen.add(key);
    const timestamp = Date.now();
    await storage.add({
      id: crypto.randomUUID(),
      status: 'success',
      path: item.path,
      timestamp,
      submission: {
        platform, slug, timestamp,
        title: slug.replaceAll('-', ' '),
        url: `https://github.com/${repository}/blob/${branch}/${item.path}`,
        language: file.split('.').pop() || 'text',
        code: '',
      },
    });
    added++;
  }
  return { added };
}

chrome.runtime.onMessage.addListener((raw, _sender, respond) => {
  if (!isMessage(raw)) {
    respond({ error: 'Invalid message' });
    return;
  }
  handleMessage(raw).then(respond, error => {
    respond({ error: error instanceof Error ? error.message : 'Unexpected error' });
  });
  return true;
});
