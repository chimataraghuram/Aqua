<div align="center">

<img src="public/images/brand/logo.jpg" alt="Aqua by TechBoy Logo" width="220" />

# Aqua by TechBoy

### ⚡ Solve More. Code More. Manage Less ⚡

Aqua is a privacy-first, all-in-one browser extension that automatically syncs your accepted coding solutions from LeetCode, GeeksforGeeks, CodeChef, and HackerRank directly to GitHub. Your solutions deserve to be saved, not manually organized. Stay focused on solving problems while Aqua handles the busywork - keeping your solutions neatly organized, securely stored, and ready whenever you need them.

⚡ Less manual work & Time managing code. More time building, coding & solving ⚡

**Live Link:** *Coming soon (Chrome Web Store)*

<p>
  <img src="https://img.shields.io/badge/version-1.0.0-0284c7?style=flat-square" alt="Version 1.0.0" />
  <img src="https://img.shields.io/badge/browsers-Chrome%20%7C%20Edge%20%7C%20Brave%20%7C%20Firefox%20%7C%20Safari-2563eb?style=flat-square" alt="Supported Browsers" />
  <img src="https://img.shields.io/badge/platforms-LeetCode%20%7C%20GfG%20%7C%20CodeChef%20%7C%20HackerRank-16a34a?style=flat-square" alt="Supported Platforms" />
  <img src="https://img.shields.io/badge/license-MIT-64748b?style=flat-square" alt="MIT License" />
</p>

</div>

---

## Features

- **All-in-One Multi-Platform Sync**: Automatically detects accepted submissions on **LeetCode**, **GeeksforGeeks**, **CodeChef**, and **HackerRank**—toggle any or all platforms in Settings.
- **Instant GitHub Connection**: Connect in seconds with a **Personal Access Token** (`repo` scope) or **GitHub OAuth Device Flow** (no backend server, no embedded secret).
- **Create or Select Repository**: Create a new Private/Public repository (with an auto-generated root `README.md`, **About** description, and **GitHub Topics** tags) or pick an existing repository and branch.
- **Fully Managed Root `README.md` (Default)**. Aqua generates and maintains the entire root README on the GitHub branch you link. It replaces any existing README on that branch with your coding statistics, problem catalog, and activity so you can focus on solving problems instead of maintaining a progress page.
- **Automatic File Organization**: Saves solutions cleanly under `<Platform>/<id>-<slug>/<id>-<slug>.<ext>` with an auto-generated `README.md` per problem (including **Runtime** and **Memory** stats).
- **Versioned / Optimal Solutions & Auto-PR Mode**: Keep multiple approaches (`-v2`, `-v3`) without overwriting, and automatically push to a branch + open a **Pull Request** if your target branch is protected.
- **Progress Across Browsers**. Aqua refreshes your streak, solved count, difficulty counts, and platform breakdown when you open the popup in any supported browser. Connect the same GitHub account and select the same repository and branch to see your dated progress everywhere.
- **Already Solved Detection**. Aqua checks the linked branch for an existing solution, including older Aqua folders and verified README links. It shows **Already solved** and links to GitHub when it finds a match. Re-solving that problem leaves the existing file and streak alone, even if you use a different language.
- **Automatic Accepted-Only Sync**: Aqua detects when a submission is **Accepted** (never syncing merely on clicking Submit) and pushes it to GitHub automatically—no manual push button needed.
- **Floating Aqua Status Pill**: A live synchronization and progress indicator (`Waiting` → `Syncing` → `Synced`, plus `Failed` / `Retry` states) that expands with a smooth jelly animation during an accepted submission and opens your pushed file on GitHub when clicked.
- **Cross-Browser MV3**: Native builds for Chrome, Edge, Brave, Opera, Vivaldi, Firefox, and Safari source packaging.

---

## Extension Screenshots

> *Screenshots coming soon — Chrome Web Store & live extension previews will be added here.*

---

## Why Aqua?

Most extensions only support a single coding site or clutter your browser with unnecessary popups and tracking. **Aqua** brings **LeetCode, GeeksforGeeks, CodeChef, and HackerRank** into one lightweight, clean extension so you can focus on solving problems while your GitHub portfolio updates automatically.

---

## Privacy & Security

