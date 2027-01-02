import { popupContext, resolvePopupContext } from '../shared/popup-context';
import { setToolbarIcon } from '../shared/toolbar-icon';
import { acceptedTimestamp, defaults, formatRepositoryName, isMessage, matchesSyncDestination, validRepositoryName, type Auth, type CodeforcesStatusCandidate, type ContestSubmissionContext, type Message, type Settings, type Submission, type SyncDestination, type SyncRecord } from '../shared/types';
import { storage, trustedStorage } from './storage';
import { GitHubClient, GitHubError } from './github/client';
import { disconnectGitHub, githubConnectionState, isGitHubConnectionBusy, startGitHubConnection, verificationNotificationId } from './github/connect';
import { fetchProgress, localProgress, mergeProgress, progressKey, progressRecords, publishProgress, solutionUrl, type ProgressEntry } from './progress';
import { findCatalogProblem, problemFromUrl, problemId, progressWithCatalog, readSolutionCatalog } from './catalog';
import { organizationPlan } from './organize';
import { retrySchedule, syncFailure } from './retry';
import { dialectSpecificPath } from './sql-path';
import { shouldReplaceExistingSolution } from './versioning';
import { createSubmissionJournalEntry, retainedSourceRecoveryEntries, transitionSubmissionJournal } from '../shared/submission-journal';
import type { ContestHeldSubmission } from '../shared/contest-release';
import { aquaChromeWebStoreUrl, commitMessage, languageLabel, platformLabel, portfolioMetadata, portfolioMetadataPath, readme, repoReadme, mergeManagedReadme, README_LEGACY_BACKUP_PATH, safePath, solutionPath, type PortfolioProfile } from '../shared/utils';
import { activityPath, activitySvg, codingActivity } from '../shared/activity';
import { achievementDefinition, achievementSnapshot, baselineAchievements, nextMilestones, type AchievementBackup, type StoredAchievement } from '../shared/achievements';
import { progressStats } from '../shared/progress-stats';
import { repositoryPortfolioAssets } from './portfolio-assets';
import { AQUA_REPOSITORY_MANIFEST_PATH, isAquaRepositoryManifest, serializeAquaRepositoryManifest } from '../shared/aqua-repository-data';
import { generateSolvedCatalog, type GeneratedCatalog } from '../shared/catalog-generator';
import {
  ACTIVITY_PATHS,
  HERO_HEADER_PATHS,
  MILESTONES_PATHS,
  OVERVIEW_PATHS,
  PORTFOLIO_DIFFICULTY_PATHS,
  PORTFOLIO_LANGUAGES_PATHS,
  PORTFOLIO_OVERVIEW_PATHS,
  PLATFORMS_PATHS,
  README_PLATFORM_REGISTRY,
  README_SIZE_BUDGET_BYTES,
  TOPICS_LANGUAGES_PATHS,
  aggregateTopicsAndLanguages,
  gitBlobSha,
  renderActivitySvg,
  renderHeroHeaderSvg,
  renderPortfolioDifficultySvg,
  renderPortfolioLanguagesSvg,
  renderPortfolioOverviewSvg,
  renderPortfolioDifficultySvg,
  renderPortfolioLanguagesSvg,
  renderPortfolioOverviewSvg,
  languageIdentity,
} from '../shared/readme-theme';

const isAquaProject = (repository?: string) => repository?.toLowerCase() === 'chimataraghuram/aqua';
const protectedRepoError = 'The Aqua project repository is protected. Choose a repository for your coding solutions.';

function requireWritableRepository(repo: { archived?: boolean; permissions?: { push?: boolean } }) {
  if (repo.archived || repo.permissions?.push === false) {
    throw new GitHubError(403, 'Aqua needs write access to an active repository. Check GitHub permissions or choose another repository.');
  }
}

const notify = async (title: string, message: string) =>
  chrome.notifications.create({ type: 'basic', iconUrl: 'assets/icons/icon128.png', title, message });
chrome.notifications.onClicked.addListener(id => {
  if (id !== verificationNotificationId) void chrome.runtime.openOptionsPage();
});

let syncQueue: Promise<unknown> = Promise.resolve();
let queuedWrites = 0;
let activeMessages = 0;

function serialize<T>(operation: () => Promise<T>): Promise<T> {
  queuedWrites++;
  const result = syncQueue.then(operation).finally(() => {
    queuedWrites--;
    void tryReloadUpdate();
  });
  syncQueue = result.catch(() => {});
  return result;
}

async function sync(submission: Submission) {
  if (!submission.code.trim() || submission.code.length > 512 * 1024) {
    throw new Error('Invalid source. Aqua did not queue this submission.');
  }
  const settings = await storage.settings();
  const auth = await storage.auth();
  if (!auth) throw new Error('Connect your GitHub account first.');
  if (!settings.repository || !settings.branch) {
    throw new Error('Select a GitHub repository and branch first.');
  }
  if (isAquaProject(settings.repository)) throw new Error(protectedRepoError);

  const destination = { login: auth.login, repository: settings.repository, branch: settings.branch };
  const journal = createSubmissionJournalEntry({ submission, destination });
  await storage.saveSubmissionJournal(journal);
  const record: SyncRecord = {
    id: journal.id,
    submission,
    status: 'pending',
    timestamp: Date.now(),
    path: solutionPath(submission, settings),
    destination,
    dialectIdentity: languageIdentity(submission.language).startsWith('sql:') ? languageIdentity(submission.language) : undefined,
    pathResolved: false,
  };
  await storage.saveSubmissionJournal(transitionSubmissionJournal(journal, 'ready'));
  const persisted = await storage.savePending(record);
  return syncPending(persisted, settings, auth);
}

const normalizeCodeforcesLanguage = (value: string) => value.toLowerCase()
  .replace(/\([^)]*\)/g, '').replace(/\s+/g, ' ').trim()
  .replace(/\b(?:gnu\s*)?(?:c\+\+|g\+\+)\s*\d*/g, 'c++').replace(/\bpython\s*\d+\b/g, 'python')
  .replace(/\bjava\s*\d+\b/g, 'java');

function codeforcesVerdictIsAccepted(candidate: CodeforcesStatusCandidate) {
  // Codeforces localises/rebrands the visible label (for example, Happy New Year!);
  // only the machine-readable attributes are trusted.
  return candidate.verdict === 'OK' && candidate.waiting === 'false';
}

async function processCodeforcesStatus(candidates: CodeforcesStatusCandidate[]) {
  const pending = await storage.codeforcesPending();
  const accepted = candidates.filter(codeforcesVerdictIsAccepted)
    .filter(candidate => candidate.submissionId && candidate.submittedAt > 0);
  let matched = 0;
  for (const candidate of accepted) {
    const matches = pending.filter(item => item.contestId === candidate.contestId &&
      item.problemIndex.toLowerCase() === candidate.problemIndex.toLowerCase() &&
      normalizeCodeforcesLanguage(item.language) === normalizeCodeforcesLanguage(candidate.language) &&
      (!item.account || !candidate.account || item.account.toLowerCase() === candidate.account.toLowerCase()) &&
      candidate.submittedAt >= item.capturedAt - 30_000 && candidate.submittedAt <= item.expiresAt);
    // Never choose the latest row or guess between simultaneous submissions.
    if (matches.length !== 1) continue;
    const item = matches[0];
    const submission: Submission = {
      platform: 'codeforces', title: item.title, slug: item.problemId, id: candidate.submissionId,
      url: item.problemUrl, language: item.language, code: item.code, timestamp: candidate.submittedAt,
      acceptanceTimestamp: candidate.submittedAt, timestampKind: 'verified-acceptance', capturedAt: item.capturedAt,
    };
    try {
      await sync(submission);
      await storage.removeCodeforcesPending(item.id);
      matched++;
    } catch {
      const current = await storage.codeforcesPending();
      const latest = current.find(record => record.id === item.id);
      if (latest) {
        const attempts = latest.attempts + 1;
        await storage.saveCodeforcesPending({ ...latest, attempts, retryAt: Date.now() + Math.min(60 * 60_000, attempts * 30_000) });
      }
    }
  }
  return { matched };
}

type ExistingSolution = { path: string; confirmed: boolean; sha?: string; identical?: boolean; timestamp?: number; timestampKind?: 'verified-acceptance' | 'live-observed' | 'capture-estimate' | 'unavailable' };

