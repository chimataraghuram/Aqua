<div align="center">

<img src="public/images/brand/aqua-logo.png" alt="Aqua by TechBoy Logo" width="320" />

# Aqua by TechBoy

### ⚡ Solve More. Code More. Manage Less ⚡

Aqua is a privacy-first, all-in-one browser extension that automatically syncs your accepted coding solutions from LeetCode, GeeksforGeeks, CodeChef, and HackerRank directly to GitHub. Your solutions deserve to be saved, not manually organized. Stay focused on solving problems while Aqua handles the busywork - keeping your solutions neatly organized, securely stored, and ready whenever you need them.

⚡ Less manual work & Time managing code. More time building, coding & solving ⚡

<p>
  <a href="https://chromewebstore.google.com/"><img src="https://img.shields.io/badge/Chrome_Web_Store-Coming_Soon-4285F4?style=for-the-badge&logo=googlechromewebstore&logoColor=white" alt="Chrome Web Store — Coming Soon" /></a>
  <a href="https://github.com/chimataraghuram/Aqua/releases/download/v1.0.0/Aqua-Chrome-1.0.0.zip"><img src="https://img.shields.io/badge/Download-v1.0.0-0284c7?style=for-the-badge&logo=github&logoColor=white" alt="Download Aqua v1.0.0 for Chrome" /></a>
</p>
<p>
  <img src="https://img.shields.io/badge/Platforms-LeetCode%20|%20GfG%20|%20CodeChef%20|%20HackerRank-16a34a?style=for-the-badge&logo=leetcode&logoColor=FFA116" alt="Supported Platforms" />
  <a href="LICENSE"><img src="https://img.shields.io/badge/License-Source_Available-7c3aed?style=for-the-badge" alt="Aqua source-available license" /></a>
  <a href="PRIVACY.md"><img src="https://img.shields.io/badge/Privacy-Policy-059669?style=for-the-badge&logo=letsencrypt&logoColor=white" alt="Privacy Policy" /></a>
</p>

</div>

---

## Why Aqua?

> ⭐ **Built by a student, inspired by real student challenges.** <br />
> ⭐ **Completely free, ad-free, and tracker-free — focus on coding, not managing code.**

As an Indian student, I know how challenging it is to balance college life and daily responsibilities. Solving problems on coding platforms takes time and focus — understanding the problem, exploring approaches, choosing the right algorithm, writing the code, and submitting it. On busy days, I would sometimes find myself rushing to solve a problem late at night just to keep my coding streak alive. Even after solving it, I still had to manually copy the code, organize files, add problem details, and push everything to GitHub to keep my contribution graph active and growing.

Having personally used similar extensions, I appreciated their convenience but wanted an alternative without advertisements, paid features, or usage tracking. My intention was never to compete with other extensions, but to solve a problem I personally faced and help students facing similar challenges. And that&apos;s what inspired me to build Aqua — **completely free, ad-free, tracker-free, privacy-focused, and simple enough for beginners.**

I named this extension **Aqua**, derived from the Latin word for water. Just as water effortlessly adapts to rectangular, circular, or triangular containers, Aqua adapts across supported coding platforms, allowing verified, accepted solutions to flow directly into GitHub. This philosophy extends to its intuitive interface, effortless one-time setup, and dedicated **Privacy Zone**. Simply install Aqua, connect GitHub, and select your repository. Aqua takes care of the rest, allowing you to focus on learning, coding, and solving problems without compromising your privacy.

**Aqua — Solve more. Code more. Manage less.**

---

## Aqua walkthrough

This walkthrough combines interface captures and promotional illustrations. Accounts, repositories, and progress shown in the illustrations are examples. Open an image at full size to read the details on a small screen.

### Getting Started

1. Pin Aqua and select **Connect with GitHub**. After GitHub verifies your sign-in, Aqua opens its setup page.

![Aqua welcome popup with the Connect with GitHub button](assets/screenshots/01-welcome-connect.png)

2. Choose **Use existing** to select a repository, **or** choose **Create new** to make a repository and choose its visibility. You only need one of these options.

<details>
<summary>Compare the two repository setup options</summary>

![Illustrated Aqua setup page with the existing repository selector](assets/screenshots/02-repository-selection.png)

![Create repository form with a name field, visibility dropdown, and About metadata option](assets/screenshots/03-create-repository.png)

The selection illustration uses simplified permission and contribution wording. GitHub authorizes Aqua with the OAuth `repo` scope. Aqua uses that access to list available repositories and sync to the destination you choose. GitHub counts eligible commits. [Privacy policy](PRIVACY.md)

