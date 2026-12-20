(function () {
  var dark;
  try {
    var saved = window.localStorage.getItem('aqua_uninstall_theme');
    if (saved === 'dark') dark = true;
    else if (saved === 'light') dark = false;
  } catch (error) {
    dark = undefined;
  }
  if (dark === undefined && typeof window.matchMedia === 'function') {
    if (window.matchMedia('(prefers-color-scheme: light)').matches) dark = false;
    else if (window.matchMedia('(prefers-color-scheme: dark)').matches) dark = true;
  }
  if (dark === undefined) dark = true;
  document.documentElement.dataset.aquaUninstallTheme = dark ? 'dark' : 'light';
})();
