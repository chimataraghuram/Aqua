type EditorModel = { getValue(): string };
type MonacoEditor = {
  getModel(): EditorModel | null;
  getDomNode(): HTMLElement | null;
};

function readModel(): string | undefined {
  const monaco = (window as Window & {
    monaco?: { editor?: { getEditors?(): MonacoEditor[]; getModels?(): EditorModel[] } };
  }).monaco?.editor;
  const editors = monaco?.getEditors?.().filter(editor => {
    const node = editor.getDomNode();
    return node?.getClientRects().length &&
      !node.closest('.monaco-diff-editor') && !node.classList.contains('read-only');
  });
  if (editors?.length === 1) return editors[0].getModel()?.getValue();
  if (!editors?.length && document.querySelector('.monaco-editor:not(.read-only)')) {
    const models = monaco?.getModels?.();
    if (models?.length === 1) return models[0].getValue();
  }

  const ace = document.querySelector<HTMLElement & { env?: { editor?: EditorModel } }>('.ace_editor:not(.ace_read-only)');
  const cm5 = document.querySelector<HTMLElement & { CodeMirror?: EditorModel }>('.CodeMirror');
  const cm6 = document.querySelector<HTMLElement & {
    cmView?: { view?: { state?: { doc?: { toString(): string } } } };
  }>('.cm-content[contenteditable="true"]');
  return ace?.env?.editor?.getValue() ?? cm5?.CodeMirror?.getValue() ?? cm6?.cmView?.view?.state?.doc?.toString();
}

// Runs with the site's JavaScript. It reads only the editor and never uses extension APIs.
document.addEventListener('aqua:read-editor', () => {
  try {
    const code = readModel();
    if (typeof code === 'string') document.dispatchEvent(new CustomEvent('aqua:editor-code', { detail: code }));
  } catch {
    // The editor may be unmounted or still loading.
  }
});
