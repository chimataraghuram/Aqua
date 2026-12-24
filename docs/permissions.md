# Permissions Explained (Beginner Guide)

Chrome can show permission warnings when you install Aqua. Here is what the packaged extension requests and how it uses each grant.

---

## Summary

- **`storage`**: Saves your Settings, GitHub connection, recent sync history, and retry queue locally on your computer.
- **`alarms`**. Lets Aqua resume checking a pending GitHub authorization if the browser suspends the extension worker and refresh shared progress on a schedule.
- **`notifications`**: Shows your one-time GitHub verification code and optional solution sync notices.
- **Clipboard**: No dedicated clipboard or offscreen permissions. A verification code is copied only after you explicitly select a copy action on Aqua's verification page. Aqua never reads your clipboard.
- **`activeTab`**: Checks the URL of your active tab to choose the regular popup or **Privacy Zone** from the committed address.
- **Coding Sites (`leetcode.com`, `geeksforgeeks.org`, `codechef.com`, `hackerrank.com`)**: Reads problem details and editor code when you submit on supported pages after linking a repo. GitHub receives the code only after an accepted verdict.
- **GitHub (`api.github.com`, `github.com`)**: Sends your code directly to your GitHub repository.

Aqua’s site scripts run on supported coding pages. The popup uses the active tab address to select its layout. See [Permissions Reference](permissions-reference.md) for Chrome’s grants and [GitHub Setup](github-setup.md) for the separate OAuth authorization.
