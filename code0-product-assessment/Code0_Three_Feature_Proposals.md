# Code0 — Three Feature Proposals

These three proposals target the highest-leverage developer friction points identified during product exploration of **Code0 (`frigga.code0` v2.3.5)** on the Eventify MERN repository (`https://github.com/Sanjay-Deshmukh/FRIGGA_SWE`).

---

## Feature Proposal 1: Live Uncommitted Diff & Blast-Radius Overlay in Code Graph (`OPP-01`)

### 1. Problem Statement
Code0's structural index only reflects committed code on the repository's default branch. When a developer is actively editing code on a feature branch or holding uncommitted changes in the working tree, **Code Graph** and **Functions** still display the stale committed snapshot. Developers cannot visually see which routes, controllers, UI components, or tests are affected by their *in-progress* edits before committing.

### 2. Target Users
- Full-stack and backend developers working on multi-file changes or feature branches.
- Tech leads reviewing the blast radius of a local refactor before opening a PR.

### 3. Proposed Solution
Add a **"Working Tree Overlay"** toggle inside **CodeZero: Graph** and **CodeZero: Functions** that parses dirty/uncommitted files and current-branch diffs locally using Code0's existing `web-tree-sitter` WASM parser and overlays:
- **Amber badges** on modified nodes (e.g., `rsvpController.js` — 2 modified functions).
- **Dashed edge highlights** for newly added or removed imports/calls.
- **Blast-Radius Drawer** listing impacted upstream callers, downstream models/endpoints, and matching test files (`*.test.js`, `*.spec.ts`).

### 4. User Workflow
1. Developer edits `backend/controllers/rsvpController.js` locally (uncommitted).
2. Opens **CodeZero: Graph** → toggles **"Include Working Tree"**.
3. Graph highlights `rsvpController.js` in amber and pulses connected nodes (`rsvpRoutes.js`, `Event.js`, `RSVP.js`, `api.test.js`).
4. Developer clicks **"View Blast Radius"** → inspects impacted callers and runs affected tests before committing.

### 5. Expected Benefits
- Closes the mental gap between Code0's committed index and live editor state.
- Catches broken callers or missed test updates *before* commit/PR.
- Reinforces Code0's core promise: *"Understand your codebase before you change it."*

### 6. Technical Considerations & Dependencies
- **Local-only parsing:** Reuse `@vscode/tree-sitter-wasm` / `web-tree-sitter` on `git diff --name-only` + dirty VS Code `TextDocument` buffers (no backend re-indexing required).
- **Graph merge layer:** Merge in-memory delta nodes/edges over the cached `sql.js` / backend graph snapshot.
- **Performance guard:** Debounce re-parsing (500ms) and cap overlay parsing to modified files (< 50 files per burst).

---

## Feature Proposal 2: Interactive Onboarding Doctor & Command Discovery Fix (`OPP-02` + `OPP-03`)

### 1. Problem Statement
First-time Code0 users—especially on Windows—hit silent or confusing setup failures:
- 5 essential repository commands use `"Code Zero:"` (with a space) instead of `"CodeZero:"`, hiding them from `CodeZero:` Command Palette searches.
- Windows CLI shims (`claude.cmd`, `copilot.cmd`) fail with Node/agent SDKs unless users manually configure native `.exe` / JS loader paths in `code0.providerPaths`.
- Adding a non-Git or zero-commit folder fails without a guided fix.

### 2. Target Users
- New evaluators installing Code0 from the VS Code Marketplace.
- Windows and enterprise developers using custom CLI install paths or proxies.

### 3. Proposed Solution
1. **Unify all 22 Command Palette titles** under `"CodeZero:"`.
2. Add a **"CodeZero: Run Environment Doctor"** panel in the sidebar/Settings that checks in < 2 seconds:
   - VS Code version & OS keyring health
   - Frigga sign-in & org membership status
   - Provider CLI availability (auto-detecting `.cmd` vs native `.exe` on Windows and offering a 1-click **"Fix `providerPaths`"** button)
   - Open workspace Git status (`.git` present, ≥ 1 commit, remote configured)

### 4. User Workflow
1. User installs Code0 and opens the **CodeZero** sidebar.
2. A compact preflight checklist shows green/amber/red checks (e.g., *"Claude CLI found at `claude.cmd` — click Auto-Resolve to link `claude.exe`"*).
3. User clicks **Auto-Resolve** → Code0 writes the verified native path into `code0.providerPaths` and turns the check green.

### 5. Expected Benefits
- Cuts time-to-first-successful-chat from 15+ minutes of troubleshooting to < 2 minutes.
- Eliminates the #1 source of Windows support tickets and Marketplace negative reviews.

### 6. Technical Considerations & Dependencies
- Reuse existing provider scanner logic and `vscode.workspace.getConfiguration('code0').update(...)`.
- Standardize `package.json` command titles and `readme.md` references in one release.
- Ensure no secrets/tokens are ever printed in Doctor output.

---

## Feature Proposal 3: Plan-Gate Impact Summary & Token/Request Cost Estimator (`OPP-04`)

### 1. Problem Statement
Code0's **Planned** and **Coffee** modes are strong safety features, but before clicking **Approve Plan**, developers have no visibility into:
- How many files will be created/modified/deleted across the repository.
- Whether the plan stays within their **OpenRouter free daily request limit** or `code0.agent.helperTokenBudget` (default 2,000,000 tokens).
- Which existing tests cover the planned changes.

### 2. Target Users
- Developers using **OpenRouter free tier** (who hit daily request limits quickly when tool calls multiply).
- Team leads approving multi-step plans in **Coffee** mode.

### 3. Proposed Solution
Embed an **Impact & Budget Card** at the top of every generated plan in **CodeZero: Tasks** before the user clicks **Approve**:
- **File Scope:** `X` files to modify, `Y` files to create, `Z` allowed shell commands.
- **Estimated Turns & Budget:** Estimated agent turns, specialist calls, and % of `helperTokenBudget` (plus an OpenRouter free-tier warning if turns exceed remaining quota).
- **Suggested Verification:** Auto-linked test files from the Code Graph (e.g., `backend/tests/api.test.js`).

### 4. User Workflow
1. Developer asks for a feature in **Planned** mode.
2. Code0 generates the plan and attaches the **Impact & Budget Card**.
3. Developer sees *"3 files modified · ~8–12 tool calls · Low OpenRouter quota impact"* and clicks **Approve & Run**.

### 5. Expected Benefits
- Prevents mid-execution OpenRouter rate-limit failures (`TC-09` / FAQ issue).
- Increases developer confidence when delegating autonomous execution in **Coffee** mode.

### 6. Technical Considerations & Dependencies
- Parse the structured plan JSON/Markdown (`~/.code0/plans`) to count target files, subtasks, and allowed commands.
- Query existing OpenRouter status (`code0.openrouter.status`) and `Session Usage` averages for lightweight heuristic estimation (no extra LLM call needed).
