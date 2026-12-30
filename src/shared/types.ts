export type Platform = 'leetcode' | 'geeksforgeeks' | 'codechef' | 'hackerrank' | 'codeforces' | 'code360' | 'takeuforward' | 'neetcode';

export interface Settings {
  githubClientId: string;
  repository?: string;
  branch?: string;
  rootFolder: string;
  platformFolders: boolean;
  enabledPlatforms: Partial<Record<Platform, boolean>>;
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
  /** Verified GitHub repository id, used to survive a safe repository rename. */
  repositoryId?: number;
  /** Last verified default branch; an explicitly selected branch is never moved automatically. */
  defaultBranch?: string;
  /** True when the user explicitly selected the linked branch. */
  branchExplicit?: boolean;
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
  /** How the timestamp was obtained. Legacy records omit this field. */
  timestampKind?: 'verified-acceptance' | 'live-observed' | 'capture-estimate' | 'unavailable';
  /** Platform-authoritative acceptance time, when exposed by the platform. */
  acceptanceTimestamp?: number;
  /** Local time at which Aqua captured the verdict/submission. */
  capturedAt?: number;
  /** Canonical internal identity for dialect-sensitive languages (for example SQL:mysql). */
  dialectIdentity?: string;
  /** Provenance for recovered difficulty metadata; absent means platform/user supplied. */
  difficultySource?: 'aqua-registry';
}

/** Returns an activity date for authoritative or directly observed live data. */
export function acceptedTimestamp(submission: Pick<Submission, 'timestamp' | 'timestampKind' | 'acceptanceTimestamp'>): number {
  if (submission.timestampKind === 'capture-estimate' || submission.timestampKind === 'unavailable') return 0;
  const value = submission.acceptanceTimestamp ?? submission.timestamp;
  return Number.isFinite(value) && value > 0 ? value : 0;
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
  /** Machine-readable result retained for bounded local diagnostics. */
  syncOutcome?: SyncOutcomeCode;
  recoveryClass?: SyncRecoveryClass;
  /** Last repository outcome confirmed before a later failure (never source/credential data). */
  lastConfirmedOutcome?: SyncOutcomeCode;
  /** Set once a dialect-aware path has been resolved; retries must reuse it. */
  pathResolved?: boolean;
  dialectIdentity?: string;
}

/** Stable, non-sensitive outcome codes shared by the background and content layers. */
export type SyncOutcomeCode =
  | 'uploaded' | 'already-synced' | 'retryable-network' | 'rate-limited'
  | 'authentication-required' | 'repository-access' | 'destination-mismatch'
  | 'concurrent-conflict' | 'invalid-source' | 'unverified-acceptance'
  | 'capture-disabled' | 'unsupported-submission' | 'contest-restricted' | 'unknown-failure';

export type SyncRecoveryClass = 'automatic-retry' | 'retry-after-delay' | 'user-action' | 'ineligible' | 'resolved';

export interface SyncDestination {
  login: string;
  repository: string;
  branch: string;
}

/** Source captured from a user-initiated regular Codeforces practice submission. */
export interface CodeforcesPendingSubmission {
  id: string;
  platform: 'codeforces';
  account?: string;
  contestId: string;
  problemIndex: string;
  problemId: string;
  title: string;
  problemUrl: string;
  language: string;
  languageId?: string;
  code: string;
  capturedAt: number;
  tabId?: number;
  participation: 'regular-practice';
  state: 'awaiting-verdict';
  attempts: number;
  retryAt?: number;
  expiresAt: number;
}

export interface CodeforcesStatusCandidate {
  submissionId: string;
  account?: string;
  contestId: string;
  problemIndex: string;
  language: string;
  languageId?: string;
  verdict?: string;
  waiting?: string;
  submittedAt: number;
}

export interface ContestSubmissionContext {
  contestId: string;
  contestName?: string;
  participation: 'active-contest' | 'completed-contest' | 'virtual' | 'private' | 'unknown';
  evidence: 'platform-marker';
  capturePermitted: boolean;
  externalPublicationPermitted: false;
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
    codeforces: true,
    code360: true,
    takeuforward: true,
    neetcode: true,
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
  | { type: 'GET_SETUP_STATE'; includeAchievements?: boolean }
  | { type: 'REFRESH_PROGRESS' }
  | { type: 'CHECK_DESTINATION'; restore?: boolean }
  | { type: 'CLAIM_RELEASE'; surface: 'aqua' | 'popup' }
  | { type: 'OPEN_SYNC_RECOVERY'; target: SyncRecovery }
  | { type: 'OPEN_WELCOME_POPUP' }
  | { type: 'REFRESH_TOOLBAR'; tabId: number }
  | { type: 'GET_CAPTURE_STATE' }
  | { type: 'CLAIM_ACHIEVEMENT'; visible: boolean }
  | { type: 'ACK_ACHIEVEMENT'; id: string }
  | { type: 'RELEASE_ACHIEVEMENT'; id: string }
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
  | { type: 'LEETCODE_ACCEPTED'; submission: Submission }
  | { type: 'CONTEST_SUBMISSION_ACCEPTED'; submission: Submission; context: ContestSubmissionContext; destinationKey?: string }
  | { type: 'CODEFORCES_CAPTURED'; pending: CodeforcesPendingSubmission }
  | { type: 'CODEFORCES_STATUS'; candidates: CodeforcesStatusCandidate[] };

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
    platformKeys.every(key => key === 'codeforces' || typeof enabled[key] === 'boolean') &&
    (value.repository === undefined || value.repository === '' || repositoryName(value.repository)) &&
    ['branch', 'rootFolder'].every(key => optionalString(value[key])) &&
    ['darkMode', 'liquidGlass', 'seasonalThemes', 'branchExplicit'].every(key => value[key] === undefined || typeof value[key] === 'boolean') &&
    (value.defaultBranch === undefined || nonempty(value.defaultBranch)) &&
    (value.repositoryId === undefined || typeof value.repositoryId === 'number' && Number.isSafeInteger(value.repositoryId) && value.repositoryId > 0);
}

