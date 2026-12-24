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
  /** Show automatic seasonal festival decorations (defaults to true). */
  seasonalThemes: boolean;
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
  syncedAt?: number;
  retryAt?: number | null;
  rateLimitedUntil?: number;
  attempts?: number;
  recovery?: SyncRecovery;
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
  avatarUrl?: string;
  displayName?: string;
  /** Optional OAuth metadata. Legacy installations omit these fields. */
  expiresAt?: number;
  refreshToken?: string;
  refreshTokenExpiresAt?: number;
}

export type SyncRecovery = 'github' | 'repository';

export type GitHubConnectionState =
  | { status: 'idle' }
  | { status: 'pending'; userCode: string; expiresAt: number }
  | { status: 'finishing' }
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
  darkMode: true,
  seasonalThemes: true,
  commitTemplate: 'feat({platform}): add {problem} solution',
  notifySuccess: true,
  notifyFailure: true,
  debug: false,
};

export type Message =
  | { type: 'GET_STATE' }
  | { type: 'GET_SETUP_STATE' }
  | { type: 'REFRESH_PROGRESS' }
  | { type: 'CHECK_DESTINATION'; restore?: boolean }
  | { type: 'CLAIM_RELEASE'; surface: 'aqua' | 'popup' }
  | { type: 'OPEN_SYNC_RECOVERY'; target: SyncRecovery }
  | { type: 'OPEN_WELCOME_POPUP' }
  | { type: 'REFRESH_TOOLBAR'; tabId: number }
  | { type: 'GET_CAPTURE_STATE' }
  | { type: 'CHECK_PROBLEM'; url: string }
  | { type: 'SAVE_SETTINGS'; settings: Settings }
  | { type: 'SAVE_APPEARANCE'; darkMode?: boolean; seasonalThemes?: boolean }
  | { type: 'CONNECT_GITHUB' }
  | { type: 'DISCONNECT_GITHUB' }
  | { type: 'GET_REPOS' }
  | { type: 'CREATE_REPO'; name: string; isPrivate: boolean; includeReadme?: boolean; updateMetadata?: boolean }
  | { type: 'GET_BRANCHES'; repository: string }
  | { type: 'SELECT_REPOSITORY'; repository: string; login: string; defaultBranch?: string; branch?: string; restore?: boolean; updateMetadata?: boolean; confirmation?: string }
  | { type: 'RETRY'; id: string }
  | { type: 'CLEAR_PENDING' }
  | { type: 'SUBMISSION_ACCEPTED'; submission: Submission; destinationKey?: string }
  | { type: 'LEETCODE_ACCEPTED'; submission: Submission };

const object = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);
const nonempty = (value: unknown): value is string => typeof value === 'string' && value.trim().length > 0;
export const formatRepositoryName = (name: string) => name.trim().replace(/\s+/g, '-');
export const validRepositoryName = (name: string) => /^[A-Za-z0-9_.-]{1,100}$/.test(name) && name !== '.' && name !== '..';
const optionalString = (value: unknown) => value === undefined || typeof value === 'string';
const repositoryName = (value: unknown): value is string =>
  typeof value === 'string' && /^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(value);
const platformKeys = Object.keys(defaults.enabledPlatforms);
const settingsKeys = Object.keys(defaults).filter(key => key !== 'enabledPlatforms') as Array<keyof Settings>;

function isSettings(value: unknown): value is Settings {
  if (!object(value) || !object(value.enabledPlatforms)) return false;
  const enabled = value.enabledPlatforms;
  return settingsKeys.every(key => typeof value[key] === typeof defaults[key]) &&
    platformKeys.every(key => typeof enabled[key] === 'boolean') &&
    (value.repository === undefined || value.repository === '' || repositoryName(value.repository)) &&
    ['branch', 'rootFolder'].every(key => optionalString(value[key])) &&
    ['darkMode', 'liquidGlass', 'seasonalThemes'].every(key => value[key] === undefined || typeof value[key] === 'boolean');
}

function isSubmission(value: unknown): value is Submission {
  return object(value) &&
    ['title', 'slug', 'url', 'language', 'code'].every(key => nonempty(value[key])) &&
    ['id', 'difficulty', 'runtime', 'memory'].every(key => optionalString(value[key])) &&
    (value.tags === undefined || Array.isArray(value.tags) && value.tags.every(nonempty)) &&
    (value.platform === undefined || typeof value.platform === 'string' && platformKeys.includes(value.platform)) &&
    typeof value.timestamp === 'number' && Number.isFinite(value.timestamp) && value.timestamp > 0;
}

export function isMessage(value: unknown): value is Message {
  if (!object(value)) return false;
  switch (value.type) {
    case 'REFRESH_TOOLBAR':
      return typeof value.tabId === 'number' && Number.isInteger(value.tabId) && value.tabId >= 0;
    case 'CHECK_DESTINATION':
      return value.restore === undefined || typeof value.restore === 'boolean';
    case 'CLAIM_RELEASE':
      return value.surface === 'aqua' || value.surface === 'popup';
    case 'GET_STATE':
    case 'GET_SETUP_STATE':
    case 'GET_CAPTURE_STATE':
    case 'REFRESH_PROGRESS':
    case 'CONNECT_GITHUB':
    case 'DISCONNECT_GITHUB':
    case 'GET_REPOS':
    case 'CLEAR_PENDING':
      return true;
    case 'CHECK_PROBLEM':
      return nonempty(value.url);
    case 'OPEN_SYNC_RECOVERY':
      return value.target === 'github' || value.target === 'repository';
    case 'OPEN_WELCOME_POPUP':
      return true;
    case 'SAVE_SETTINGS':
      return isSettings(value.settings);
    case 'SAVE_APPEARANCE':
      return (value.darkMode === undefined || typeof value.darkMode === 'boolean') &&
        (value.seasonalThemes === undefined || typeof value.seasonalThemes === 'boolean') &&
        (value.darkMode !== undefined || value.seasonalThemes !== undefined);
    case 'CREATE_REPO':
      return typeof value.name === 'string' && value.name.length <= 512 &&
        typeof value.isPrivate === 'boolean' && (value.updateMetadata === undefined || typeof value.updateMetadata === 'boolean');
    case 'GET_BRANCHES':
      return repositoryName(value.repository);
    case 'SELECT_REPOSITORY':
      return repositoryName(value.repository) && nonempty(value.login) && optionalString(value.defaultBranch) && optionalString(value.confirmation) &&
        (value.branch === undefined || nonempty(value.branch)) && (value.restore === undefined || typeof value.restore === 'boolean') &&
        (value.updateMetadata === undefined || typeof value.updateMetadata === 'boolean');
    case 'RETRY':
      return nonempty(value.id);
    case 'SUBMISSION_ACCEPTED':
      return isSubmission(value.submission) && optionalString(value.destinationKey);
    case 'LEETCODE_ACCEPTED':
      return isSubmission(value.submission);
    default:
      return false;
  }
}
