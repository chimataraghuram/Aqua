(function () {
  var isDark = true;
  try {
    var saved = window.localStorage.getItem('aqua_dark_mode');
    if (saved === '0' || saved === 'false') isDark = false;
    else if (saved === '1' || saved === 'true') isDark = true;
  } catch (e) {
    // Ignore storage access errors and keep default dark theme.
  }
  var root = document.documentElement;
  root.classList.toggle('dark', isDark);
  root.style.colorScheme = isDark ? 'dark' : 'light';
  root.style.backgroundColor = isDark ? '#0b1120' : '#e0f2fe';
})();
