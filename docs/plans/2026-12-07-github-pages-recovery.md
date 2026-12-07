# GitHub Pages Recovery Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Replace the unavailable SSH server deployment with GitHub Actions-based GitHub Pages hosting and publish the canonical Pages URL in the README.

**Architecture:** A single GitHub Actions workflow validates textbooks, runs tests, builds the Vite site, uploads `dist`, and deploys it to GitHub Pages. The repository becomes public so GitHub Free can host the Pages site; obsolete SSH deployment automation is removed.

**Tech Stack:** GitHub Actions, GitHub Pages, Node.js 22, Vite, Vitest.

**Minimal Change Scope:** Modify `.github/workflows/`, `scripts/project-automation.test.js`, `scripts/publish-textbooks.mjs`, `scripts/publish-textbooks.test.js`, and `README.md`; remove the unused SSH release helper. Do not change application behavior or textbook data.

**Success Criteria:** The repository is public; the Pages workflow succeeds from `main`; `https://fabulous-man.github.io/hanzi-writer/` returns HTTP 200; README and textbook publishing automation reference `deploy-pages.yml`; no SSH deploy workflow remains.

**Verification Plan:** Run focused RED/GREEN tests, `npm run textbooks:validate`, `npm test -- --run`, `npm run build`, `git diff --check`, push `main`, watch the matching GitHub Actions run, and request the live Pages URL.

---

### Task 1: Specify the Pages deployment contract

**Files:**
- Modify: `scripts/project-automation.test.js`
- Modify: `scripts/publish-textbooks.test.js`

1. Change tests to require Pages permissions, official Pages actions, and `deploy-pages.yml`.
2. Require the obsolete server workflow and SSH release helper to be absent.
3. Run focused tests and confirm they fail against the current server deployment.

### Task 2: Implement GitHub Pages deployment

**Files:**
- Create: `.github/workflows/deploy-pages.yml`
- Delete: `.github/workflows/deploy-server.yml`
- Delete: `scripts/deploy-release.sh`
- Modify: `scripts/publish-textbooks.mjs`

1. Build, test, upload `dist`, and deploy using minimal Pages permissions.
2. Point textbook publishing automation back to the Pages workflow.
3. Run focused tests and confirm they pass.

### Task 3: Update documentation and publish

**Files:**
- Modify: `README.md`

1. Replace the dead custom-domain/server instructions with the GitHub Pages URL and workflow.
2. Run the complete validation suite and code review.
3. Commit and push the migration, change repository visibility to public, enable Pages with Actions, and watch deployment.
4. Verify the live site and repository/worktree state.

**Rollback:** Restore the previous workflow commit and change visibility back to private. GitHub Pages will be unpublished automatically on GitHub Free when the repository becomes private.
