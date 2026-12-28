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

// Some Monaco builds keep their models private. Read only the code field of
// the actual same-origin practice submission after an Aqua-observed click.
const submissionPaths = {
  'leetcode.com': /^\/problems\/([^/]+)\/submit\/?$/,
  'www.leetcode.com': /^\/problems\/([^/]+)\/submit\/?$/,
  'www.hackerrank.com': /^\/rest\/contests\/master\/challenges\/([^/]+)\/submissions\/?$/,
} as const;
const submissionPath = submissionPaths[location.hostname as keyof typeof submissionPaths];

if (submissionPath) {
  let watchedProblem = '';
  let watchUntil = 0;
  document.addEventListener('aqua:watch-submit', () => {
    watchedProblem = location.pathname.split('/')[2] ?? '';
    watchUntil = Date.now() + 10_000;
  });

  const isWatchedSubmission = (method: string, input: string | URL) => {
    if (!watchedProblem || Date.now() > watchUntil || method.toUpperCase() !== 'POST') return false;
    try {
      const url = new URL(input, location.href);
      return url.origin === location.origin && submissionPath.exec(url.pathname)?.[1] === watchedProblem;
    } catch {
      return false;
    }
  };

  const captureCode = (body: unknown) => {
    try {
      const field = location.hostname === 'leetcode.com' ? 'typed_code' : 'code';
      const fields = typeof body === 'string' ? JSON.parse(body) : body;
      const code: unknown = fields instanceof FormData || fields instanceof URLSearchParams
        ? fields.get(field)
        : fields?.[field];
      if (typeof code === 'string' && code.trim()) {
        document.dispatchEvent(new CustomEvent('aqua:submitted-code', { detail: code }));
      }
    } catch {
      // An unexpected body must never interfere with the site's submission.
    }
  };

const isAcceptedPayload = (payload: unknown) => {
  if (!payload || typeof payload !== 'object') return false;
  const value = payload as { status_msg?: unknown; statusMsg?: unknown; status?: unknown; verdict?: unknown };
  return [value.status_msg, value.statusMsg, value.status, value.verdict]
    .some(item => typeof item === 'string' && /^(?:accepted|ok|success(?:ful|fully)?)$/i.test(item.trim()));
};

const notifyAcceptedResponse = (response: Response) => {
  try {
    void response.clone().json().then(payload => {
      if (isAcceptedPayload(payload)) document.dispatchEvent(new CustomEvent('aqua:submission-verdict', { detail: { accepted: true } }));
    }).catch(() => {});
  } catch {
    // The platform may return a non-JSON response; DOM observation remains the fallback.
  }
};

  const fetchRequest = window.fetch;
  window.fetch = function (input, init) {
    const request = input instanceof Request ? input : undefined;
    if (isWatchedSubmission(init?.method ?? request?.method ?? 'GET', request?.url ?? String(input))) {
      if (init?.body != null) captureCode(init.body);
      else if (request) {
        try {
          void request.clone().text().then(captureCode).catch(() => {});
        } catch {
          // Leave streams that cannot be cloned untouched.
        }
      }
    }
    const response = fetchRequest.call(this, input, init);
    if (isWatchedSubmission(init?.method ?? request?.method ?? 'GET', request?.url ?? String(input))) {
      void response.then(notifyAcceptedResponse).catch(() => {});
    }
    return response;
  };

  const xhrOpen = XMLHttpRequest.prototype.open;
  const xhrSend = XMLHttpRequest.prototype.send;
  const requests = new WeakMap<XMLHttpRequest, { method: string; url: string | URL }>();
  XMLHttpRequest.prototype.open = function (
    this: XMLHttpRequest,
    ...args: [string, string | URL] | Parameters<typeof xhrOpen>
  ) {
    Reflect.apply(xhrOpen, this, args);
    requests.set(this, { method: args[0], url: args[1] });
  };
  XMLHttpRequest.prototype.send = function (body) {
    const request = requests.get(this);
    if (request && isWatchedSubmission(request.method, request.url)) {
      captureCode(body);
      this.addEventListener('load', () => {
        try {
          const payload = JSON.parse(this.responseText) as unknown;
          if (isAcceptedPayload(payload)) document.dispatchEvent(new CustomEvent('aqua:submission-verdict', { detail: { accepted: true } }));
        } catch {
          // DOM observation remains the fallback for non-JSON responses.
        }
      }, { once: true });
    }
    return xhrSend.call(this, body);
  };
}