async function existingSolution(client: GitHubClient, destination: SyncDestination, url: string, path?: string, source?: string): Promise<ExistingSolution | undefined> {
  const problem = problemFromUrl(url);
  const sameLanguage = (entry: { language: string; path: string }) => !path ||
    (path.endsWith('.txt') && entry.path.endsWith('.txt') ? path.split('/').at(-1) === entry.path.split('/').at(-1) :
      languageIdentity(entry.language) === languageIdentity(languageLabel(undefined, path)));
  if (problem) {
    const key = problemId(problem);
    const progress = await fetchProgress(client, destination);
    const entry = progress.entries.find(item => problemId(item) === key && sameLanguage(item));
    if (entry) {
      const file = await client.conditionalFile(destination.repository, entry.path, destination.branch);
      // A progress row alone is not proof that the file still exists. A
      // confirmed missing blob must be allowed to be recreated only by the
      // current accepted submission, rather than being reported Already Solved.
      if (file.status === 'found') return { path: entry.path, confirmed: true, sha: file.sha, identical: source !== undefined && file.text === source, timestamp: entry.timestamp, timestampKind: entry.timestampKind };
      // Legacy progress had no provenance marker and may point to a file that
      // GitHub's contents endpoint cannot read during a transient/catalog
      // migration. Keep that conservative behaviour; newly written records
      // with explicit provenance are eligible for verified deletion recovery.
      if (!entry.timestampKind) return { path: entry.path, confirmed: true, timestamp: entry.timestamp, timestampKind: entry.timestampKind };
      // Continue to the repository tree/catalog. If it also cannot prove the
      // path exists, the current accepted submission may recreate it.
    }
  }
  const catalog = await readSolutionCatalog(client, destination);
  const entry = problem && await findCatalogProblem(client, destination, catalog, problem);
  if (entry && sameLanguage(entry)) {
    // The tree listing is a verified existence check and is also the source
    // of legacy/imported catalog entries. Prefer its SHA so a mocked or
    // transient contents lookup cannot turn a known file into a false
    // deletion; a later tree refresh still detects an actual deletion.
    const listed = catalog.files.get(entry.path);
    const file = await client.conditionalFile(destination.repository, entry.path, destination.branch);
    if (file.status === 'found') return { path: entry.path, confirmed: true, sha: file.sha, identical: source !== undefined && file.text === source, timestamp: entry.timestamp };
    return listed ? { path: entry.path, confirmed: true, timestamp: entry.timestamp } :
      (!entry.timestampKind ? { path: entry.path, confirmed: true, timestamp: entry.timestamp } : undefined);
  }
  if (path && catalog.occupied.has(path)) {
    const file = await client.conditionalFile(destination.repository, path, destination.branch);
    return file.status === 'found' ? { path, confirmed: false, sha: file.sha, identical: source !== undefined && file.text === source } : { path, confirmed: false };
  }
}

async function skipExisting(record: SyncRecord, destination: SyncDestination, found: { path: string; confirmed: boolean }) {
  await storage.removePending(record.id);
  return {
    id: record.id,
    status: 'skipped',
    reason: found.confirmed ? 'already-solved' : 'path-in-use',
    outcome: found.confirmed ? 'already-synced' as const : 'unknown-failure' as const,
    recoveryClass: 'resolved' as const,
    commitUrl: solutionUrl(destination, found.path),
  } as const;
}

const isSqlSubmission = (submission: Submission) => languageIdentity(submission.language).toLowerCase().startsWith('sql:') ||
  /\b(?:sql|mysql|postgres(?:ql)?|m(?:icrosoft )?sql server|oracle(?: sql)?|sqlite|pl\/sql|t-sql)\b/i.test(submission.language);

