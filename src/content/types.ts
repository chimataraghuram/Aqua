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

  const w = window as unknown as {
    monaco?: { editor?: { getModels?: () => Array<{ getValue?: () => string }> } };
  };
  const monacoModelVal = w.monaco?.editor?.getModels?.()?.[0]?.getValue?.();
  if (monacoModelVal && monacoModelVal.trim().length > 0) return clean(monacoModelVal);

  const aceEl = document.querySelector('.ace_editor') as unknown as { env?: { editor?: { getValue?: () => string } } } | null;
  const aceVal = aceEl?.env?.editor?.getValue?.();
  if (aceVal && aceVal.trim().length > 0) return clean(aceVal);

  const cm5El = document.querySelector('.CodeMirror') as unknown as { CodeMirror?: { getValue?: () => string } } | null;
  const cm5Val = cm5El?.CodeMirror?.getValue?.();
  if (cm5Val && cm5Val.trim().length > 0) return clean(cm5Val);

  const cm6El = document.querySelector('.cm-content') as unknown as { cmView?: { view?: { state?: { doc?: { toString?: () => string } } } } } | null;
  const cm6Val = cm6El?.cmView?.view?.state?.doc?.toString?.();
  if (cm6Val && cm6Val.trim().length > 0) return clean(cm6Val);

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
