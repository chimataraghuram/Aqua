<div align="center">

<img src="public/images/brand/logo.jpg" alt="Aqua by TechBoy Logo" width="220" />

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
  <a href="LICENSE"><img src="https://img.shields.io/badge/License-Source_Available-7c3aed?style=for-the-badge&logo=opensourceinitiative&logoColor=white" alt="Aqua source-available license" /></a>
  <a href="PRIVACY.md"><img src="https://img.shields.io/badge/Privacy-Policy-059669?style=for-the-badge&logo=letsencrypt&logoColor=white" alt="Privacy Policy" /></a>
</p>

</div>

---

## Why Aqua?

As an Indian student, I know how challenging it is to balance college life and daily responsibilities. Solving problems on coding platforms takes time and focus — understanding the problem, exploring approaches, choosing the right algorithm, writing the code, and submitting it. On busy days, I would sometimes find myself rushing to solve a problem late at night just to keep my coding streak alive. Even after solving it, I still had to manually copy the code, organize files, add problem details, and push everything to GitHub to keep my contribution graph active and growing.

Having personally used similar extensions, I appreciated their convenience but wanted an alternative without advertisements, paid features, or usage tracking. My intention was never to compete with other extensions, but to solve a problem I personally faced and help students facing similar challenges. That&apos;s what inspired me to build Aqua — **completely free, ad-free, tracker-free, privacy-focused, and simple enough for beginners.**

I named this extension **Aqua**, derived from the Latin word for water. Just as water effortlessly adapts to rectangular, circular, or triangular containers, Aqua adapts across supported coding platforms, allowing verified, accepted solutions to flow directly into GitHub. This philosophy extends to its intuitive interface, effortless one-time setup, and dedicated **Privacy Zone**. Simply install Aqua, connect GitHub, and select your repository. Aqua takes care of the rest, allowing you to focus on learning, coding, and solving problems without compromising your privacy.

**Aqua — Solve more. Code more. Manage less.**

I named this extension **Aqua**, derived from the Latin word for water, because of its natural ability to flow and adapt. Water is not restricted to a particular shape. Whether poured into a rectangular, circular, or triangular container, it effortlessly adapts to its shape and flows naturally. Aqua follows the same philosophy. Rather than being restricted to a single coding platform, it seamlessly adapts across different supported platforms — LeetCode, GeeksforGeeks, CodeChef, and HackerRank — allowing verified, accepted solutions to flow directly into GitHub.

This philosophy extends beyond synchronization to the entire user experience. I designed Aqua with a clean, intuitive interface and a simple one-time setup, especially for students and beginners. Just install the extension, connect your GitHub account, and select your preferred repository. Aqua takes care of the rest. With its dedicated **Privacy Zone**, Aqua remains inactive on unrelated websites, respecting your browsing privacy. Your personal data is neither collected by the developer nor sold.

No complicated configurations. No unnecessary steps. No manual management. Everything is designed to flow naturally, allowing students to focus on what truly matters — learning, coding, and solving problems.

**Aqua — Solve more. Code more. Manage less.**

---

## Extension Screenshots

> *Screenshots coming soon — Chrome Web Store & live extension previews will be added here.*

---

## Features