async function allocateSqlPath(client: GitHubClient, destination: SyncDestination, basePath: string, submission: Submission) {
  const catalog = await readSolutionCatalog(client, destination);
  return dialectSpecificPath(basePath, submission.language, catalog.occupied);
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
  if ((record.rateLimitedUntil ?? 0) > Date.now()) {
    throw new GitHubError(429, 'GitHub is limiting requests. Aqua will retry after the limit resets.');
  }
  if (isAquaProject(repository)) throw new Error(protectedRepoError);
  const { submission } = record;
  const journal = (await storage.submissionJournal()).find(item => item.id === record.id);
  if (journal && journal.state !== 'synchronising') {
    const ready = journal.state === 'recovery-required' ? transitionSubmissionJournal(journal, 'ready') : journal;
    await storage.saveSubmissionJournal(transitionSubmissionJournal(ready, 'synchronising'));
  }
  const client = new GitHubClient(auth);
  const message = commitMessage(settings.commitTemplate, submission);
  const queuedPath = record.path;
  const hasPlatformFolder = queuedPath?.split('/').slice(0, -2).includes(platformLabel(submission.platform));
  let path = queuedPath && (record.commitSha || record.writeBranch || hasPlatformFolder)
    ? queuedPath
    : solutionPath(submission, settings);
  record.error = undefined;
  try {
    if (!record.commitSha) {
      let existingSha: string | undefined;
      let existing = await existingSolution(client, destination, submission.url, path, submission.code);
      // A legacy or user-managed .sql file has no trustworthy dialect. Keep it
      // intact and allocate a deterministic dialect suffix for the new source.
      if (isSqlSubmission(submission) && !record.pathResolved && existing && !existing.confirmed) {
        path = await allocateSqlPath(client, destination, path, submission);
        existing = await existingSolution(client, destination, submission.url, path, submission.code);
      }
      if (isSqlSubmission(submission) && !record.pathResolved) {
        record.path = path;
        record.pathResolved = true;
        await storage.savePending(record);
      }
      // If the source cannot be read safely, preserve the established
      // conservative behavior and do not overwrite a known solution.
      if (existing && (!existing.sha || !shouldReplaceExistingSolution({ identical: Boolean(existing.identical), existingAcceptanceAt: existing.timestampKind === 'live-observed' || existing.timestampKind === 'capture-estimate' || existing.timestampKind === 'unavailable' ? undefined : existing.timestamp, incomingAcceptanceAt: submission.timestampKind === 'live-observed' || submission.timestampKind === 'capture-estimate' || submission.timestampKind === 'unavailable' ? undefined : acceptedTimestamp(submission) }))) return skipExisting(record, destination, existing);
      existingSha = existing?.sha;
      if (queuedPath && queuedPath !== path && !(isSqlSubmission(submission) && record.pathResolved)) {
        const previous = await existingSolution(client, destination, submission.url, queuedPath, submission.code);
        if (previous && (!previous.sha || !shouldReplaceExistingSolution({ identical: Boolean(previous.identical), existingAcceptanceAt: previous.timestampKind === 'live-observed' || previous.timestampKind === 'capture-estimate' || previous.timestampKind === 'unavailable' ? undefined : previous.timestamp, incomingAcceptanceAt: submission.timestampKind === 'live-observed' || submission.timestampKind === 'capture-estimate' || submission.timestampKind === 'unavailable' ? undefined : acceptedTimestamp(submission) }))) return skipExisting(record, destination, previous);
        existingSha ||= previous?.sha;
      }
      let result;
      try {
        result = await client.putOnce(repository, path, record.writeBranch ?? baseBranch, submission.code, message, existingSha);
      } catch (error) {
        const putMessage = error instanceof Error ? error.message : String(error);
        if (record.writeBranch || !(error instanceof GitHubError) ||
            /401|reconnect|Failed to fetch|NetworkError/i.test(putMessage)) throw error;
        if (error instanceof GitHubError && [409, 422].includes(error.status)) {
          const raced = await existingSolution(client, destination, submission.url, path);
          if (raced) return skipExisting(record, destination, raced);
        }
        if (error instanceof GitHubError && error.status === 409) {
          result = await client.putOnce(repository, path, baseBranch, submission.code, message);
        } else if (error.branchProtected) {
          const branch = `aqua/${submission.slug}-${Date.now().toString(36)}`;
          await client.createBranch(repository, branch, baseBranch);
          record.writeBranch = branch;
          await storage.savePending(record);
          result = await client.putOnce(repository, path, branch, submission.code, message);
        } else {
          throw error;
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
      const file = await client.conditionalFile(repository, readmePath, branch);
      if (file.status === 'missing') {
        try {
          await client.putOnce(repository, readmePath, branch, readme(submission, targetPath), message);
        } catch (error) {
          if (!(error instanceof GitHubError) || ![409, 422].includes(error.status) ||
              (await client.conditionalFile(repository, readmePath, branch)).status !== 'found') throw error;
        }
      }
      record.problemReadmeWritten = true;
      await storage.savePending(record);
    }
    record.syncedAt = Date.now();
    const completed = { ...record, status: 'success', syncOutcome: 'uploaded' as const, recoveryClass: 'resolved' as const, lastConfirmedOutcome: 'uploaded' as const, writeBranch: undefined } as const;
    const prior = record.writeBranch ? [] : await storage.history();
    const progressBranch = record.writeBranch ?? baseBranch;
    await publishProgress(client, destination, localProgress([completed, ...prior], destination), progressBranch, async (previous, entries, timeZone) => {
      try {
        const beforeEntries = mergeProgress(previous, localProgress(prior, destination));
        const now = Date.now();
        await storage.recordSyncAchievements({
          account: destination.login,
          scope: progressKey(destination),
          before: achievementSnapshot(beforeEntries, now),
          after: achievementSnapshot(entries, now),
          beforeEntries,
          entries,
          timeZone,
          now,
        });
      } catch {
        // Achievement accounting is best-effort and must never fail a saved solution.
      }
    });
    const syncedJournal = (await storage.submissionJournal()).find(item => item.id === record.id);
    if (syncedJournal) await storage.saveSubmissionJournal(transitionSubmissionJournal(syncedJournal, 'synchronised'));
    if (record.writeBranch && !record.commitUrl?.includes('/pull/')) {
      await updateProgressReadme(client, destination, settings.rootFolder, progressBranch).catch(() => {});
      const pr = await client.createPr(repository, message, record.writeBranch, baseBranch);
      record.commitUrl = pr.html_url;
    }
  } catch (error) {
    const { attempts, retryAt, failure } = retrySchedule(error, record.attempts, Date.now(), Math.random);
    const detail = failure.message;
    await storage.savePending({ ...record, attempts, retryAt, rateLimitedUntil: failure.retryAt,
      recovery: failure.recovery, syncOutcome: failure.outcome, recoveryClass: failure.recoveryClass,
      lastConfirmedOutcome: record.lastConfirmedOutcome, status: 'pending', error: detail });
    const recoveryJournal = (await storage.submissionJournal()).find(item => item.id === record.id);
    if (recoveryJournal) await storage.saveSubmissionJournal(transitionSubmissionJournal(recoveryJournal, 'recovery-required'));
    await storage.add({ ...record, status: 'failed', error: detail });
    if (settings.notifyFailure) {
      await notify("Aqua couldn't sync", `${submission.title}: ${detail}`).catch(() => {});
    }
    throw error;
  }

  record.status = 'success';
  record.syncOutcome = 'uploaded';
  record.recoveryClass = 'resolved';
  record.lastConfirmedOutcome = 'uploaded';
  record.retryAt = undefined;
  record.recovery = undefined;
  await storage.add(record);
  await storage.removePending(record.id);
  if (!record.writeBranch) {
    await ensureRepoReady(client, destination, settings).catch(() => {});
  }
  if (settings.notifySuccess) {
    await notify('Aqua synced', `Aqua synced ${submission.title} to GitHub.`).catch(() => {});
  }
  return record;
}

async function retryPending(id: string) {
  const record = (await storage.pending()).find(item => item.id === id);
  if (!record) throw new Error('Pending sync not found.');
  if (!isRecoverablePending(record, false)) throw new Error('This pending sync is incomplete and was not retried. Resubmit the accepted solution.');
  const auth = await storage.auth();
  if (!auth) throw new Error('Connect your GitHub account first.');
  const settings = await storage.settings();
  if (!record.destination || !matchesSyncDestination(record.destination, auth.login, settings)) {
    return syncPending(record, settings, auth);
  }
  if (!settings.autoSync || settings.enabledPlatforms[record.submission.platform || 'leetcode'] === false) {
    throw new Error('Enable auto-sync for this destination and platform before retrying.');
  }
  return syncPending(record, settings, auth);
}

async function retryAllPending(settings: Settings, auth: Auth, restored = false) {
  if (!settings.autoSync) return;
  const pending = (await storage.pending())
    .filter(record => record.recoveryClass !== 'ineligible')
    .sort((a, b) => (a.retryAt ?? 0) - (b.retryAt ?? 0) || a.timestamp - b.timestamp || a.id.localeCompare(b.id));
  for (const record of pending) {
    if (!isRecoverablePending(record)) continue;
    const platform = record.submission.platform || 'leetcode';
    const now = Date.now();
    const due = (record.rateLimitedUntil ?? 0) <= now &&
      (restored && Boolean(record.recovery) || record.retryAt === undefined ||
        typeof record.retryAt === 'number' && record.retryAt <= now);
    if (due && settings.enabledPlatforms?.[platform] !== false && matchesSyncDestination(record.destination, auth.login, settings)) {
      try {
        await syncPending(record, settings, auth);
      } catch { /* one destination failure must not starve unrelated eligible records */ }
    }
  }
}

function isRecoverablePending(record: SyncRecord, requireDestination = true): boolean {
  const submission = record?.submission;
  return Boolean(record?.id && submission && typeof submission.slug === 'string' && submission.slug &&
    typeof submission.language === 'string' && submission.language && typeof submission.code === 'string' && submission.code &&
    Number.isFinite(submission.timestamp) && submission.timestamp > 0 &&
    (!requireDestination || Boolean(record.destination?.login && record.destination.repository && record.destination.branch)));
}
const iconUpdates = new Map<number, number>();
let iconEpoch = 0;

function beginIconUpdate(tabId: number) {
  const revision = ++iconEpoch;
  iconUpdates.set(tabId, revision);
  return revision;
}

async function applyTabIcon(tabId: number, revision: number, url?: string) {
  if (iconUpdates.get(tabId) !== revision) return;
  const context = await resolvePopupContext({ id: tabId, url });
  if (iconUpdates.get(tabId) !== revision) return;
  await setToolbarIcon(tabId, context, url);
}

function updateIcon(tabId: number, url?: string) {
  return applyTabIcon(tabId, beginIconUpdate(tabId), url);
}

function readTabIcon(tabId: number) {
  const revision = beginIconUpdate(tabId);
  chrome.tabs.get(tabId, tab => {
    if (!chrome.runtime.lastError && tab) void applyTabIcon(tabId, revision, tab.url);
  });
}

async function updateVisibleTabIcons(windowId?: number) {
  const queryRevision = iconEpoch;
  const tabs = await chrome.tabs.query({ active: true, ...(windowId === undefined ? {} : { windowId }) });
  await Promise.all(tabs.map(tab => tab.id !== undefined && (iconUpdates.get(tab.id) ?? 0) <= queryRevision
    ? updateIcon(tab.id, tab.url) : undefined));
}

chrome.runtime.onInstalled.addListener(async details => {
  void updateVisibleTabIcons().catch(() => {});
  try { await chrome.runtime.setUninstallURL('https://chimataraghuram.github.io/Aqua/uninstall.html'); } catch {}
  if (details.reason === 'install') {
    await chrome.storage.local.set({
      aquaReleaseFresh: chrome.runtime.getManifest().version,
      aquaOnboardingPending: true,
    }).catch(() => {});
    try {
      await chrome.tabs.create({ url: chrome.runtime.getURL('welcome.html') });
    } catch {}
  }

  // Preserve local data on upgrades. The normal alarm handles retries and maintenance.
  await ensureProgressAlarm().catch(() => {});
  void retryInBackground(true).catch(() => {});
});

chrome.runtime.onMessage.addListener((message: unknown, sender, sendResponse) => {
  if (!isMessage(message) || message.type !== 'OPEN_WELCOME_POPUP') return undefined;
  void (async () => {
    const pending = await chrome.storage.local.get('aquaOnboardingPending');
    if (pending.aquaOnboardingPending !== true || !chrome.action?.openPopup) {
      sendResponse({ ok: false });
      return;
    }
    // Consume the install-only marker before attempting the browser-controlled
    // popup. A normal revisit must never replay onboarding automatically.
    await chrome.storage.local.set({ aquaOnboardingPending: false });
    try {
      const tab = sender.tab;
      if (tab?.id !== undefined && tab.windowId !== undefined) {
        await chrome.windows.update(tab.windowId, { focused: true });
        await chrome.tabs.update(tab.id, { active: true });
      }
      await new Promise(resolve => setTimeout(resolve, 150));
      await chrome.action.openPopup();
      sendResponse({ ok: true });
    } catch {
      // Chrome/Edge can reject openPopup outside a user gesture. The welcome
      // page displays its pinned-icon fallback when that happens.
      sendResponse({ ok: false });
    }
  })();
  return true;
});
let updatePending = false;
let checkingUpdate = false;

async function tryReloadUpdate() {
  if (!updatePending || checkingUpdate || queuedWrites || activeMessages || backgroundRefresh) return;
  checkingUpdate = true;
  try {
    if (await isGitHubConnectionBusy()) return;
    if (chrome.runtime.getContexts) {
      const views = await chrome.runtime.getContexts({});
      if (views.some(view => ['POPUP', 'TAB', 'SIDE_PANEL'].includes(view.contextType))) return;
    } else if (chrome.extension?.getViews?.().some(view =>
      /\/(popup|welcome|options)\.html$/.test(view.location.pathname))) {
      return;
    }
    const tabs = await chrome.tabs.query({});
    if (queuedWrites || activeMessages || backgroundRefresh || tabs.some(tab => popupContext(tab.url) === 'coding')) return;
    updatePending = false;
    chrome.runtime.reload();
  } catch {
    // Let the browser apply the downloaded update through its normal lifecycle.
  } finally {
    checkingUpdate = false;
  }
}

chrome.runtime.onUpdateAvailable?.addListener(() => { updatePending = true; void tryReloadUpdate(); });
chrome.tabs.onRemoved.addListener(tabId => {
  iconUpdates.delete(tabId);
  void tryReloadUpdate();
});
chrome.tabs.onCreated?.addListener(tab => {
  if (tab.id != null && tab.active) void updateIcon(tab.id, tab.url);
});
chrome.tabs.onUpdated.addListener((tabId, info, tab) => {
  if (info.url || info.status === 'complete') {
    void updateIcon(tabId, info.url ?? tab.url);
    void tryReloadUpdate();
  }
});
chrome.tabs.onActivated.addListener(({ tabId }) => readTabIcon(tabId));
chrome.tabs.onReplaced?.addListener((added, removed) => {
  iconUpdates.delete(removed);
  readTabIcon(added);
});
chrome.windows?.onFocusChanged?.addListener(windowId => {
  if (windowId === chrome.windows.WINDOW_ID_NONE) return;
  void updateVisibleTabIcons(windowId).catch(() => {});
});

function selectedDestination(auth: Auth | null, settings: Settings): SyncDestination | undefined {
  if (auth && settings.repository && settings.branch && !isAquaProject(settings.repository)) {
    return { login: auth.login, repository: settings.repository, branch: settings.branch };
  }
}

function achievementOwner(sender: chrome.runtime.MessageSender): string {
  return sender.tab?.id !== undefined ? `tab:${sender.tab.id}` : `page:${sender.url ?? 'extension'}`;
}

function achievementSummary(
  achievementRecords: Awaited<ReturnType<typeof storage.achievementRecords>>,
  destination: SyncDestination | undefined,
  key: string | undefined,
  entries: readonly ProgressEntry[],
  achievementState?: AchievementBackup,
  timeZone?: string,
) {
  const scopedLocal = destination
    ? achievementRecords.filter(record => record.account === destination.login && record.scope === key)
    : [];
  const snapshot = achievementSnapshot(entries, Date.now(), timeZone);
  const derived = destination && key
    ? baselineAchievements({ account: destination.login, scope: key, snapshot, entries, timeZone })
    : [];
  const recordsById = new Map<string, StoredAchievement>();
  for (const record of achievementState?.records ?? []) {
    recordsById.set(record.id, { ...record, state: 'presented', baseline: true });
  }
  for (const record of derived) {
    const previous = recordsById.get(record.id);
    recordsById.set(record.id, previous?.earnedAt !== null && previous?.earnedAt !== undefined
      ? previous
      : { ...record, earnedAt: record.earnedAt ?? previous?.earnedAt ?? null });
  }
  for (const record of scopedLocal) {
    if (!achievementDefinition(record.category, record.threshold)) continue;
    const previous = recordsById.get(record.id);
    recordsById.set(record.id, { ...previous, ...record, earnedAt: record.earnedAt ?? previous?.earnedAt ?? null });
  }
  const records = [...recordsById.values()];
  const dashboardUnlocked = Boolean(achievementState?.dashboardUnlocked || snapshot.dashboardUnlocked);
  return {
    records,
    pending: records.some(record => record.state === 'queued' || record.state === 'claimed'),
    snapshot: { ...snapshot, dashboardUnlocked },
    next: nextMilestones(snapshot),
  };
}

async function updateProgressReadme(client: GitHubClient, destination: SyncDestination, rootFolder: string, branch = destination.branch) {
  const { login, repository } = destination;
  for (let attempt = 0; ; attempt++) {
    const file = await client.conditionalFile(repository, 'README.md', branch);
    const [shared, catalog, manifestFile] = await Promise.all([
      fetchProgress(client, destination, undefined, branch),
      readSolutionCatalog(client, { ...destination, branch }),
      client.conditionalFile(repository, AQUA_REPOSITORY_MANIFEST_PATH, branch),
    ]);
    const known = mergeProgress(shared.entries, localProgress(await storage.history(), destination));
    const storedPaths = new Set(known.map(entry => entry.path));
    const entries = mergeProgress(known, [...catalog.solves.values()].filter(entry => !storedPaths.has(entry.path)));
    try {
      let previousReadme = file.status === 'found'
        ? file.text?.match(/^<!-- aqua:previous-readme ([0-9a-f]{40}) -->$/m)?.[1]
        : undefined;
      if (file.status === 'found' && !previousReadme &&
          !file.text?.startsWith('<!-- aqua:managed-readme -->') &&
          !file.text?.includes('### Managed & Auto-Synced by [Aqua](https://github.com/chimataraghuram/Aqua)')) {
        previousReadme = await client.branchHead(repository, branch);
        const original = await client.conditionalFile(repository, 'README.md', previousReadme);
        if (original.status !== 'found' || original.sha !== file.sha) {
          throw new GitHubError(409, 'The original README changed during migration.');
        }
      }
      const activity = codingActivity(entries, Date.now(), shared.timeZone);
      const svg = activitySvg(activity);
      const linked = entries.flatMap(entry => {
        if (catalog.files.has(entry.path)) return [entry];
        const moved = catalog.solves.get(problemId(entry));
        return moved && languageLabel(entry.language, entry.path) === languageLabel(moved.language, moved.path)
          ? [{ ...entry, path: moved.path }] : [];
      });
      const savedAuth = await storage.auth();
      const profile: PortfolioProfile | undefined = savedAuth && savedAuth.login.toLowerCase() === login.toLowerCase()
        ? { displayName: savedAuth.displayName, avatarUrl: savedAuth.avatarUrl }
        : undefined;
      const records = progressRecords(linked, destination);
      const markdown = repoReadme(login, repository, records, { previousReadme, rootFolder, activity, profile });
      const metadata = portfolioMetadata(login, repository, records);
      const manifestContent = serializeAquaRepositoryManifest(destination);
      const assets = portfolioAssets(login, repository, records, activity, profile);

      // Stage 1 dual-theme Hero Header & Stage 2 Coding Overview SVGs (zero external refs)
      const heroDark = renderHeroHeaderSvg({ repository, login, repositoryPrivate: profile?.repositoryPrivate }, 'dark');
      const heroLight = renderHeroHeaderSvg({ repository, login, repositoryPrivate: profile?.repositoryPrivate }, 'light');

      const uniqueOverview = new Map<string, SyncRecord>();
      for (const r of records) {
        if (r.status !== 'success') continue;
        const k = `${r.submission.platform || 'leetcode'}:${r.submission.slug.toLowerCase()}`;
        if (!uniqueOverview.has(k)) uniqueOverview.set(k, r);
      }
      const overviewList = [...uniqueOverview.values()];
      const overviewEasy = overviewList.filter(r => (r.submission.difficulty || '').toLowerCase().includes('easy')).length;
      const overviewMedium = overviewList.filter(r => (r.submission.difficulty || '').toLowerCase().includes('medium')).length;
      const overviewHard = overviewList.filter(r => (r.submission.difficulty || '').toLowerCase().includes('hard')).length;
      const overviewUnknown = Math.max(0, overviewList.length - overviewEasy - overviewMedium - overviewHard);
      const activePlatformsCount = new Set(overviewList.map(r => r.submission.platform || 'leetcode')).size;
      const overviewOpts = {
        total: overviewList.length,
        currentStreak: Math.max(0, activity.current),
        activePlatforms: activePlatformsCount,
        easy: overviewEasy,
        medium: overviewMedium,
        hard: overviewHard,
        unknown: overviewUnknown,
      };
      const overviewDark = renderOverviewSvg(overviewOpts, 'dark');
      const overviewLight = renderOverviewSvg(overviewOpts, 'light');

      // Stage 3 dual-theme Platforms & Progress SVGs
      const platformRows = README_PLATFORM_REGISTRY
        .map(entry => ({
          id: entry.id,
          name: entry.name,
          accent: entry.accent,
          defaultFolder: entry.defaultFolder === true,
          solved: overviewList.filter(r => (r.submission.platform || 'leetcode') === entry.id).length,
        }))
        .filter(row => row.defaultFolder || row.solved > 0);
      const platformsDark = renderPlatformsSvg(platformRows, overviewList.length, 'dark');
      const platformsLight = renderPlatformsSvg(platformRows, overviewList.length, 'light');

      // Stage 4 dual-theme Coding Activity Heatmap SVGs
      const activityDark = renderActivitySvg(activity, 'dark');
      const activityLight = renderActivitySvg(activity, 'light');

      // Stage 5 dual-theme Coding Milestones SVGs
      const { featured: featuredMilestones } = selectMilestones({
        total: overviewList.length,
        longestStreak: Math.max(0, activity.longest),
        activePlatforms: activePlatformsCount,
        hardSolved: overviewHard,
      });
      const milestonesDark = renderMilestonesSvg(featuredMilestones, 'dark');
      const milestonesLight = renderMilestonesSvg(featuredMilestones, 'light');

      // Stage 6 dual-theme Topics & Languages SVGs
      const topicsSummary = aggregateTopicsAndLanguages(
        records
          .filter(r => r.status === 'success')
          .map(r => ({
            platform: r.submission.platform || 'leetcode',
            slug: r.submission.slug,
            language: languageLabel(r.submission.language, r.path),
            tags: r.submission.tags,
          })),
      );
      const topicsDark = renderTopicsLanguagesSvg(topicsSummary, 'dark');
      const topicsLight = renderTopicsLanguagesSvg(topicsSummary, 'light');

      // Stage 8 paginated managed catalog under .aqua/catalog/
      const catalogBundle = generateSolvedCatalog(records, activity.timeZone);

      // Stage 0 conservative 200 KiB size budget check
      const encoder = new TextEncoder();
      const readmeBytes = encoder.encode(markdown).byteLength;
      const managedFiles: Array<{ path: string; content: string }> = [
        { path: AQUA_REPOSITORY_MANIFEST_PATH, content: manifestContent },
        { path: activityPath, content: svg },
        { path: ACTIVITY_PATHS.dark, content: activityDark },
        { path: ACTIVITY_PATHS.light, content: activityLight },
        { path: MILESTONES_PATHS.dark, content: milestonesDark },
        { path: MILESTONES_PATHS.light, content: milestonesLight },
        { path: TOPICS_LANGUAGES_PATHS.dark, content: topicsDark },
        { path: TOPICS_LANGUAGES_PATHS.light, content: topicsLight },
        { path: HERO_HEADER_PATHS.dark, content: heroDark },
        { path: HERO_HEADER_PATHS.light, content: heroLight },
        { path: OVERVIEW_PATHS.dark, content: overviewDark },
        { path: OVERVIEW_PATHS.light, content: overviewLight },
        { path: PLATFORMS_PATHS.dark, content: platformsDark },
        { path: PLATFORMS_PATHS.light, content: platformsLight },
        ...Object.entries(assets).map(([path, content]) => ({ path, content })),
        { path: portfolioMetadataPath, content: metadata },
        ...catalogBundle.files,
      ];
      // Never overwrite an ambiguous or user-managed `.aqua/manifest.json`.
      // Aqua only adopts a file that validates against the current schema and
      // destination, or creates the file when it is absent.
      const manifestOwned = manifestFile.status === 'missing' ||
        (manifestFile.status === 'found' && (() => {
          try { return isAquaRepositoryManifest(JSON.parse(manifestFile.text || 'null'), destination); } catch { return false; }
        })());
      if (!manifestOwned) {
        const index = managedFiles.findIndex(item => item.path === AQUA_REPOSITORY_MANIFEST_PATH);
        if (index >= 0) managedFiles.splice(index, 1);
      }
      if (readmeBytes <= README_SIZE_BUDGET_BYTES) {
        managedFiles.push({ path: 'README.md', content: markdown });
      } else {
        managedFiles.push({ path: '.aqua/catalog/index.md', content: catalogBundle.files[0].content });
      }

      // Compare generated Git blob SHA-1 hashes against tree entries:
      // zero downloads, zero writes for unchanged files.
      const changed: Array<{ path: string; content: string }> = [];
      for (const candidate of managedFiles) {
        const expectedSha = await gitBlobSha(candidate.content);
        const existingSha = candidate.path === 'README.md' && file.status === 'found'
          ? file.sha
          : candidate.path === AQUA_REPOSITORY_MANIFEST_PATH && manifestFile.status === 'found'
            ? manifestFile.sha
            : catalog.files.get(candidate.path)?.sha;
        if (existingSha !== expectedSha) {
          changed.push(candidate);
        }
      }
      if (!changed.length) return;

      // Single atomic commit when Git Data API is available (falls back cleanly for empty repos).
      if (file.status === 'missing' && catalog.files.size === 0) {
        for (const item of changed) {
          await client.putOnce(repository, item.path, branch, item.content, 'docs: update Aqua progress README');
        }
        return;
      }
      const head = await client.branchHead(repository, branch);
      await client.commitFiles(repository, branch, head, changed, 'docs: update Aqua progress README');
      return;
    } catch (error) {
      if (!(error instanceof GitHubError) || ![409, 422].includes(error.status) || attempt === 2) throw error;
    }
  }
}

async function updateRepositoryMetadata(client: GitHubClient, repository: string) {
  await client.updateRepoAbout(repository, 'Aqua extension, Managed and auto-synced by the Aqua extension for LeetCode, GeeksforGeeks, CodeChef, and HackerRank.', aquaChromeWebStoreUrl).catch(() => {});
  await client.updateTopics(repository, ['leetcode', 'geeksforgeeks', 'codechef', 'hackerrank', 'codeforces', 'dsa', 'competitive-programming']).catch(() => {});
}

const organizedDestinations = new Set<string>();

async function ensureRepoReady(client: GitHubClient, destination: SyncDestination, settings: Settings) {
  const key = JSON.stringify([progressKey(destination), settings.rootFolder]);
  if (!organizedDestinations.has(key)) {
    try {
      const plan = await organizationPlan(client, destination, settings);
      if (plan.moves.length || plan.placeholders.length) {
        await client.moveFiles(destination.repository, destination.branch, plan.head, plan.moves, plan.placeholders);
      }
      organizedDestinations.add(key);
    } catch (error) {
      // Read-only branches can still accept a solution through the existing PR flow.
      await updateProgressReadme(client, destination, settings.rootFolder);
      throw error;
    }
  }
  await updateProgressReadme(client, destination, settings.rootFolder);
}

async function refreshProgress(publishLocal: boolean) {
  const [auth, settings] = await Promise.all([storage.auth(), storage.settings()]);
  const destination = selectedDestination(auth, settings);
  if (!auth || !destination) throw new Error('Connect GitHub and select a repository first.');
  const key = progressKey(destination);
  const client = new GitHubClient(auth);
  const cached = await storage.progress(key);
  const [sharedResult, catalogResult] = await Promise.allSettled([
    fetchProgress(client, destination, cached),
    readSolutionCatalog(client, destination),
  ]);
  if (catalogResult.status === 'rejected' && syncFailure(catalogResult.reason).recovery) throw catalogResult.reason;
  if (sharedResult.status === 'rejected') throw sharedResult.reason;
  const snapshot = sharedResult.value;
  const discovered = catalogResult.status === 'fulfilled' ? [...catalogResult.value.solves.values()] : undefined;
  let local = localProgress(await storage.history(), destination);
  const catalog = discovered ?? cached?.catalog ?? [];
  if (!discovered && !catalog.length && !snapshot.entries.length && !local.length) {
    throw new Error('GitHub could not verify the repository inventory.');
  }
  const remoteIds = new Set(snapshot.entries.map(entry => entry.id));
  const saveCurrentProgress = (entries: typeof snapshot.entries, etag?: string) => serialize(async () => {
    const currentAuth = await storage.auth();
    const current = selectedDestination(currentAuth, await storage.settings());
    if (currentAuth?.token !== auth.token || !current || progressKey(current) !== key) return;
    await storage.saveProgress(key, { entries, etag, catalog, timeZone: snapshot.timeZone, verifiedAt: Date.now() });
  }).catch(() => {});
  if (publishLocal && settings.autoSync && local.some(entry => !remoteIds.has(entry.id))) {
    // Publish prior successful local solves during the first refresh after an upgrade.
    const published = await serialize(async () => {
      const currentAuth = await storage.auth();
      const latestSettings = await storage.settings();
      const active = selectedDestination(currentAuth, latestSettings);
      if (currentAuth?.token !== auth.token || !latestSettings.autoSync || !active ||
          progressKey(active) !== key) return undefined;
      local = localProgress(await storage.history(), destination);
      return publishProgress(client, destination, local);
    }).catch(() => undefined);
    if (published) {
      await saveCurrentProgress(published);
      const merged = progressWithCatalog(published, catalog);
      return { key, progress: progressRecords(merged, destination), progressStats: progressStats(merged, Date.now(), snapshot.timeZone), added: Math.max(0, published.length - (cached?.entries.length ?? 0)) };
    }
  }
  const merged = progressWithCatalog(mergeProgress(snapshot.entries, local), catalog);
  // Cache the projected entries as well as the raw remote snapshot so exact
  // registry-derived difficulty metadata survives the next popup/dashboard
  // load without another repository scan.
  await saveCurrentProgress(merged, snapshot.etag);
  return {
    key,
    progress: progressRecords(merged, destination),
    progressStats: progressStats(merged, Date.now(), snapshot.timeZone),
    added: Math.max(0, snapshot.entries.length - (cached?.entries.length ?? 0)),
  };
}

const progressAlarm = 'aqua:refresh-progress';
let refreshQueue: Promise<unknown> = Promise.resolve();
let backgroundRefresh: Promise<unknown> | undefined;

function queueProgressRefresh(publishLocal: boolean) {
  const result = refreshQueue.then(() => refreshProgress(publishLocal));
  refreshQueue = result.catch(() => {});
  return result;
}

function refreshInBackground() {
  if (!backgroundRefresh) {
    backgroundRefresh = queueProgressRefresh(false).catch(() => {}).finally(() => {
      backgroundRefresh = undefined;
      void tryReloadUpdate();
    });
  }
}

let nextReadmeCheck = 0;
function retryInBackground(restored = false, maintainReadme = false) {
  return serialize(async () => {
    const [settings, auth] = await Promise.all([storage.settings(), storage.auth()]);
    if (!auth) return;
    // Rehydrate a queue record from the durable journal if a worker/browser
    // interruption occurred between journal commit and pending-queue commit.
    const pending = await storage.pending();
    const pendingIds = new Set(pending.map(record => record.id));
    for (const journal of retainedSourceRecoveryEntries(await storage.submissionJournal())) {
      if (pendingIds.has(journal.id) || !matchesSyncDestination(journal.destination, auth.login, settings)) continue;
      const submission = journal.submission;
      if (!submission) continue;
      if (journal.state === 'accepted' || journal.state === 'synchronising') {
        await storage.saveSubmissionJournal(transitionSubmissionJournal(journal, 'ready'));
      }
      const record: SyncRecord = {
        id: journal.id, submission, status: 'pending', timestamp: journal.updatedAt,
        path: solutionPath(submission, settings), destination: journal.destination,
        dialectIdentity: languageIdentity(submission.language).startsWith('sql:') ? languageIdentity(submission.language) : undefined,
        pathResolved: false,
      };
      await storage.savePending(record);
    }
    await retryAllPending(settings, auth, restored);
    const destination = selectedDestination(auth, settings);
    if (maintainReadme && destination && Date.now() >= nextReadmeCheck) {
      nextReadmeCheck = Date.now() + 60 * 60_000;
      await ensureRepoReady(new GitHubClient(auth), destination, settings);
    }
  });
}

/** Retain a platform-verified contest acceptance locally without publishing it. */
async function captureContestSubmission(submission: Submission, context: ContestSubmissionContext, destinationKey?: string) {
  if (!submission.code.trim() || submission.code.length > 512 * 1024) throw new Error('Invalid contest source. Aqua did not retain this submission.');
  if (!context.capturePermitted || context.externalPublicationPermitted || !context.contestId || context.participation === 'private' || context.participation === 'unknown') {
    return { status: 'blocked', outcome: 'contest-restricted' as const, recoveryClass: 'ineligible' as const };
  }
  const settings = await storage.settings();
  const auth = await storage.auth();
  const destination = selectedDestination(auth, settings);
  if (!auth || !destination || (destinationKey && progressKey(destination) !== destinationKey)) {
    return { status: 'blocked', outcome: 'destination-mismatch' as const, recoveryClass: 'user-action' as const };
  }
  const platform = submission.platform ?? 'leetcode';
  if (settings.enabledPlatforms?.[platform] === false) {
    return { status: 'disabled', outcome: 'capture-disabled' as const, recoveryClass: 'ineligible' as const };
  }
  const journal = createSubmissionJournalEntry({ submission, destination, state: 'accepted' });
  const held: ContestHeldSubmission = {
    id: journal.id,
    platform,
    contestId: context.contestId,
    contestName: context.contestName,
    participation: context.participation,
    submission,
    destination,
    state: context.participation === 'active-contest' || context.participation === 'virtual' ? 'awaiting-completion' : 'awaiting-permission',
    acceptedAt: submission.acceptanceTimestamp ?? submission.timestamp,
    updatedAt: Date.now(),
    attempts: 0,
  };
  await storage.saveSubmissionJournal(transitionSubmissionJournal(journal, 'contest-held'));
  await storage.saveContestHeld(held);
  return { status: 'held', outcome: 'contest-restricted' as const, recoveryClass: 'resolved' as const, id: held.id };
}

async function ensureProgressAlarm() {
  if (chrome.alarms && !(await chrome.alarms.get(progressAlarm))) {
    await chrome.alarms.create(progressAlarm, { periodInMinutes: 5 });
  }
}

void ensureProgressAlarm().catch(() => {});
chrome.runtime.onStartup?.addListener(() => {
  void updateVisibleTabIcons().catch(() => {});
  void ensureProgressAlarm().catch(() => {});
  refreshInBackground();
  void retryInBackground().catch(() => {});
});
chrome.alarms?.onAlarm.addListener(alarm => {
  if (alarm.name === progressAlarm) {
    refreshInBackground();
    void retryInBackground(false, true).catch(() => {});
  }
});
chrome.storage.onChanged?.addListener((changes, area) => {
  if (area === 'local' && changes.auth?.newValue) void retryInBackground(true).catch(() => {});
});

async function handleMessage(message: Message, sender: chrome.runtime.MessageSender, reply: (value: unknown) => void): Promise<unknown> {
  switch (message.type) {
    case 'CLAIM_RELEASE':
      return serialize(async () => {
        if (message.surface !== 'popup' && message.surface !== 'aqua') return { show: false };
        const version = chrome.runtime.getManifest().version;
        const seenKey = message.surface === 'popup'
          ? 'lastAutoShownPopupVersion'
          : 'lastAutoShownDashboardVersion';
        const fresh = (await chrome.storage.local.get('aquaReleaseFresh')).aquaReleaseFresh;
        const seen = (await chrome.storage.local.get(seenKey))[seenKey];
        if (fresh === version || seen === version) return { show: false };
        await chrome.storage.local.set({ [seenKey]: version });
        return { show: true };
      });
    case 'CHECK_DESTINATION':
      return serialize(async () => {
        const [auth, settings] = await Promise.all([storage.auth(), storage.settings()]);
        const destination = selectedDestination(auth, settings);
        if (!auth || !destination) return { ok: false };
        const client = new GitHubClient(auth);
        const repo = await client.repository(destination.repository);
        if (repo.full_name.toLowerCase() !== destination.repository.toLowerCase()) {
          // GitHub can redirect an old repository name after a rename. Only
          // follow it when the immutable repository id recorded at selection
          // time proves it is the same destination; a same-name repository is
          // never accepted as a replacement.
          if (!settings.repositoryId || repo.id !== settings.repositoryId) {
            throw new GitHubError(460, 'The repository moved to ' + repo.full_name + '. Select it before syncing again.');
          }
          await storage.rebindRepository(destination.repository, repo.full_name);
          const renamed = { ...settings, repository: repo.full_name };
          await storage.saveSettings(renamed);
        } else if (repo.id && repo.id !== settings.repositoryId) {
          await storage.saveSettings({ ...settings, repositoryId: repo.id });
        }
        requireWritableRepository(repo);
        const currentSettings = await storage.settings();
        if (!currentSettings.branchExplicit && currentSettings.branch === currentSettings.defaultBranch &&
            repo.default_branch && repo.default_branch !== currentSettings.defaultBranch) {
          await storage.saveSettings({ ...currentSettings, branch: repo.default_branch, defaultBranch: repo.default_branch });
          void notifyCapture();
        } else if (repo.default_branch && repo.default_branch !== currentSettings.defaultBranch) {
          await storage.saveSettings({ ...currentSettings, defaultBranch: repo.default_branch });
        }
        const linkedSettings = await storage.settings();
        const linkedDestination = selectedDestination(auth, linkedSettings) ?? destination;
        try {
          await client.branchHead(linkedDestination.repository, linkedDestination.branch);
        } catch (error) {
          if (error instanceof GitHubError && error.status === 404) {
            throw new GitHubError(404, 'The selected branch is unavailable. Restore it or select an existing branch.');
          }
          throw error;
        }
        if (message.restore) {
          await retryAllPending(linkedSettings, auth, true);
          await ensureRepoReady(client, linkedDestination, linkedSettings);
        }
        const blocked = (await storage.pending()).find(record => record.recovery &&
          matchesSyncDestination(record.destination, auth.login, linkedDestination));
        return blocked ? { error: blocked.error, recovery: blocked.recovery } : { ok: true };
      });
    case 'GET_SETUP_STATE': {
      const [settings, auth, history, githubConnection, achievementRecords] = await Promise.all([
        storage.settings(), storage.auth(), storage.history(), githubConnectionState(),
        message.includeAchievements ? storage.achievementRecords() : Promise.resolve([]),
      ]);
      const destination = selectedDestination(auth, settings);
      const key = destination && progressKey(destination);
      const cached = key ? await storage.progress(key) : undefined;
      // Keep the page cache-first, but start the existing bounded repository
      // refresh whenever Aqua is opened with a selected destination. The
      // storage change event then updates popup/options without requiring a
      // manual refresh or a second progress implementation.
      if (destination) refreshInBackground();
      const entries = message.includeAchievements && destination
        ? progressWithCatalog(mergeProgress(cached?.entries ?? [], localProgress(history, destination)), cached?.catalog ?? [])
        : [];
      const localDates = history.filter(record => record.status === 'success' &&
        !!destination && matchesSyncDestination(record.destination, destination.login, destination))
        .map(record => record.syncedAt ?? 0);
      const lastSyncedAt = Math.max(0, ...localDates, ...(cached?.entries ?? []).map(entry => entry.syncedAt ?? 0)) || null;
      const stats = message.includeAchievements ? progressStats(entries, Date.now(), cached?.timeZone) : undefined;
      return {
        settings, auth: auth ? { login: auth.login, displayName: auth.displayName, avatarUrl: auth.avatarUrl } : null,
        lastSyncedAt, githubConnection,
        ...(message.includeAchievements ? { achievements: achievementSummary(achievementRecords, destination, key, entries, cached?.achievementState, cached?.timeZone), progressStats: stats } : {}),
      };
    }
    case 'GET_STATE': {
      const [settings, auth, history, pending, githubConnection, achievementRecords] = await Promise.all([
        storage.settings(), storage.auth(), storage.history(), storage.pending(), githubConnectionState(),
        storage.achievementRecords(),
      ]);
      const destination = selectedDestination(auth, settings);
      const key = destination && progressKey(destination);
      if (destination) refreshInBackground();
      const cached = key ? await storage.progress(key) : undefined;
      const entries = destination
        ? progressWithCatalog(mergeProgress(cached?.entries ?? [], localProgress(history, destination)), cached?.catalog ?? [])
        : [];
      const progress = destination ? progressRecords(entries, destination) : [];
      const stats = progressStats(entries, Date.now(), cached?.timeZone);
      const withoutCode = (record: SyncRecord) => {
        const { code: _code, description: _description, ...submission } = record.submission;
        return { ...record, submission };
      };
      return {
        settings, auth: auth ? { login: auth.login, displayName: auth.displayName, avatarUrl: auth.avatarUrl } : null,
        history: history.map(withoutCode), pending: pending.map(withoutCode),
        progress, progressKey: key, progressVerifiedAt: cached?.verifiedAt, githubConnection,
        achievements: achievementSummary(achievementRecords, destination, key, entries, cached?.achievementState, cached?.timeZone),
        progressStats: stats,
      };
    }
    case 'REFRESH_PROGRESS':
      return queueProgressRefresh(true);
    case 'REFRESH_TOOLBAR':
      readTabIcon(message.tabId);
      return { ok: true };
    case 'OPEN_SYNC_RECOVERY':
      await chrome.tabs.create({ url: chrome.runtime.getURL(`aqua.html?focus=${message.target}`) });
      return { ok: true };
    case 'CLAIM_ACHIEVEMENT':
      return serialize(async () => {
        const owner = achievementOwner(sender);
        const visible = Boolean(message.visible && sender.tab?.active !== false);
        const result = await storage.claimAchievement(owner, visible);
        const event = result.event;
        return {
          event: event ? {
            id: event.id, category: event.category, threshold: event.threshold, earnedAt: event.earnedAt,
          } : undefined,
          pending: result.pending,
        };
      });
    case 'ACK_ACHIEVEMENT':
      await serialize(() => storage.acknowledgeAchievement(message.id, achievementOwner(sender)));
      return { ok: true };
    case 'RELEASE_ACHIEVEMENT':
      await serialize(() => storage.releaseAchievement(message.id, achievementOwner(sender)));
      return { ok: true };
    case 'GET_CAPTURE_STATE': {
      const [auth, settings] = await Promise.all([storage.auth(), storage.settings()]);
      const problem = problemFromUrl(sender.url!);
      const destination = selectedDestination(auth, settings);
      // Keep the pill mounted while a supported platform is active even when
      // authentication or repository configuration needs attention.  The pill
      // is the user's recovery affordance; gating it on a valid destination
      // made it disappear precisely when reconnect/repository guidance was
      // needed.  Submission handlers still enforce auth/destination safety.
      const codeforcesSubmit = /^https:\/\/codeforces\.com\/problemset\/(?:problem\/\d+\/[^/?#]+|submit)(?:[/?#]|$)/.test(sender.url!);
      // Mount the platform pill as soon as the platform is enabled.  Repository
      // and branch selection are sync prerequisites, not rendering
      // prerequisites: hiding the pill here made Codeforces (and recovery
      // states on other platforms) appear completely unsupported until setup
      // was finished.  Submission handlers still reject unsafe uploads when
      // auth/destination is missing.
      return { enabled: Boolean(!isAquaProject(settings.repository) && settings.autoSync &&
        ((problem && settings.enabledPlatforms[problem.platform]) || (codeforcesSubmit && settings.enabledPlatforms.codeforces))),
        destinationKey: destination && progressKey(destination) };
    }
    case 'CHECK_PROBLEM': {
      const [auth, settings] = await Promise.all([storage.auth(), storage.settings()]);
      const destination = selectedDestination(auth, settings);
      const problem = problemFromUrl(message.url);
      if (!auth || !destination || !settings.autoSync || !problem || settings.enabledPlatforms[problem.platform] === false) return {};
      const client = new GitHubClient(auth);
      const progress = await fetchProgress(client, destination).catch(() => undefined);
      const fromProgress = progress?.entries.find(entry => problemId(entry) === problemId(problem));
      if (fromProgress) {
        const file = await client.conditionalFile(destination.repository, fromProgress.path, destination.branch).catch(() => undefined);
        if (file?.status === 'found') return { commitUrl: solutionUrl(destination, fromProgress.path) };
      }
      const existing = await findCatalogProblem(client, destination, await readSolutionCatalog(client, destination), problem);
      return existing ? { commitUrl: solutionUrl(destination, existing.path) } : {};
    }
    case 'SAVE_SETTINGS':
      return serialize(async () => {
        if (isAquaProject(message.settings.repository)) throw new Error(protectedRepoError);
        const previous = await storage.settings();
        await storage.saveSettings(message.settings);
        const settings = await storage.settings();
        const auth = await storage.auth();
        const destination = selectedDestination(auth, settings);
        const changed = previous.repository !== settings.repository || previous.branch !== settings.branch;
        if (changed) void notifyCapture();
        let warning: string | undefined;
        if (auth && destination) {
          if (changed || previous.rootFolder !== settings.rootFolder) {
            warning = await ensureRepoReady(new GitHubClient(auth), destination, settings)
              .then(() => undefined, error => error instanceof Error ? error.message : 'Repository setup failed.');
          }
          await retryAllPending(settings, auth, changed);
        }
        return { ok: true, warning };
      });
    case 'SAVE_APPEARANCE':
      return serialize(async () => {
        const current = await storage.settings();
        const next: Settings = { ...current };
        if (typeof message.darkMode === 'boolean') next.darkMode = message.darkMode;
        if (typeof message.seasonalThemes === 'boolean') next.seasonalThemes = message.seasonalThemes;
        await storage.saveSettings(next);
        return { ok: true, settings: { darkMode: next.darkMode, seasonalThemes: next.seasonalThemes } };
      });
    case 'CONNECT_GITHUB': {
      const settings = await storage.settings();
      const hubTab = sender.url?.startsWith(chrome.runtime.getURL('aqua.html')) ? sender.tab?.id : undefined;
      return startGitHubConnection(settings.githubClientId || defaults.githubClientId, hubTab);
    }
    case 'DISCONNECT_GITHUB':
      await serialize(disconnectGitHub);
      void notifyCapture();
      return { ok: true };
    case 'GET_REPOS': {
      const auth = await storage.auth();
      if (!auth) throw new Error('Connect your GitHub account first.');
      return new GitHubClient(auth).repos();
    }
    case 'CREATE_REPO':
      return serialize(async () => {
        const name = formatRepositoryName(message.name);
        if (!validRepositoryName(name)) throw new Error('Enter a valid repository name using up to 100 letters, numbers, dots, hyphens or underscores.');
        const auth = await storage.auth();
        if (!auth) throw new Error('Connect your GitHub account first.');
        const client = new GitHubClient(auth);
        const repo = await client.createRepo(name, message.isPrivate).catch(error => {
          if (syncFailure(error).transient && !(error instanceof GitHubError && error.status === 429)) {
            throw new Error('Could not confirm creation with GitHub. Check your repositories before trying again.');
          }
          throw error;
        });
        if ((await storage.auth())?.token !== auth.token) throw new Error('The repository was created. Select it after reconnecting the original GitHub account.');
        const settings = await storage.settings();
        await storage.saveSettings({ ...settings, repository: repo.full_name, branch: repo.default_branch,
          repositoryId: repo.id, defaultBranch: repo.default_branch, branchExplicit: false });
        void notifyCapture();
        reply(repo);
        // Keep setup serialized with later uploads, but report creation once the destination is saved.
        if (message.updateMetadata !== false) await updateRepositoryMetadata(client, repo.full_name);
        const destination = { login: auth.login, repository: repo.full_name, branch: repo.default_branch };
        for (const platform of ['LeetCode', 'GeeksforGeeks', 'CodeChef', 'HackerRank']) {
          // A nonempty marker distinguishes newly initialized folders from old placeholders.
          const marker = safePath(settings.rootFolder + '/' + platform + '/.gitkeep');
          await client.putOnce(repo.full_name, marker, repo.default_branch, 'Aqua platform folder\n',
            'chore(aqua): initialize platform folder').catch(() => {});
        }
        await ensureRepoReady(client, destination, settings).catch(() => {});
      });
    case 'GET_BRANCHES': {
      const auth = await storage.auth();
      if (!auth) throw new Error('Connect your GitHub account first.');
      return new GitHubClient(auth).branches(message.repository);
    }
    case 'SELECT_REPOSITORY':
      return serialize(async () => {
        const auth = await storage.auth();
        if (auth?.login !== message.login) throw new Error('Your GitHub account changed. Reopen the Aqua page and try again.');
        if (isAquaProject(message.repository)) throw new Error(protectedRepoError);
        const client = new GitHubClient(auth);
        const repo = await client.repository(message.repository);
        const repository = repo.full_name;
        if (isAquaProject(repository)) throw new Error(protectedRepoError);
        requireWritableRepository(repo);
        const branches = (await client.branches(repository)).map(branch => branch.name);
        if (!branches.length) throw new Error('This repository needs at least one branch before Aqua can link it.');
        const defaultBranch = branches.includes(message.defaultBranch ?? '')
          ? message.defaultBranch
          : repo.default_branch;
        if (message.branch && !branches.includes(message.branch)) {
          throw new GitHubError(404, 'This branch is unavailable. Choose an existing branch.');
        }
        const branch = message.branch ?? branches.find(name => name === defaultBranch) ?? branches[0];
        const previous = await storage.settings();
        if (message.restore && matchesSyncDestination({ login: auth.login, repository, branch }, auth.login, previous)) {
          await client.branchHead(repository, branch);
          await ensureRepoReady(client, { login: auth.login, repository, branch }, previous);
          if ((await storage.auth())?.token !== auth.token) throw new Error('Your GitHub account changed. Try again.');
          void retryInBackground(true).catch(() => {});
          void refreshInBackground();
          return { settings: previous, branches };
        }
        const tree = await client.repositoryTree(repository, branch, false);
        if (!tree) throw new Error('Could not check the repository files. Try again.');
        const hasFiles = Boolean(tree.tree.length || tree.truncated);
        const confirmation = JSON.stringify([auth.login, previous.repository, previous.branch, repository, branch, tree.sha, Boolean(message.updateMetadata)]);
        if (message.confirmation !== undefined && message.confirmation !== confirmation) {
          throw new Error('The repository or current selection changed. Review the switch again.');
        }
        if ((previous.repository || hasFiles) && !message.confirmation) {
          return { confirmation, repository, branch, hasFiles, private: repo.private,
            previousRepository: previous.repository, previousBranch: previous.branch };
        }
        if ((await storage.auth())?.token !== auth.token) throw new Error('Your GitHub account changed. Try again.');
        const settings = { ...await storage.settings(), repository, branch,
          repositoryId: repo.id, defaultBranch: repo.default_branch, branchExplicit: Boolean(message.branch) };
        let warning: string | undefined;
        try {
          await ensureRepoReady(client, { login: auth.login, repository, branch }, settings);
        } catch (error) {
          if (message.restore) throw error;
          warning = syncFailure(error).message;
        }
        if ((await storage.auth())?.token !== auth.token) throw new Error('Your GitHub account changed. Try again.');
        await storage.saveSettings(settings);
        if (message.updateMetadata) await updateRepositoryMetadata(client, settings.repository);
        void retryInBackground(true).catch(() => {});
        void notifyCapture();
        void refreshInBackground();
        return { settings, branches, warning };
      });
    case 'RETRY':
      return serialize(() => retryPending(message.id));
    case 'CLEAR_PENDING':
      await serialize(() => storage.clearPending());
      return { ok: true };
    case 'CODEFORCES_CAPTURED':
      return serialize(async () => {
        const settings = await storage.settings();
        if (!settings.enabledPlatforms.codeforces) return { status: 'disabled', outcome: 'capture-disabled' as const, recoveryClass: 'ineligible' as const };
        const pending = message.pending;
        if (pending.code.length > 512 * 1024) throw new Error('Codeforces source is too large to queue safely.');
        await storage.saveCodeforcesPending(pending);
        // A regular-practice submission is queued while its verdict is checked;
        // contest-held submissions never reach this handler (the adapter rejects
        // them before capture), so they cannot be reported as synchronised.
        return { status: 'pending' };
      });
    case 'CODEFORCES_STATUS':
      return serialize(() => processCodeforcesStatus(message.candidates));
    case 'SUBMISSION_ACCEPTED':
    case 'LEETCODE_ACCEPTED':
      return serialize(async () => {
        const settings = await storage.settings();
        if (message.type === 'SUBMISSION_ACCEPTED' && message.destinationKey) {
          const destination = selectedDestination(await storage.auth(), settings);
          if (!destination || progressKey(destination) !== message.destinationKey) {
            throw new Error('Repository changed. Submit again to sync here.');
          }
        }
        const platform = message.submission.platform || 'leetcode';
        if (settings.enabledPlatforms?.[platform] === false) return { status: 'disabled', outcome: 'capture-disabled' as const, recoveryClass: 'ineligible' as const };
        if (!settings.autoSync) return { status: 'paused', outcome: 'capture-disabled' as const, recoveryClass: 'ineligible' as const };
        const { description: _description, ...submission } = message.submission;
        return sync(submission);
      });
    case 'CONTEST_SUBMISSION_ACCEPTED':
      return serialize(() => captureContestSubmission(message.submission, message.context, message.destinationKey));
  }
}

async function notifyCapture() {
  if (!chrome.tabs.sendMessage) return;
  try {
    const patterns = chrome.runtime.getManifest().content_scripts?.flatMap(script => script.matches ?? []);
    if (!patterns?.length) return;
    const tabs = await chrome.tabs.query({ url: patterns });
    await Promise.all(tabs.map(tab => tab.id == null ? undefined :
      chrome.tabs.sendMessage(tab.id, { type: 'AQUA_CAPTURE_CHANGED' }).catch(() => {})));
  } catch {
    // Tabs without a running content script will read the current policy on mount.
  }
}

function canSend(message: Message, sender: chrome.runtime.MessageSender) {
  if (sender.id !== chrome.runtime.id || !sender.url) return false;
  const extensionPage = ['aqua.html', 'popup.html'].some(page => {
    const url = chrome.runtime.getURL(page);
    return sender.url === url || sender.url!.startsWith(url + '?') || sender.url!.startsWith(url + '#');
  });
  const welcomeUrl = chrome.runtime.getURL('welcome.html');
  const welcomePage = sender.url === welcomeUrl || sender.url.startsWith(welcomeUrl + '?') || sender.url.startsWith(welcomeUrl + '#');
  if (welcomePage) return message.type === 'CONNECT_GITHUB';
  if (message.type === 'OPEN_SYNC_RECOVERY') {
    return extensionPage || (sender.frameId === 0 && Boolean(problemFromUrl(sender.url)));
  }
  if (message.type === 'CHECK_PROBLEM' || message.type === 'GET_CAPTURE_STATE' ||
      message.type === 'SUBMISSION_ACCEPTED' || message.type === 'LEETCODE_ACCEPTED' || message.type === 'CONTEST_SUBMISSION_ACCEPTED') {
    if (sender.frameId !== 0) return false;
    // The content script can survive a same-origin SPA navigation. For the top
    // frame, prefer Chrome's current tab URL when it matches the sender origin.
    const original = problemFromUrl(sender.url);
    const tabUrl = sender.tab?.url;
    const current = original && tabUrl?.startsWith(new URL(original.url).origin + '/') ? problemFromUrl(tabUrl) : original;
    if (!current) return false;
    if (message.type === 'GET_CAPTURE_STATE') return true;
    const sent = problemFromUrl(message.type === 'CHECK_PROBLEM' ? message.url : message.submission.url);
    return Boolean(sent && problemId(sent) === problemId(current) &&
      (message.type === 'CHECK_PROBLEM' ||
        (message.submission.platform ?? 'leetcode') === current.platform &&
        problemId({ platform: current.platform, slug: message.submission.slug }) === problemId(current)));
  }
  if (message.type === 'CODEFORCES_CAPTURED' || message.type === 'CODEFORCES_STATUS') {
    return sender.frameId === 0 && /^https:\/\/codeforces\.com\/problemset\/(?:problem\/\d+\/[^/?#]+|submit|status)(?:[/?#]|$)/.test(sender.url);
  }
  if (message.type === 'CLAIM_ACHIEVEMENT' || message.type === 'ACK_ACHIEVEMENT' || message.type === 'RELEASE_ACHIEVEMENT') {
    return sender.frameId === 0 && sender.tab?.id !== undefined && Boolean(problemFromUrl(sender.url));
  }
  return extensionPage;
}

chrome.runtime.onMessage.addListener((raw, sender, respond) => {
  if (raw?.type === 'AQUA_COPY_GITHUB_CODE' || raw?.type === 'OPEN_WELCOME_POPUP') return;
  if (!isMessage(raw) || !canSend(raw, sender)) {
    respond({ error: 'Invalid or unauthorized message' });
    return;
  }
  activeMessages++;
  let replied = false;
  const reply = (value: unknown) => {
    if (replied) return;
    replied = true;
    respond(value);
  };
  void trustedStorage.then(() => handleMessage(raw, sender, reply)).then(reply, error => {
    const failure = syncFailure(error);
    // Keep the established message contract stable. Structured diagnostics are
    // retained on the destination-scoped pending record rather than exposed to
    // content pages or UI surfaces.
    reply({ error: failure.message, ...(failure.recovery && { recovery: failure.recovery }) });
  }).finally(() => {
    activeMessages--;
    void tryReloadUpdate();
  });
  return true;
});
