# Installation Guide

Follow these steps to build and load **Aqua by TechBoy** in your browser while Chrome Web Store publishing is in progress.

---

## 1. Prerequisites

- **Node.js** `20+` ([nodejs.org](https://nodejs.org/))
- **Git**

---

## 2. Clone & Build

```bash
git clone https://github.com/chimataraghuram/Aqua.git
cd Aqua
npm install
npm run build:chrome
```

This generates the ready-to-load extension inside `dist/chrome/`.

> **Other Browsers:** Replace `build:chrome` with `build:edge`, `build:brave`, `build:opera`, `build:vivaldi`, `build:firefox`, or `build:safari-source` (note: non-Chrome manifests currently target LeetCode until aligned with `manifest.chrome.json`).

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
