# Privacy Policy — Aqua by TechBoy

**Effective Date:** November 2026  
**Applies To:** Aqua – Code Sync (`Aqua by TechBoy`) browser extension

Aqua is built with a privacy-first architecture. There is **no Aqua backend server, no analytics, no tracking pixels, and no third-party telemetry**. All processing happens locally in your browser, and data is transmitted only to GitHub when you authenticate or sync solutions.

---

## 1. Data Stored Locally in Your Browser

Aqua uses `chrome.storage.local` to store only the data required for the extension to function:

- **Settings (`settings`)**: Your selected repository, branch, folder organization preferences, enabled platforms, commit message template, notification preferences, dark mode preference, and optional GitHub OAuth Client ID.
- **Authentication (`auth`)**: Your GitHub username (`login`) and GitHub access token (`token`) obtained via Personal Access Token (PAT) or GitHub OAuth Device Flow.
- **Sync History (`history`)**: Up to the 50 most recent sync records, including problem metadata (title, slug, platform, difficulty, language, URL), commit SHA/URL, timestamp, and solution code.
- **Pending Queue (`pending`)**: Solutions that failed to sync (for example, due to network loss) so you can retry them later.

All local data stays inside your browser's extension storage and can be cleared at any time by logging out in **Settings** or uninstalling the extension.

---

## 2. Data Read from Coding Websites

Aqua's content scripts run **only** on problem/challenge pages of the four supported coding platforms:

- `https://leetcode.com/problems/*`
- `https://www.geeksforgeeks.org/problems/*` and `https://practice.geeksforgeeks.org/problems/*`
- `https://www.codechef.com/problems/*` and `https://www.codechef.com/*/problems/*`
- `https://www.hackerrank.com/challenges/*`

On these pages, Aqua reads:
- Submission status (to detect an accepted solution)
- Problem title, number/slug, difficulty, URL, and problem statement (when available)
- Selected programming language and editor source code

On all other websites (banking, email, social media, etc.), Aqua's content scripts do **not** run, and the popup enters **Privacy Zone**.

---

## 3. Data Transmitted Externally

Aqua transmits data **only** to official GitHub endpoints (`https://api.github.com` and `https://github.com`):

- **Authentication**:
  - **OAuth Device Flow**: Sends your configured `client_id` and `repo` scope to `https://github.com/login/device/code` and `https://github.com/login/oauth/access_token`.
  - **Personal Access Token (PAT)**: Uses your token in the `Authorization: Bearer` header to verify your GitHub username via `/user`.
- **Repository & Solution Sync**:
  - Lists repositories (`/user/repos`), branches (`/repos/{owner}/{repo}/branches`), and repository tree (`/repos/{owner}/{repo}/git/trees/{branch}` when using **Sync from GitHub**).
  - Creates repositories (`/user/repos`), branches (`/repos/{owner}/{repo}/git/refs`), Pull Requests (`/repos/{owner}/{repo}/pulls` when Auto-PR fallback is triggered), or private Gists (`/gists` when you click **Gist**).
  - Uploads solution files, problem `README.md` files, and the root `README.md` progress catalog via `/repos/{owner}/{repo}/contents/{path}`, and updates repository description/topics.

Aqua does **not** send your code, tokens, or browsing data to TechBoy or any third-party analytics service.

---

## 4. Browser Permissions Used

See [Permissions](docs/permissions-reference.md) and [docs/permissions.md](docs/permissions.md) for a detailed explanation of every requested permission (`storage`, `notifications`, `activeTab`, and host permissions).

---

## 5. Third-Party Services

Aqua interacts directly with **GitHub** (`github.com` / `api.github.com`) and runs on **LeetCode**, **GeeksforGeeks**, **CodeChef**, and **HackerRank**. Your use of those platforms is governed by their respective privacy policies and terms of service.

---

## 6. Your Rights & Controls

- **Toggle Platforms**: Disable any coding platform in **Settings**.
- **Disable Auto-Sync**: Turn off automatic syncing in **Settings** to pause automatic uploads.
- **Revoke Access**: Click **Logout** in **Settings** to remove your stored token, or revoke the PAT/OAuth app directly in your GitHub Account Settings.
- **Delete Data**: Uninstalling the extension removes all `chrome.storage.local` data from your browser.

---

## 7. Chrome Web Store Limited Use Compliance

Aqua&apos;s use and transfer of information received from Google/Chrome APIs and supported coding platforms adheres to the [Chrome Web Store User Data Policy](https://developer.chrome.com/docs/webstore/program-policies/user-data-faq), including the **Limited Use** requirements: data is used solely to provide Aqua&apos;s GitHub solution-syncing functionality, is never sold or transferred to third parties, and is never used for advertising or profiling.

---

## 8. Contact

For privacy questions or concerns, please open an issue on [GitHub Issues](https://github.com/chimataraghuram/Aqua/issues) or email `chimataraghuram02a@gmail.com`.
