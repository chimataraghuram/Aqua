chrome.runtime.onMessage.addListener((message, sender, respond) => {
  if (message?.type !== 'AQUA_COPY_GITHUB_CODE' ||
      sender.id !== chrome.runtime.id || sender.tab ||
      (sender.url && sender.url !== chrome.runtime.getURL('background.js')) ||
      typeof message.code !== 'string' || !/^[A-Z0-9-]{4,32}$/i.test(message.code)) return;

  // Offscreen documents cannot use the focused-document Clipboard API.
  const field = document.createElement('textarea');
  field.value = message.code;
  document.body.append(field);
  field.select();
  try {
    respond(document.execCommand('copy'));
  } catch {
    respond(false);
  } finally {
    field.remove();
  }
});
