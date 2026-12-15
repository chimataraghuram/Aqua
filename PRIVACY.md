# Privacy Policy — Aqua by TechBoy

**Effective date:** 15 December 2026

Aqua saves accepted coding-practice solutions to a GitHub repository you choose. Aqua has no Aqua-operated backend, analytics, advertising trackers, or telemetry.

## Data Aqua reads

Auto-sync starts paused. In Aqua Hub, review your GitHub account, repository and branch before choosing **Allow GitHub uploads and enable auto-sync**. New repositories default to private. If you choose a public repository, anyone can see the files Aqua writes.

During auto-sync, Aqua reads your editor source when you press Submit on an enabled LeetCode, GeeksforGeeks, CodeChef or HackerRank problem page. It waits for an accepted verdict before uploading. It handles the problem title, platform, identifier, link, difficulty, language, optional tags, and solve time. It does not upload the full problem statement. Disabling a platform or pausing auto-sync stops Aqua's submission observer for that platform. On a supported problem page, Aqua also checks for an existing file before it syncs.

Aqua uses the committed address of the active tab to choose its popup view. An unrelated website shows Privacy Zone. Aqua does not collect your browsing history, search text, or page content on those sites.

## Data shared with GitHub

- **GitHub authentication.** OAuth Device Flow sends the app's client ID and requested GitHub `repo` scope to GitHub. If you use a personal access token, Aqua sends it to GitHub as an authorization credential. The token stays in local extension storage and is not returned to Aqua's UI or its site scripts.
- **Repository synchronization.** Aqua reads repository and branch information and checks code paths and README links for existing solutions. When you enable auto-sync, Aqua sets up the selected repository and manages its root README, problem files, platform folders, and repo metadata. If a branch is protected, Aqua can open a pull request to hold the changes.
- **Progress.** Aqua writes a progress file in `.aqua/progress/` inside the selected repo. It contains problem metadata, solution paths and dates, and follows the repo's visibility. Aqua reads the selected repo at browser startup, periodically while the browser is running, and when the regular popup refreshes. This scheduled read is independent of the website in the active tab. Opening Privacy Zone does not trigger a progress refresh.
- **Profile image.** Aqua Hub loads the connected account's avatar from GitHub. GitHub serves this image through its avatar infrastructure. Normal external links open their respective websites in the browser.

Aqua sends solution and account data directly to GitHub for synchronization. Aqua's maintainer does not receive that data, sell it, or use it for advertising or profiling.

## Local data and controls

Aqua stores your preferences, chosen repository and branch, GitHub username and access token, and recent sync history in this browser. History and pending retries may include solution code. A local progress cache keeps the popup usable while GitHub is unavailable. During OAuth, a temporary device code is stored until the process finishes or expires.

- **Pause auto-sync** and **platform toggles** control new capture and uploads.
- **Log out** removes your saved token and pauses sync. Settings, history, pending solutions and cached progress remain on this browser until you clear them.
- **Clear local Aqua data** in Aqua Hub removes your local login, settings, queue, history and progress cache. Uninstalling Aqua also removes its local storage. Neither action deletes files, branches, pull requests or progress already written to GitHub. You can delete those on GitHub and revoke the GitHub app or token from your GitHub account settings.
- For a description of each browser permission, see [Permissions](docs/permissions-reference.md).

## Chrome Web Store Limited Use

Aqua's use and transfer of information received through Google and Chrome APIs adheres to the [Chrome Web Store User Data Policy](https://developer.chrome.com/docs/webstore/program-policies/policies), including the Limited Use requirements.

## Contact

For privacy questions, email **chimataraghuram02a@gmail.com**. For general help, see [Aqua support](docs/support.md). Keep tokens, private source code and other sensitive details out of public issues.
