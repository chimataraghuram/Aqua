import type { Submission } from '../../shared/types';
import { observeSubmission } from '../observe-submission';
import { captureTimestamp, queryText, readEditorCode, type PlatformAdapter } from '../types';

const verdictSelectors = [
  '[data-testid="submission-status"]',
  '[class*="problems_problem_solved_successfully__"] h3',
  '.problems_content__status__text',
  '.ui.green.message',
];

export class GeeksforGeeksAdapter implements PlatformAdapter {
  readonly platform = 'geeksforgeeks' as const;

  isPage(): boolean {
    return (
      location.hostname.endsWith('geeksforgeeks.org') &&
      location.pathname.includes('/problems/')
    );
  }

  submission(): Submission | null {
    const parts = location.pathname.split('/').filter(Boolean);
    const idx = parts.indexOf('problems');
    const slug = (idx >= 0 ? parts[idx + 1] : parts[0]) || '';
    const title =
      queryText(['h3[class*="g-m-0"]', '.problems_header_content__title h3', 'h1']) ||
      slug.replaceAll('-', ' ');
    const code = readEditorCode();
    if (!slug || !code) return null;

    return {
      platform: this.platform,
      title,
      slug,
      url: location.href.split('?')[0] || location.href,
      difficulty: queryText([
        '.problems_header_description__level',
        '[class*="difficulty"]',
      ]),
      language:
        queryText([
          '[class*="problems_language_dropdown"] .divider.text',
          '.problems_language_dropdown__select',
          'button[class*="language"]',
          'select[name*="lang"]',
        ]).replace(/\s*\([^)]*\)\s*$/, '') || 'text',
      code,
      ...captureTimestamp(),
    };
  }

  observe(send: (submission: Submission) => void, onMissingCode: () => void): () => void {
    return observeSubmission(this, verdictSelectors, /^(?:problem solved successfully|correct answer|accepted)\b/i, send, onMissingCode);
  }
}