function isSubmission(value: unknown): value is Submission {
  return object(value) &&
    ['title', 'slug', 'url', 'language', 'code'].every(key => nonempty(value[key])) &&
    ['title', 'slug', 'url', 'language'].every(key => String(value[key]).length <= 4096) &&
    String(value.code).length <= 512 * 1024 &&
    ['id', 'difficulty', 'runtime', 'memory'].every(key => optionalString(value[key])) &&
    (value.tags === undefined || Array.isArray(value.tags) && value.tags.every(nonempty)) &&
    (value.platform === undefined || typeof value.platform === 'string' && platformKeys.includes(value.platform)) &&
    typeof value.timestamp === 'number' && Number.isFinite(value.timestamp) && value.timestamp > 0 &&
    (value.timestampKind === undefined || value.timestampKind === 'verified-acceptance' || value.timestampKind === 'live-observed' || value.timestampKind === 'capture-estimate' || value.timestampKind === 'unavailable') &&
    (value.acceptanceTimestamp === undefined || typeof value.acceptanceTimestamp === 'number' && Number.isFinite(value.acceptanceTimestamp) && value.acceptanceTimestamp > 0) &&
    (value.capturedAt === undefined || typeof value.capturedAt === 'number' && Number.isFinite(value.capturedAt) && value.capturedAt > 0) &&
    (value.dialectIdentity === undefined || nonempty(value.dialectIdentity));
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
    case 'GET_SETUP_STATE':
      return value.includeAchievements === undefined || typeof value.includeAchievements === 'boolean';
    case 'GET_STATE':
    case 'GET_CAPTURE_STATE':
    case 'REFRESH_PROGRESS':
    case 'CONNECT_GITHUB':
    case 'DISCONNECT_GITHUB':
    case 'GET_REPOS':
    case 'CLEAR_PENDING':
      return true;
    case 'CHECK_PROBLEM':
      return nonempty(value.url);
    case 'CLAIM_ACHIEVEMENT':
      return typeof value.visible === 'boolean';
    case 'ACK_ACHIEVEMENT':
    case 'RELEASE_ACHIEVEMENT':
      return nonempty(value.id) && value.id.length <= 512;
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
      return isSubmission(value.submission) && optionalString(value.destinationKey) &&
        (value.destinationKey === undefined || value.destinationKey.length <= 512);
    case 'LEETCODE_ACCEPTED':
      return isSubmission(value.submission);
    case 'CONTEST_SUBMISSION_ACCEPTED': {
      const context = value.context as Partial<ContestSubmissionContext>;
      return isSubmission(value.submission) && optionalString(value.destinationKey) &&
        nonempty(context?.contestId) && context?.evidence === 'platform-marker' &&
        ['active-contest', 'completed-contest', 'virtual', 'private', 'unknown'].includes(context?.participation as string) &&
        context?.capturePermitted === true && context?.externalPublicationPermitted === false;
    }
    case 'CODEFORCES_CAPTURED': {
      const pending = value.pending as Partial<CodeforcesPendingSubmission>;
      return pending?.platform === 'codeforces' && pending.participation === 'regular-practice' &&
        pending.state === 'awaiting-verdict' && nonempty(pending.id) && nonempty(pending.contestId) &&
        nonempty(pending.problemIndex) && nonempty(pending.problemId) && nonempty(pending.title) &&
        nonempty(pending.problemUrl) && nonempty(pending.language) && nonempty(pending.code) &&
        typeof pending.capturedAt === 'number' && Number.isFinite(pending.capturedAt) &&
        typeof pending.expiresAt === 'number' && Number.isFinite(pending.expiresAt) &&
        typeof pending.attempts === 'number' && Number.isInteger(pending.attempts) && pending.attempts >= 0 &&
        (pending.account === undefined || nonempty(pending.account)) &&
        (pending.languageId === undefined || nonempty(pending.languageId)) &&
        (pending.tabId === undefined || (typeof pending.tabId === 'number' && Number.isInteger(pending.tabId) && pending.tabId >= 0));
    }
    case 'CODEFORCES_STATUS':
      return Array.isArray(value.candidates) && value.candidates.length <= 100 && value.candidates.every(candidate => {
        const item = candidate as Partial<CodeforcesStatusCandidate>;
        return nonempty(item.submissionId) && nonempty(item.contestId) && nonempty(item.problemIndex) &&
          nonempty(item.language) && typeof item.submittedAt === 'number' && Number.isFinite(item.submittedAt) &&
          (item.account === undefined || nonempty(item.account)) &&
          (item.languageId === undefined || nonempty(item.languageId)) &&
          (item.verdict === undefined || typeof item.verdict === 'string') &&
          (item.waiting === undefined || typeof item.waiting === 'string');
      });
    default:
      return false;
  }
}
