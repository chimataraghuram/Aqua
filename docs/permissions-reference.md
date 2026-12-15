# Browser Permissions — Aqua by TechBoy

Aqua follows the principle of **least privilege**. It never requests `<all_urls>` and only asks for permissions strictly required to detect accepted submissions and sync them to GitHub.

---

## API Permissions (`manifest/manifest.chrome.json`)

| Permission | Why It Is Needed | How Aqua Uses It |
| :--- | :--- | :--- |
| `storage` | Persist user preferences and sync state locally. | Stores Settings, GitHub auth (`login` & `token`), recent sync history (max 50), and pending retries in `chrome.storage.local`. |
| `alarms` | Resume GitHub authorization and refresh shared progress. | Restarts polling if the browser suspends Aqua before authorization completes. The authorization alarm is cleared when authorization finishes or expires. A separate alarm refreshes selected-repository progress. |
| `notifications` | Show the GitHub verification code and sync results. | The system notification shows the code while you connect, and Settings controls solution sync notifications. |
| `clipboardWrite` and `offscreen` | Copy the GitHub verification code. | Chromium uses a hidden extension document to write the code. Aqua never reads your clipboard. |
| `activeTab` | Read the active tab address when Aqua is opened. | Used by the Popup to choose between the regular popup and **Privacy Zone** using the committed address. |

---

## Host Permissions (`manifest/manifest.chrome.json`)

| Host Pattern | Why It Is Needed |
| :--- | :--- |
| `https://leetcode.com/*` | Inject the LeetCode adapter on problem pages and detect accepted submissions. |
| `https://www.geeksforgeeks.org/*`, `https://practice.geeksforgeeks.org/*` | Inject the GeeksforGeeks adapter on problem pages and detect accepted submissions. |
| `https://www.codechef.com/*` | Inject the CodeChef adapter on problem/submit pages and detect accepted verdicts. |
| `https://www.hackerrank.com/*` | Inject the HackerRank adapter on challenge pages and detect accepted submissions. |
| `https://api.github.com/*` | Push solution files, `README.md` files, branches/PRs, repo topics, and shared progress directly from your browser to GitHub. |
| `https://github.com/*` | Complete GitHub OAuth Device Flow authentication (`github.com/login/device/code` & `github.com/login/oauth/access_token`). |

---
