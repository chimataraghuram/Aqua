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

## Repository management and visibility

Aqua intentionally maintains a structured root README so students can turn accepted solutions into a recruiter-readable coding portfolio. Platform and problem organization, solve totals, difficulty and progress help visitors understand coding practice without visiting each coding platform. Linking replaces the existing root README on the selected branch; earlier committed versions remain in Git history. Use a dedicated practice repository if you want to preserve an existing README.

New repositories default to Public to make a portfolio shareable with recruiters and peers. Anyone can view public solutions and progress; choose Private before creation if you prefer restricted access. Existing repository visibility is unchanged. Automatic commits can contribute to the GitHub contribution graph when they meet GitHub's eligibility rules; public visibility is not required and contributions are not guaranteed. Private contribution counts can also be displayed through GitHub profile settings.

## What Happens on Non-Coding Websites?


Aqua's content scripts are scoped to the four supported coding platforms. The regular popup can also open on GitHub, LinkedIn, selected learning sites, browser pages, and Aqua pages. Other websites show **Privacy Zone**. The popup uses the committed tab address and skips refresh if the address is unavailable or the tab is in Privacy Zone. The periodic background refresh reads your selected GitHub repository independently of your browsing.

---

## How to Delete All Local Data

An extension update keeps local data. Reauthorizing the same GitHub account keeps its repository and branch selection. Repository recovery leaves queued source code attached to its original account, repository, and branch.

1. Open the **Aqua** page and click **Logout** to clear the GitHub connection, linked destination, sync history, pending solutions, and cached progress from this browser.
2. Uninstall Aqua from `chrome://extensions` to clear all local extension data automatically, including preferences.
3. To revoke token access on GitHub’s side, open **GitHub Settings → Applications → Authorized OAuth Apps** and revoke Aqua.
4. Files and progress already synced to GitHub stay there. Manage those files in your repository.