> ⭐ **Aqua is a 100% secure extension** <img src="https://api.iconify.design/lucide/shield-check.svg?color=%2316a34a" alt="Secure" width="15" height="15" align="absmiddle" />  
> ⭐ **👨‍💻 Built by an <img src="https://flagcdn.com/w20/in.png" width="16" alt="India" /> Indian student developer — A student never wants your data**

- **Privacy Zone Protection**: On all non-coding websites (banking, social media, email, etc.), Aqua automatically enters **Privacy Zone**, greys out its interface with a lock icon, and stays completely inactive—it only activates on **LeetCode, GeeksforGeeks, CodeChef, and HackerRank** (Settings remain accessible anytime).
- **Minimal Permissions**: Aqua only requests `storage`, `notifications`, `activeTab`, and host access strictly limited to the 4 supported coding platforms and GitHub—never `<all_urls>`.
- **Zero Backend / Zero Tracking**: Aqua has no servers, no analytics, and no third-party trackers.
- **Local Credentials**. Your GitHub token and settings stay in your browser's local storage. Aqua stores the progress used across browsers in your selected GitHub repository.
- **Direct to GitHub**: Your code goes directly from your browser to GitHub's official REST API—nowhere else.

See [PRIVACY.md](PRIVACY.md), [Permissions](docs/permissions-reference.md), [SECURITY.md](SECURITY.md), and [Privacy & Data Guide](docs/privacy-and-data.md) for full details.

---

## Supported Platforms

| Platform | Auto-Sync | Floating Push Pill | Problem `README.md` |
| :--- | :---: | :---: | :---: |
| **LeetCode** | ✅ | ✅ | ✅ |
| **GeeksforGeeks** | ✅ | ✅ | ✅ |
| **CodeChef** | ✅ | ✅ | ✅ |
| **HackerRank** | ✅ | ✅ | ✅ |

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

Aqua is a pure Manifest V3 WebExtension with zero native OS binaries, so it runs natively on every desktop OS that supports the browsers above:

- **Windows** (7 / 8 / 10 / 11 — via any supported MV3 browser)
- **macOS** (Intel & Apple Silicon, including Safari WebExtension packaging via Xcode)
- **Linux** (Ubuntu, Fedora, Arch, etc.)
- **ChromeOS / Googlebook OS** (Chromebook)

---

## How It Works

1. **Connect GitHub** — Click **Connect with GitHub** (1-click OAuth Device Flow) or sign in with a Personal Access Token (`repo` scope).
2. **Solve a Problem** — Code as usual on LeetCode, GeeksforGeeks, CodeChef, or HackerRank.
3. **Link your solution repository.** Aqua takes over its root `README.md` by default. Choose a repository and branch where you want Aqua to manage the whole progress page.
4. **Submit a solution.** After Aqua detects a fresh accepted result, it sends the code captured when you pressed Submit to GitHub. The floating pill shows the outcome and links to GitHub after a successful sync.

```text
your-repo/
├── README.md                  # Auto-updated live stats & problem catalog
├── LeetCode/
│   └── 0009-palindrome-number/
│       ├── 0009-palindrome-number.py
│       └── README.md          # Problem statement & metadata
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
| **Token Boundary & Storage** | GitHub tokens stay in `chrome.storage.local`, are accessed only by the background service worker for GitHub API calls, and are never logged or sent to external services. |
| **Automated Test Suite** | `npm test` checks supported problem URLs, path and README generation, and the retry queue's destination and failure handling. |
| **Auto-PR Fallback & Error Reporting** | Attempts a direct push first; on any error, automatically creates a new branch, pushes the solution, and opens a PR targeting the selected branch—reporting the actual fallback error if the fallback itself fails. |

## Documentation & Support

- [Installation Guide](docs/installation.md) — Build from source and load in Chrome/Edge/Brave
- [Getting Started](docs/getting-started.md) — Connect GitHub and sync your first solution
- [GitHub Setup](docs/github-setup.md) — Personal Access Token, OAuth Device Flow, and Auto-PR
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

Licensed under the [MIT License](LICENSE). Contributions to this repository are warmly welcomed. However, **copying, rebranding, or redistributing this extension as your own project is strictly not allowed.**

See [Disclaimer](docs/disclaimer.md) and [Third-Party Notices](docs/third-party-notices.md) for platform disclaimers and open-source notices.

---

## Future Roadmap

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
