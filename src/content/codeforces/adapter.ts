import type { CodeforcesPendingSubmission, CodeforcesStatusCandidate, Submission } from '../../shared/types';
import { captureTimestamp, queryText, readEditorCode, type PlatformAdapter } from '../types';

const problemRoute = /^\/problemset\/problem\/(\d+)\/([A-Za-z0-9]+)\/?$/;
const submitRoute = /^\/problemset\/submit\/?$/;
const statusRoute = /^\/problemset\/status\/?$/;
const currentUrl = () => location.href || `https://${location.hostname}${location.pathname}`;

/** Gym and contest routes deliberately remain outside the eligible practice surface. */
export function isCodeforcesGymUrl(input: string = currentUrl()): boolean {
  const url = new URL(input, currentUrl());
  return url.hostname === 'codeforces.com' && /^\/gym(?:\/|$)/.test(url.pathname);
}

export function isCodeforcesContestUrl(input: string = currentUrl()): boolean {
  const url = new URL(input, currentUrl());
  return url.hostname === 'codeforces.com' && /^\/contest(?:\/|$)/.test(url.pathname);
}

/** Stable namespace for Gym identities; Gym A must never collide with contest 1A. */
export function codeforcesGymProblemFromUrl(input: string = currentUrl()) {
  const url = new URL(input, typeof location === 'undefined' ? 'https://codeforces.com' : location.href);
  const match = url.pathname.match(/^\/gym\/(\d+)\/problem\/([A-Za-z0-9]+)\/?$/);
  if (!match || url.hostname !== 'codeforces.com') return;
  return {
    contestId: match[1],
    problemIndex: match[2],
    problemId: `gym:${match[1]}:${match[2].toLowerCase()}`,
    url: `${url.origin}${url.pathname}`,
  };
}

export function codeforcesProblemFromUrl(input: string = currentUrl()) {
  const url = new URL(input, typeof location === 'undefined' ? 'https://codeforces.com' : location.href);
  const match = problemRoute.exec(url.pathname);
  if (!match || url.hostname !== 'codeforces.com') return;
  return { contestId: match[1], problemIndex: match[2], problemId: `${match[1]}${match[2]}`, url: `${url.origin}${url.pathname}` };
}

