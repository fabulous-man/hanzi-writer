# Textbook Folder Automation Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** 让项目自动读取 `textbooks/*.txt` 作为练习课本，并提供一条命令完成校验、提交、推送及等待 GitHub Pages 部署。

**Architecture:** Vite 使用 `import.meta.glob` 在构建期读取根目录 `textbooks` 下的 UTF-8 TXT 文件，文件名作为课本名称，应用运行时从这些模块生成课本卡。Node.js 发布脚本只允许课本目录存在待提交改动，依次执行课本校验、测试、构建、Git 提交与推送，并通过 GitHub CLI 等待该提交对应的 Pages workflow。

**Tech Stack:** Vite 7、JavaScript ES Modules、Vitest、Node.js 22、Git、GitHub CLI、GitHub Actions。

**Minimal Change Scope:** 允许修改 `textbooks/`、`src/practice-books.js`、相关测试、`scripts/`、`package.json`、Pages workflow、README 和本计划；避免修改 animCJK 数据、笔顺解析和无关界面。

**Success Criteria:** 新增任意非空 UTF-8 `textbooks/<名称>.txt` 后构建会自动出现同名课本；空课本校验失败；发布命令不会夹带课本目录外的本地改动；成功运行会提交、推送并等待 Pages Action；现有“常见汉字1000”数据保持 1000 条、980 个不同字。

**Verification Plan:** `npm run textbooks:validate`、`npm test -- --run`、`npm run build`、发布脚本单元测试、GitHub Actions 运行结果和线上产物文本检查。

---

### Task 1: 文件夹驱动的课本加载

**Files:**
- Create: `textbooks/常见汉字1000.txt`
- Modify: `src/practice-books.js`
- Modify: `src/practice-books.test.js`
- Modify: `src/app.test.js`

**Steps:**
1. 先修改测试，要求多个虚拟 TXT 模块可按文件名生成课本元数据，并确认测试失败。
2. 实现 `buildPracticeBooks(textbookModules)`，从 `../textbooks/*.txt?raw` 构建按名称排序的冻结课本列表。
3. 把现有内嵌 1000 字迁移到 `textbooks/常见汉字1000.txt`，运行测试确认数据与 UI 行为通过。

### Task 2: 课本目录校验

**Files:**
- Create: `scripts/textbook-utils.mjs`
- Create: `scripts/textbook-utils.test.js`
- Create: `scripts/validate-textbooks.mjs`
- Modify: `package.json`

**Steps:**
1. 先写失败测试，约束只识别 `.txt`、拒绝空课本、统计条目及不同汉字数量。
2. 实现可复用的目录扫描与校验函数。
3. 增加 `npm run textbooks:validate` 命令并验证当前课本。

### Task 3: 自动提交、推送与部署等待

**Files:**
- Create: `scripts/publish-textbooks.mjs`
- Create: `scripts/publish-textbooks.test.js`
- Modify: `package.json`
- Modify: `.github/workflows/deploy-pages.yml`

**Steps:**
1. 先写失败测试，约束 Git 状态解析仅接受 `textbooks/` 改动，并正确识别 workflow 运行 ID。
2. 实现 `npm run textbooks:publish`：校验工作区、校验课本、测试、构建、暂存 `textbooks/`、提交、推送、轮询并等待 Pages Action。
3. 在 GitHub Actions 中增加明确的课本校验步骤，让远端构建对空 TXT 或无课本快速失败。

### Task 4: 文档、审查与发布

**Files:**
- Modify: `README.md`

**Steps:**
1. 记录添加课本的文件命名、UTF-8 格式和一键发布命令。
2. 运行完整测试、构建、数据一致性检查和代码审查。
3. 按功能与文档拆分 Conventional Commits，推送 `main`，等待 Action 成功并验证线上课本。
