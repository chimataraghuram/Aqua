import type { CodeforcesPendingSubmission, CodeforcesStatusCandidate, Platform, Submission } from '../shared/types';

export function captureTimestamp(): Pick<Submission, 'timestamp' | 'timestampKind' | 'capturedAt'> {
  const capturedAt = Date.now();
  return { timestamp: capturedAt, timestampKind: 'capture-estimate', capturedAt };
}

export interface PlatformAdapter {
  readonly platform: Platform;
  isPage(): boolean;
  submission(): Submission | null;
  resultDetails?(): Pick<Submission, 'runtime' | 'memory'>;
  observe(send: (submission: Submission) => void, onMissingCode: () => void): () => void;
  observeCapture?(send: (pending: CodeforcesPendingSubmission) => Promise<unknown> | void, onMissingCode: () => void): () => void;
  observeStatus?(send: (candidates: CodeforcesStatusCandidate[]) => void): () => void;
  isStatusPage?(): boolean;
}

export const queryText = (selectors: string[]): string =>
  selectors
    .map((selector) => {
      const element = document.querySelector(selector);
      return (element instanceof HTMLSelectElement ? element.selectedOptions[0] : element)?.textContent?.trim() || '';
    })
    .find(Boolean) || '';

export const readEditorCode = (): string => {
  let code = '';
  const receive = (event: Event) => {
    const value = (event as CustomEvent<unknown>).detail;
    if (typeof value === 'string') code = value;
  };
  document.addEventListener('aqua:editor-code', receive, { once: true });
  try {
    document.dispatchEvent(new Event('aqua:read-editor'));
  } finally {
    document.removeEventListener('aqua:editor-code', receive);
  }
  if (code.trim()) return code;

  // Rendered rich-editor lines can be only the currently visible portion of the file.
  if (document.querySelector('.monaco-editor, .ace_editor, .CodeMirror, .cm-editor')) return '';
  const inputs = Array.from(document.querySelectorAll('textarea')).filter(
    input => !input.readOnly && !input.disabled && input.getClientRects().length > 0,
  );
  const editor = inputs.find(input => /\b(code|source|editor)\b/i.test(`${input.name} ${input.id}`));
  return (editor ?? (inputs.length === 1 ? inputs[0] : undefined))?.value ?? '';
};
