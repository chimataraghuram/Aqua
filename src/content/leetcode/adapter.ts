import type { Submission } from '../../shared/types';
import { queryText, readEditorCode, type PlatformAdapter } from '../types';

export class LeetCodeAdapter implements PlatformAdapter {
  readonly platform = 'leetcode' as const;
  private last = '';
  private armed = false;

  isPage(): boolean {
    return (
      location.hostname === 'leetcode.com' &&
      location.pathname.startsWith('/problems/')
    );
  }

  submission(): Submission | null {
    const status = queryText([
      '[data-e2e-locator="submission-result"]',
      '[data-cy="submission-result"]',
      '.text-lc-green-s',
      '.text-green-s',
      'span[class*="text-green"]',
    ]);
    if (!/accepted/i.test(status)) return null;

    const slug = location.pathname.split('/').filter(Boolean)[1] || '';
    const title =
      queryText([
        '[data-e2e-locator="question-title"]',
        '[data-cy="question-title"]',
        'h1',
      ]) || slug.replaceAll('-', ' ');
    const code = readEditorCode();
    if (!slug || !code) return null;

    const bodyText = document.body?.innerText || '';
    const rtMatch = bodyText.match(/Runtime\s+(\d+\s*ms)(?:\s*\|\s*Beats\s*([\d.]+%))?/i);
    const memMatch = bodyText.match(/Memory\s+([\d.]+\s*MB)(?:\s*\|\s*Beats\s*([\d.]+%))?/i);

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
      description: queryText(['[data-track-load="description_content"]']),
      language:
        queryText([
          'button[data-e2e-locator="lang-selector-button"]',
          '[data-cy="lang-select"]',
          'button[class*="lang"]',
        ]) || 'text',
      code,
      runtime: rtMatch ? `${rtMatch[1]}${rtMatch[2] ? ` (Beats ${rtMatch[2]})` : ''}` : undefined,
      memory: memMatch ? `${memMatch[1]}${memMatch[2] ? ` (Beats ${memMatch[2]})` : ''}` : undefined,
      timestamp: Date.now(),
    };
  }

  observe(send: (submission: Submission) => void): void {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const check = () => {
      if (!this.armed) return;
      const submission = this.submission();
      const key = submission ? `${submission.slug}:${submission.code}` : '';
      if (submission && key !== this.last) {
        this.last = key;
        this.armed = false;
        send(submission);
      }
    };
    const debouncedCheck = () => {
      if (timer) clearTimeout(timer);
      timer = setTimeout(check, 400);
    };
    document.addEventListener(
      'click',
      (e) => {
        const btn = (e.target as HTMLElement | null)?.closest('button');
        if (
          btn &&
          (btn.getAttribute('data-e2e-locator') === 'console-submit-button' ||
            /\bsubmit\b/i.test(btn.textContent || ''))
        ) {
          this.armed = true;
          this.last = '';
          setTimeout(debouncedCheck, 1500);
        }
      },
      true
    );
    new MutationObserver(debouncedCheck).observe(document.body, {
      childList: true,
      subtree: true,
      characterData: true,
    });
  }
}
