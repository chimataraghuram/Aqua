import type { Submission } from '../../shared/types';
import { observeSubmission } from '../observe-submission';
import { captureTimestamp, queryText, readEditorCode, type PlatformAdapter } from '../types';

const verdictSelectors = [
  '[data-testid*="verdict"]',
  '[data-testid*="status"]',
  '[class*="submission-status"]',
  '[class*="result-status"]',
  '[class*="verdict"]',
  '[class*="accepted"]',
  '[role="status"]',
  '[class*="CasesPanel"] [class*="status"]',
  '[class*="Output"] [class*="status"]',
  '[class*="output"] [class*="status"]',
];

export class TakeYouForwardAdapter implements PlatformAdapter {
  readonly platform = 'takeuforward' as const;

  isPage(): boolean {
    if (!location.hostname.endsWith('takeuforward.org')) return false;
    // Keep the content script inside coding routes. A generic editor selector
    // alone would decorate unrelated account/settings pages.
    return /\/(?:problems?|practice)\b/.test(location.pathname) ||
      (location.pathname.startsWith('/plus/') && Boolean(document.querySelector('.monaco-editor, .ace_editor, .cm-editor')));
  }

  submission(): Submission | null {
    const parts = location.pathname.split('/').filter(Boolean);
    const slug = (parts.at(-1) || '').split('?')[0] || '';
    if (!slug) return null;

    const title =
      queryText([
        '[class*="ProblemPanel"] h1',
        'h1.problem-title',
        '[class*="problem-title"]',
        'main h1',
        'h1',
      ]) || slug.replaceAll('-', ' ');

    const difficulty = queryText([
      '[class*="difficulty"]',
      '[data-testid*="difficulty"]',
    ]);

    const language =
      queryText([
        '[class*="language"] [class*="singleValue"]',
        'button[class*="language"]',
        'select[class*="language"]',
        '[data-testid*="language"]',
      ]) || 'text';

    const code = readEditorCode() || Array.from(document.querySelectorAll('.monaco-editor .view-lines .view-line, .ace_line, .cm-line')).map(el => el.textContent ?? '').join('\n');

    return {
      platform: this.platform,
      title,
      slug,
      url: location.href.split('?')[0] || location.href,
      difficulty,
      language,
      code,
      ...captureTimestamp(),
    };
  }

  observe(send: (submission: Submission) => void, onMissingCode: () => void): () => void {
    return observeSubmission(
      this,
      verdictSelectors,
      /\b(?:accepted|solved|all test cases passed|correct)\b/i,
      send,
      onMissingCode,
    );
  }
}