- **All-in-One Multi-Platform Sync**: Automatically detects accepted submissions on **LeetCode**, **GeeksforGeeks**, **CodeChef**, and **HackerRank**. All four are on when you connect GitHub and link a repository and branch.
- **GitHub sign-in**. Open GitHub directly from the popup. Aqua shows the verification code in a system notification and tries to copy it before GitHub opens. After GitHub confirms authorization, Aqua opens Aqua Hub automatically.
- **Create or Select Repository**: Create a repository or pick an existing repository and branch. New repositories default to Public so your practice is visible on GitHub as well as on the coding platforms. People can browse your solutions and commit history. Eligible commits can appear on your contribution graph. [GitHub contribution rules](https://docs.github.com/en/account-and-profile/how-tos/contribution-settings/troubleshooting-missing-contributions)
- **Fully Managed Root `README.md` (Default)**. After you link the repository and branch, Aqua generates and maintains the entire root README on the GitHub branch you linked. It replaces the existing root README with your coding statistics and problem catalog. The original README stays in Git history. Aqua organizes each collapsible catalog section into horizontally scrollable columns. It also sets the repository About description and a Chrome Web Store link when GitHub allows those changes.
- **Automatic File Organization**: Saves the accepted answer code under `<Platform>/<id>-<slug>/<id>-<slug>.<ext>` by default. The optional problem README links to the original question and source file and records the platform, difficulty, language, and problem ID when available. Aqua keeps all supported platform folders available, and the horizontal README catalog shows only platforms with verified solutions, ordered by latest practice activity.
- **Protected-branch support.** If GitHub requires a pull request, Aqua can put the solution on a separate branch and open a PR.
- **Progress Across Browsers**. Connect the same GitHub account, repository, and branch on each installation. Aqua checks GitHub at browser startup, about every five minutes while the browser is running, and when you open the regular popup. It displays saved progress while refreshing and catches up after reconnecting.
- **Already Solved Detection**. Aqua checks the linked branch for an existing solution, including recognized platform folders and README links that point to an existing source file. Imported solutions keep their original paths. Files Aqua cannot identify stay untouched. It shows **Already solved** and links to GitHub when it finds a match. Re-solving that problem leaves the existing file and streak alone, even if you use a different language.
- **Automatic Accepted-Only Sync**: Aqua detects when a submission is **Accepted** (never syncing merely on clicking Submit) and pushes it to GitHub automatically—no manual push button needed.
- **Floating Aqua Status Pill**: A live synchronization and progress indicator (`Waiting` → `Syncing` → `Synced`, plus `Failed` / `Retry` states) that expands with a smooth jelly animation during an accepted submission and opens your pushed file on GitHub when clicked.
- **Automatic Store Updates**. Chrome downloads published updates automatically. Aqua waits for a quiet moment before requesting an early reload, avoiding open coding tabs, active Aqua pages, and in-flight work. Chrome may prompt if an update adds a permission that requires approval.
- **Cross-Browser MV3**: Native builds for Chrome, Edge, Brave, Opera, Vivaldi, Firefox, and Safari source packaging.

---

## How It Works

1. **Connect GitHub.** Pin Aqua and click **Connect with GitHub** in the popup. GitHub opens directly. If it asks for the one-time code, press **Ctrl+V** if Aqua copied it or use the code from the system notification. Aqua opens **Aqua Hub** when GitHub confirms authorization.
2. **Choose where solutions go.** Select an existing repository and branch, or create one from Aqua Hub. Aqua automatically selects the new repo and switches to **Use existing**. New repositories default to **Public** so people can see the work you choose to share.
3. **Start solving.** All four supported platforms sync automatically after you link a repository and branch. Aqua saves the answer code after an accepted result, organizes the files, and maintains the linked branch’s root README. Click the status pill to open the saved file on GitHub.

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

## Privacy & Security

> ⭐ **Your GitHub credentials stay in your browser and are sent only to GitHub.** <br />
> ⭐ **👨‍💻 Built by an <img src="https://flagcdn.com/w20/in.png" width="16" alt="India" /> Indian student developer — A student never wants your data**

- **Privacy Zone Protection**. Aqua uses the active tab's committed address. Browser settings, new tabs, bookmarks, extension pages, Aqua pages, GitHub, LinkedIn, selected learning sites, and supported coding platforms show the regular popup. Other web pages, including search results, show Privacy Zone. When an address is unavailable, Aqua displays saved data without a popup-triggered refresh. Submission detection runs only on supported coding pages.
- **Minimal Permissions**: Aqua only requests `storage`, `notifications`, `activeTab`, `alarms`, `clipboardWrite`, `offscreen`, and host access strictly limited to the 4 supported coding platforms and GitHub—never `<all_urls>`.
- **No Aqua backend or tracking.** Aqua has no developer-operated backend, analytics, advertising trackers, or telemetry. The developer does not receive, sell, or use your data for profiling.
- **Verification notifications and clipboard.** Chrome’s notification permission lets Aqua show GitHub’s one-time code while you’re on GitHub. Aqua tries to copy the code automatically. You can also press **Copy code** on the notification where supported or enter the displayed code yourself. Aqua writes this code to the clipboard and never reads the clipboard. The notification clears when verification ends.
- **Local Credentials**. Your GitHub token and settings stay in your browser's local storage. Aqua stores the progress used across browsers in your selected GitHub repository.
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
| :--- | :---: | :---: | :---: |
| **LeetCode** | ✅ | ✅ | ✅ |
| **GeeksforGeeks** | ✅ | ✅ | ✅ |
| **CodeChef** | ✅ | ✅ | ✅ |
| **HackerRank** | ✅ | ✅ | ✅ |

The Aqua sync pill keeps its usual position on each platform and scales down in narrow or short browser windows.

---

## Supported Browsers

| Browser | Status | Notes |
| :--- | :---: | :--- |
| **Google Chrome** | ✅ | Native MV3 build (`build:chrome`) |
| **Microsoft Edge** | ✅ | Native MV3 build (`build:edge`) |
| **Brave** | ✅ | Native MV3 build (`build:brave`) |
| **Opera** | ✅ | Native MV3 build (`build:opera`) |
| **Vivaldi** | ✅ | Native MV3 build (`build:vivaldi`) |
| **Perplexity Comet** | ✅ | Native MV3 build (`build:comet`) |
| **Arc** | ✅ | Native MV3 build (`build:arc`) |
| **UC Browser (Desktop)** | ✅ | Native MV3 build (`build:uc`) |
| **Chromium** | ✅ | Native MV3 build (`build:chromium`) |
| **Mozilla Firefox** | ✅ | Native MV3 build (`build:firefox`) |
| **Apple Safari** | ✅ | Safari WebExtension source (`build:safari-source` + Xcode) |
| **Samsung Internet / DuckDuckGo** | ❌ | Not supported — browsers do not allow general third-party WebExtensions |

---

## Supported Operating Systems

| Operating System | Supported Browsers | Notes |
| :--- | :--- | :--- |
| **Windows** (10 / 11) | Chrome 120+, Edge, Brave, Opera, Vivaldi, Firefox | Full MV3 support; install via Chrome Web Store (coming soon) or unpacked `dist/chrome` |
| **macOS** (Intel & Apple Silicon) | Chrome 120+, Edge, Brave, Opera, Vivaldi, Arc, Firefox, Safari | Full MV3 support; Safari uses Xcode Safari Web Extension packaging |
| **Linux** (Ubuntu, Fedora, Arch, etc.) | Chrome 120+, Chromium, Brave, Vivaldi, Firefox | Full MV3 support on X11 and Wayland |
| **ChromeOS** | Chrome 120+ | Full MV3 support on Chromebook / Chromebox |

> **Note:** Aqua is designed for desktop browsers (`120+` on Chromium). Mobile browsers without desktop extension support are not supported.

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

---

## Contributing

**Everyone is welcome to improve this project — let's grow together!**  
If **Aqua** saves you time, please consider giving this repository a **⭐ Star** on GitHub!

- Found a bug or have a feature request? [Open an Issue](https://github.com/chimataraghuram/Aqua/issues)
- Want to contribute (fixing a selector, adding a new platform adapter, or improving the UI)? Fork the repo and submit a [Pull Request](https://github.com/chimataraghuram/Aqua/pulls) — see [CONTRIBUTING.md](CONTRIBUTING.md) and our [Code of Conduct](CODE_OF_CONDUCT.md) to get started.

### Contributors

<a href="https://github.com/chimataraghuram/Aqua/graphs/contributors">
  <img src="https://contrib.rocks/image?repo=chimataraghuram/Aqua" alt="Contributors" />
</a>

<sub>`Owner / Developer`</sub><br />
<sub>**[@chimataraghuram](https://github.com/chimataraghuram)**</sub>

<p align="center"><strong>Happy Contributing!</strong></p>

---

## License & Legal

The official Aqua extension is **free to use**. The [Aqua Source-Available License](LICENSE) allows source inspection, local builds, and GitHub contributions. The license prohibits republishing Aqua, redistributing substantial parts of it, and releasing modified or rebranded editions.

[Versions previously distributed under MIT](https://github.com/chimataraghuram/Aqua/blob/b1286cd7d49e80254007eedffb2bcf31f651129f/LICENSE) retain their original permissions. Third-party components retain their own licenses.

See [Disclaimer](docs/disclaimer.md) and [Third-Party Notices](docs/third-party-notices.md) for platform disclaimers and open-source notices.

---

## Future Roadmap

**1.0.0 is the first release.** I’ll keep improving Aqua based on what students and other developers find useful. Look for more supported platforms, clearer onboarding, and more thoughtful animations and interactions over time. Aqua will stay free and ad-free.

- Official **Chrome Web Store** launch with custom PNG branding
- Additional coding platforms (Codeforces, AtCoder, InterviewBit)
- Richer conflict-resolution UI for duplicate submissions
- Multi-repository routing per platform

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
      <strong>🐙 Open Source</strong><br />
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
