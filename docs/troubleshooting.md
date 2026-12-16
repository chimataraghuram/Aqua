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
Open the **Aqua** page and check that GitHub is connected and both a **Repository** and a **Branch** are linked. Auto-sync is on for all four supported platforms once you link a destination. Confirm the judge accepted the submission and that the solution is new to the linked branch.

If the popup shows a pending sync, reconnect the original GitHub account and select the original repository and branch before retrying. For an older queue entry without a saved destination, resubmit the solution after selecting the intended repository and branch.

---

## 4. "GitHub connection needs attention" (401) or Permission Error (403)
**Cause:** Your GitHub authorization expired, was revoked, or lacks `repo` scope, or GitHub rate limits were hit.
**Fix:**
1. Open Aqua **Settings** → click **Logout**.
2. Reconnect using **Connect with GitHub** ([GitHub Setup](github-setup.md)).

---

## 5. Extension Popup Shows "Privacy Zone"
**Cause:** The current page is outside Aqua’s regular popup contexts.

**Fix:** Open a problem on LeetCode, GeeksforGeeks, CodeChef, or HackerRank to use coding sync. [Privacy Zone behavior](privacy-and-data.md)

---

## Still Stuck?
Open a bug report on [GitHub Issues](https://github.com/chimataraghuram/Aqua/issues/new?template=bug_report.md) (never include your GitHub token!).
