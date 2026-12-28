import type { Submission } from '../../shared/types';
import { observeSubmission } from '../observe-submission';
import { captureTimestamp, queryText, readEditorCode, type PlatformAdapter } from '../types';

const verdictSelectors = [
  'app-console .output-content',
  '.editor-console .output-content',
  '.output-content',
];

export class NeetCodeAdapter implements PlatformAdapter {
  readonly platform = 'neetcode' as const;

  isPage(): boolean {
    return (
      location.hostname.endsWith('neetcode.io') &&
      /^\/problems\/[^/]+/.test(location.pathname)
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
        'h1.title',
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

    const code = readEditorCode() || Array.from(document.querySelectorAll('.monaco-editor .view-lines .view-line')).map(el => el.textContent ?? '').join('\n');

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
      /\b(?:accepted|all test cases passed|you have successfully completed this problem)\b/i,
      send,
      onMissingCode,
    );
  }
}
