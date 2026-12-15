let copyQueue: Promise<boolean> = Promise.resolve(false);

export function copyGitHubCode(code: string): Promise<boolean> {
  copyQueue = copyQueue.then(async () => {
    if (typeof document !== 'undefined' && navigator.clipboard) {
      await navigator.clipboard.writeText(code);
      return true;
    }
    if (!chrome.offscreen?.createDocument) return false;
    await chrome.offscreen.createDocument({
      url: 'clipboard.html',
      reasons: [chrome.offscreen.Reason.CLIPBOARD],
      justification: 'Copy the GitHub verification code requested by the user.',
    });
    try {
      return (await chrome.runtime.sendMessage({ type: 'AQUA_COPY_GITHUB_CODE', code })) === true;
    } finally {
      await chrome.offscreen.closeDocument().catch(() => {});
    }
  }).catch(() => false);
  return copyQueue;
}
