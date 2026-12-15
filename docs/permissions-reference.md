# Browser Permissions — Aqua by TechBoy

Aqua follows the principle of **least privilege**. It never requests `<all_urls>` and only asks for permissions strictly required to detect accepted submissions and sync them to GitHub.

---

## API Permissions (`manifest/manifest.chrome.json`)

| Permission | Why It Is Needed | How Aqua Uses It |
| :--- | :--- | :--- |
| `storage` | Persist user preferences and sync state locally. | Stores Settings, GitHub auth (`login` & `token`), recent sync history (max 50), and pending retries in `chrome.storage.local`. |
| `alarms` | Resume a pending GitHub authorization. | Restarts polling if the browser suspends Aqua before authorization completes. The alarm is cleared when authorization finishes or expires. |
| `notifications` | Inform you of background sync results. | Displays optional desktop notifications when a solution sync succeeds or fails (configurable in Settings). |
| `activeTab` | Identify whether the current tab is a supported coding site. | Used by the Popup to show your stats on coding sites or display **Privacy Zone** on all other websites. |

---

## Host Permissions (`manifest/manifest.chrome.json`)

| Host Pattern | Why It Is Needed |
| :--- | :--- |
| `https://leetcode.com/*` | Inject the LeetCode adapter on problem pages and detect accepted submissions. |
| `https://www.geeksforgeeks.org/*`, `https://practice.geeksforgeeks.org/*` | Inject the GeeksforGeeks adapter on problem pages and detect accepted submissions. |
| `https://www.codechef.com/*` | Inject the CodeChef adapter on problem/submit pages and detect accepted verdicts. |
| `https://www.hackerrank.com/*` | Inject the HackerRank adapter on challenge pages and detect accepted submissions. |
| `https://api.github.com/*` | Push solution files, `README.md` files, branches/PRs, repo topics, and Gists directly from your browser to GitHub. |
| `https://github.com/*` | Complete GitHub OAuth Device Flow authentication (`github.com/login/device/code` & `github.com/login/oauth/access_token`). |

---

## Note on Cross-Browser Manifests

Currently, `manifest/manifest.chrome.json` defines the full 4-platform permission set and `activeTab`. Other manifests in `manifest/` (such as `manifest.firefox.json`) currently list only `https://leetcode.com/*` and `storage` / `notifications` and will need to be aligned before multi-browser store submissions.
