# Supported Platforms

Aqua automatically syncs accepted submissions from five coding platforms in **Chrome MV3**. Codeforces support is currently limited to regular practice and is in Stage 14B implementation readiness.

---

## Platform Matrix

| Platform | URL Patterns Matched | Auto-Sync | Floating Push Pill | Problem `README.md` |
| :--- | :--- | :---: | :---: | :---: |
| **LeetCode** | `https://leetcode.com/problems/*` | ✅ | ✅ | ✅ |
| **GeeksforGeeks** | `https://www.geeksforgeeks.org/problems/*`<br>`https://practice.geeksforgeeks.org/problems/*` | ✅ | ✅ | ✅ |
| **CodeChef** | `https://www.codechef.com/problems/*`<br>`https://www.codechef.com/*/problems/*` | ✅ | ✅ | ✅ |
| **HackerRank** | `https://www.hackerrank.com/challenges/*` | ✅ | ✅ | ✅ |
| **Codeforces** | `https://codeforces.com/problemset/problem/*`<br>`https://codeforces.com/problemset/submit`<br>`https://codeforces.com/problemset/status?my=on` | ✅* | ✅ | ✅ |

---

## How Detection Works

- Each platform has an isolated adapter in `src/content/<platform>/adapter.ts`.
- Once a destination is linked, Aqua captures the source and problem details when you submit. It can also obtain the source from the outgoing practice submission on LeetCode and HackerRank.
- The content script sends the submission to the extension worker only after a fresh accepted verdict. The pill shows sync status and opens the saved file when one is available.
- Codeforces uses machine-readable `submissionverdict="OK"` and `waiting="false"` attributes rather than visible verdict text. Contest, virtual, Gym, group, mashup and ambiguous contexts fail closed. *Stage 14C live verification is still required.*

> **Privacy Note:** Aqua’s site scripts run only on the routes listed above. Browser pages, GitHub, and some learning sites can show the regular popup without submission capture. [Popup and data handling](privacy-and-data.md)
