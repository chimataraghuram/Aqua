# Supported Platforms

Aqua supports automatic and manual syncing on four competitive programming and interview prep platforms in **Chrome MV3** (`manifest/manifest.chrome.json`).

---

## Platform Matrix

| Platform | URL Patterns Matched | Auto-Sync | Floating Push Pill | Problem `README.md` |
| :--- | :--- | :---: | :---: | :---: |
| **LeetCode** | `https://leetcode.com/problems/*` | ✅ | ✅ | ✅ |
| **GeeksforGeeks** | `https://www.geeksforgeeks.org/problems/*`<br>`https://practice.geeksforgeeks.org/problems/*` | ✅ | ✅ | ✅ |
| **CodeChef** | `https://www.codechef.com/problems/*`<br>`https://www.codechef.com/*/problems/*` | ✅ | ✅ | ✅ |
| **HackerRank** | `https://www.hackerrank.com/challenges/*` | ✅ | ✅ | ✅ |

---

## How Detection Works

- Each platform has an isolated adapter in `src/content/<platform>/adapter.ts`.
- When you submit code, Aqua checks the page's verdict/status element for an accepted state (e.g., `Accepted`, `Problem Solved Successfully`, `Correct Answer`, `Congratulations`).
- Once detected, Aqua reads the problem title, difficulty, language, URL, and editor code (`textarea`, Monaco, Ace, or CodeMirror) and sends it to the background service worker for syncing.

> **Privacy Note:** On all non-coding websites, Aqua's content scripts do not run and the popup displays **Privacy Zone**.
