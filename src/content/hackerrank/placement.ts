const editorSelector = '.monaco-editor, .CodeMirror, .ace_editor, .cm-editor';
const controlSelector = 'button, a, [role="button"], [aria-label], [title], [tabindex], span, div';

function renderable(element: HTMLElement) {
  return element.getClientRects().length > 0 && getComputedStyle(element).visibility === 'visible';
}

function editable(editor: HTMLElement) {
  return renderable(editor) && !editor.closest('.monaco-diff-editor, .read-only, .ace_read-only, [hidden]');
}

function findToolbar(editor: HTMLElement, root: ParentNode) {
  if (editor === root) return;
  // Find the nearest container shared by the editor and a preceding theme control.
  for (let scope = editor.parentElement; scope && scope !== document.body; scope = scope.parentElement) {
    const control = Array.from(scope.querySelectorAll<HTMLElement>(controlSelector)).find(element => {
      if (editor.contains(element) || element.contains(editor) ||
          !(element.compareDocumentPosition(editor) & Node.DOCUMENT_POSITION_FOLLOWING)) return false;
      const label = (element.getAttribute('aria-label') || element.getAttribute('title') || element.textContent || '').trim();
      return /^change (?:editor )?theme$/i.test(label) && renderable(element);
    });
    if (control?.parentElement) {
      // Insert beside the top-level toolbar control, outside any native button or link.
      const button = control.closest<HTMLElement>('button, a, [role="button"]') ?? control;
      return button;
    }
    if (scope === root) break;
  }
}

export function placeHackerRankPill(pill: HTMLElement) {
  const root = document.fullscreenElement ?? document;
  const editors = Array.from(root.querySelectorAll<HTMLElement>(editorSelector)).filter(editable);
  // A fullscreen root may itself be the editor.
  if (root instanceof HTMLElement && root.matches(editorSelector) && editable(root)) editors.unshift(root);
  const match = editors.map(editor => ({ editor, control: findToolbar(editor, root) })).find(item => item.control);
  const editor = match?.editor ?? editors[0];
  if (!editor) {
    // HackerRank lazy-loads the editor after the challenge shell renders. Keep
    // the pill visible while that happens, then the mutation/resize observers
    // will move it beside the editor once it becomes available.
    pill.dataset.placement = 'hackerrank-pending';
    if (pill.parentElement !== document.body && typeof document.body?.appendChild === 'function') document.body.appendChild(pill);
    return;
  }
  const control = match?.control;
  const parent = control?.parentElement;
  if (control && parent) {
    pill.dataset.placement = 'hackerrank-toolbar';
    if (pill.parentElement !== parent || pill.nextElementSibling !== control) control.before(pill);
    return;
  }
  // While the toolbar is loading, reserve a row immediately beside the editor.
  // Never fall back to the challenge heading or a viewport-wide overlay.
  if (editor === root) {
    pill.dataset.placement = 'hackerrank-fullscreen-editor';
    if (pill.parentElement !== editor) editor.prepend(pill);
  } else {
    pill.dataset.placement = 'hackerrank-editor';
    if (pill.parentElement !== editor.parentElement || pill.nextElementSibling !== editor) editor.before(pill);
  }
}

export function hackerRankLayoutChanged(records: MutationRecord[]) {
  return records.some(record => {
    const target = record.target;
    if (target instanceof Element && target.closest('#aqua-push-pill')) return false;
    if (record.type === 'attributes') {
      return target instanceof Element && (!target.closest(editorSelector) || target.matches(editorSelector));
    }
    if (target instanceof Element && target.closest(editorSelector)) return false;
    return Array.from(record.addedNodes).concat(Array.from(record.removedNodes)).some(node =>
      node instanceof Element && node.id !== 'aqua-push-pill');
  });
}
