import type { Submission } from '../../shared/types';
import { observeSubmission } from '../observe-submission';
import { captureTimestamp, queryText, readEditorCode, type PlatformAdapter } from '../types';

const verdictSelectors = [
  '.submission-wrapper .congrats-heading',
  '[class*="submission-status"]',
  '.judge-status',
  '.congratulations-wrapper',
];

export class HackerRankAdapter implements PlatformAdapter {
  readonly platform = 'hackerrank' as const;

  isPage(): boolean {
    return (
      location.hostname.endsWith('hackerrank.com') &&
      location.pathname.includes('/challenges/')
    );
  }

  submission(): Submission | null {
    const parts = location.pathname.split('/').filter(Boolean);
    const idx = parts.indexOf('challenges');
    const slug = (idx >= 0 ? parts[idx + 1] : parts[0]) || '';
    const title =
      queryText(['h1.ui-icon-label', 'h1.page-label', 'h1']) ||
      slug.replaceAll('-', ' ');
    const code = readEditorCode();
    if (!slug) return null;

    return {
      platform: this.platform,
      title,
      slug,
      url: location.href.split('?')[0] || location.href,
      difficulty: queryText(['.difficulty-block', '[class*="difficulty"]']),
      language:
        queryText([
          '#select-language-label + .select-language',
          '.select-language [class*="singleValue"]',
          'select[id*="language"]',
          '[data-testid="language-selector"]',
        ]) || 'text',
      code,
      ...captureTimestamp(),
    };
  }

  observe(send: (submission: Submission) => void, onMissingCode: () => void): () => void {
    return observeSubmission(this, verdictSelectors, /^(?:congratulations|accepted|success(?:ful|fully)?)\b/i, send, onMissingCode);
  }
}
