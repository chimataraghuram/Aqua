# Security Policy — Aqua by TechBoy

## Supported Versions

| Version | Supported |
| :--- | :---: |
| `1.0.x` (current `main` / `chimataraghuram-dev`) | ✅ |

---

## Reporting a Vulnerability

If you discover a security vulnerability in **Aqua**, please **do not** disclose it publicly in GitHub Issues or Pull Requests.

Instead, report it privately:
- **Email:** `chimataraghuram02a@gmail.com`
- **Subject:** `[SECURITY] Aqua Extension Vulnerability Report`

Please include:
1. A clear description of the vulnerability and potential impact.
2. Steps to reproduce (without including real GitHub tokens or private repository data).
3. Affected browser/version if applicable.

We aim to acknowledge reports within **72 hours** and work with you on a coordinated fix before public disclosure.

---

## Security Architecture & Practices

- **No Backend Server**: Aqua runs 100% client-side inside your browser. There is no intermediate server handling your GitHub tokens or source code.
- **Minimal Permissions**: Only `storage`, `notifications`, `activeTab`, and host permissions strictly scoped to the 4 supported coding platforms and GitHub are requested in Chrome MV3 (`manifest/manifest.chrome.json`). Never `<all_urls>`.
- **No Secret Embedding**: OAuth Client IDs are user-supplied in Settings; no OAuth client secrets are embedded in the extension bundle.
- **No `innerHTML` Sinks in Content Script**: DOM updates in the injected push pill use `createElement` and `textContent` / `replaceChildren`.
- **Credential Handling**: GitHub tokens are stored in `chrome.storage.local` and never logged to the console.

---

## User Best Practices

- Prefer a **GitHub Personal Access Token** scoped only to the minimum required permissions (`repo` for private/public repos, or `public_repo` if you only sync to public repositories).
- Set an expiration date on your PAT and rotate it periodically.
- If a device is lost or compromised, revoke your token immediately at **GitHub → Settings → Developer settings → Personal access tokens** (or Authorized OAuth Apps).
