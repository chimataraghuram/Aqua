# Changelog

All notable changes to **Aqua by TechBoy** are documented in this file.

## [1.0.0] — Initial Public Release Preparation

### Added
- **Multi-Platform Support**: Content script adapters for **LeetCode**, **GeeksforGeeks**, **CodeChef**, and **HackerRank**.
- **GitHub Authentication**: Support for GitHub Personal Access Token (PAT) and GitHub OAuth Device Flow (`repo` scope).
- **Repository Management**: Create new Public/Private repositories or select existing repositories and branches from Settings.
- **Automatic File Organization**: Saves solutions under `<Platform>/<id>-<slug>/<id>-<slug>.<ext>` with optional problem `README.md`, language folders, and difficulty folders.
- **Root Progress `README.md`**: Auto-generates and updates a live progress table, stats, and problem catalog in your GitHub repo.
- **GitHub API Enhancements**:
  - Protected-branch **Auto-PR fallback** (`aqua/<slug>-<id>` branch + Pull Request).
  - **Versioned / Optimal Solutions** (`-v2`, `-v3`) option alongside default overwrite and skip modes.
  - **Sync from GitHub** cross-device history recovery in the Popup.
  - **Recent Syncs** feed with clickable GitHub links and one-click **GitHub Gist** export.
  - Auto-populated repository **About** description and **Topics** (`leetcode`, `geeksforgeeks`, `codechef`, `hackerrank`, `dsa`, `competitive-programming`).
- **Floating Push Pill**: On-page status pill (`Push` → `Syncing…` → `✓ Synced`) with clickable GitHub link after sync.
- **Popup & Options UI**: Glassmorphic UI with Dark Mode toggle, Daily Streak counter, difficulty/platform breakdowns, Privacy Zone protection, and responsive Mobile/Tablet/Desktop layouts.
- **Cross-Browser Manifests**: Build targets for Chrome, Edge, Brave, Opera, Vivaldi, Firefox, and Safari source packaging.
