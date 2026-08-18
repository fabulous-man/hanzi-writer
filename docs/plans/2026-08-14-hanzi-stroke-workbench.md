# Hanzi Stroke Workbench Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Build a local Simplified Chinese stroke-order learning web app backed by animCJK SVG assets.

**Architecture:** Use a Vite-powered vanilla JavaScript application so the experience remains lightweight and can be deployed as static files. Keep text normalization and SVG transformation in pure utility modules, then let the UI fetch the local animCJK SVG for the selected Unicode code point, replay the source animation, and derive cumulative static stroke cards from the SVG shape paths.

**Tech Stack:** Vite, modern JavaScript, CSS, Vitest, local animCJK `svgsZhHans` assets.

**Minimal Change Scope:** Create the application, tests, documentation, and local `public/animcjk` data under `D:\coding_project\hanzi_wirter`; do not modify the upstream assets or any files outside this folder.

**Success Criteria:** Single-character search works; paragraph input extracts unique Hanzi only; selected characters live in a two-row scrollable strip; the animation loops and can be replayed; stroke count and cumulative diagrams are shown; the newest stroke is highlighted; unsupported characters fail gracefully; the production build succeeds.

**Verification Plan:** Run `npm test -- --run`, `npm run build`, then launch `npm run dev -- --host 127.0.0.1` and exercise desktop/mobile layouts in a browser.

---

### Task 1: Core learning-data utilities

**Files:**
- Create: `src/hanzi.js`
- Create: `src/hanzi.test.js`

1. Write failing Vitest cases for CJK extraction, de-duplication, decimal Unicode file names, stroke-path parsing, and cumulative SVG generation.
2. Run `npm test -- --run` and confirm the missing-module failure.
3. Implement the smallest pure functions that satisfy the cases.
4. Re-run tests and refactor only while they stay green.

### Task 2: Practice interface

**Files:**
- Create: `index.html`
- Create: `src/main.js`
- Create: `src/styles.css`

1. Build semantic search and paragraph-practice controls with accessible labels and status feedback.
2. Render a replayable looping SVG stage, total-stroke metadata, and cumulative step cards.
3. Constrain the character selector to exactly two visible rows with overflow scrolling.
4. Add responsive paper-and-ink styling, keyboard focus states, loading/empty/error states, and reduced-motion handling.

### Task 3: Local data and verification

**Files:**
- Create: `public/animcjk/svgsZhHans/*.svg`
- Create: `public/animcjk/licenses/*`
- Create: `README.md`

1. Download the upstream animCJK Simplified Chinese SVG folder and licenses without changing its contents.
2. Verify representative Unicode files exist and the app loads them from a local path.
3. Run all unit tests and the production build.
4. Check search, de-duplication, replay, loop timing, cumulative highlighting, overflow scrolling, and responsive behavior in a real browser.
