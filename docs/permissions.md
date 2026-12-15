# Permissions Explained (Beginner Guide)

When you install a browser extension, the browser warns you about the permissions it requests. Here is exactly what **Aqua** asks for in Chrome (`manifest/manifest.chrome.json`) and why:

---

## Summary

- **`storage`**: Saves your Settings, GitHub connection, recent sync history, and retry queue locally on your computer.
- **`alarms`**. Lets Aqua resume checking a pending GitHub authorization if the browser suspends the extension worker and refresh shared progress on a schedule.
- **`notifications`**: Shows your one-time GitHub verification code and optional solution sync notices.
- **`clipboardWrite` and `offscreen`**: Chrome uses these to copy your one-time GitHub verification code. Aqua never reads your clipboard.
- **`activeTab`**: Checks the URL of your active tab to choose the regular popup or **Privacy Zone** from the committed address.
- **Coding Sites (`leetcode.com`, `geeksforgeeks.org`, `codechef.com`, `hackerrank.com`)**: Reads problem details and editor code when you submit on supported pages after linking a repo. GitHub receives the code only after an accepted verdict.
- **GitHub (`api.github.com`, `github.com`)**: Sends your code directly to your GitHub repository.

Aqua **never** requests `<all_urls>` and **cannot** read your emails, banking sites, or unrelated browsing history. For full technical details, see [Permissions Reference](permissions-reference.md).