function accountName(): string | undefined {
  const link = document.querySelector<HTMLAnchorElement>('a[href^="/profile/"]');
  const match = link?.getAttribute('href')?.match(/^\/profile\/([^/?#]+)/);
  return match?.[1] || undefined;
}

function selectedLanguage(form: HTMLFormElement): { name: string; id?: string } {
  const select = form.querySelector<HTMLSelectElement>('select[name="programTypeId"]');
  const option = select?.selectedOptions[0];
  const raw = option?.textContent?.trim() || 'Codeforces code';
  const cleaned = raw.replace(/\([^)]*\)/g, '').replace(/\s+/g, ' ').trim();
  const name = /^(?:gnu\s*)?(?:c\+\+|g\+\+)/i.test(cleaned) ? 'C++'
    : /^Python\s*\d*/i.test(cleaned) ? 'Python'
      : /^Java\s*\d+/i.test(cleaned) ? 'Java' : cleaned;
  return { name: name || 'Codeforces code', id: option?.value || undefined };
}

function readSelectedFile(form: HTMLFormElement): Promise<string | undefined> {
  const input = form.querySelector<HTMLInputElement>('input[type="file"][name="sourceFile"]');
  const file = input?.files?.[0];
  if (!file) return Promise.resolve(undefined);
  return file.text().then(value => value.trim() ? value : undefined).catch(() => undefined);
}

function regularForm(): HTMLFormElement | undefined {
  return document.querySelector<HTMLFormElement>('#sidebar form.submitForm.submitFrameForm, form.submit-form.submitFrameForm') || undefined;
}

function formProblem(form: HTMLFormElement): ReturnType<typeof codeforcesProblemFromUrl> {
  const direct = codeforcesProblemFromUrl();
  if (direct) return direct;
  const code = form.querySelector<HTMLInputElement>('input[name="submittedProblemCode"]')?.value.trim().match(/^(\d+)([A-Za-z][0-9]*)$/);
  if (!code) return;
  return { contestId: code[1], problemIndex: code[2], problemId: `${code[1]}${code[2]}`,
    url: `https://codeforces.com/problemset/problem/${code[1]}/${code[2]}` };
}

function titleFor(problem: ReturnType<typeof codeforcesProblemFromUrl>, form: HTMLFormElement): string {
  const title = problemRoute.test(location.pathname)
    ? queryText(['.problem-statement .title', '.problem-statement h1', 'div.problem-statement .title', 'h1'])
    : '';
  return title || `${problem?.problemId || form.querySelector<HTMLInputElement>('input[name="submittedProblemCode"]')?.value || 'Codeforces problem'}`;
}

export function parseCodeforcesTimestamp(value: string): number | undefined {
  const match = value.trim().match(/^([A-Z][a-z]{2})\/(\d{1,2})\/(\d{4})\s+(\d{1,2}):(\d{2})UTC([+-])(\d{1,2})(?:\.(\d+))?$/);
  if (match) {
    const months: Record<string, number> = { Jan: 0, Feb: 1, Mar: 2, Apr: 3, May: 4, Jun: 5, Jul: 6, Aug: 7, Sep: 8, Oct: 9, Nov: 10, Dec: 11 };
    const offsetHours = Number(match[7]) + Number(`0.${match[8] || '0'}`);
    const offsetMinutes = (match[6] === '+' ? 1 : -1) * Math.round(offsetHours * 60);
    return Date.UTC(Number(match[3]), months[match[1]], Number(match[2]), Number(match[4]), Number(match[5])) - offsetMinutes * 60_000;
  }
  const fallback = Date.parse(value);
  return Number.isFinite(fallback) ? fallback : undefined;
}

export function isVerifiedCodeforcesAcceptance(verdict: string | undefined, waiting: string | undefined): boolean {
  return verdict === 'OK' && waiting === 'false';
}

function statusCandidate(row: Element): CodeforcesStatusCandidate | undefined {
  const submissionId = row.getAttribute('data-submission-id') || row.getAttribute('submissionid') ||
    row.querySelector('td.id-cell a.view-source')?.textContent?.trim() || '';
  const problem = row.querySelector<HTMLAnchorElement>('td.status-small[data-problemid] a[href*="/problemset/problem/"]');
  const match = problem?.getAttribute('href')?.match(/\/problemset\/problem\/(\d+)\/([^/]+)/);
  const cells = row.querySelectorAll('td');
  const timestamp = cells[1]?.textContent?.trim() || '';
  const language = cells[4]?.textContent?.trim() || '';
  const verdictCell = row.querySelector('td.status-cell.status-verdict-cell');
  if (!submissionId || !match || !language || !timestamp) return;
  const parsed = parseCodeforcesTimestamp(timestamp);
  if (!Number.isFinite(parsed)) return;
  const machineVerdict = row.querySelector<HTMLElement>('[submissionverdict]');
  const machineWaiting = row.querySelector<HTMLElement>('[waiting]');
  return {
    submissionId,
    contestId: match[1],
    problemIndex: match[2],
    language,
    verdict: row.getAttribute('submissionverdict') || machineVerdict?.getAttribute('submissionverdict') || verdictCell?.getAttribute('submissionverdict') || undefined,
    waiting: row.getAttribute('waiting') || machineWaiting?.getAttribute('waiting') || verdictCell?.getAttribute('waiting') || undefined,
    submittedAt: parsed as number,
    account: accountName(),
  };
}

export class CodeforcesAdapter implements PlatformAdapter {
  readonly platform = 'codeforces' as const;

  isPage(): boolean {
    return location.hostname === 'codeforces.com' && !isCodeforcesGymUrl() && !isCodeforcesContestUrl() &&
      (problemRoute.test(location.pathname) || submitRoute.test(location.pathname) || this.isStatusPage());
  }

  isStatusPage(): boolean {
    return location.hostname === 'codeforces.com' && statusRoute.test(location.pathname) && location.search.includes('my=on');
  }

  submission(): Submission | null {
    const form = regularForm();
    const problem = form && formProblem(form);
    if (!problem || !form) return null;
    const language = selectedLanguage(form);
    const code = readEditorCode();
    return {
      platform: this.platform,
      title: titleFor(problem, form),
      slug: problem.problemId,
      id: problem.problemId,
      url: problem.url,
      language: language.name,
      code,
      ...captureTimestamp(),
    };
  }

  observe(send: (submission: Submission) => void, onMissingCode: () => void): () => void {
    if (this.isStatusPage()) return () => {};
    const form = regularForm();
    if (!form) return () => {};
    let active = true;
    const onSubmit = () => {
      if (!active) return;
      const base = this.submission();
      if (!base) { onMissingCode(); return; }
      void readSelectedFile(form).then(fileCode => {
        if (!active) return;
        const pending = fileCode || base.code;
        if (!pending.trim()) { onMissingCode(); return; }
        send({ ...base, code: pending });
      });
    };
    form.addEventListener('submit', onSubmit, true);
    return () => { active = false; form.removeEventListener('submit', onSubmit, true); };
  }

  observeCapture(send: (pending: CodeforcesPendingSubmission) => Promise<unknown> | void, onMissingCode: () => void): () => void {
    const form = regularForm();
    if (!form || this.isStatusPage()) return () => {};
    let active = true;
    const onSubmit = (event: SubmitEvent) => {
      const problem = formProblem(form);
      if (!problem || !active) return;
      event.preventDefault();
      const base = this.submission();
      if (!base) { onMissingCode(); return; }
      const language = selectedLanguage(form);
      void readSelectedFile(form).then(fileCode => {
        if (!active) return;
        const code = fileCode || base.code;
        if (!code.trim()) { onMissingCode(); return; }
        const pending = { id: crypto.randomUUID(), platform: 'codeforces' as const, account: accountName(), contestId: problem.contestId,
          problemIndex: problem.problemIndex, problemId: problem.problemId, title: base.title, problemUrl: problem.url,
          language: language.name, languageId: language.id, code, capturedAt: Date.now(),
          participation: 'regular-practice' as const, state: 'awaiting-verdict' as const, attempts: 0, expiresAt: Date.now() + 24 * 60 * 60 * 1000 };
        Promise.resolve(send(pending)).finally(() => {
          if (active) HTMLFormElement.prototype.submit.call(form);
        });
      });
    };
    form.addEventListener('submit', onSubmit, true);
    return () => { active = false; form.removeEventListener('submit', onSubmit, true); };
  }

  observeStatus(send: (candidates: CodeforcesStatusCandidate[]) => void): () => void {
    if (!this.isStatusPage()) return () => {};
    let last = '';
    const scan = () => {
      const candidates = Array.from(document.querySelectorAll('table.status-frame-datatable tr[data-submission-id]'))
        .map(statusCandidate).filter((item): item is CodeforcesStatusCandidate => Boolean(item));
      const key = JSON.stringify(candidates);
      if (key !== last && candidates.length) { last = key; send(candidates); }
    };
    const observer = new MutationObserver(scan);
    if (document.body) observer.observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['submissionverdict', 'waiting'] });
    scan();
    return () => observer.disconnect();
  }
}
