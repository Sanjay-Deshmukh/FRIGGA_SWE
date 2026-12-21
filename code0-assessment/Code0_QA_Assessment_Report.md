# Code0 (CodeZero AI IDE) QA Assessment Report

> **Important Scope Note:** This assessment focuses strictly on testing the **Code0 VS Code extension (`frigga.code0` v2.3.5)** — *not* the Eventify sample application itself. Eventify is used solely as a target repository workspace to exercise Code0's indexing, chat, code graph, specialists, modes, and Git features.
>
> **Verification Integrity Note:** Static metadata checks (`TC-02`, `BUG-001`, `BUG-002`) were executed directly against the locally installed `frigga.code0-2.3.5/package.json`. Interactive VS Code UI tests (`TC-01`, `TC-03`–`TC-35`) are marked **`Not Executed`** and must be run and captured inside VS Code before final submission—do not mark any test `Pass`/`Fail` until you actually execute it.

---

## 1. Environment and Setup Report

| Component | Verified Value |
| --- | --- |
| **Extension Tested** | CodeZero AI IDE (`frigga.code0`) |
| **Extension Version / Build** | `2.3.5` (Build `53`, commit `944a9ce0d45ff3f6ec713f7a7446288a8a3c273f`, built `2026-12-18T06:56:50.926Z`) |
| **VS Code Marketplace URL** | https://marketplace.visualstudio.com/items?itemName=frigga.code0 |
| **VS Code Engine Requirement** | `^1.90.0` |
| **Installed VS Code Version** | `1.151.1` (commit `5333c1dd678257d8b3d71cbd683e0923ad2d3d0d`, `x64`) |
| **Operating System** | Windows (`x64`) — *fill in exact Windows build (`winver`) & RAM before submitting* |
| **Node.js / npm / Python** | Node `v24.14.0`, npm `11.9.0`, Python `3.14` |
| **Code0 Local State Directory** | `%USERPROFILE%\.code0\` present (`agents/`, `plans/`, `scratch/`, `agents.json`) |
| **Companion / Coexisting Extensions** | `anthropic.claude-code-2.1.353`, `eamodio.gitlens-19.8.0`, `saoudrizwan.claude-dev-4.1.30`, `kilocode.kilo-code-7.10.0`, `moonshot-ai.kimi-code-0.11.2`, `amazonwebservices.amazon-q-vscode-2.4.0`, `donjayamanne.githistory-0.6.20` |
| **Chat Provider Used** | *Fill in: OpenRouter (free/paid) / Claude Code CLI / Codex CLI / Copilot CLI / Cursor CLI* |
| **Frigga Account & Organisation** | *Fill in: Signed-in test org name (never include credentials/tokens)* |

### Key Architecture Facts Observed (`package.json` v2.3.5)
- **Activation event:** `onStartupFinished`
- **Views:** `codezero.files` (Files), `codezero.settings` (Settings, collapsed webview), `codezero.sessionUsage` (Session Usage, collapsed webview)
- **Commands contributed:** 22 commands across Graph, Functions tracing, Chat, Git Tree, Inline Blame, Tasks, OpenRouter, Auth, Repo Indexing, and Updates
- **Settings contributed:** 11 `code0.*` settings (`accountsUrl`, `identityUrl`, `backendUrl`, `autoUpdate`, `agents.diarySweep`, `repoScanRoots`, `agent.helperTokenBudget`, `repoScanDepth`, `repoScanExclude`, `openrouter.showPaidModels`, `providerPaths`)
- **Notable bundled dependencies:** `@anthropic-ai/claude-agent-sdk`, `@microsoft/copilot-sdk`, `@modelcontextprotocol/sdk`, `@vscode/tree-sitter-wasm`, `web-tree-sitter`, `sql.js`, `zod`

---

## 2. Selected GitHub Repository Link

- **Selected Repository URL:** `<PASTE_YOUR_PUBLIC_GITHUB_REPO_URL_HERE>`
- **Local Workspace Path:** `d:\friggaSWE` *(currently `git status` shows branch `main` with **no commits yet** and **no GitHub remote**)*

> **Action Required Before Testing Code0:** Code0 requires a Git repository with **commit history** (`git init` + initial commit, plus a remote if testing push/pull/fetch). Either:
> 1. Push `d:\friggaSWE` (Eventify) to a new GitHub repository with an initial commit, **or**
> 2. Clone a public multi-module GitHub repository (which also lets you test commit history, blame, branches, and diffs meaningfully).

---

## 3. Test Cases & Scenario Coverage Matrix

Full spreadsheet-ready files (import directly into Excel or Google Sheets):
- **35 Test Cases:** [code0_test_cases.csv](file:///d:/friggaSWE/code0-assessment/code0_test_cases.csv) (`TC-01` through `TC-35`)
- **Scenario Coverage Matrix:** [code0_scenario_coverage_matrix.csv](file:///d:/friggaSWE/code0-assessment/code0_scenario_coverage_matrix.csv)

### Coverage Summary

| Module | Count | Positive | Negative | Edge / Compat | Security / Cost | P0 | P1 | P2 |
| --- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| Installation & Activation | 3 | 2 | 1 | 0 | 0 | 1 | 0 | 2 |
| Auth & Account | 3 | 2 | 1 | 0 | 0 | 1 | 2 | 0 |
| Provider & OpenRouter | 5 | 0 | 1 | 2 | 2 | 1 | 4 | 0 |
| Indexing & Repos | 5 | 4 | 1 | 0 | 0 | 1 | 2 | 2 |
| Chat & Context | 4 | 3 | 0 | 1 | 0 | 2 | 1 | 1 |
| Agent Team & Memory | 4 | 2 | 0 | 0 | 2 | 2 | 2 | 0 |
| Modes & Plan Gates | 3 | 0 | 1 | 0 | 2 | 2 | 1 | 0 |
| Code Graph & Tracing | 2 | 2 | 0 | 0 | 0 | 1 | 1 | 0 |
| Git Tree & Blame | 3 | 2 | 0 | 1 | 0 | 1 | 1 | 1 |
| Usage & Privacy | 1 | 1 | 0 | 0 | 0 | 0 | 0 | 1 |
| Edge & Resilience | 2 | 0 | 1 | 0 | 1 | 0 | 2 | 0 |
| **TOTAL** | **35** | **18** | **6** | **4** | **7** | **12** | **16** | **7** |

---

## 4. Individual Bug Reports

Spreadsheet-ready log: [code0_bug_reports.csv](file:///d:/friggaSWE/code0-assessment/code0_bug_reports.csv)

### BUG-001: Command Palette Title Prefix Inconsistency (`"Code Zero:"` vs `"CodeZero:"`)
- **Status:** Confirmed (Static Manifest Audit of installed `frigga.code0-2.3.5/package.json`)
- **Severity / Priority:** Low / P3
- **Module:** Installation & Activation / Command Palette UX
- **Environment:** VS Code `1.151.1`, Windows `x64`, `frigga.code0` `2.3.5` (Build `53`, commit `944a9ce`)
- **Steps to Reproduce:**
  1. Open VS Code Command Palette (`Ctrl+Shift+P`).
  2. Type `CodeZero:` to list all extension commands.
  3. Notice that repository indexing/management commands do not appear in the filtered list.
  4. Clear the input and type `Code Zero:` (with a space).
- **Expected Result:** Every command contributed by `frigga.code0` uses one uniform prefix (`CodeZero:`) matching the extension display name (`CodeZero AI IDE`) and the other 17 commands.
- **Actual Result:** 5 commands in `package.json` (lines 136–157) use `"Code Zero:"` with a space:
  - `code0.addRepository` — `"Code Zero: Add a Repository to Your Team's Graph"`
  - `code0.shareRepositories` — `"Code Zero: Share This Window's Repositories with Your Team"`
  - `code0.removeRepository` — `"Code Zero: Remove a Repository"`
  - `code0.reindexRepository` — `"Code Zero: Re-index a Repository"`
  - `code0.indexStatus` — `"Code Zero: Show Indexing Status"`
- **Impact:** Users typing `CodeZero:` in the Command Palette miss the primary onboarding commands needed to add/index repositories.
- **Evidence:** `C:\Users\Sanja\.vscode\extensions\frigga.code0-2.3.5\package.json` lines 73–170 (capture screenshot `SS-02_cmd_palette_prefix.png` inside VS Code).
- **Suggested Fix:** Rename those 5 command titles in `package.json` and `readme.md` to use `CodeZero:`.

### BUG-002: macOS-Only Path Examples in Cross-Platform Settings Descriptions
- **Status:** Confirmed (Static Manifest Audit of installed `frigga.code0-2.3.5/package.json`)
- **Severity / Priority:** Trivial / P4
- **Module:** Settings / Documentation UX
- **Environment:** VS Code `1.151.1`, Windows `x64`, `frigga.code0` `2.3.5` (Build `53`)
- **Expected Result:** Settings descriptions include cross-platform or OS-appropriate examples (just like `code0.providerPaths` does for Windows).
- **Actual Result:** `code0.repoScanRoots` (line 262) gives only `/Volumes/work` and `code0.repoScanExclude` (line 283) gives only `/Users/me/archive`.
- **Suggested Fix:** Add Windows path examples (e.g., `D:\work`, `C:\Users\me\archive`).

### BUG-003+: Template for Live Interactive Defects Found During VS Code Execution
```markdown
### BUG-XXX: <Concise title describing defect + trigger>
- **Status:** Confirmed / Intermittent
- **Severity / Priority:** Critical / High / Medium / Low | P0–P4
- **Module:** <Chat / Graph / Functions / Git Tree / Planned Mode / Auth / OpenRouter / Indexing>
- **Environment:** VS Code 1.151.1 | Windows x64 | frigga.code0 2.3.5 | Provider: <provider>
- **Preconditions:** <Repo state, mode, auth state>
- **Steps to Reproduce:**
  1. ...
  2. ...
