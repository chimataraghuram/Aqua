# Frequently Asked Questions (FAQ)

### Is Aqua free, and can I view the source?
Yes. The official extension is free to use. The [Aqua Source-Available License](../LICENSE) allows inspection, local builds, and contributions. Publishing a separate or rebranded release is prohibited. Earlier MIT-licensed releases retain their original terms.

### Does Aqua send my code or GitHub token to any server?
Aqua sends your token and accepted solution code directly to GitHub. Aqua has no backend server and no analytics. See the [Privacy Policy](../PRIVACY.md) for what GitHub receives.

### What happens if I switch to a new laptop or reinstall Aqua?
Install Aqua, connect the same GitHub account, and select the same repository and branch. Open the popup to refresh. Aqua restores the recorded streak and checks the repository for older solutions. An older file can count as solved even when Aqua has no trusted date to use for the streak.

### What if I solve an already-saved problem again?
Aqua shows **Already solved** and links to the existing file. The repeat submission leaves your saved solution and streak as they are, including when you submit in a different language. If another file already occupies the target path and Aqua cannot confirm which problem it belongs to, it shows **File already exists**.

### What if my `main` branch is protected?
Aqua automatically falls back to **Auto-PR Mode**: it creates an `aqua/<problem>-<id>` branch, pushes your solution, and opens a Pull Request against your target branch.

### How do I share a single solution quickly?
Open the saved file from the Aqua status pill or your GitHub catalog and share its link. A private repository link only works for people who already have access.
