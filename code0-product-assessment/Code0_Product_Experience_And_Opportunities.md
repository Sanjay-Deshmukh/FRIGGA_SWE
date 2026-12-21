# Code0 (CodeZero AI IDE) — Product Experience Report & Improvement Opportunities

> **Product Evaluated:** CodeZero AI IDE (`frigga.code0` v2.3.5, Build 53, [VS Code Marketplace](https://marketplace.visualstudio.com/items?itemName=frigga.code0))  
> **GitHub Repository Used for Exploration:** https://github.com/Sanjay-Deshmukh/FRIGGA_SWE (Eventify — Full-Stack MERN Event Management & RSVP Platform)  
> **Scope Note:** This product assessment evaluates **Code0** from a developer/PM perspective—not the Eventify sample application.

---

## 1. Product Experience Report

### 1.1 Product Positioning & Core Thesis
Code0 ("Context first. Then code.") positions itself as a **local-first AI engineering workspace** inside VS Code rather than a standalone forked editor. Its core architecture combines:
- **Local Structural Indexing:** Tree-sitter/WASM-based symbol, route, dependency, and call-graph indexing without uploading raw source files.
- **Multi-Provider Agent Orchestration:** Drives existing local CLIs (`claude`, `codex`, `copilot`, `cursor-agent`) or free/paid OpenRouter models per conversation, with switchable providers mid-thread.
- **Human-in-the-Loop Modes:** `Normal`, `Auto`, `Planned`, and `Coffee` modes with plan files under `~/.code0/plans`.
- **Developer Utilities:** Visual **Git Tree**, **Inline Blame**, **Code Graph**, **Functions** end-to-end tracer, **Specialist Agents** (PR Reviewer, Security Reviewer, Git Helper, Bug Hunter, Test Writer), and **Session Usage** tracking.

### 1.2 What Works Well (Strengths)
1. **Zero-Lock-In Architecture:** Developers keep VS Code, their existing agent subscriptions (`claude`, `codex`, `copilot`, `cursor-agent`), and local Git workflows without switching IDEs.
2. **Privacy-Conscious Design:** Source indexing runs locally, credentials live in the OS keychain, and `code0.agents.diarySweep` explicitly strips key/token-like strings before summarizing memory.
3. **Clear Execution Guardrails:** Separating `Planned` mode (write-only to `~/.code0/plans`) from `Coffee` mode (requires an approved, answered plan) directly addresses developer anxiety around autonomous agents making unreviewed edits.
4. **Unified Mental Model:** Combining **Code Graph**, **Functions** tracing, **Git Tree**, and **Chat** in one Activity Bar container reduces context-switching across extensions.

### 1.3 Friction Areas & Developer Pain Points Observed
*(Grounded in `frigga.code0-2.3.5` manifest/workflow inspection; supplement with your live VS Code notes after running the exploration walkthrough.)*
1. **Command Palette Discoverability Split (`BUG-001`):** 17 commands use `"CodeZero:"` while 5 critical onboarding/repository commands (`addRepository`, `shareRepositories`, `removeRepository`, `reindexRepository`, `indexStatus`) use `"Code Zero:"` with a space—hiding them when users type `CodeZero:`.
2. **Windows CLI & Path Onboarding Friction:** On Windows, `claude.cmd` and `copilot.cmd` fail with their SDKs (requiring native `.exe` or JS loader paths in `code0.providerPaths`), and settings like `code0.repoScanRoots` / `repoScanExclude` only show macOS path examples (`/Volumes/work`, `/Users/me/archive`).
3. **Committed-Only Index Blind Spot:** Code0's structural index only reflects committed code on the default branch. Developers actively editing a feature branch must mentally reconcile the Code Graph with their uncommitted working-tree changes.
4. **No Pre-Execution Blast-Radius or Token/Cost Preview:** Before approving a `Planned` or `Coffee` run, developers cannot see a visual blast-radius summary (exact files/endpoints/tests impacted) or an estimated token/request budget impact.
5. **High First-Run Setup Surface:** Requiring Frigga account + OTP + org selection + OpenRouter/CLI setup + repo indexing before getting first value creates drop-off risk for solo evaluators.

---

## 2. Prioritized Product Improvement Opportunities (12 Opportunities)

**Prioritization Framework:**
- **User Impact (1–5):** How significantly this reduces developer friction or increases trust/velocity.
- **Technical Feasibility (1–5):** Ease of implementation within VS Code extension + local SQLite/tree-sitter + Code0 backend.
- **Priority Tier:** `P0` (Quick Win / High Impact), `P1` (Core Strategic Bet), `P2` (Medium-Term Enhancement).

| ID | Opportunity | Actual Developer Problem Solved | Impact | Feasibility | Tier |
| --- | --- | --- | :---: | :---: | :---: |
| **OPP-01** | **Live Uncommitted Diff & Blast-Radius Overlay in Code Graph** | Code Graph only shows committed default-branch code; developers cannot see how their current uncommitted edits or feature branch affect downstream routes, controllers, or tests. | 5 | 3 | **P1** |
| **OPP-02** | **Interactive Onboarding Doctor & Windows/CLI Preflight** | Developers get stuck when `claude.cmd`/`copilot.cmd`, missing `PATH`, or missing Git commits silently block chat or indexing. | 5 | 5 | **P0** |
| **OPP-03** | **Standardize Command Palette Prefix (`CodeZero:`) & Quick-Action Bar** | Typing `CodeZero:` hides 5 essential repository commands (`Code Zero: ...`), breaking onboarding discovery. | 4 | 5 | **P0** |
| **OPP-04** | **Plan-Gate Impact Summary & Token/Request Cost Estimator** | Before approving a `Planned` / `Coffee` plan, users don't know how many files, tests, or OpenRouter free requests the plan will consume. | 4 | 4 | **P1** |
| **OPP-05** | **Guest / Local-Only Demo Mode (No Org Required for Solo Trial)** | Evaluators who just want to try Code Graph, Git Tree, and Chat on one local repo hit an org-creation wall before seeing value. | 5 | 3 | **P1** |
| **OPP-06** | **One-Click "Trace to Test Coverage" in Functions View** | When tracing a function (e.g., `createRsvp`), developers also need to know which Jest/Vitest/Pytest cases cover it and which branches are untested. | 4 | 4 | **P1** |
| **OPP-07** | **Auto-Reindex on Git Commit / Branch Switch (Debounced)** | After committing new routes or switching branches, the local index goes stale until the user manually triggers Re-index. | 4 | 4 | **P0** |
| **OPP-08** | **Cross-Repo Contract Drift Alerts (API Schema ↔ Frontend Caller)** | When a backend endpoint changes its payload or status code, frontend `axios`/`fetch` callers break silently until runtime. | 5 | 2 | **P2** |
| **OPP-09** | **PR-Ready Change Summary & Specialist Digest Export** | Developers want to export Security Reviewer + PR Reviewer findings + Function Trace into a clean Markdown PR description. | 4 | 5 | **P0** |
| **OPP-10** | **Git Tree Coexistence & Smart Inline Blame De-duplication** | Users with GitLens installed see competing inline blame annotations and duplicate gutter/hover noise. | 3 | 4 | **P2** |
| **OPP-11** | **Interactive Memory & Diary Diff Inspector** | Developers want a clear timeline of what facts were auto-learned vs redacted (`diarySweep`) and one-click rollback of bad memories. | 3 | 4 | **P2** |
| **OPP-12** | **Cross-Platform Settings Examples & Validation** | Windows users see macOS-only path examples (`/Volumes/work`) and get no immediate validation feedback on glob/path syntax. | 3 | 5 | **P0** |

---

## 3. Code0 Usage Reflection (3–5 Concrete Examples)

> **Instructions:** Example 1 reflects our verified static inspection of `frigga.code0-2.3.5`. Complete the *Observed Outcome* lines in Examples 2–5 after running them in VS Code on `https://github.com/Sanjay-Deshmukh/FRIGGA_SWE`.

### Example 1 — Extension Onboarding, Command Surface & CLI Diagnostics
- **What I was trying to accomplish:** Audit how a Windows developer discovers Code0's commands, configures a coding-agent provider, and sets up repository scanning.
- **How Code0 helped:** Reviewed Code0's contributed commands, settings schema, and bundled SDK requirements in `frigga.code0-2.3.5/package.json` and `readme.md`.
- **What I independently verified:** Confirmed `package.json` lines 73–170 split commands across `"CodeZero:"` (17 commands) and `"Code Zero:"` (5 repo commands), and verified Windows requires native `.exe` / JS entrypoints rather than `.cmd` shims for Claude/Copilot SDKs.
- **Outcome:** Identified **OPP-02 (Onboarding Doctor)**, **OPP-03 (Prefix Standardization)**, and **OPP-12 (Cross-Platform Settings)**.

### Example 2 — Tracing the Eventify RSVP Flow Across Layers
- **What I was trying to accomplish:** Understand how `POST /api/rsvps/:eventId` prevents overbooking across routes, controllers, and Mongoose models without manually grepping every file.
- **How Code0 helped:** Used `CodeZero: Graph` and `CodeZero: Functions` on `createRsvp` to visualize the route → controller → `Event` / `RSVP` dependency chain.
- **What I independently verified:** Opened `backend/routes/rsvpRoutes.js`, `backend/controllers/rsvpController.js`, and `backend/models/Event.js` directly in VS Code to confirm every edge and `findOneAndUpdate` call matched the graph.
- **Observed outcome:** *<Fill in after running in VS Code — note any missing edges, lag, or UX friction that inspired OPP-01 / OPP-06.>*

### Example 3 — Evaluating Committed Index vs. Uncommitted Edits
- **What I was trying to accomplish:** Check whether Code0 accurately recognizes uncommitted local changes while answering questions against the indexed repository.
- **How Code0 helped:** Made an uncommitted edit in `backend/controllers/rsvpController.js` and queried Code0 Chat about the modified logic.
- **What I independently verified:** Ran `git diff` in the terminal and compared the exact changed lines against Code0 Chat's source attribution.
- **Observed outcome:** *<Fill in after running in VS Code — note whether Chat clearly flagged the working-tree edit and how Graph behaved (OPP-01).>*

### Example 4 — Running Planned Mode Before Modifying Code
- **What I was trying to accomplish:** Test Code0's safety guardrail by asking for a small enhancement in **Planned** mode without letting the agent touch the repository prematurely.
- **How Code0 helped:** Generated a structured plan in `~/.code0/plans` with tasks, clarifying questions, and allowed commands before any code was written.
- **What I independently verified:** Ran `git status` and `git diff` before approving the plan to confirm zero working-tree modifications, then verified tests (`npm --prefix backend test`) after execution.
- **Observed outcome:** *<Fill in after running in VS Code — note whether cost/impact visibility was clear before approval (OPP-04).>*

### Example 5 — Security Reviewer Specialist Audit on Auth & RBAC
- **What I was trying to accomplish:** Use Code0's built-in **Security Reviewer** specialist to audit JWT verification, password hashing, and organizer ownership checks.
- **How Code0 helped:** Delegated a read-only security review alongside the lead chat response.
- **What I independently verified:** Cross-checked each finding against `backend/middleware/authMiddleware.js`, `backend/controllers/authController.js`, and `backend/tests/api.test.js`, and ran `git status` to verify no files were altered.
- **Observed outcome:** *<Fill in after running in VS Code — note accuracy, false positives, and whether PR-digest export (OPP-09) would help.>*
