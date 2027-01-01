# Changelog

All notable changes to **Aqua by TechBoy** are documented in this file.

## [1.8.0] — Theme Stability and Performance

- Simplified festive rendering to reduce unnecessary animation and background work.
- Improved theme rendering stability across repeated interactions, refreshes, and light/dark mode changes.
- Refined animation performance and responsiveness while retaining the lightweight seasonal presentation.

## [1.5.0] — Release candidate (not yet published)

Compared with the published v1.4.4 release:

- Improved GitHub authentication recovery: retain legacy credentials, serialize eligible expiring-token refreshes, retry an authenticated request once, and distinguish temporary recovery failures from a rejected sign-in. Genuine revocation still requires user reconnection.
- Preserve pending accepted solutions and their original account, repository and branch during recovery. Keep same-account reconnection and upgrades compatible with existing configuration.
- Refined compact coding pills, popup startup/progress presentation, recovery states and seasonal initialization. Retained Privacy Zone exclusions and reduced-motion support.
- Aligned **Aqua by TechBoy** identity, official website/product links and More from TechBoy navigation. What’s New uses one v1.5.0 announcement with four concise highlights.
- Retained the existing managed portfolio generator and added data-integrity regressions for duplicate accounting, undated imports, large repositories and deterministic assets. Fixed unknown-language object-key collisions that could corrupt counts or interrupt generation. The complete user-repository README redesign is deferred to v2.0.
- Added fresh-install, v1.4.4 upgrade and real-storage persistence regressions; strengthened production package checks and permission comparison against v1.4.4. No API or host permissions were added.

Unpublished v1.4.5 authentication work is included in v1.5.0; it is not a separate public release.

## [1.4.4] — Seasonal UI and Release Notes Reliability

- Added interactive top-edge festival garlands with reduced-motion support, hover movement, and click particle effects.
- Added expressive seasonal greetings while keeping seasonal themes enabled automatically.
- Fixed What’s New announcements so the popup and Aqua dashboard track their own once-per-version display state.
- Removed the obsolete Seasonal Themes toggle from settings.

## [1.4.3] — Verification and Seasonal Reliability

- Added a dedicated full-page GitHub device-verification experience with a clear code card, countdown, and explicit copy/continue actions.
- Removed offscreen and `clipboardWrite` permissions; copying a verification code now happens only after the user clicks the copy control.
- Improved verification notifications and expanded the local festival calendar through 2031.

## [1.4.1] — Onboarding and Recovery Refinements

- Repository recovery keeps the existing Aqua-blue focus, uses a red reconnect action, and leaves the replacement repository and branch controls interactive until confirmation.
- First-time installs open the welcome page and attempt to open the existing welcome popup after a short delay, with a manual fallback when the browser blocks popup opening.
- The welcome Connect with GitHub action has a lightweight aurora animation with reduced-motion support.
- Welcome and uninstall pages use compact notification help, clearer developer messaging, and the updated Gmail contact link.
- Completed setup shows a one-time collapsible success guide after account, repository, and branch validation succeed.

## [1.4.0] — Unreleased

- Extension upgrades leave saved GitHub credentials, repository settings, history, and pending solutions in place. Normal scheduled maintenance resumes separately.
- Repository recovery uses the existing picker and validates the repository and branch before switching. Pending solutions stay with their original destination.
- Repository creation previews the GitHub name, formats spaces as hyphens and surfaces validation and permission errors. A single switch dialog shows both destinations and the effect on existing files.
- A compact Action Required alert opens the Repository section for confirmed access or branch problems.
- What’s New remains available from the regular popup and Aqua page. The popup announcement appears once per update. Privacy Zone excludes release notes.
- Extension-page content security policy limits scripts to bundled code and network requests to GitHub.

## [1.0.0] — Initial Public Release Preparation

### Added
- **Multi-Platform Support**: Content script adapters for **LeetCode**, **GeeksforGeeks**, **CodeChef**, and **HackerRank**.
- **GitHub Authentication**: GitHub OAuth Device Flow with a verification notification and optional clipboard copy. [GitHub access details](docs/github-setup.md)
- **Repository Management**: Create new Public/Private repositories or select existing repositories and branches from Settings.
- **Automatic File Organization**: Saves solutions under `<Platform>/<id>-<slug>/<id>-<slug>.<ext>` with optional problem `README.md`, language folders, and difficulty folders.
- **Root Progress `README.md`**: Auto-generates and updates a live progress table, stats, and problem catalog in your GitHub repo.
- **GitHub API Enhancements**:
  - Protected-branch **Auto-PR fallback** (`aqua/<slug>-<id>` branch + Pull Request).
  - Repository checks skip problems that already have a confirmed solution.
  - Progress follows the linked GitHub repository and branch across browsers.
  - **Recent Syncs** feed with clickable GitHub links.
  - Auto-populated repository **About** description and **Topics** (`leetcode`, `geeksforgeeks`, `codechef`, `hackerrank`, `dsa`, `competitive-programming`).
- **On-page sync pill**: Shows sync progress, errors, and existing solutions, with a link to GitHub when available.
- **Popup & Options UI**: Glassmorphic UI with Dark Mode toggle, Daily Streak counter, difficulty/platform breakdowns, Privacy Zone protection, and responsive Mobile/Tablet/Desktop layouts.
- **Cross-Browser Manifests**: Build targets for Chrome, Edge, Brave, Opera, Vivaldi, Firefox, and Safari source packaging.
## [1.4.2] — Onboarding and Seasonal Stability

- Wait for the fresh-install Welcome page before attempting the existing welcome popup, with a clean pinned-icon fallback when browser policy blocks it.
- Keep onboarding install-only so updates and normal visits do not replay it.
- Anchor the Merry Christmas pill to the Aqua logo on Welcome, Uninstall and Dashboard pages so it scrolls naturally without overlap.
- Restore the grey toolbar icon on unrelated and browser-internal pages while keeping supported coding and ordinary dashboard pages coloured.

