import { describe, expect, it } from 'vitest';
import { popupContext } from '../src/shared/popup-context';

describe('popup context', () => {
  const extension = 'chrome-extension://aqua/';

  it.each([
    'https://leetcode.com/problems/two-sum/',
    'https://practice.geeksforgeeks.org/problems/example',
    'https://www.codechef.com/problems/TEST',
    'https://www.hackerrank.com/challenges/example',
  ])('recognizes supported coding sites at %s', url => {
    expect(popupContext(url, extension)).toBe('coding');
  });

  it.each([
    'https://github.com/login/device',
    'https://www.linkedin.com/feed/',
    'https://www.freecodecamp.org/learn/',
    'https://www.w3schools.com/',
    'https://developer.mozilla.org/',
    'chrome://settings/',
    'chrome://bookmarks/',
    'chrome://extensions/',
    'chrome-search://local-ntp/local-ntp.html',
    'edge://newtab/',
    'about:preferences',
    'chrome-extension://aqua/welcome.html',
    'chrome-extension://another-extension/settings.html',
    'moz-extension://aqua/options.html',
    'https://chimataraghuram.github.io/Aqua/uninstall.html',
  ])('allows the dashboard at %s', url => {
    expect(popupContext(url, extension)).toBe('dashboard');
  });

  it.each([
    'https://www.google.com/search?q=dynamic+programming',
    'https://mail.google.com/',
    'https://leetcode.com.example.org/',
    'https://example.org/?url=https://github.com/',
    'https://chimataraghuram.github.io/AnotherProject/',
  ])('defaults to Privacy Zone at %s', url => {
    expect(popupContext(url, extension)).toBe('privacy');
  });

  it.each([undefined, '', 'invalid URL'])('treats %s as an unavailable address', url => {
    expect(popupContext(url, extension)).toBe('unavailable');
  });
});
