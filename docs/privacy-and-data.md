# Privacy & Data Handling

This guide summarizes how **Aqua** handles your data in plain language. For the full legal/policy text, see [PRIVACY.md](../PRIVACY.md).

---

## Where Your Data Lives

| Data Type | Where It Is Stored | Who Can See It |
| :--- | :--- | :--- |
| GitHub Token & Username | `chrome.storage.local` (your browser only) | Only Aqua on your device |
| Settings and selected repository | `chrome.storage.local` | Only Aqua on your device |
| Sync History (last 50) & Pending Queue | `chrome.storage.local` | Only Aqua on your device |
| Synced solutions, READMEs, and shared progress | Your chosen GitHub repository | Anyone with access to the repository |
| Most recent shared progress snapshot | `chrome.storage.local` | Only Aqua on your device |

---

## What Happens on Non-Coding Websites?

Aqua's content scripts are scoped to the four supported coding platforms. The regular popup can also open on GitHub, LinkedIn, selected learning sites, browser pages, and Aqua pages. Other websites show **Privacy Zone**. The popup uses the committed tab address and skips refresh if the address is unavailable or the tab is in Privacy Zone. The periodic background refresh reads your selected GitHub repository independently of your browsing.

---

## How to Delete All Local Data

1. Open the **Aqua** page and click **Logout** to clear the GitHub connection, linked destination, sync history, pending solutions, and cached progress from this browser.
2. Uninstall Aqua from `chrome://extensions` to clear all local extension data automatically, including preferences.
3. To revoke token access on GitHub’s side, open **GitHub Settings → Applications → Authorized OAuth Apps** and revoke Aqua.
4. Files and progress already synced to GitHub stay there. Manage those files in your repository.
