# Private Repository Server Deployment Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Keep `fabulous-man/hanzi-writer` private while automatically deploying the tested static site to `hanzi.cuitsoftware.online` on the `Tokyo_1` server.

**Architecture:** GitHub Actions builds and tests the private repository, then connects with a dedicated SSH deploy key to a non-root server account. Releases are uploaded into versioned directories and switched atomically through a `current` symlink; Nginx serves that symlink and Certbot supplies HTTPS after DNS resolves.

**Tech Stack:** GitHub Actions, Node.js 22, Vite, OpenSSH, tar, Nginx 1.24, Certbot 2.9, DNSPod DNS.

**Minimal Change Scope:** Replace `.github/workflows/deploy-pages.yml` with `.github/workflows/deploy-server.yml`; update the textbook publishing workflow reference and tests; update `README.md`; add a deployment helper under `scripts/`; configure only the new server user, `/var/www/hanzi-writer`, and `/etc/nginx/sites-available/hanzi-writer`. Do not alter unrelated Nginx sites or store secrets in Git.

**Success Criteria:** The repository reports `PRIVATE`; every push to `main` validates textbooks, runs all tests, builds, and deploys over SSH; the server can roll forward by release SHA; `http://hanzi.cuitsoftware.online` and then HTTPS return the app; no private key appears in tracked files.

**Verification Plan:** `npm test -- --run`; `npm run build`; `git grep` secret scan; GitHub Actions run completion; `nginx -t`; HTTP checks using the target Host header before DNS and the public URL after DNS; TLS certificate inspection after issuance.

---

### Task 1: Specify the server deployment workflow

**Files:**
- Create: `scripts/deploy-release.sh`
- Create: `.github/workflows/deploy-server.yml`
- Modify: `scripts/project-automation.test.js`

1. Add failing tests that require validation before tests/build, a dedicated SSH deployment, and a SHA-addressed release command.
2. Run `npm test -- --run scripts/project-automation.test.js` and confirm failure because the server workflow does not exist.
3. Add the minimum workflow and remote deployment helper, using GitHub Secrets only.
4. Run the focused test and shell syntax validation.

### Task 2: Migrate textbook publishing automation

**Files:**
- Modify: `scripts/publish-textbooks.test.js`
- Modify: `scripts/publish-textbooks.mjs`

1. Change the test expectation to the server workflow and server-deployment wording; confirm RED.
2. Change `WORKFLOW_FILE` and user-facing status text; confirm GREEN.

### Task 3: Provision least-privilege SSH deployment

**Server paths:**
- Create: `/home/hanzi-deploy/.ssh/authorized_keys`
- Create: `/var/www/hanzi-writer/releases`
- Create: `/etc/nginx/sites-available/hanzi-writer`

1. Generate a dedicated Ed25519 deployment key locally without a passphrase.
2. Create the non-root `hanzi-deploy` account and install only its public key.
3. Upload an initial SHA release and switch `/var/www/hanzi-writer/current` atomically.
4. Add and test an HTTP Nginx virtual host without changing existing sites.
5. Store host, user, private key, and pinned host key as GitHub Actions secrets.

### Task 4: DNS and HTTPS

**External configuration:**
- DNSPod record: `hanzi` / `A` / `43.165.128.45`
- Certificate: `/etc/letsencrypt/live/hanzi.cuitsoftware.online/`

1. Create the DNS record if authenticated DNS control is available; otherwise provide the exact single record for the user to add.
2. Verify public DNS resolves to `43.165.128.45`.
3. Run Certbot for the new Nginx server name and verify automatic renewal.
4. Confirm HTTP redirects to HTTPS and HTTPS serves the expected app.

### Task 5: Documentation, private visibility, and end-to-end verification

**Files:**
- Modify: `README.md`
- Delete: `.github/workflows/deploy-pages.yml`

1. Update the canonical site URL and deployment documentation.
2. Run all tests and build, then review the diff and scan for credentials.
3. Commit and push the migration while the repository is still public so the server workflow is available.
4. Confirm the server deployment succeeds, then change repository visibility to private.
5. Re-run the workflow from the private repository and verify the public custom-domain site.

**Rollback:** Repoint `/var/www/hanzi-writer/current` to the previous SHA release and reload Nginx. If the custom-domain migration fails before DNS is changed, leave the existing GitHub Pages site in place; if it fails after DNS, remove only the new `hanzi` record or disable only the new Nginx site.
