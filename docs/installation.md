# Installation Guide

[Download the published Chrome v1.0.0 ZIP](https://github.com/chimataraghuram/Aqua/releases/download/v1.0.0/Aqua-Chrome-1.0.0.zip), extract it, and load the extracted folder. To test the latest source, follow the build steps below.

---

## 1. Prerequisites

- **Node.js** `22.12+` ([nodejs.org](https://nodejs.org/))
- **Git**

---

## 2. Clone & Build

```bash
git clone https://github.com/chimataraghuram/Aqua.git
cd Aqua
npm ci
npm run build:chrome
```

This generates the ready-to-load extension inside `dist/chrome/`.

> **Other Browsers:** Replace `build:chrome` with `build:edge`, `build:brave`, `build:opera`, `build:vivaldi`, `build:comet`, `build:arc`, `build:uc`, `build:chromium`, `build:firefox`, or `build:safari-source` (run `npm run build` to build all 11 targets at once). The Chrome package requires Chrome 120 or later. Other browsers have their own compatibility requirements. Note: **Samsung Internet** and **DuckDuckGo Browser** do not support general third-party WebExtensions.

---

## 3. Load in Chrome / Edge / Brave (Developer Mode)

1. Open `chrome://extensions` (or `edge://extensions` / `brave://extensions`).
2. Turn **ON** the **Developer mode** toggle in the top-right corner.
3. Click **Load unpacked**.
4. Select the `dist/chrome` folder inside your cloned `Aqua` directory.
5. Pin **Aqua by TechBoy** to your browser toolbar for quick access.

---

## 4. Next Step

Continue to [Getting Started](getting-started.md) to connect your GitHub account and sync your first solution!

## Publish Aqua’s goodbye page

`npm run build:pages` builds the **See You Around** page into `dist/pages`. It uses relative asset paths so it works under the `/Aqua/` GitHub Pages address.

In the GitHub repository, open **Settings → Pages** and choose **GitHub Actions** as the publishing source. The goodbye-page workflow publishes when the change reaches the default branch. Verify that `https://chimataraghuram.github.io/Aqua/uninstall.html` loads with its images before distributing the extension.
