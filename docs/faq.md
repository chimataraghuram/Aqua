# Frequently Asked Questions (FAQ)

### Is Aqua free and open source?
Yes! Aqua is open-source under the MIT License ([LICENSE](../LICENSE)).

### Does Aqua send my code or GitHub token to any server?
No. Aqua has **no backend server** and **no analytics**. Your token stays in `chrome.storage.local`, and your code goes directly from your browser to GitHub's official API (`api.github.com`).

### What happens if I switch to a new laptop or reinstall Aqua?
Install Aqua, connect the same GitHub account, and select the same repository and branch. Open the popup to refresh. Aqua restores the recorded streak and checks the repository for older solutions. An older file can count as solved even when Aqua has no trusted date to use for the streak.

### What if I solve an already-saved problem again?
Aqua shows **Already solved** and links to the existing file. The repeat submission leaves your saved solution and streak as they are, including when you submit in a different language. If another file already occupies the target path and Aqua cannot confirm which problem it belongs to, it shows **File already exists**.

### What if my `main` branch is protected?
Aqua automatically falls back to **Auto-PR Mode**: it creates an `aqua/<problem>-<id>` branch, pushes your solution, and opens a Pull Request against your target branch.

### How do I share a single solution quickly?
Open the Aqua popup, find the problem under **Recent Syncs**, and click **Gist** to create a secret GitHub Gist in one click.