</details>

3. Confirm the repository and branch and review the About metadata option. Automatic sync starts once a destination is linked. See [what linking authorizes](#what-linking-a-repository-authorizes).

<details>
<summary>Connected account and active repository illustration</summary>

![Illustrative connected GitHub account with an active demo repository and branch](assets/screenshots/04-github-connected.png)

This illustration uses simplified permissions wording and overstates contributions. Aqua requests GitHub’s OAuth `repo` scope, and GitHub counts eligible commits according to its [contribution rules](#why-new-repositories-default-to-public).

</details>

### Sync & Organization

Aqua syncs accepted submissions from LeetCode, GeeksforGeeks, CodeChef, and HackerRank. It sorts solutions into platform and problem folders, skips recognized duplicates, and maintains the linked branch’s root README.

![Sync & Organization panel with four supported platforms and an example folder tree](assets/screenshots/05-sync-organization.png)

The folder preview uses a sample filename. By default, Aqua names the source file after the problem ID and slug.

### Solve, Submit & Sync

**Solve → Submit → Accepted → Syncing → Synced to GitHub**

The Aqua pill sits in the coding workspace and shows when an accepted submission is syncing. When the upload succeeds, the pill shows **Synced** and Aqua can display a system notification.

![LeetCode coding workspace with the idle Aqua pill in the Code header](assets/screenshots/06-coding-workspace.png)

![Accepted submission with Aqua’s Syncing status pill](assets/screenshots/07-syncing.png)

![Aqua’s green Synced pill and an example success notification](assets/screenshots/08-synced.png)

<details>
<summary>See the automatic sync overview illustration</summary>

![Promotional overview showing an accepted verdict, sync progress, and a GitHub upload](assets/screenshots/09-automatic-sync.png)

The illustration places the status pill in the toolbar. In Aqua, the pill appears inside the coding page.

</details>

### Your GitHub Repository, Automatically Organised

Aqua puts accepted code in platform folders and can update the repository’s About description, website, and topics if you enable that option. This demo shows a public repository with illustrative star counts. Other files in the listing, such as `.github/` and `stats.json`, can already exist in the repository.

![Illustrative GitHub repository with platform folders, a root README, and About metadata](assets/screenshots/10-repository-organization.png)

### Automatically Maintained README

The generated README shows solve totals, platform progress, and links to the saved code. Expand the catalog to browse all solved problems or see them grouped by platform. Imported solutions may have an unknown difficulty.

![Generated GitHub README with total solves and a Platforms & Progress table](assets/screenshots/11-generated-readme.png)

<details>
<summary>See the solved problems and platform catalogs</summary>

![Solved Problems Catalog with problem names, platforms, difficulty, and solution links](assets/screenshots/12-problem-catalog.png)

![Platform catalog showing LeetCode solutions in horizontally arranged tables](assets/screenshots/13-platform-catalog.png)

</details>

### Coding Streak & Progress

The popup shows your coding streak, counts by difficulty, total problems solved, and daily reminders. The **99-day streak** and all counts below are demo data. The footer order and calendar in the illustration are illustrative. In v1.0.0 the Chrome Web Store icon comes first.

![Illustrative Aqua popup with a 99-day demo streak, difficulty totals, and a daily reminder](assets/screenshots/14-coding-streak.png)

### Privacy Zone

On an unrelated website, Aqua shows the Privacy Zone popup with a lock and does not record activity from that page. The toolbar icon is grey for inactive or unidentified tabs. Scheduled progress checks against the linked GitHub repository can still run independently of the website open in the browser. [Privacy policy](PRIVACY.md)

<details>
<summary>Privacy Zone illustration with an outdated toolbar icon</summary>

![Promotional illustration of the Privacy Zone popup lock on a search results page](assets/screenshots/15-privacy-zone.png)

This illustration shows a blue toolbar icon and uses broader inactivity wording than v1.0.0. The live toolbar is grey in Privacy Zone, and scheduled GitHub progress checks can continue.

</details>

---

## Features

- **Automatic Accepted-Only Sync**: Aqua detects when a submission is **Accepted** (never syncing merely on clicking Submit) and pushes it to GitHub automatically—no manual push button needed.
- **All-in-One Multi-Platform Sync**: Automatically detects accepted submissions on **LeetCode**, **GeeksforGeeks**, **CodeChef**, and **HackerRank**. All four are on when you connect GitHub and link a repository and branch.
- **GitHub Sign-In**: Open GitHub directly from the popup. Aqua shows the verification code in a system notification and tries to copy it before GitHub opens. After GitHub confirms authorization, the Aqua page opens and shows **Finishing sign-in…** while your profile loads.
- **Create or Select Repository**: Create a repository or pick an existing repository and branch. New repositories default to Public so your practice is visible on GitHub as well as on the coding platforms. People can browse your solutions and commit history. Eligible commits can appear on your contribution graph. [GitHub contribution rules](https://docs.github.com/en/account-and-profile/how-tos/contribution-settings/troubleshooting-missing-contributions)
- **Automatic File Organization**: Saves the accepted answer code under `<Platform>/<id>-<slug>/<id>-<slug>.<ext>` by default. The optional problem README links to the original question and source file and records the platform, difficulty, language, and problem ID when available. Aqua keeps all supported platform folders available, and the horizontal README catalog shows only platforms with verified solutions, ordered by latest practice activity.
- **Progress Across Browsers**: Connect the same GitHub account, repository, and branch on each installation. Aqua checks GitHub at browser startup, about every five minutes while the browser is running, and when you open the regular popup. It displays saved progress while refreshing and catches up after reconnecting.
- **Already Solved Detection**: Aqua checks the linked branch for an existing solution, including recognized platform folders and README links that point to an existing source file. Imported solutions keep their original paths. Files Aqua cannot identify stay untouched. It shows **Already solved** and links to GitHub when it finds a match. Re-solving that problem leaves the existing file and streak alone, even if you use a different language.
- **Fully Managed Root `README.md` (Default)**: Aqua replaces and maintains the root README on the linked branch so your solve counts, solution links, and platform catalog stay current without manual edits. The previous README stays in Git history. Aqua organizes each collapsible catalog section into horizontally scrollable columns.
- **Floating Aqua Status Pill**: A live synchronization and progress indicator (`Waiting` → `Syncing` → `Synced`, plus `Failed` / `Retry` states) that expands with a smooth jelly animation during an accepted submission and opens your pushed file on GitHub when clicked.
- **Protected-Branch Support**: If GitHub requires a pull request, Aqua can put the solution on a separate branch and open a PR.
- **Automatic Store Updates**: Chrome downloads published updates automatically. Aqua waits for a quiet moment before requesting an early reload, avoiding open coding tabs, active Aqua pages, and in-flight work. Chrome may prompt if an update adds a permission that requires approval.
- **Cross-Browser MV3**: Native builds for Chrome, Edge, Brave, Opera, Vivaldi, Firefox, and Safari source packaging.

---

## Privacy & Security

> ⭐ **Your GitHub credentials stay in your browser and are sent only to GitHub.** <br />
> ⭐ **👨‍💻 Built by an <img src="https://flagcdn.com/w20/in.png" width="16" alt="India" /> Indian student developer — A student never wants your data**

- **Privacy Zone Protection**. Aqua uses the active tab's committed address. Browser settings, new tabs, bookmarks, extension pages, Aqua pages, GitHub, LinkedIn, selected learning sites, and supported coding platforms show the regular popup. Other web pages, including search results, show Privacy Zone. When an address is unavailable, Aqua displays saved data without a popup-triggered refresh. Submission detection runs only on supported coding pages.
- **Page privacy and background sync.** “Aqua does not track activity on this page” and “No activity logged on this page” describe the webpage in Privacy Zone. Opening that view does not request a GitHub progress refresh. Scheduled repository refreshes can still run independently. Recognized pages can show the dashboard for convenience. Submission detection remains restricted to supported problem and challenge routes. [Popup routing](src/shared/popup-context.ts) · [Popup behavior](src/frontend/popup/main.tsx)
- **Chrome permissions**
  - The [source manifest](manifest/manifest.chrome.json) and [Vite build configuration](vite.config.ts) together produce the manifest in the ZIP. Review the packaged manifest when comparing grants with the privacy policy. Vite adds `clipboardWrite`, `offscreen`, and the editor bridge where applicable.
  - `storage` keeps your settings, GitHub connection, recent history, and pending retries in this browser.
  - `alarms` resumes GitHub sign-in checks and refreshes shared progress from your linked repository.
  - `notifications` shows your GitHub verification code and sync notices. `clipboardWrite` and `offscreen` let Aqua copy the verification code from the background.
  - `activeTab` reads the current page address to choose which popup view to show, including Privacy Zone.
  - **Host access** covers the four coding platforms and GitHub. Aqua’s page scripts run on supported practice routes. GitHub’s sign-in and API hosts handle authorization and repository sync.
- **GitHub authorization.** OAuth Device Flow requests `repo` for public and private repository operations. The grant can cover multiple repositories. The selected repository and branch control where Aqua automatically syncs. The OAuth token retains the access GitHub granted it. After disconnecting in Aqua, you can also revoke the grant under **GitHub Settings → Applications → Authorized OAuth Apps**. [Sign-in implementation](src/backend/github/connect.ts) · [GitHub setup](docs/github-setup.md)
- **No Aqua backend or tracking.** Aqua has no developer-operated backend, analytics, advertising trackers, or telemetry. The developer does not receive, sell, or use your data for profiling.
- **Verification notifications and clipboard.** Chrome’s notification permission lets Aqua show GitHub’s one-time code while you’re on GitHub. Aqua tries to copy the code automatically. You can also press **Copy code** on the notification where supported or enter the displayed code yourself. Aqua writes this code to the clipboard and never reads the clipboard. The notification clears when verification ends.
- **Local Credentials**. Your GitHub token and settings stay in your browser's local storage. Aqua stores the progress used across browsers in your selected GitHub repository.

**What happens to your data.** Aqua reads editor code when you submit on a supported problem page and waits for an accepted result before sending the solution and available problem metadata to GitHub. Browser extension storage holds your settings, GitHub credential, recent sync records, pending retries, and cached progress. Retry entries may include code and retain their original sync destination. The background worker uses the token for GitHub requests and keeps it out of UI and site-script responses. Aqua writes shared progress into the linked repository so installations can show the same history. The account owner and anyone with access to the repository can see the synced data according to its visibility. There is no developer-operated service receiving it. [Submission observer](src/content/observe-submission.ts) · [Local storage](src/backend/storage/index.ts) · [Sync worker](src/backend/index.ts)
- **Direct to GitHub**: Your code goes directly from your browser to GitHub's official REST API—nowhere else.

<p>
  <a href="PRIVACY.md"><img src="https://img.shields.io/badge/Privacy-Policy-059669?style=for-the-badge&logo=letsencrypt&logoColor=white" alt="Privacy Policy" /></a>
  <a href="docs/permissions-reference.md"><img src="https://img.shields.io/badge/Permissions-Reference-0284c7?style=for-the-badge&logo=keycdn&logoColor=white" alt="Permissions Reference" /></a>
  <a href="SECURITY.md"><img src="https://img.shields.io/badge/Security-Policy-7c3aed?style=for-the-badge&logo=shield&logoColor=white" alt="Security Policy" /></a>
  <a href="docs/privacy-and-data.md"><img src="https://img.shields.io/badge/Privacy_%26_Data-Guide-0ea5e9?style=for-the-badge&logo=gitbook&logoColor=white" alt="Privacy & Data Guide" /></a>
</p>

---

## Supported Platforms

| Platform | Auto-Sync | Floating Push Pill | Problem `README.md` |
| :---: | :---: | :---: | :---: |
| <img src="public/images/platforms/leetcode.png" width="22" height="22" alt="LeetCode" /><br />[**LeetCode**](https://leetcode.com/) | ✅ | ✅ | ✅ |
| <img src="public/images/platforms/gfg.png" width="22" height="22" alt="GeeksforGeeks" /><br />[**GeeksforGeeks**](https://www.geeksforgeeks.org/) | ✅ | ✅ | ✅ |
| <img src="public/images/platforms/codechef.png" width="22" height="22" alt="CodeChef" /><br />[**CodeChef**](https://www.codechef.com/) | ✅ | ✅ | ✅ |
| <img src="public/images/platforms/hackerrank.png" width="22" height="22" alt="HackerRank" /><br />[**HackerRank**](https://www.hackerrank.com/) | ✅ | ✅ | ✅ |

The Aqua sync pill scales down in narrow browser windows. On LeetCode it stays in the Code header when there’s room and moves to the upper right if the header is too narrow or offscreen.

The popup shows connection and repository setup, the streak and progress dashboard, or Privacy Zone as appropriate. GitHub verification and sync results can appear in browser notifications. The Aqua, welcome, and goodbye pages offer Light and Dark controls. The UI uses labelled controls, live status announcements for changing state, and reduced-motion handling for some animations. The maintainer reports manual accessibility and dark-mode checks. [Popup](src/frontend/popup/main.tsx) · [Aqua page](src/frontend/options/main.tsx) · [UI styles](src/frontend/popup/style.css)

---

## Supported Browsers

| Browser | Status | Notes |
| :---: | :---: | :--- |
| <img src="https://cdn.simpleicons.org/googlechrome/4285F4" width="22" height="22" alt="Google Chrome" /><br />[**Google Chrome**](https://www.google.com/chrome/) | Build Available | Native MV3 build (`build:chrome`) |
| <img src="https://cdn.jsdelivr.net/gh/alrra/browser-logos@main/src/safari/safari.svg" width="22" height="22" alt="Apple Safari" /><br />[**Apple Safari**](https://www.apple.com/safari/) | Source Packaging | Safari WebExtension source (`build:safari-source` + Xcode) |
| <img src="https://cdn.jsdelivr.net/gh/alrra/browser-logos@main/src/edge/edge.svg" width="22" height="22" alt="Microsoft Edge" /><br />[**Microsoft Edge**](https://www.microsoft.com/edge) | Build Available | Native MV3 build (`build:edge`) |
| <img src="https://cdn.simpleicons.org/firefoxbrowser/FF7139" width="22" height="22" alt="Mozilla Firefox" /><br />[**Mozilla Firefox**](https://www.mozilla.org/firefox/) | Native build for desktop 140+ | [Firefox build and installation](docs/installation.md#firefox-desktop) |
| <img src="https://cdn.simpleicons.org/opera/FF1B2D" width="22" height="22" alt="Opera" /><br />[**Opera**](https://www.opera.com/) | Build Available | Native MV3 build (`build:opera`) |
| <img src="https://cdn.simpleicons.org/brave/FB542B" width="22" height="22" alt="Brave" /><br />[**Brave**](https://brave.com/) | Build Available | Native MV3 build (`build:brave`) |
| <img src="https://cdn.simpleicons.org/vivaldi/EF3939" width="22" height="22" alt="Vivaldi" /><br />[**Vivaldi**](https://vivaldi.com/) | Build Available | Native MV3 build (`build:vivaldi`) |
| <img src="https://cdn.jsdelivr.net/gh/alrra/browser-logos@main/src/chromium/chromium.svg" width="22" height="22" alt="Chromium" /><br />[**Chromium**](https://www.chromium.org/) | Build Available | Native MV3 build (`build:chromium`) |
| <img src="https://cdn.simpleicons.org/arc/FCBFBD" width="22" height="22" alt="Arc" /><br />[**Arc**](https://arc.net/) | Build Available | Native MV3 build (`build:arc`) |
| <img src="https://cdn.simpleicons.org/perplexity/1FB8CD" width="22" height="22" alt="Perplexity Comet" /><br />[**Perplexity Comet**](https://www.perplexity.ai/comet) | Build Available | Native MV3 build (`build:comet`) |
| 🌐<br />[**UC Browser (Desktop)**](https://www.ucweb.com/) | Build Available | Native MV3 build (`build:uc`) |
| <img src="https://cdn.simpleicons.org/samsung/597DDE" width="22" height="22" alt="Samsung Internet" /> <img src="https://cdn.simpleicons.org/duckduckgo/DE5833" width="22" height="22" alt="DuckDuckGo" /><br />[**Samsung Internet**](https://www.samsung.com/global/galaxy/apps/samsung-internet/) / [**DuckDuckGo**](https://duckduckgo.com/) | Unavailable | DuckDuckGo limits extension installation to [selected password managers](https://duckduckgo.com/duckduckgo-help-pages/passwords-autofill/adding-third-party-extensions). |

---

## Desktop operating systems

| Operating System | Browser targets | Verification |
| :---: | :--- | :--- |
| <img src="https://cdn.jsdelivr.net/gh/devicons/devicon@v2.17.0/icons/windows11/windows11-original.svg" width="22" height="22" alt="Windows" /><br />**Windows** (10 / 11) | Chrome 120+, Edge, Brave, Opera, Vivaldi, Firefox | Live sync was exercised in a Chromium-based browser. The remaining browser entries are build targets. |
| <img src="https://cdn.simpleicons.org/apple/808080" width="22" height="22" alt="macOS" /><br />**macOS** (Intel & Apple Silicon) | Chrome 120+, Edge, Brave, Opera, Vivaldi, Arc, Firefox, Safari | Browser build targets. Safari provides source packaging for Xcode. Live macOS verification is pending. |
| <img src="https://cdn.simpleicons.org/linux/FCC624" width="22" height="22" alt="Linux" /><br />**Linux** (Ubuntu, Fedora, Arch, etc.) | Chrome 120+, Chromium, Brave, Vivaldi, Firefox | Browser build targets. Live X11 and Wayland verification is pending. |
| <img src="https://cdn.simpleicons.org/googlechrome/4285F4" width="22" height="22" alt="ChromeOS" /><br />**ChromeOS** | Chrome 120+ | Chrome build target. Live Chromebook and Chromebox verification is pending. |

> **Note:** Aqua is designed for desktop browsers (`120+` on Chromium). Mobile browsers without desktop extension support are not supported.

---

## How It Works

1. **Connect GitHub.** Pin Aqua and click **Connect with GitHub** in the popup. GitHub opens directly. If it asks for the one-time code, press **Ctrl+V** if Aqua copied it or use the code from the system notification. Aqua opens the **Aqua** page when GitHub confirms authorization.
2. **Choose where solutions go.** Select an existing repository and branch, or create one from the Aqua page. Aqua automatically selects the new repo and switches to **Use existing**. New repositories default to **Public** so people can see the work you choose to share.
3. **Start solving.** All four supported platforms sync automatically after you link a repository and branch. Aqua saves the answer code after an accepted result, organizes the files, and maintains the linked branch’s root README. Click the status pill to open the saved file on GitHub.

### What linking a repository authorizes

Confirming **Link repository**, **Confirm switch**, or **Create repository and enable sync** authorizes Aqua to save accepted solutions, set up platform folders, and replace and maintain the linked branch’s root README. The repository-wide **About** option is on by default. Turn it off before confirming to keep the existing description, website link, and topics.

The managed README groups solutions by problem and platform, so you, friends, and recruiters can browse your practice and see which platforms you use. The optional About description identifies Aqua and supported platforms. The website currently points to the Chrome Web Store homepage, and topics help people find the repository.

Both behaviors reduce the work of maintaining a coding portfolio. The About setting covers the description, website link, and topics for the repository. Aqua discloses it before confirmation, and disabling it preserves those values. The root README is a separate sync feature. Aqua discloses replacement before you confirm, and previous committed versions remain in Git history. Where branch protections require a pull request and GitHub permits it, Aqua can write to a separate branch and open a PR for review. [Sync worker](src/backend/index.ts) · [GitHub setup](docs/github-setup.md)

### Why new repositories default to Public

A public repository gives you one place to share your solutions and commit history with friends and recruiters. Aqua saves accepted solutions while you focus on practice. GitHub can count eligible commits on your profile, so people can see your work without checking each coding site. GitHub decides which commits count, and private contributions can also appear as anonymized counts if you enable them.

The visibility dropdown defaults to **Public (recommended)**. Anyone can view a public repository’s synced source code. Choose **Private** to limit access. Linking an existing repository keeps its current visibility. [GitHub contribution rules](https://docs.github.com/en/account-and-profile/how-tos/contribution-settings/troubleshooting-missing-contributions)

```text
your-repo/
├── README.md                  # Auto-updated live stats & problem catalog
├── LeetCode/
│   └── 0009-palindrome-number/
│       ├── 0009-palindrome-number.py
│       └── README.md          # Original question link & metadata
├── GeeksforGeeks/
├── CodeChef/
└── HackerRank/
```

---

## Reliability & Edge-Case Handling

| Area | How Aqua Handles It |
| :--- | :--- |
| **Editor Extraction** | Captures code on Submit. Chromium builds read supported full editor models when available, and Aqua can also read plain textareas. Aqua reports an error when the complete editor contents are unavailable. |
| **Accepted-Submission Detection** | Waits for a fresh accepted verdict. An accepted result left over from an earlier submission cannot trigger another sync on its own. |
| **SPA Navigation** | Drops the previous submission observer when you switch problems or leave a supported problem page. |
| **Retry Handling** | Each failed sync stays in the popup queue with its original GitHub account, repository, and branch. Repeated failures update the same item. To recover an old entry without a saved destination, resubmit the solution after selecting the intended repository. |
| **GitHub Pagination** | Paginates GitHub API requests when listing repositories, branches, and synced files so large accounts are retrieved completely. |
| **Sync History** | Each browser keeps its 50 most recent local sync records. Dated progress comes from `.aqua/progress/<github-login>/<branch>.json`. The popup also counts confirmed older files from the repository. Older files without a trusted solve date do not add streak days. Pull-request progress appears across browsers after the PR merges. |
| **Token Boundary & Storage** | Chrome limits stored credentials to trusted extension contexts. Aqua’s worker uses the token for GitHub API calls. Site scripts and UI responses do not receive the token. |
| **Automated Test Suite** | `npm test` checks supported problem URLs, path and README generation, and the retry queue's destination and failure handling. |
| **Auto-PR Fallback & Error Reporting** | Attempts a direct push first. If GitHub requires a pull request, Aqua can create a branch, save the solution there, and open a PR. Other write failures remain available to retry. |

## Documentation & Support

- [Installation Guide](docs/installation.md) — Build from source and load in Chrome/Edge/Brave
- [Privacy Policy](PRIVACY.md) — What Aqua reads, sends to GitHub, and keeps locally
- [Permissions Reference](docs/permissions-reference.md) — Each Chrome grant, its purpose, and the code that uses it
- [Getting Started](docs/getting-started.md) — Connect GitHub and sync your first solution
- [Chrome Release & Review](docs/chrome-store-review.md) — Build the upload ZIP and test the review flow
- [GitHub Setup](docs/github-setup.md) — OAuth Device Flow and Auto-PR
- [Supported Platforms](docs/supported-platforms.md) — URL patterns and detection details
- [Troubleshooting](docs/troubleshooting.md) & [FAQ](docs/faq.md) — Common fixes and answers
- [Support](docs/support.md) · [Changelog](CHANGELOG.md)

**Local data controls.** Logging out or disconnecting clears Aqua’s GitHub connection, sync history, pending solutions, and progress cache from that browser. Uninstalling clears all local Aqua data, including preferences. Files already on GitHub stay there. [Privacy Policy](PRIVACY.md#local-data-and-controls)

**Onboarding and store privacy.** Aqua explains GitHub access at sign-in and asks you to confirm a sync destination after disclosing accepted-code uploads, root README replacement, and public visibility. [Store disclosures and reviewer checks](docs/chrome-store-review.md)

### Release verification

- **Package.** Aqua uses Manifest V3 with browser-specific build targets. Keep the package version and the target manifest version aligned. Run `npm run package:chrome` to bundle executable code locally and produce the Chrome ZIP and SHA-256 checksum. The packager checks required files and manifest placement and rejects remote script tags, dynamic JavaScript evaluation, and files such as private keys or environment files. [Build scripts](package.json) · [Chrome packager](scripts/package-chrome.ps1)
- **Automated checks.** GitHub Actions runs TypeScript, ESLint, Vitest, browser builds, and Chrome and Firefox packaging. The tests cover supported problem routes and platform adapters, repository access, progress, and retry behavior. [CI workflow](.github/workflows/ci.yml) · [Tests](tests/)
- **Manual checks.** The maintainer reports testing LeetCode, GeeksforGeeks, CodeChef, and HackerRank with real accepted submissions and checking the release ZIP. Those checks complement CI and cover the tested browser sessions and flows. [Test repository](https://github.com/chimataraghuram/testing)
- **Store submission.** The privacy policy, permission justifications, support links, and reviewer walkthrough are documented above. The maintainer will add the final screenshots. Store approval remains a separate step. [Chrome release and review](docs/chrome-store-review.md)
- **Platform permissions and the final ZIP.** The supported-platform list describes technical integration. Before Store submission, verify that each included integration is permitted and build the upload ZIP from the approved commit. Check the commit and checksum even if an older release uses the same version number. [Release checklist](docs/chrome-store-review.md#before-submitting)

---

## Future Roadmap

Aqua v1.0.0 marks the beginning of its journey. Future improvements will focus on making coding practice simpler, more accessible, and more productive for students and developers.

### Upcoming Releases
- Official **Chrome Web Store** launch.
- Additional browser releases, subject to compatibility testing and store requirements.

### Planned Features
- Additional coding platforms, including **Codeforces**, **AtCoder**, and **InterviewBit**.
- Improved conflict resolution for duplicate submissions.
- Multi-repository routing for individual coding platforms.

### Long-Term Improvements
- Simpler onboarding and setup.
- Improved accessibility and user experience.
- Continued performance and reliability improvements.
- More thoughtful animations and interactions.

> **Our Commitment:** Aqua will remain free, ad-free, and tracker-free.

---

## Contributing

Great ideas grow through collaboration.  
Aqua welcomes students, beginners, and experienced developers to contribute, share ideas, and help improve the experience for everyone.

If Aqua makes your coding journey easier, consider giving this repository a **⭐ Star** to support its growth.

- **Share your ideas:** Found a bug, have a suggestion, or want a new feature? [Open a GitHub Issue](https://github.com/chimataraghuram/Aqua/issues).
- **Build with us:** Improve the code, documentation, or platform integrations by submitting a [Pull Request](https://github.com/chimataraghuram/Aqua/pulls). Read our [Contribution Guidelines](CONTRIBUTING.md) and [Code of Conduct](CODE_OF_CONDUCT.md) to get started.

### Contributors

<a href="https://github.com/chimataraghuram/Aqua/graphs/contributors">
  <img src="https://contrib.rocks/image?repo=chimataraghuram/Aqua" alt="Contributors" />
</a>

<sub>`Owner / Developer`</sub><br />
<sub>**[@chimataraghuram](https://github.com/chimataraghuram)**</sub>

<p align="center"><strong>Learn. Build. Contribute. Grow.</strong></p>

---

## License & Legal

The official Aqua extension is free to use and source-available under the [Aqua Source-Available License](LICENSE).
The license restricts redistribution and carries no claim of OSI approval.

### Permitted Activities
- Inspect Aqua&apos;s source code.
- Build Aqua locally as permitted by its license.
- Contribute improvements through GitHub.

### Restricted Activities
- Unauthorized republication or redistribution of Aqua or substantial parts of its source code.
- Unauthorized distribution of modified or rebranded editions.

### Independent Project
Aqua is an independently developed browser extension and is not officially affiliated with, endorsed by, or sponsored by GitHub, LeetCode, GeeksforGeeks, CodeChef, HackerRank, or their respective organizations.

[Versions previously distributed under MIT](https://github.com/chimataraghuram/Aqua/blob/b1286cd7d49e80254007eedffb2bcf31f651129f/LICENSE) retain their original permissions. Third-party components retain their own licenses.

See [Disclaimer](docs/disclaimer.md) and [Third-Party Notices](docs/third-party-notices.md) for platform disclaimers and open-source notices.

---

## Developer

<div align="center">

<img src="public/images/brand/developer.jpg" alt="CHIMATA RAGHURAM (TechBoy)" width="120" height="120" style="border-radius: 12px;" />

### CHIMATA RAGHURAM (TECHBOY)

*👨‍💻 Built by an <img src="https://flagcdn.com/w20/in.png" width="16" alt="India" /> Indian student developer — A student never wants your data*

<table>
  <tr>
    <td align="center" width="50%">
      <a href="https://www.linkedin.com/in/chimataraghuram/">
        <img src="https://img.shields.io/badge/LINKEDIN-0A66C2?style=for-the-badge&logo=linkedin&logoColor=white" alt="LinkedIn" />
      </a>
      <br /><br />
      <strong>💼 Professional Network</strong><br />
      <sub>Let's connect, share insights &amp; discuss career opportunities</sub>
    </td>
    <td align="center" width="50%">
      <a href="https://github.com/chimataraghuram">
        <img src="https://img.shields.io/badge/GITHUB-181717?style=for-the-badge&logo=github&logoColor=white" alt="GitHub" />
      </a>
      <br /><br />
      <strong>🐙 Source-Available</strong><br />
      <sub>Browse repositories, star projects &amp; check latest commits</sub>
    </td>
  </tr>
  <tr>
    <td align="center" width="50%">
      <a href="mailto:chimataraghuram02a@gmail.com">
        <img src="https://img.shields.io/badge/EMAIL-EA4335?style=for-the-badge&logo=gmail&logoColor=white" alt="Email" />
      </a>
      <br /><br />
      <strong>📧 Direct Inquiries</strong><br />
      <sub>Fast response for project collaborations, freelancing &amp; roles</sub>
    </td>
    <td align="center" width="50%">
      <a href="https://github.com/sponsors/chimataraghuram">
        <img src="https://img.shields.io/badge/SPONSOR-EA4AAA?style=for-the-badge&logo=githubsponsors&logoColor=white" alt="Sponsor" />
      </a>
      <br /><br />
      <strong>💖 Support &amp; Fuel</strong><br />
      <sub>Fuel open-source AI builds, research &amp; developer tools</sub>
    </td>
  </tr>
</table>

<br />

*💡 Click any button above to reach out — I'm always open to discussing new AI projects, agent workflows, and collaborations!*

**Let's build something amazing together! 🚀**

</div>

---

<div align="center">

<img src="https://readme-typing-svg.demolab.com?font=Fira+Code&weight=700&size=14&pause=10000&color=EF4444&center=true&vCenter=true&width=240&height=28&lines=COOKED+BY+RAGHU+%E2%9D%A4%EF%B8%8F" alt="COOKED BY RAGHU ❤️" />

</div>
