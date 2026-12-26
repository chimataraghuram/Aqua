import type { Submission } from '../../shared/types';
import { observeSubmission } from '../observe-submission';
import { queryText, readEditorCode, type PlatformAdapter } from '../types';

const verdictSelectors = [
  '[data-testid*="verdict"]',
  '[data-testid*="status"]',
  '[class*="submission-status"]',
  '[class*="result-status"]',
  '[class*="success-status"]',
  '[class*="verdict"]',
  '[class*="accepted"]',
  '.status-message',
  '.result-status',
  '[role="status"]',
];

export class Code360Adapter implements PlatformAdapter {
  readonly platform = 'code360' as const;

  isPage(): boolean {
    const onHost =
      (location.hostname.endsWith('naukri.com') &&
        location.pathname.includes('/code360/')) ||
      location.hostname.endsWith('code360.com');
    if (!onHost) return false;
    return (
      /\/problems\b/.test(location.pathname) ||
      Boolean(document.querySelector('.monaco-editor, .ace_editor, .cm-editor'))
    );
  }

  submission(): Submission | null {
    const parts = location.pathname.split('/').filter(Boolean);
    const idx = parts.indexOf('problems');
    const rawSlug = idx >= 0 ? parts[idx + 1] : '';
    const slug = rawSlug.split('?')[0] || '';
    if (!slug) return null;

    const title =
      queryText([
        'h1.problem-title',
        '[class*="problem-title"]',
        'h1',
      ]) || slug.replaceAll('-', ' ');

    const difficulty = queryText([
      '[class*="difficulty"]',
      '.badge-difficulty',
    ]);

    const language =
      queryText([
        '[class*="language-select"] [class*="singleValue"]',
        'select[class*="language"]',
        '[data-testid*="language"]',
        '[class*="lang-selector"]',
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
      timestamp: Date.now(),
    };
  }

  observe(send: (submission: Submission) => void, onMissingCode: () => void): () => void {
    return observeSubmission(
      this,
      verdictSelectors,
      /\b(?:accepted|correct answer|all test cases passed|solved|success(?:ful|fully)?)\b/i,
      send,
      onMissingCode,
    );
  }
}
