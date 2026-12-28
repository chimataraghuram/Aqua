import type { Submission } from '../../shared/types';
import { observeSubmission } from '../observe-submission';
import { captureTimestamp, queryText, readEditorCode, type PlatformAdapter } from '../types';

const verdictSelectors = [
  '[data-e2e-locator="submission-result"]',
  '[data-cy="submission-result"]',
  '[data-e2e-locator*="submission"]',
  '[data-cy*="submission"]',
  '[class*="submission-result"]',
  '[role="status"]',
];

export class LeetCodeAdapter implements PlatformAdapter {
  readonly platform = 'leetcode' as const;

  isPage(): boolean {
    return (
      (location.hostname === 'leetcode.com' || location.hostname === 'www.leetcode.com') &&
      location.pathname.startsWith('/problems/')
    );
  }

  submission(): Submission | null {
    const slug = location.pathname.split('/').filter(Boolean)[1] || '';
    const title =
      queryText([
        '[data-e2e-locator="question-title"]',
        '[data-cy="question-title"]',
        'h1',
      ]) || slug.replaceAll('-', ' ');
    const code = readEditorCode();
    if (!slug) return null;

    return {
      platform: this.platform,
      title,
      slug,
      url: location.href.split('?')[0] || location.href,
      id: (title.match(/^\d+/) || slug.match(/^\d+/) || [])[0],
      difficulty: queryText([
        '[data-difficulty]',
        'div[class*="text-difficulty"]',
      ]),
      language:
        queryText([
          'button[data-e2e-locator="lang-selector-button"]',
          '[data-cy="lang-select"]',
          'button[class*="lang"]',
        ]) || 'text',
      code,
      ...captureTimestamp(),
    };
  }

  resultDetails(): Pick<Submission, 'runtime' | 'memory'> {
    const bodyText = document.body?.innerText || '';
    const rtMatch = bodyText.match(/Runtime\s+(\d+\s*ms)(?:\s*\|\s*Beats\s*([\d.]+%))?/i);
    const memMatch = bodyText.match(/Memory\s+([\d.]+\s*MB)(?:\s*\|\s*Beats\s*([\d.]+%))?/i);

    return {
      runtime: rtMatch ? `${rtMatch[1]}${rtMatch[2] ? ` (Beats ${rtMatch[2]})` : ''}` : undefined,
      memory: memMatch ? `${memMatch[1]}${memMatch[2] ? ` (Beats ${memMatch[2]})` : ''}` : undefined,
    };
  }

  observe(send: (submission: Submission) => void, onMissingCode: () => void): () => void {
    return observeSubmission(this, verdictSelectors, /^accepted\b/i, send, onMissingCode);
  }
}
