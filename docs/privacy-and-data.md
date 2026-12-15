# Privacy & Data Handling

This guide summarizes how **Aqua** handles your data in plain language. For the full legal/policy text, see [PRIVACY.md](../PRIVACY.md).

---

## Where Your Data Lives

| Data Type | Where It Is Stored | Who Can See It |
| :--- | :--- | :--- |
| GitHub Token & Username | `chrome.storage.local` (your browser only) | Only Aqua on your device |
| Settings & Platform Toggles | `chrome.storage.local` | Only Aqua on your device |
| Sync History (last 50) & Pending Queue | `chrome.storage.local` | Only Aqua on your device |
| Synced solutions, READMEs, and shared progress | Your chosen GitHub repository | Anyone with access to the repository |
| Most recent shared progress snapshot | `chrome.storage.local` | Only Aqua on your device |

---

## What Happens on Non-Coding Websites?

Aqua's content scripts are scoped to the four supported coding platforms. On other tabs, the popup enters **Privacy Zone**. If you are connected to a repository, opening the popup refreshes your progress from GitHub without reading page content from that tab.

---

## How to Delete All Local Data

1. Open **Aqua Settings** and click **Logout** to remove your GitHub token.
2. To remove all local history and settings, uninstall the extension from `chrome://extensions`.
3. To revoke token access on GitHub's side, delete the PAT or revoke the OAuth app in **GitHub Settings → Developer settings**.