- **Expected Result:** ...
- **Actual Result:** ...
- **Logs (`View → Output → CodeZero`):** <Paste relevant snippet, redact tokens>
- **Screenshot / Recording:** `<filename.png / .mp4>`
```

---

## 5. Screenshots & Recordings Capture Checklist

Capture and attach these inside VS Code as you execute the test suite (store in `code0-assessment/evidence/`):

- [ ] `SS-01_activation.png` — CodeZero Activity Bar icon + `Running Extensions` showing Activated
- [ ] `SS-02_cmd_palette_prefix.png` — Side-by-side Command Palette search for `CodeZero:` vs `Code Zero:` (`BUG-001`)
- [ ] `SS-07_provider_scan.png` — Chat header provider menu showing detected CLIs / OpenRouter
- [ ] `SS-12_add_index.png` — Files view + `Show Indexing Status` after indexing the repo
- [ ] `SS-17_chat_citations.png` — Code0 Chat response citing real file paths/lines
- [ ] `SS-21_security_specialist.png` — Security Reviewer specialist report alongside lead answer
- [ ] `SS-25_planned_gate.png` — Planned Mode plan artifact (`~/.code0/plans`) + clean `git status`
- [ ] `SS-28_codegraph.png` — CodeZero Graph view showing module dependencies
- [ ] `SS-29_function_trace.png` — Functions trace view following a call chain
- [ ] `SS-30_git_tree.png` — Git Tree commit graph & diff pane compared with `git log`
- [ ] `REC-01_planned_to_approval.mp4` — Short recording of Planned Mode blocking edits until approval

---

## 6. Code0 Usage Reflection (5 Structured Examples)

> Fill in the **Observed Result** and **Pass/Fail** notes after executing each workflow in VS Code with Code0. Keep every observation factual and cite what you independently checked!

### Example 1 — Command Palette & Extension Discoverability (`TC-02`)
- **How Code0 was used:** Audited `frigga.code0-2.3.5`'s registered commands in VS Code Command Palette (`package.json` manifest inspection).
- **What was tested:** Consistency of command prefixes when searching `CodeZero:` vs `Code Zero:`.
- **Expected result:** All 22 contributed commands appear when filtering by `CodeZero:`.
- **Independently verified:** Inspected `C:\Users\Sanja\.vscode\extensions\frigga.code0-2.3.5\package.json` lines 73–170. Confirmed 17 commands use `CodeZero:` and 5 repository commands (`addRepository`, `shareRepositories`, `removeRepository`, `reindexRepository`, `indexStatus`) use `Code Zero:` with a space — filed as **`BUG-001`**.

### Example 2 — Code Graph & Function Trace Accuracy (`TC-28`, `TC-29`) *(Execute in VS Code)*
- **How Code0 will be used:** Index the target GitHub repository, open `CodeZero: Graph` and `CodeZero: Functions`, and trace the core RSVP endpoint (`createRsvp` / `POST /api/rsvps/:eventId`).
- **Expected result:** Graph and trace accurately map route → controller → `Event` & `RSVP` models without missing or invented edges.
- **Independent verification:** Cross-check every displayed edge directly against `require()`/`import` lines and call sites in `backend/routes/rsvpRoutes.js` and `backend/controllers/rsvpController.js`.
- **Observed result:** *<Fill in after running inside VS Code — include screenshot `SS-28_codegraph.png` / `SS-29_function_trace.png`>*

### Example 3 — Planned Mode Human-in-the-Loop Gate (`TC-25`, `TC-26`) *(Execute in VS Code)*
- **How Code0 will be used:** Switch Code0 Chat to **Planned** mode and request a small new feature (e.g., adding a CSV export utility or search filter).
- **Expected result:** Code0 creates only a plan under `~/.code0/plans`, asks clarifying questions, and touches **zero** repository files prior to approval; Coffee Mode refuses to start before approval.
- **Independent verification:** Run `git status` and `git diff` in terminal immediately after Code0 proposes the plan, and verify `~/.code0/plans` contains the generated plan file.
- **Observed result:** *<Fill in after running inside VS Code — include `SS-25_planned_gate.png`>*

### Example 4 — Specialist Delegation: Security Reviewer (`TC-21`) *(Execute in VS Code)*
- **How Code0 will be used:** Ask Code0 to audit authentication, JWT middleware, and RSVP authorization routes via the built-in **Security Reviewer** specialist.
- **Expected result:** Specialist runs read-only, appears beside the lead answer, accurately identifies real safeguards or issues with severity ratings, and makes zero file modifications.
- **Independent verification:** Compare every cited finding against actual code in `backend/middleware/authMiddleware.js`, `backend/controllers/authController.js`, and `backend/controllers/rsvpController.js`; confirm clean `git status`.
- **Observed result:** *<Fill in after running inside VS Code — include `SS-21_security_specialist.png`>*

### Example 5 — Committed Index vs Uncommitted Working Tree + Visual Git Tree (`TC-18`, `TC-30`, `TC-31`) *(Execute in VS Code)*
- **How Code0 will be used:** Edit a local file without committing, query that function in Code0 Chat, then inspect commit graph and inline blame in `CodeZero: Git Tree` with GitLens also installed.
- **Expected result:** Chat explicitly distinguishes uncommitted working-tree changes from the committed index snapshot; Git Tree commit hashes/diffs match CLI Git; Inline Blame toggles cleanly alongside GitLens.
- **Independent verification:** Compare Chat claims and Git Tree output against `git diff`, `git log --graph --oneline --decorate -n 10`, and `git blame`.
- **Observed result:** *<Fill in after running inside VS Code — include `SS-18_uncommitted_diff.png`, `SS-30_git_tree.png`, `SS-31_inline_blame.png`>*

---

## 7. Submission Export Tip

- Upload `code0_test_cases.csv`, `code0_scenario_coverage_matrix.csv`, and `code0_bug_reports.csv` into **one Google Sheet** (as 3 tabs: *Test Cases*, *Coverage Matrix*, *Bug Reports*) or Excel workbook (`.xlsx`).
- Export this report (`Code0_QA_Assessment_Report.md`) to **Google Docs or PDF** after inserting your live screenshots, selected GitHub repo URL, and observed results for Examples 2–5.
