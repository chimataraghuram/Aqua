export type Platform = 'leetcode' | 'geeksforgeeks' | 'codechef' | 'hackerrank';

export interface Settings {
  githubClientId: string;
  repository?: string;
  branch?: string;
  rootFolder: string;
  platformFolders: boolean;
  enabledPlatforms: Record<Platform, boolean>;
  includeId: boolean;
  includeReadme: boolean;
  languageFolders: boolean;
  difficultyFolders: boolean;
  autoSync: boolean;
  commitTemplate: string;
  notifySuccess: boolean;
  notifyFailure: boolean;
  debug: boolean;
  darkMode?: boolean;
  liquidGlass?: boolean;
}

export interface Submission {
  platform?: Platform;
  title: string;
  slug: string;
  url: string;
  id?: string;
  difficulty?: string;
  tags?: string[];
  description?: string;
  language: string;
  code: string;
  runtime?: string;
  memory?: string;
  timestamp: number;
}

export interface SyncRecord {
  id: string;
  submission: Submission;
  status: 'success' | 'failed' | 'pending' | 'skipped';
  path?: string;
  commitSha?: string;
  commitUrl?: string;
  error?: string;
  timestamp: number;
  destination?: SyncDestination;
  writeBranch?: string;
  problemReadmeWritten?: boolean;
}

export interface SyncDestination {
  login: string;
  repository: string;
  branch: string;
}

export function matchesSyncDestination(
  destination: SyncDestination | undefined,
  login: string | undefined,
  settings: Pick<Settings, 'repository' | 'branch'>,
): boolean {
  return Boolean(
    destination && login && settings.repository &&
    destination.login.toLowerCase() === login.toLowerCase() &&
    destination.repository.toLowerCase() === settings.repository.toLowerCase() &&
    destination.branch === settings.branch
  );
}

export interface Auth {
  token: string;
  login: string;
}

export type GitHubConnectionState =
  | { status: 'idle' }
  | { status: 'pending'; userCode: string }
  | { status: 'error'; error: string };

export const defaults: Settings = {
  githubClientId: 'Ov23lie7mYIZfnbEPDsK',
  rootFolder: '',
  platformFolders: true,
  enabledPlatforms: {
    leetcode: true,
    geeksforgeeks: true,
    codechef: true,
    hackerrank: true,
  },
  includeId: true,
  includeReadme: true,
  languageFolders: false,
  difficultyFolders: false,
  autoSync: true,
  commitTemplate: 'feat({platform}): add {problem} solution',
  notifySuccess: true,
  notifyFailure: true,
  debug: false,
};

export type Message =
  | { type: 'GET_STATE' }
  | { type: 'REFRESH_PROGRESS' }
  | { type: 'CHECK_PROBLEM'; url: string }
  | { type: 'SAVE_SETTINGS'; settings: Settings }
  | { type: 'CONNECT_GITHUB' }
  | { type: 'CONNECT_PAT'; token: string }
  | { type: 'DISCONNECT_GITHUB' }
  | { type: 'GET_REPOS' }
  | { type: 'CREATE_REPO'; name: string; isPrivate: boolean; includeReadme?: boolean }
  | { type: 'GET_BRANCHES'; repository: string }
  | { type: 'SYNC'; submission: Submission }
  | { type: 'RETRY'; id: string }
  | { type: 'CLEAR_PENDING' }
  | { type: 'SYNC_FROM_GITHUB' }
  | { type: 'CREATE_GIST'; submission: Submission }
  | { type: 'SUBMISSION_ACCEPTED'; submission: Submission }
  | { type: 'LEETCODE_ACCEPTED'; submission: Submission };

export const isMessage = (x: unknown): x is Message =>
  !!x &&
  typeof x === 'object' &&
  typeof (x as { type?: unknown }).type === 'string' &&
  [
    'GET_STATE',
    'REFRESH_PROGRESS',
    'CHECK_PROBLEM',
    'SAVE_SETTINGS',
    'CONNECT_GITHUB',
    'CONNECT_PAT',
    'DISCONNECT_GITHUB',
    'GET_REPOS',
    'CREATE_REPO',
    'GET_BRANCHES',
    'SYNC',
    'RETRY',
    'CLEAR_PENDING',
    'SYNC_FROM_GITHUB',
    'CREATE_GIST',
    'SUBMISSION_ACCEPTED',
    'LEETCODE_ACCEPTED',
  ].includes((x as { type: string }).type);
