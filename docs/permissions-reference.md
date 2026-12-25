# Browser Permissions — Aqua by TechBoy

Aqua narrows site scripts to supported problem and challenge routes. The permissions below also cover sign-in, clipboard, popup behavior, and background progress. The Chrome build has no `<all_urls>`, `tabs`, or clipboard-read grant.

---

## Packaged Chrome API permissions

The [Chrome manifest](../manifest/manifest.chrome.json) and [build configuration](../vite.config.ts) define the permissions in the ZIP. The build bundles the editor bridge; it does not add `offscreen` or `clipboardWrite` permissions.

| Permission | Why It Is Needed | How Aqua Uses It |
| :--- | :--- | :--- |
| `storage` | Persist user preferences and sync state locally. | Stores Settings, GitHub auth (`login`, `token` and optional expiry/refresh metadata), recent sync history (max 50), and pending retries in `chrome.storage.local`. Legacy tokens without expiry metadata remain supported. |
| `alarms` | Resume GitHub authorization and refresh shared progress. | Restarts polling if the browser suspends Aqua before authorization completes. The authorization alarm is cleared when authorization finishes or expires. A separate alarm refreshes selected-repository progress. |
| `notifications` | Show the GitHub verification code and sync results. | The system notification shows the code while you connect, and Settings controls solution sync notifications. |
| `activeTab` | Read the active tab address when Aqua is opened. | Used by the Popup to choose between the regular popup and **Privacy Zone** using the committed address. |

---

## Host Permissions (`manifest/manifest.chrome.json`)

Copying a verification code uses the browser's normal page API only when the user selects a copy action. Aqua never automatically accesses or modifies the clipboard and does not request dedicated clipboard access.

| Host Pattern | Why It Is Needed |
| :--- | :--- |
| `https://leetcode.com/*` | Inject the LeetCode adapter on problem pages and detect accepted submissions. |
| `https://www.geeksforgeeks.org/*`, `https://practice.geeksforgeeks.org/*` | Inject the GeeksforGeeks adapter on problem pages and detect accepted submissions. |
| `https://www.codechef.com/*` | Inject the CodeChef adapter on problem/submit pages and detect accepted verdicts. |
| `https://www.hackerrank.com/*` | Inject the HackerRank adapter on challenge pages and detect accepted submissions. |
| `https://api.github.com/*` | Push solution files, `README.md` files, branches/PRs, repo topics, and shared progress directly from your browser to GitHub. |
| `https://github.com/*` | Complete GitHub OAuth Device Flow authentication (`github.com/login/device/code` & `github.com/login/oauth/access_token`). |

Chrome grants coding-site access at the host level. The packaged `content_scripts.matches` limits where the scripts are injected. The worker also uses those matching URLs to notify open problem tabs when the linked destination changes. The editor bridge can obtain submitted source on LeetCode and HackerRank. It passes source code to the content script, and the worker receives the submission only after an accepted verdict. [Manifest](../manifest/manifest.chrome.json) · [Editor bridge](../src/content/editor.ts) · [Submission observer](../src/content/observe-submission.ts)

Chrome permissions and GitHub authorization are separate grants. For the full reach of GitHub’s `repo` scope and how to revoke it, see [GitHub setup](github-setup.md).

## Why repository write access is needed

Aqua intentionally maintains a structured root README so students can turn accepted solutions into a recruiter-readable coding portfolio. Platform and problem organization, solve totals, difficulty and progress help visitors understand coding practice without visiting each coding platform. Linking replaces the existing root README on the selected branch; earlier committed versions remain in Git history. Use a dedicated practice repository if you want to preserve an existing README.

New repositories default to Public to make a portfolio shareable with recruiters and peers. Anyone can view public solutions and progress; choose Private before creation if you prefer restricted access. Existing repository visibility is unchanged. Automatic commits can contribute to the GitHub contribution graph when they meet GitHub's eligibility rules; public visibility is not required and contributions are not guaranteed. Private contribution counts can also be displayed through GitHub profile settings.

These are product design choices, not additional Chrome permissions. GitHub API host access and OAuth authorization support repository writes; the selected destination does not narrow the OAuth token's full scope. See [privacy policy](../PRIVACY.md) and [GitHub setup](github-setup.md).
