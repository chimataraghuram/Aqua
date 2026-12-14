# Troubleshooting Guide

Having trouble syncing? Check these common solutions first.

---

## 1. "Reload page" Error on Floating Push Pill
**Cause:** You reloaded or updated the Aqua extension in `chrome://extensions` while a coding platform tab was already open. Chrome invalidates old content scripts until the tab refreshes.  
**Fix:** Refresh the LeetCode / GeeksforGeeks / CodeChef / HackerRank browser tab (`Ctrl+R` or `F5`).

---

## 2. "Could not read the full editor"

Aqua captures the editor when you submit and waits for a fresh accepted result. If Aqua cannot read the complete editor, it leaves the solution unsynced. Reload the page and resubmit. If the error persists, report the platform and editor in [GitHub Issues](https://github.com/chimataraghuram/Aqua/issues).

---

## 3. Solution Didn't Auto-Sync
Check these settings in Aqua **Settings**:
- Is **Auto-sync on accepted submission** enabled?
- Is the platform (LeetCode, GeeksforGeeks, CodeChef, HackerRank) toggled **ON**?
- Have you selected both a **Repository** and a **Branch**?

If the popup shows a pending sync, reconnect the original GitHub account and select the original repository and branch before retrying. Older queue entries without a saved destination stay on your device until you clear them. Resubmit an older solution to create a sync for the destination you select now.

---

## 4. "GitHub connection needs attention" (401) or Permission Error (403)
**Cause:** Your Personal Access Token expired, was revoked, or lacks `repo` scope, or GitHub rate limits were hit.  
**Fix:**
1. Open Aqua **Settings** → click **Logout**.
2. Generate a new PAT with `repo` scope ([GitHub Setup](github-setup.md)) and reconnect.

---

## 5. Extension Popup Shows "Privacy Zone"
**Cause:** You are not currently on a supported coding website.  
**Fix:** Navigate to LeetCode, GeeksforGeeks, CodeChef, or HackerRank. **Settings** remain accessible from the Privacy Zone screen anytime.

---

## Still Stuck?
Open a bug report on [GitHub Issues](https://github.com/chimataraghuram/Aqua/issues/new?template=bug_report.md) (never include your GitHub token!).
