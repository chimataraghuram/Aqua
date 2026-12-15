# Contributing to Aqua by TechBoy

Thank you for your interest in contributing to **Aqua**! Community contributions—whether bug fixes, platform selector updates, documentation improvements, or new platform adapters—are warmly welcomed.

---

## Development Setup

### Prerequisites
- **Node.js** `22.12+` (CI uses Node `22`)
- **npm**
- A Chromium-based browser (Chrome, Edge, Brave, etc.) for testing unpacked builds

### Setup Steps
```bash
git clone https://github.com/chimataraghuram/Aqua.git
cd Aqua
npm ci
```

### Useful Commands
| Command | Purpose |
| :--- | :--- |
| `npm run dev` | Watch mode build for Chrome (`dist/chrome/`) |
| `npm run build:chrome` | Production build for Chrome |
| `npm run build` | Build all browser targets (Chrome, Edge, Firefox, Brave, Opera, Vivaldi, Safari source) |
| `npm run typecheck` | Run TypeScript compiler checks (`tsc --noEmit`) |
| `npm run lint` | Run ESLint across the repository |
| `npm test` | Run Vitest unit tests |

---

## Architecture Overview

- `src/content/` — Platform adapters (`leetcode/`, `geeksforgeeks/`, `codechef/`, `hackerrank/`) and floating Push pill (`index.ts`).
- `src/backend/` — MV3 service worker (`index.ts`), GitHub REST API client (`github/client.ts`), and `chrome.storage.local` wrapper (`storage/index.ts`).
- `src/frontend/` — React UI for the extension **Popup** (`popup/`) and **Options** (`options/`) pages.
- `src/shared/` — Shared TypeScript types (`types.ts`) and path/README formatting helpers (`utils.ts`).
- `manifest/` — Browser-specific Manifest V3 files.

---

## Coding Standards

- Keep platform-specific DOM extraction logic isolated inside `src/content/<platform>/adapter.ts` implementing `PlatformAdapter`.
- Never log, hardcode, or expose GitHub tokens, OAuth secrets, or user credentials.
- Avoid `innerHTML` with dynamic content; prefer `document.createElement` and `textContent`.
- Add or update unit tests in `tests/` when changing shared utilities or adapters.

---

## Pull Request Process

1. Fork the repository and create a new branch from `main` (e.g., `fix/leetcode-selector` or `feat/codeforces-adapter`).
2. Make your changes and verify all checks pass locally:
   ```bash
   npm run typecheck
   npm run lint
   npm test
   npm run build
   ```
3. Open a Pull Request describing **what** changed, **why**, and how you tested it.
4. Submit only material you wrote or have permission to contribute, and identify any third-party material and its license. By submitting original changes for inclusion, you give the Aqua maintainer permission to use, modify, and distribute them as part of Aqua under the project license. You retain your copyright.

The [Aqua Source-Available License](LICENSE) permits local development and GitHub forks for contributing. Publishing a separate or rebranded release is prohibited.
