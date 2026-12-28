<div align="center">

<img src="public/images/brand/aqua-logo.png" alt="Aqua by TechBoy Logo" width="320" />

# Aqua by TechBoy

### ⚡ Solve More. Code More. Manage Less. ⚡

Aqua is a free, privacy-first browser extension that automatically syncs accepted coding solutions from **LeetCode, GeeksforGeeks, CodeChef, and HackerRank** (established), plus **Codeforces, NeetCode, TakeUForward, and Code360** (new v2.0 integrations under verification), directly to GitHub.

**Focus on solving problems. Let Aqua handle the organization.**

**Build a structured GitHub coding portfolio, automatically.**

✦ 👨‍💻 Built by an <img src="https://flagcdn.com/w20/in.png" width="16" alt="India" /> Indian student developer — A student never wants your data. 🔒&#xFE0E;

Free · Ad-free · Tracker-free · Source-available

<p>
  <a href="https://chromewebstore.google.com/detail/ihemjdjhpfjjmemggbpdpiajijhaonbi"><img src="https://img.shields.io/badge/Chrome_Web_Store-Install_Aqua-4285F4?style=for-the-badge&logo=chromewebstore&logoColor=white" alt="Install Aqua from Chrome Web Store" /></a>
</p>
<p>
  <a href="https://techboy.bbroot.com/aqua/"><img src="https://img.shields.io/badge/Website-techboy.bbroot.com-0ea5e9?style=for-the-badge&logo=googlechrome&logoColor=white" alt="Aqua Website" /></a>
  <a href="https://techboy.bbroot.com/aqua/docs"><img src="https://img.shields.io/badge/Documentation-Read_Docs-2563eb?style=for-the-badge&logo=readthedocs&logoColor=white" alt="Aqua Documentation" /></a>
  <a href="https://github.com/chimataraghuram/Aqua/releases/latest"><img src="https://img.shields.io/badge/Manual_Install-Latest_Release-334155?style=for-the-badge&logo=github&logoColor=white" alt="Manual Installation" /></a>
</p>
<p>
  <a href="LICENSE"><img src="https://img.shields.io/badge/License-Source_Available-7c3aed?style=for-the-badge" alt="Aqua source-available license" /></a>
  <a href="PRIVACY.md"><img src="https://img.shields.io/badge/Privacy-Policy-059669?style=for-the-badge&logo=letsencrypt&logoColor=white" alt="Privacy Policy" /></a>
  <a href="https://github.com/chimataraghuram/Aqua/actions/workflows/ci.yml"><img src="https://github.com/chimataraghuram/Aqua/actions/workflows/ci.yml/badge.svg?branch=main" alt="CI status" /></a>
</p>

</div>

