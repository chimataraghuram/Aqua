import type {Auth} from '../../shared/types';
const api = 'https://api.github.com';

export class GitHubError extends Error {
  constructor(readonly status: number, message: string) {
    super(message);
  }
}

type GitHubFile = { sha: string; content: string };
export type GitTreeEntry = { path: string; sha: string; type: 'blob' | 'tree' | 'commit'; mode: string };
type GitTree = { sha: string; tree: GitTreeEntry[]; truncated: boolean };

function contentsPath(repo: string, path: string) {
  return "/repos/" + repo + "/contents/" + path.split('/').map(encodeURIComponent).join('/');
}

export class GitHubClient {
  constructor(private token: string) {}

  private fetch(path: string, init: RequestInit = {}) {
    return fetch(api + path, {
      ...init,
      headers: {
        Accept: 'application/vnd.github+json',
        'X-GitHub-Api-Version': '2022-11-28',
        Authorization: 'Bearer ' + this.token,
        ...init.headers,
      },
    });
  }

  private check(response: Response) {
    if (response.ok) return;
    const status = response.status;
    if (status === 401) throw new GitHubError(status, 'GitHub (401) ? please reconnect in Options.');
    if (status === 403) {
      throw new GitHubError(status, 'GitHub permission or rate-limit error: ' + (response.headers.get('x-ratelimit-reset') || ''));
    }
    throw new GitHubError(status, 'GitHub API error (' + status + ')');
  }

  private async request<T>(path: string, init?: RequestInit): Promise<T> {
    const response = await this.fetch(path, init);
    this.check(response);
    return response.json() as Promise<T>;
  }

  async repositoryTree(repo: string, ref: string, recursive: boolean, etag?: string) {
    const response = await this.fetch(`/repos/${repo}/git/trees/${encodeURIComponent(ref)}${recursive ? '?recursive=1' : ''}`, {
      headers: etag ? { 'If-None-Match': etag } : undefined,
      signal: AbortSignal.timeout(8000),
    });
    if (response.status === 304) return null;
    this.check(response);
    const tree = await response.json() as GitTree;
    if (!Array.isArray(tree.tree) || typeof tree.sha !== 'string') throw new Error('GitHub did not return a repository tree.');
    return { ...tree, etag: response.headers.get('ETag') ?? undefined };
  }

  async readBlob(repo: string, sha: string) {
    const response = await this.fetch(`/repos/${repo}/git/blobs/${sha}`, {
      headers: { Accept: 'application/vnd.github.raw+json' },
      signal: AbortSignal.timeout(8000),
    });
    this.check(response);
    return response.text();
  }

  async conditionalFile(repo: string, path: string, branch: string, etag?: string) {
    const response = await this.fetch(contentsPath(repo, path) + '?ref=' + encodeURIComponent(branch), {
      headers: {
        Accept: 'application/vnd.github.object+json',
        ...(etag ? { 'If-None-Match': etag } : {}),
      },
      signal: AbortSignal.timeout(8000),
    });
    if (response.status === 304) return { status: 'unchanged' } as const;
    if (response.status === 404) return { status: 'missing' } as const;
    this.check(response);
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
  user(){return this.request<{login:string}>('/user')} repos(){return this.request<Array<{full_name:string;private:boolean;default_branch:string}>>('/user/repos?per_page=100&sort=updated')} createRepo(name:string,isPrivate:boolean){return this.request<{full_name:string;private:boolean;default_branch:string}>('/user/repos',{method:'POST',body:JSON.stringify({name,private:isPrivate,auto_init:true}),headers:{'Content-Type':'application/json'}})} updateRepoAbout(repo:string,description:string,homepage:string){return this.request(`/repos/${repo}`,{method:'PATCH',body:JSON.stringify({description,homepage}),headers:{'Content-Type':'application/json'}})} updateTopics(repo:string,names:string[]){return this.request(`/repos/${repo}/topics`,{method:'PUT',body:JSON.stringify({names}),headers:{'Content-Type':'application/json'}})} async createBranch(repo:string,branch:string,fromBranch:string){const ref=await this.request<{object:{sha:string}}>(`/repos/${repo}/git/ref/heads/${encodeURIComponent(fromBranch)}`);return this.request(`/repos/${repo}/git/refs`,{method:'POST',body:JSON.stringify({ref:`refs/heads/${branch}`,sha:ref.object.sha}),headers:{'Content-Type':'application/json'}})} createPr(repo:string,title:string,head:string,base:string){return this.request<{html_url:string}>(`/repos/${repo}/pulls`,{method:'POST',body:JSON.stringify({title,head,base,body:'Auto-synced by Aqua by TechBoy'}),headers:{'Content-Type':'application/json'}})} createGist(filename:string,content:string,description:string){return this.request<{html_url:string}>('/gists',{method:'POST',body:JSON.stringify({description,public:false,files:{[filename]:{content}}}),headers:{'Content-Type':'application/json'}})} branches(repo:string){return this.request<Array<{name:string}>>(`/repos/${repo}/branches?per_page=100`)} file(repo:string,path:string,branch:string){return this.request<{sha:string;content:string}>(`/repos/${repo}/contents/${path.split('/').map(encodeURIComponent).join('/')}?ref=${encodeURIComponent(branch)}`)}
  putOnce(repo: string, path: string, branch: string, content: string, message: string, sha?: string) {
    return this.request<{ commit: { sha: string; html_url?: string }; content?: { html_url?: string } }>(
      contentsPath(repo, path),
      {
        method: 'PUT',
        body: JSON.stringify({ message, content: btoa(unescape(encodeURIComponent(content))), branch, sha }),
        headers: { 'Content-Type': 'application/json' },
      },
    );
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

export async function deviceAuth(clientId:string):Promise<Auth>{if(!clientId)throw new Error('Add your GitHub OAuth client ID in Settings first.');const start=await fetch('https://github.com/login/device/code',{method:'POST',headers:{Accept:'application/json','Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams({client_id:clientId,scope:'repo'})});const d=await start.json() as {device_code?:string;verification_uri?:string;user_code?:string;interval?:number;error?:string};if(!d.device_code||!d.verification_uri)throw new Error(d.error||'Could not start GitHub authentication.');await chrome.runtime.sendMessage({type:'DEVICE_CODE',userCode:d.user_code}).catch(()=>{});chrome.notifications.create({type:'basic',iconUrl:'icon128.png',title:'Aqua — GitHub Device Code',message:'Code ' + d.user_code + ' copied! Press Ctrl+V on GitHub.',requireInteraction:true});chrome.tabs.create({url:d.verification_uri+'?user_code='+encodeURIComponent(d.user_code||'')});const until=Date.now()+900000;while(Date.now()<until){await new Promise(r=>setTimeout(r,(d.interval||5)*1000));const response=await fetch('https://github.com/login/oauth/access_token',{method:'POST',headers:{Accept:'application/json','Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams({client_id:clientId,device_code:d.device_code,grant_type:'urn:ietf:params:oauth:grant-type:device_code'})});const x=await response.json() as {access_token?:string;error?:string};if(x.access_token){const login=(await new GitHubClient(x.access_token).user()).login;return {token:x.access_token,login}}if(x.error&&!['authorization_pending','slow_down'].includes(x.error))throw new Error('GitHub authorization was not completed.')}throw new Error('GitHub authorization timed out.');}
