# Getting Started with Aqua

Once you have installed Aqua ([Installation Guide](installation.md)), follow these steps to start syncing your coding solutions automatically.

---

## Step 1: Open Settings

1. Click the **Aqua** icon in your browser toolbar.
2. Click **Get Started — Setup GitHub →** (or **Settings**).

---

## Step 2: Connect GitHub

Choose either method in the **GitHub Connection** card:
- **Personal Access Token (Fastest)**: Paste a GitHub PAT with `repo` scope and click **Connect**.
- **GitHub OAuth Device Flow**: Enter your GitHub OAuth Client ID and click **Connect with GitHub**.

See [GitHub Setup](github-setup.md) for detailed token creation steps.

---

## Step 3: Create or Select a Repository

In the **Repository** card:
- **Create New Repository**: Enter a name (for example, `DSA-Solutions`), choose **Private** or **Public**, and click **Create**. Aqua automatically creates the repo with a live progress `README.md` and platform folders.
- **Or Select Existing**: Pick one of your existing repositories and branch (for example, `main`).

Aqua manages the entire root `README.md` by default. Linking an existing branch replaces its root README with Aqua’s progress page.

---

## Step 4: Solve & Sync!

1. Open any problem on **LeetCode**, **GeeksforGeeks**, **CodeChef**, or **HackerRank**.
2. Submit an accepted solution.
3. Watch the floating **Aqua** pill:
   - `Syncing…` → `✓ Synced`
   - Click `✓ Synced` right away to open your new file on GitHub!

> **Tip:** If you solved problems on another computer earlier, open the Aqua popup and click **Sync from GitHub** to restore your solved count and stats.
