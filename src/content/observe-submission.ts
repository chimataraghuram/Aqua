import type { Submission } from '../shared/types';
import { queryText, type PlatformAdapter } from './types';

const rejected = /\b(?:not accepted|unsuccessful|wrong answer|time limit exceeded|memory limit exceeded|runtime error|compilation error|compile error|failed|rejected)\b/i;

export function problemKey(): string {
  const codeforces = location.pathname.match(/^\/problemset\/problem\/(\d+)\/([A-Za-z0-9]+)/);
  if (codeforces) return `${codeforces[1]}${codeforces[2]}`;
  if (location.hostname === 'codeforces.com' && /^\/problemset\/submit\/?$/.test(location.pathname)) {
    return document.querySelector<HTMLInputElement>('input[name="submittedProblemCode"]')?.value.trim() || 'codeforces-submit';
  }
  return location.pathname.match(/\/(?:problems|challenges|submit)\/([^/]+)/)?.[1] ?? '';
}

export function observeSubmission(
  adapter: PlatformAdapter,
  selectors: string[],
  accepted: RegExp,
  send: (submission: Submission) => void,
  onMissingCode: () => void,
): () => void {
  let attempt: {
    problem: string;
    expires: number;
    previousStatus: string;
    sawClearVerdict: boolean;
    submission: Submission | null;
  } | undefined;

  const isAccepted = (status: string) => accepted.test(status) && !rejected.test(status);
  const observer = new MutationObserver(() => {
    if (!attempt) return;
    if (!adapter.isPage() || problemKey() !== attempt.problem || Date.now() > attempt.expires) {
      attempt = undefined;
      return;
    }

    const status = queryText(selectors);
    if (!isAccepted(status)) {
      if (rejected.test(status) && status !== attempt.previousStatus) attempt = undefined;
      else attempt.sawClearVerdict = true;
      return;
    }
    if (!attempt.sawClearVerdict) return;

    const { submission } = attempt;
    attempt = undefined;
    if (!submission?.code.trim()) {
      onMissingCode();
      return;
    }
    send({ ...submission, ...adapter.resultDetails?.() });
  });

  const onClick = (event: MouseEvent) => {
    const button = event.target instanceof Element && event.target.closest('button, [role="button"], input[type="submit"]');
    if (!button || !adapter.isPage()) return;
    const label = button.getAttribute('aria-label') || button.textContent || button.getAttribute('value') || '';
    if (button.getAttribute('data-e2e-locator') !== 'console-submit-button' && !/\bsubmit\b/i.test(label)) return;

    const problem = problemKey();
    if (attempt?.problem === problem && Date.now() <= attempt.expires) return;
    const status = queryText(selectors);
    attempt = {
      problem,
      expires: Date.now() + 120_000,
      previousStatus: status,
      sawClearVerdict: !isAccepted(status),
      submission: adapter.submission(),
    };
    if (adapter.platform === 'leetcode' || adapter.platform === 'hackerrank') {
      document.dispatchEvent(new Event('aqua:watch-submit'));
    }
  };

  const onSubmittedCode = (event: Event) => {
    const code: unknown = (event as CustomEvent).detail;
    if (attempt?.submission && attempt.problem === problemKey() && Date.now() <= attempt.expires &&
        typeof code === 'string' && code.trim()) {
      attempt.submission.code = code;
    }
  };

  document.addEventListener('click', onClick, true);
  document.addEventListener('aqua:submitted-code', onSubmittedCode);
  observer.observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['class', 'hidden', 'aria-hidden'] });
  return () => {
    observer.disconnect();
    document.removeEventListener('click', onClick, true);
    document.removeEventListener('aqua:submitted-code', onSubmittedCode);
  };
}