> ⭐ **Release status:** `v1.5.0` is the published/submitted release baseline. **`v2.0` is currently under development and pending final live verification** (8 platform implementations in progress; TypeScript passing, 11 browser build targets built, 205/207 tests passing in the latest read-only audit; known functional/UI items remain open). Published builds are listed separately on the [Chrome Web Store](https://chromewebstore.google.com/detail/ihemjdjhpfjjmemggbpdpiajijhaonbi) and [GitHub Releases](https://github.com/chimataraghuram/Aqua/releases).

---

## What is Aqua?

Aqua by TechBoy is a browser extension for students and developers practising on LeetCode, GeeksforGeeks, CodeChef and HackerRank (established), with new v2.0 integrations for Codeforces, NeetCode, TakeUForward and Code360 undergoing verification. It saves accepted solutions to a chosen GitHub repository and branch, organises files, and maintains a coding portfolio with recorded statistics and solution links.

Connect GitHub, confirm a destination and solve problems. Aqua handles supported accepted submissions directly from your browser, reducing manual copying, file organisation and progress updates. Your solution code remains yours.

---

## Why Aqua?

> ⭐ **Built by a student, inspired by real student challenges.** <br />
> ⭐ **Completely free, ad-free, and tracker-free — focus on coding, not managing code.**

As an Indian student, I know how challenging it is to balance college life, assignments, projects, and daily responsibilities. Solving problems on coding platforms takes time and focus — understanding the problem, exploring different approaches, choosing the right algorithm, writing the code, and finally submitting it. On busy days, I would sometimes find myself solving a problem late at night just to keep my coding streak alive.

Even after getting an accepted result, my work wasn't finished. I still had to manually copy the code, organize files, record problem details, and push everything to GitHub. I wanted to keep a consistent record of my practice and build a coding portfolio, but those repetitive tasks took time away from learning and solving the next problem.

Having personally used similar extensions, I appreciated their convenience, but wanted an alternative without advertisements, paid features, or usage tracking. My intention was never to compete with other extensions. It was to solve a problem I personally faced and help other students facing similar challenges. That's what inspired me to build Aqua — **completely free, ad-free, tracker-free, privacy-focused, and simple enough for beginners.**

I named this extension **Aqua**, derived from the Latin word for water. Just as water adapts to the shape of any container, Aqua is designed to adapt across supported coding platforms, allowing verified, accepted solutions to flow directly into GitHub. That philosophy extends to its intuitive interface, one-time setup, and dedicated **Privacy Zone**. Simply install Aqua, connect GitHub, and choose your repository and branch. Aqua handles the repetitive work so you can focus on learning, coding, and solving problems.

**Aqua — Solve more. Code more. Manage less.**

---

## Aqua in Action

This walkthrough combines interface captures and promotional illustrations. Accounts, repositories, and progress shown in the illustrations are examples. Open an image at full size to read the details on a small screen.

### Getting Started

1. Pin Aqua and select **Connect with GitHub**. After GitHub verifies your sign-in, Aqua opens its setup page.

![Aqua welcome popup with the Connect with GitHub button](assets/screenshots/01-welcome-connect.png)

2. Choose **Use existing** to select a repository, **or** choose **Create new** to make a repository and choose its visibility. You only need one of these options.

<details>
<summary>Compare the two repository setup options</summary>

![Illustrated Aqua setup page with the existing repository selector](assets/screenshots/02-repository-selection.png)

![Create repository form with a name field, visibility dropdown, and About metadata option](assets/screenshots/03-create-repository.png)

GitHub authorizes Aqua with the OAuth `repo` scope. Your selected repository and branch determine where Aqua syncs. GitHub counts eligible commits. [Privacy policy](PRIVACY.md)

</details>

3. Confirm the repository and branch and review the About metadata option. Automatic sync starts once a destination is linked. See [what linking authorizes](#what-linking-a-repository-authorizes).

<details>
<summary>Connected account and active repository illustration</summary>

![Illustrative connected GitHub account with an active demo repository and branch](assets/screenshots/04-github-connected.png)

</details>

### Sync & Organization

Aqua syncs accepted submissions from LeetCode, GeeksforGeeks, CodeChef, and HackerRank. It sorts solutions into platform and problem folders, skips recognized duplicates, and maintains the linked branch’s root README.

![Sync & Organization panel with four supported platforms and an example folder tree](assets/screenshots/05-sync-organization.png)

The folder preview uses a sample filename. By default, Aqua names the source file after the problem ID and slug.

### Solve, Submit & Sync

**Solve → Submit → Accepted → Syncing → Synced to GitHub**

The Aqua pill sits in the coding workspace and shows when an accepted submission is syncing. When the upload succeeds, the pill shows **Synced** and Aqua can display a system notification.

![LeetCode Code header with the idle Aqua pill and a magnified view of the blue Waterwave A](assets/screenshots/06-coding-workspace.png)

![Accepted submission with Aqua’s Syncing status pill](assets/screenshots/07-syncing.png)

![Aqua’s green Synced pill and an example success notification](assets/screenshots/08-synced.png)

<details>
<summary>See the automatic sync overview illustration</summary>

![Promotional overview showing an accepted verdict, sync progress, and a GitHub upload](assets/screenshots/09-automatic-sync.png)

The illustration places the status pill in the toolbar. In Aqua, the pill appears inside the coding page.

</details>

### Automated Repository Organization

Aqua puts accepted code in platform folders, updates the repository’s About description, website, and topics if enabled, and automatically generates and maintains the root README with total solves, platform progress, and links to your saved code.

Aqua creates the four supported platform folders in new repositories it creates. When linking an existing repository, and on later syncs, Aqua automatically organizes identifiable legacy solutions and clears empty placeholders from older builds. Other files stay in place. The generated README lists platforms with saved solutions, most recently active first, and shows up to 12 months of recorded coding activity.

**Duplicate detection** preserves the existing solution and solve date when Aqua recognizes a problem in the linked branch. **Smart Problem Search** in the generated repository README lets you browse synced problems by platform, difficulty, topic, or language and find names in the full catalog with your browser’s Find command.

Aqua records submission time separately from the time a GitHub sync succeeds. The popup uses your browser’s local dates. For a new progress file, the README heatmap uses the browser’s time zone at the first sync so browsers in different zones share one calendar. Existing progress files without a saved zone use UTC. Distinct solution file types can coexist without counting the problem twice.

The Aqua page shows the last recorded successful sync. The popup’s **Open Aqua Page** action highlights the Repository section when a repository or branch becomes unavailable. The picker lets you confirm a reachable destination and shows one confirmation when you switch. New repository names preview how spaces become hyphens. If GitHub rejects your credentials, Aqua offers GitHub reauthorization. Updates preserve local GitHub and sync data. Temporary failures use bounded background retries, and pending solutions stay tied to their original account, repository, and branch. Aqua regenerates its managed README and repairs links it can match to existing solutions.

**What’s New** opens bundled release notes from the Aqua page and regular popups. The popup can show one announcement per update, and the sparkle keeps the notes available afterward. Privacy Zone excludes release notes.

![Your GitHub repository, automatically organised with platform folders and an auto-generated README](assets/screenshots/10-repository-organization.png)

<details>
<summary>See the generated README, solved problems and platform catalogs</summary>

![Example automatically generated GitHub README showing progress and solution organization](assets/screenshots/11-generated-readme.png)

![Solved Problems Catalog with problem names, platforms, difficulty, and solution links](assets/screenshots/12-problem-catalog.png)

![Platform catalog showing LeetCode solutions in horizontally arranged tables](assets/screenshots/13-platform-catalog.png)

</details>

### Coding Streaks & Progress

Track your daily coding streak, difficulty breakdown (Easy, Medium, Hard), total problems solved, and end-of-day reminders. The illustrated 99-day streak and solve counts are demo data.

![Build your coding streak — Aqua popup showing daily streak, difficulty breakdown, total problems solved, and daily reminders](assets/screenshots/14-coding-streak.png)

### Privacy Zone

On identified unrelated pages, the Privacy Zone popup shows a lock and says **“Aqua does not track activity on this page.”** These pages use the grey toolbar icon. Identifiable browser pages and extension stores use the blue icon. If the browser hides a tab’s address, Aqua uses the grey icon and cached popup progress unless it can identify its own extension page. Scheduled progress checks against the linked GitHub repository can still run independently of the open website. [Privacy policy](PRIVACY.md)

![Privacy Zone popup illustration showing the lock, four supported platforms, and the magnified grey Aqua toolbar icon](assets/screenshots/15-privacy-zone.png)

---

## Features

| Area | Established (v1.5.0) & new v2.0 capabilities |
| --- | --- |
| **Automatic Solution Syncing** | Submitted source is captured on supported routes and uploaded only after a fresh accepted verdict. Recognised existing problems are skipped. |
| **Repository Organisation** | Platform/problem folders, configurable paths, branch selection, optional problem documentation and optional About updates. |
| **Coding Portfolio** | Managed README, SVG statistics, difficulty/language summaries, heatmap, milestones, recently solved problems and expandable catalogues. |
| **Progress & Streaks** | Unique recorded problems, difficulty totals, current/longest streaks and reminders. Undated files do not create streak days. |
| **Reliability & Recovery** | Persistent destination-bound retry queue, bounded retries, repository validation and authentication recovery. Refresh-capable tokens can rotate; genuine revocation may require reconnection. |
| **Privacy & Security** | Direct GitHub communication, local credentials, Privacy Zone, no advertising, developer-operated tracking or automatic clipboard access. |
| **User Experience** | Compact status pills, already-solved navigation, light/dark themes, reduced motion, calendar-based seasonal effects and bundled What's New announcements. |

These are source capabilities. Build success does not establish live acceptance on every browser/platform combination.

---

## Supported Platforms

> **Original 4 platforms** have established support (default repository folders). **New v2.0 integrations** (on-demand folders) are initial implementations undergoing live verification — do not assume full compatibility yet.

| Platform | Status | Auto-Sync | Aqua Pill | Problem `README.md` | Already Solved Detection |
| :---: | :---: | :---: | :---: | :---: | :---: |
| <img src="public/images/platforms/leetcode.png" width="22" height="22" alt="LeetCode" /><br />[**LeetCode**](https://leetcode.com/) | Established (v1.5.0) | ✅ | ✅ Standard pill | ✅ | ✅ |
| <img src="public/images/platforms/gfg.png" width="22" height="22" alt="GeeksforGeeks" /><br />[**GeeksforGeeks**](https://www.geeksforgeeks.org/) | Established (v1.5.0) | ✅ | ✅ Standard pill | ✅ | ✅ |
| <img src="public/images/platforms/codechef.png" width="22" height="22" alt="CodeChef" /><br />[**CodeChef**](https://www.codechef.com/) | Established (v1.5.0) | ✅ | ✅ Standard pill | ✅ | ✅ |
| <img src="public/images/platforms/hackerrank.png" width="22" height="22" alt="HackerRank" /><br />[**HackerRank**](https://www.hackerrank.com/) | Established (v1.5.0) | ✅ | ✅ Standard pill | ✅ | ✅ |
| <img src="public/images/platforms/codeforces.png" width="22" height="22" alt="Codeforces" /><br />[**Codeforces**](https://codeforces.com/) | 🚧 v2.0 (under verification) | 🚧 Complete functional verification pending | ⭕ Circular pill implemented | 🚧 | 🚧 |
| <img src="public/images/platforms/neetcode.png" width="22" height="22" alt="NeetCode" /><br />[**NeetCode**](https://neetcode.io/) | 🚧 v2.0 (under verification) | ✅ Sync working | 🚧 Pill UI consistency pending | 🚧 | 🚧 Pending |
| <img src="public/images/platforms/takeuforward.png" width="22" height="22" alt="TakeUForward" /><br />[**TakeUForward**](https://takeuforward.org/) | 🚧 v2.0 (under verification) | ✅ Syncing & Synced working | 🚧 Pill UI consistency pending | 🚧 | 🚧 Immediate detection pending |
| <img src="public/images/platforms/code360.png" width="22" height="22" alt="Code360" /><br />[**Code360**](https://www.naukri.com/code360) | 🚧 v2.0 (under verification) | ✅ Syncing & Synced working (MCQs excluded) | 🚧 Pill UI consistency pending | 🚧 | ✅ Working |

**Platform notes (v2.0 development):**
- **Codeforces:** Uses a dedicated **circular Aqua pill** design. Initial support targets regular practice problemset routes (`/problemset/problem/...` and `/problemset/submit`) with verdict tracking on `/problemset/status`. Live contests, virtual participation, and Gym submissions are not yet covered by a completed contest-aware sync engine.
- **On-demand folders:** New v2.0 platforms (`Codeforces`, `NeetCode`, `TakeUForward`, `Code360`) do not create empty repository folders until the first verified accepted solution is written.
- **Independent project:** Aqua is not affiliated with, endorsed by, or officially connected to LeetCode, GeeksforGeeks, CodeChef, HackerRank, Codeforces, NeetCode, TakeUForward, or Code360.

The Aqua sync pill scales down in narrow browser windows. On LeetCode it stays in the Code header when there’s room and moves to the upper right if the header is too narrow or offscreen.

The popup shows connection and repository setup, the streak and progress dashboard, or Privacy Zone as appropriate. GitHub verification and sync results can appear in browser notifications. The Aqua, welcome, and goodbye pages offer Light and Dark controls. The UI uses labelled controls, live status announcements for changing state, and reduced-motion handling for some animations. The maintainer reports manual accessibility and dark-mode checks.

<p>
  <a href="src/frontend/popup/main.tsx"><img src="https://img.shields.io/badge/Popup-0EA5E9?style=for-the-badge&logo=googlechrome&logoColor=white" alt="Popup" /></a>
  <a href="src/frontend/options/main.tsx"><img src="https://img.shields.io/badge/Aqua_Page-2563EB?style=for-the-badge&logo=react&logoColor=white" alt="Aqua page" /></a>
  <a href="src/frontend/popup/style.css"><img src="https://img.shields.io/badge/UI_Styles-334155?style=for-the-badge&logo=css3&logoColor=white" alt="UI styles" /></a>
</p>

---

## Quick Start

1. **Install Aqua.** [Chrome Web Store](https://chromewebstore.google.com/detail/ihemjdjhpfjjmemggbpdpiajijhaonbi), or follow the [manual installation guide](docs/installation.md).
2. **Open the extension** and select **Connect with GitHub**.
3. **Open Aqua's dedicated verification page.** The code appears there; it is **not delivered by SMS or email**.
4. **Select Copy Code & Continue to GitHub.** Copying happens only after this explicit action. If unavailable, select and copy the displayed code manually.
5. **Complete GitHub authorisation**, then return to Aqua.
6. **Select or create a repository, choose a branch and confirm.** Review visibility and About metadata before confirming.
7. **Solve and submit a problem.** Aqua uploads after a fresh accepted verdict. Click **Synced** to open the saved destination.

### What linking a repository authorizes

GitHub requests the broad `repo` scope. Your confirmed repository and branch control Aqua's sync destination; new repositories default to **Public** unless you choose **Private**. Linking maintains the branch's root README, and optional About updates are on by default.

Review the complete [Privacy & Security disclosures](#privacy--security) and [GitHub setup guide](docs/github-setup.md) before confirming a destination.

---

## Your Coding Portfolio

The current v2.0 implementation generates a nine-section user-repository README with dual-theme (light/dark) SVG assets under `.aqua/`, coding overview cards, platform statistics (default 4 platforms plus active v2.0 platforms), difficulty distribution, language statistics, activity heatmap, current and longest streaks, milestones, recently solved problems, paginated expandable problem catalogues, and a self-contained footer without external badge services. Final live GitHub rendering verification is still pending.

Aqua organises accepted code into platform/problem folders and maintains the linked branch's README. Linking an existing repository can organise identifiable legacy files; unrelated files stay in place.

**Duplicate detection** preserves the existing solution and solve date when Aqua recognizes a problem in the linked branch. **Smart Problem Search** in the generated repository README lets you browse synced problems by platform, difficulty, topic, or language and find names in the full catalog with your browser’s Find command.

Aqua records submission time separately from the time a GitHub sync succeeds. The popup uses your browser’s local dates. For a new progress file, the README heatmap uses the browser’s time zone at the first sync so browsers in different zones share one calendar. Existing progress files without a saved zone use UTC. Distinct solution file types can coexist without counting the problem twice.

Repository recovery validates the destination. Pending solutions remain tied to their original account, repository and branch, while authentication failures use the shared recovery flow.

**What’s New** opens bundled release notes from the Aqua page and regular popups. The popup can show one announcement per update, and the sparkle keeps the notes available afterward. Privacy Zone excludes release notes.

![Recorded overview and platform statistics in the maintainer's actual GitHub-rendered portfolio](assets/screenshots/v1.5.0/portfolio-overview.jpg)

The portfolio includes native expandable catalogues, static byte-budgeted pagination for large histories (`128 KiB` per page in `src/shared/catalog-generator.ts`), and browser Find. Interactive search and dropdown filters are not supported in static GitHub Markdown. This capture shows recorded data from the existing portfolio; earlier illustrations remain in the [historical screenshot collection](assets/screenshots/).

Platform indexes and optional problem documentation link to saved code. Normal maintenance regenerates managed README, metadata and visual assets, skipping unchanged content. Repairs only match files Aqua can identify; missing historical dates and difficulty remain unknown. Eligible commits can contribute under [GitHub's rules](https://docs.github.com/en/account-and-profile/how-tos/contribution-settings/troubleshooting-missing-contributions), with no guarantee of contributions or employment.

---

## Privacy & Security

> ⭐ **Your GitHub credentials stay in your browser and are sent only to GitHub.** <br />
> ✦ **👨‍💻 Built by an <img src="https://flagcdn.com/w20/in.png" width="16" alt="India" /> Indian student developer — A student never wants your data. 🔒&#xFE0E;**

- Aqua reads submitted code on supported problem pages and uploads accepted solutions and available problem metadata directly to GitHub. On LeetCode and HackerRank, it can also read the source-code field in the submission request.
- No developer-operated backend, analytics, advertising trackers or telemetry; the developer does not receive or sell user data.
- OAuth `repo` authorization can cover multiple repositories. Your selected repository and branch control automatic sync, not the token's full scope.
- Your browser stores the GitHub token, settings, sync history, pending retries (which may contain code without automatic expiry), and cached progress. The background worker keeps the token out of UI and site-script responses.
- Privacy Zone does not track activity on unrelated pages. Opening that popup does not trigger a progress refresh; scheduled GitHub refreshes can still run independently.
- Linking replaces and maintains the root README. About metadata updates are enabled by default but optional. New repositories default to Public; existing visibility stays unchanged.
- Disconnecting clears local credentials, history, pending solutions and cached progress; uninstalling also clears preferences. Files already written to GitHub remain there. You can revoke the OAuth grant in GitHub settings.

<details>
<summary>Permissions, data handling, clipboard and Privacy Zone implementation</summary>

- **Popup routing:** Aqua uses the active tab’s committed address locally. Browser settings, new tabs, bookmarks, extension pages, Aqua pages, GitHub, LinkedIn, selected learning sites and supported coding platforms show the regular popup. Other pages show Privacy Zone. Unknown addresses show cached data without a popup-triggered refresh. Submission detection runs only on supported practice routes. [Popup routing](src/shared/popup-context.ts) · [Popup behavior](src/frontend/popup/main.tsx)
- **Manifest:** The [source manifest](manifest/manifest.chrome.json) and [Vite configuration](vite.config.ts) generate the packaged manifest. Aqua does not request dedicated clipboard or offscreen permissions; the editor bridge is bundled where applicable.
- **Storage and alarms:** `storage` holds local credentials, settings, history, cached progress and retries. `alarms` resumes sign-in checks and refreshes shared progress.
- **Notifications and clipboard:** `notifications` shows GitHub verification codes and sync notices. Aqua never automatically accesses or modifies your clipboard. A verification code is copied only after you explicitly select **Copy code** on the verification page, using the browser’s normal page API. The notification clears when verification ends.
- **Active tab and host access:** `activeTab` selects the popup view. Host permissions cover supported coding sites and GitHub sign-in and API access; page scripts run on supported practice routes.
- **Authorization:** GitHub OAuth Device Flow requests `repo`. Revoke access in **GitHub Settings → Applications → Authorized OAuth Apps**. [Sign-in implementation](src/backend/github/connect.ts) · [GitHub setup](docs/github-setup.md)
- **Data destination:** The token is used by the background worker for GitHub API requests. Progress and synced code follow the linked repository’s visibility; anyone with access to that repository can view them. Retry records can include code and retain their original destination. [Submission observer](src/content/observe-submission.ts) · [Local storage](src/backend/storage/index.ts) · [Sync worker](src/backend/index.ts)

</details>

<p>
  <a href="PRIVACY.md"><img src="https://img.shields.io/badge/Privacy-Policy-059669?style=for-the-badge&logo=letsencrypt&logoColor=white" alt="Privacy Policy" /></a>
  <a href="docs/permissions-reference.md"><img src="https://img.shields.io/badge/Permissions-Reference-0284c7?style=for-the-badge&logo=keycdn&logoColor=white" alt="Permissions Reference" /></a>
  <a href="SECURITY.md"><img src="https://img.shields.io/badge/Security-Policy-7c3aed?style=for-the-badge&logo=shield&logoColor=white" alt="Security Policy" /></a>
  <a href="docs/privacy-and-data.md"><img src="https://img.shields.io/badge/Privacy_%26_Data-Guide-0ea5e9?style=for-the-badge&logo=gitbook&logoColor=white" alt="Privacy & Data Guide" /></a>
</p>

---

## Browser Compatibility

Aqua is for desktop browsers. The Chrome Web Store is the confirmed public distribution channel (maintainer-reported); v1.5.0 is a release candidate awaiting review and publication. Chrome 120+ is the primary target. Edge popup rendering has been checked live on Windows in this development session; complete sync certification is separate. Firefox 140+ has a desktop build. Safari provides source for Xcode, not an App Store release. Other outputs are build targets awaiting live acceptance.

<details>
<summary>Browser build and availability matrix</summary>

| Browser | Status | Notes |
| :---: | :---: | :--- |
| <img src="https://cdn.simpleicons.org/googlechrome/4285F4" width="22" height="22" alt="Google Chrome" /><br />[**Google Chrome**](https://www.google.com/chrome/) | Manual build; live coverage incomplete | MV3 build target (`build:chrome`) |
| <img src="https://cdn.jsdelivr.net/gh/alrra/browser-logos@main/src/safari/safari.svg" width="22" height="22" alt="Apple Safari" /><br />[**Apple Safari**](https://www.apple.com/safari/) | Source Packaging | Safari WebExtension source (`build:safari-source` + Xcode) |
| <img src="https://cdn.jsdelivr.net/gh/alrra/browser-logos@main/src/edge/edge.svg" width="22" height="22" alt="Microsoft Edge" /><br />[**Microsoft Edge**](https://www.microsoft.com/edge) | Manual build; live coverage incomplete | MV3 build target (`build:edge`) |
| <img src="https://cdn.simpleicons.org/firefoxbrowser/FF7139" width="22" height="22" alt="Mozilla Firefox" /><br />[**Mozilla Firefox**](https://www.mozilla.org/firefox/) | Native build for desktop 140+ | [Firefox build and installation](docs/installation.md#firefox-desktop) |
| <img src="https://cdn.simpleicons.org/opera/FF1B2D" width="22" height="22" alt="Opera" /><br />[**Opera**](https://www.opera.com/) | Manual build; live coverage incomplete | MV3 build target (`build:opera`) |
| <img src="https://cdn.simpleicons.org/brave/FB542B" width="22" height="22" alt="Brave" /><br />[**Brave**](https://brave.com/) | Manual build; live coverage incomplete | MV3 build target (`build:brave`) |
| <img src="https://cdn.simpleicons.org/vivaldi/EF3939" width="22" height="22" alt="Vivaldi" /><br />[**Vivaldi**](https://vivaldi.com/) | Manual build; live coverage incomplete | MV3 build target (`build:vivaldi`) |
| <img src="https://cdn.jsdelivr.net/gh/alrra/browser-logos@main/src/chromium/chromium.svg" width="22" height="22" alt="Chromium" /><br />[**Chromium**](https://www.chromium.org/) | Manual build; live coverage incomplete | MV3 build target (`build:chromium`) |
| <img src="https://cdn.simpleicons.org/arc/FCBFBD" width="22" height="22" alt="Arc" /><br />[**Arc**](https://arc.net/) | Manual build; live coverage incomplete | MV3 build target (`build:arc`) |
| <img src="https://cdn.simpleicons.org/perplexity/1FB8CD" width="22" height="22" alt="Perplexity Comet" /><br />[**Perplexity Comet**](https://www.perplexity.ai/comet) | Manual build; live coverage incomplete | MV3 build target (`build:comet`) |
| 🌐<br />[**UC Browser (Desktop)**](https://www.ucweb.com/) | Manual build; live coverage incomplete | MV3 build target (`build:uc`) |
| <img src="https://cdn.simpleicons.org/samsung/597DDE" width="22" height="22" alt="Samsung Internet" /> <img src="https://cdn.simpleicons.org/duckduckgo/DE5833" width="22" height="22" alt="DuckDuckGo" /><br />[**Samsung Internet**](https://www.samsung.com/global/galaxy/apps/samsung-internet/) / [**DuckDuckGo**](https://duckduckgo.com/) | Unavailable | DuckDuckGo limits extension installation to [selected password managers](https://duckduckgo.com/duckduckgo-help-pages/passwords-autofill/adding-third-party-extensions). |

</details>

<details>
<summary>Desktop operating system verification</summary>

| Operating System | Browser targets | Verification |
| :---: | :--- | :--- |
| <img src="https://cdn.jsdelivr.net/gh/devicons/devicon@v2.17.0/icons/windows11/windows11-original.svg" width="22" height="22" alt="Windows" /><br />**Windows** (10 / 11) | Chrome 120+, Edge, Brave, Opera, Vivaldi, Firefox | Live sync was exercised in a Chromium-based browser. The remaining browser entries are build targets. |
| <img src="https://cdn.simpleicons.org/apple/808080" width="22" height="22" alt="macOS" /><br />**macOS** (Intel & Apple Silicon) | Chrome 120+, Edge, Brave, Opera, Vivaldi, Arc, Firefox, Safari | Browser build targets. Safari provides source packaging for Xcode. Live macOS verification is pending. |
| <img src="https://cdn.simpleicons.org/linux/FCC624" width="22" height="22" alt="Linux" /><br />**Linux** (Ubuntu, Fedora, Arch, etc.) | Chrome 120+, Chromium, Brave, Vivaldi, Firefox | Browser build targets. Live X11 and Wayland verification is pending. |
| <img src="https://cdn.simpleicons.org/googlechrome/4285F4" width="22" height="22" alt="ChromeOS" /><br />**ChromeOS** | Chrome 120+ | Chrome build target. Live Chromebook and Chromebox verification is pending. |

> **Note:** Aqua is designed for desktop browsers (`120+` on Chromium). Mobile browsers without desktop extension support are not supported.

</details>

For browser-specific steps:

[![Installation Guide](https://img.shields.io/badge/Installation_Guide-334155?style=for-the-badge&logo=googlechrome&logoColor=white)](docs/installation.md)

---

## Documentation & Support

<p>
  <a href="https://techboy.bbroot.com/"><img src="https://img.shields.io/badge/TechBoy_Website-0F172A?style=for-the-badge&logo=googlechrome&logoColor=white" alt="TechBoy website" /></a>
  <a href="https://techboy.bbroot.com/aqua/"><img src="https://img.shields.io/badge/Aqua_Product_Page-0EA5E9?style=for-the-badge&logo=rocket&logoColor=white" alt="Aqua product page" /></a>
  <a href="https://techboy.bbroot.com/aqua/docs"><img src="https://img.shields.io/badge/Online_Docs-2563EB?style=for-the-badge&logo=readthedocs&logoColor=white" alt="Online documentation" /></a>
  <a href="https://techboy.bbroot.com/aqua/privacy"><img src="https://img.shields.io/badge/Privacy_Overview-16A34A?style=for-the-badge&logo=shield&logoColor=white" alt="Website privacy overview" /></a>
  <a href="https://techboy.bbroot.com/aqua/support"><img src="https://img.shields.io/badge/Online_Support-7C3AED?style=for-the-badge&logo=helpdesk&logoColor=white" alt="Online support" /></a>
</p>

Product email: [techboy02a@gmail.com](mailto:techboy02a@gmail.com). Keep credentials, verification codes and private code out of public reports.

- **Install and connect:** [Installation](docs/installation.md), [Getting started](docs/getting-started.md), [GitHub setup](docs/github-setup.md).
- **Understand integration:** [Supported platforms](docs/supported-platforms.md), [Permissions](docs/permissions-reference.md), [Privacy & data](docs/privacy-and-data.md).
- **Find answers:** [FAQ](docs/faq.md), [Troubleshooting](docs/troubleshooting.md), [Support guide](docs/support.md).
- **Report issues:** [GitHub Issues](https://github.com/chimataraghuram/Aqua/issues); report vulnerabilities privately through [SECURITY.md](SECURITY.md).
- **Follow changes:** [Changelog](CHANGELOG.md), [Releases](https://github.com/chimataraghuram/Aqua/releases), [Chrome review guide](docs/chrome-store-review.md).

The website privacy page is an overview; [PRIVACY.md](PRIVACY.md) contains detailed scope, retention and deletion disclosures.

---

## Architecture & Development

Aqua ships its extension logic locally and sends sign-in and sync data to GitHub, without a developer-operated data backend.

```mermaid
flowchart TD
    A["Supported coding page"] --> B["Content scripts: capture code on Submit"]
    B --> C{"Fresh accepted verdict?"}
    C -->|No| D["No GitHub upload"]
    C -->|Yes| E["Background worker: validate and sync"]
    E --> F["GitHub REST API: selected repo and branch"]
    F --> G["Solution files, README and progress"]
    E -->|Write failure| H["Local retry queue"]
    H --> E
```

| Area | Technology |
| --- | --- |
| Language | TypeScript 5.9 |
| Interface | React 19 |
| Build | Vite 7 |
| Browser extension | Manifest V3, browser-specific builds |
| Authentication | GitHub OAuth Device Flow |
| Integration | GitHub REST API |
| Quality | ESLint, Vitest, GitHub Actions |

### Local development

Prerequisites: Git and Node.js 22.12+ (PowerShell 7 for Chrome and Firefox packaging).

```bash
git clone https://github.com/chimataraghuram/Aqua.git
cd Aqua
npm ci
npm run typecheck
npm run lint
npm test
npm run build:chrome
```

Load `dist/chrome/` using **Load unpacked** at `chrome://extensions` with Developer mode enabled. To create the Chrome release ZIP and checksum, run `npm run package:chrome`. See [installation](docs/installation.md) and [release notes for reviewers](docs/chrome-store-review.md) for full instructions.

---

## Reliability & Testing

<details>
<summary>Reliability and edge-case handling</summary>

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

</details>

The v1.5.0 release-preparation suite passed **183 tests across 18 files**, including upgrade preservation, authentication refresh, pending retries and portfolio data integrity. TypeScript, lint and all 11 browser builds passed. These checks are separate from live compatibility certification; this release pass did not use the maintainer’s browser or run new production submissions. See the [release report and publication checklist](docs/v1.5.0-release.md) for the acceptance matrix and remaining live checks.

Legacy credentials remain supported and optional expiring tokens have serialized refresh handling. GitHub revocation, expired refresh credentials, account restrictions or lost repository access can still require manual reconnection. Aqua cannot guarantee permanent credential validity or recovery from every write failure.

---

## Future Roadmap

Future work will be prioritised from verified issues and user feedback. Directions under consideration include broader browser distribution, additional coding platforms, accessibility, large-repository catalogues, sync conflict handling and clearer repository management. These are evaluation areas, not dated release commitments.

Accepted-only syncing, recorded topic browsing, seasonal experiences and generated portfolios are documented above as source features rather than future launches.

> **Our commitment:** Aqua remains free, ad-free and tracker-free.

---

## Contributing

Great ideas grow through collaboration.  
Aqua welcomes students, beginners, and experienced developers to contribute, share ideas, and help improve the experience for everyone.

If Aqua makes your coding journey easier, consider giving this repository a **⭐ Star** to support its growth.

- **Share your ideas:** Found a bug, have a suggestion, or want a new feature? [Open a GitHub Issue](https://github.com/chimataraghuram/Aqua/issues).
- **Build with us:** Improve the code, documentation, or platform integrations by submitting a [Pull Request](https://github.com/chimataraghuram/Aqua/pulls). Read our [Contribution Guidelines](CONTRIBUTING.md) and [Code of Conduct](CODE_OF_CONDUCT.md) to get started.

<h3 align="center">Thanks to all contributors ❤️</h3>

<!-- AQUA-CONTRIBUTORS:START -->
<p align="center">
  <a href="https://github.com/chimataraghuram">
    <img src="https://github.com/chimataraghuram.png?size=160" width="80" height="80" alt="chimataraghuram" />
  </a>
  &nbsp;&nbsp;&nbsp;&nbsp;
  <a href="https://github.com/techboy02a">
    <img src="https://github.com/techboy02a.png?size=160" width="80" height="80" alt="techboy02a" />
  </a>
</p>
<p align="center">
  <a href="https://github.com/chimataraghuram"><sub><strong>@chimataraghuram</strong></sub></a>
  &nbsp;&nbsp;&nbsp;&nbsp;
  <a href="https://github.com/techboy02a"><sub><strong>@techboy02a (TechBoy)</strong></sub></a>
</p>
<p align="center">
  <sub><code>Owner / Developer</code></sub>
  &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;
  <sub><code>Contributor</code></sub>
</p>
<!-- AQUA-CONTRIBUTORS:END -->

<p align="center"><strong>Learn. Build. Contribute. Grow.</strong></p>

Read the source-available license before redistributing builds or modified editions. Contributions to the official project are welcome within its terms.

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
Aqua is an independently developed browser extension and is not officially affiliated with, endorsed by, or sponsored by GitHub, LeetCode, GeeksforGeeks, CodeChef, HackerRank, Codeforces, NeetCode, TakeUForward, Code360, or their respective organizations.

[Versions previously distributed under MIT](https://github.com/chimataraghuram/Aqua/blob/b1286cd7d49e80254007eedffb2bcf31f651129f/LICENSE) retain their original permissions. Third-party components retain their own licenses.

See [Disclaimer](docs/disclaimer.md) and [Third-Party Notices](docs/third-party-notices.md) for platform disclaimers and open-source notices.

---

## Meet the Developer

<div align="center">

<img src="public/images/brand/developer.jpg" alt="CHIMATA RAGHURAM (TechBoy)" width="120" height="120" />

### CHIMATA RAGHURAM (TechBoy)

*✦ 👨‍💻 Built by an <img src="https://flagcdn.com/w20/in.png" width="16" alt="India" /> Indian student developer — A student never wants your data. 🔒&#xFE0E;*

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
      <a href="mailto:techboy02a@gmail.com">
        <img src="https://img.shields.io/badge/EMAIL-EA4335?style=for-the-badge&logo=gmail&logoColor=white" alt="Email" />
      </a>
      <br /><br />
      <strong>📧 Direct Inquiries</strong><br />
      <sub>Contact TechBoy about Aqua and collaborations</sub>
    </td>
    <td align="center" width="50%">
      <a href="https://techboy.bbroot.com/">
        <img src="https://img.shields.io/badge/TECHBOY-0284c7?style=for-the-badge" alt="Official TechBoy website" />
      </a>
      <br /><br />
      <strong>TechBoy</strong><br />
      <sub>Software, documentation and product support</sub>
    </td>
  </tr>
</table>

*💡 For Aqua support, please use the GitHub issue tracker. For collaborations, reach out using the links above.*

**Let's build something amazing together! 🚀**

</div>

---


<div align="center">

<img src="https://readme-typing-svg.demolab.com?font=Fira+Code&weight=700&size=14&pause=10000&color=EF4444&center=true&vCenter=true&width=240&height=28&lines=COOKED+BY+RAGHU+%E2%9D%A4%EF%B8%8F" alt="COOKED BY RAGHU ❤️" />

</div>
