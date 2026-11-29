# Privacy & Data Handling

This guide summarizes how **Aqua** handles your data in plain language. For the full legal/policy text, see [PRIVACY.md](../PRIVACY.md).

---

## Where Your Data Lives

| Data Type | Where It Is Stored | Who Can See It |
| :--- | :--- | :--- |
| GitHub Token & Username | `chrome.storage.local` (your browser only) | Only Aqua on your device |
| Settings & Platform Toggles | `chrome.storage.local` | Only Aqua on your device |
| Sync History (last 50) & Pending Queue | `chrome.storage.local` | Only Aqua on your device |
| Synced Solutions & `README.md`s | Your chosen GitHub repository | You (Private repo) or Public (Public repo) |

---

## What Happens on Non-Coding Websites?

Nothing. Aqua's content scripts are scoped strictly to the 4 supported coding platforms. When you open the Aqua popup on any other tab (such as Gmail, YouTube, or your bank), Aqua enters **Privacy Zone** and stays completely inactive.

---

## How to Delete All Local Data

1. Open **Aqua Settings** and click **Logout** to remove your GitHub token.
2. To remove all local history and settings, uninstall the extension from `chrome://extensions`.
3. To revoke token access on GitHub's side, delete the PAT or revoke the OAuth app in **GitHub Settings → Developer settings**.
