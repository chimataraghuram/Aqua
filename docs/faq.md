# Frequently Asked Questions (FAQ)

### Is Aqua free and open source?
Yes! Aqua is open-source under the MIT License ([LICENSE](../LICENSE)).

### Does Aqua send my code or GitHub token to any server?
No. Aqua has **no backend server** and **no analytics**. Your token stays in `chrome.storage.local`, and your code goes directly from your browser to GitHub's official API (`api.github.com`).

### What happens if I switch to a new laptop or reinstall Aqua?
Install Aqua on the new browser, connect your GitHub account, select your existing solutions repository, open the Aqua popup, and click **Sync from GitHub**. Aqua scans your repository and restores your solved count and problem list.

### Can I keep multiple solutions (e.g., brute force and optimal) for the same problem?
Yes! In **Settings → Duplicate behavior**, choose **Save as new version / optimal (-v2, -v3)** so Aqua saves new approaches alongside existing ones instead of overwriting.

### What if my `main` branch is protected?
Aqua automatically falls back to **Auto-PR Mode**: it creates an `aqua/<problem>-<id>` branch, pushes your solution, and opens a Pull Request against your target branch.

### How do I share a single solution quickly?
Open the Aqua popup, find the problem under **Recent Syncs**, and click **Gist** to create a secret GitHub Gist in one click.
