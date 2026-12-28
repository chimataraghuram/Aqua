import type { Submission } from '../../shared/types';
import { observeSubmission } from '../observe-submission';
import { captureTimestamp, queryText, readEditorCode, type PlatformAdapter } from '../types';

const verdictSelectors = [
  '[class*="_run__container_"]:has(a[href*="/viewsolution/"]) [class*="_status__container_"] > span',
  '[data-testid="verdict"]',
  '[class*="status-text"]',
  '[class*="verdict"]',
  '.correct-answer',
];

export class CodeChefAdapter implements PlatformAdapter {
  readonly platform = 'codechef' as const;

  isPage(): boolean {
    return (
      location.hostname.endsWith('codechef.com') &&
      (location.pathname.includes('/problems/') ||
        location.pathname.includes('/submit/'))
    );
  }

  submission(): Submission | null {
    const parts = location.pathname.split('/').filter(Boolean);
    const idx = parts.indexOf('problems');
    const slug = (idx >= 0 ? parts[idx + 1] : parts[parts.length - 1]) || '';
    const title =
      queryText([
        'div[class*="problemBodyContent"] h3',
        'h1',
        '[class*="problem-title"]',
        '.title',
      ]) || slug;
    const code = readEditorCode();
    if (!slug || !code) return null;

    return {
      platform: this.platform,
      title,
      slug,
      url: location.href.split('?')[0] || location.href,
      difficulty: queryText([
        'div[class*="difficulty-ratings__box"] span[class*="value"]',
        '[class*="difficulty"]',
        '.difficulty-rating',
      ]),
      language:
        queryText([
          '[role="combobox"].MuiSelect-outlined',
          '#language-select',
          '[class*="language-select"]',
          'select[id*="language"]',
          'button[class*="lang"]',
        ]) || 'text',
      code,
      ...captureTimestamp(),
    };
  }

  observe(send: (submission: Submission) => void, onMissingCode: () => void): () => void {
    return observeSubmission(this, verdictSelectors, /^(?:correct answer|accepted|ac)\b/i, send, onMissingCode);
  }
}
