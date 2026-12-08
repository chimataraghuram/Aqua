import type { Platform, Submission } from '../shared/types';

export interface PlatformAdapter {
  readonly platform: Platform;
  isPage(): boolean;
  submission(): Submission | null;
  observe(send: (submission: Submission) => void): void;
}

export const queryText = (selectors: string[]): string =>
  selectors
    .map((selector) => document.querySelector(selector)?.textContent?.trim() || '')
    .find(Boolean) || '';

export const readEditorCode = (): string => {
  const clean = (s: string) => s.replace(/\u00a0/g, ' ');
  const monacoTa = (
    document.querySelector('.monaco-editor textarea.inputarea') as HTMLTextAreaElement | null
  )?.value;
  if (monacoTa && monacoTa.trim().length > 0) return clean(monacoTa);

  const monacoLines = Array.from(document.querySelectorAll('.monaco-editor .view-line'));
  if (monacoLines.length > 0) {
    return clean(monacoLines.map((l) => l.textContent || '').join('\n'));
  }

  const aceLines = Array.from(document.querySelectorAll('.ace_text-layer .ace_line'));
  if (aceLines.length > 0) {
    return clean(aceLines.map((l) => l.textContent || '').join('\n'));
  }

  const cmLines = Array.from(document.querySelectorAll('.CodeMirror-code .CodeMirror-line'));
  if (cmLines.length > 0) {
    return clean(cmLines.map((l) => l.textContent || '').join('\n'));
  }

  const ta = (document.querySelector('textarea') as HTMLTextAreaElement | null)?.value;
  if (ta && ta.trim().length > 0) return clean(ta);

  return '';
};
