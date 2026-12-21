# Product Requirements Document (PRD): Live Uncommitted Diff & Blast-Radius Overlay in Code Graph

| Field | Value |
| --- | --- |
| **Product** | CodeZero AI IDE (`frigga.code0`) |
| **Feature Name** | Live Working-Tree Diff & Blast-Radius Overlay |
| **Owner** | Product Management / Developer Experience |
| **Target Release** | CodeZero `v2.4.0` |
| **Status** | Proposed |

---

## 1. Problem Statement & Objectives

### Problem Statement
Code0's core value proposition is *"Understand your codebase before you change it."* However, Code0's structural index currently reflects **committed code on the default branch only**. While developers actively write code on a feature branch or hold uncommitted edits, **CodeZero: Graph** and **CodeZero: Functions** display a stale committed snapshot—forcing developers to manually grep for callers, downstream models, and affected tests.

### Objectives
1. **Bridge Index vs. Editor Reality:** Surface uncommitted and current-branch changes directly inside **CodeZero: Graph** and **CodeZero: Functions** within 1 second of opening or saving a file.
2. **Pre-Commit Confidence:** Give developers a clear, clickable **Blast-Radius Summary** (impacted callers, routes, models, and tests) before they commit or open a PR.
3. **Preserve Local Privacy:** Compute all working-tree AST parsing and diff overlays 100% locally on the developer's machine without uploading uncommitted source code.

---

## 2. Target Personas & User Stories

### Persona A — Full-Stack Feature Developer ("Alex")
- **Context:** Editing a backend controller (`rsvpController.js`) and React page (`EventDetailsPage.jsx`) on a feature branch.
- **User Story 1:** *As a developer with uncommitted edits, I want to toggle a "Working Tree" overlay in Code Graph so I can immediately see which routes, components, and tests depend on the function I just changed.*
- **User Story 2:** *As a developer preparing a commit, I want to click a modified node and see a list of affected test files so I can run the right tests before pushing.*

### Persona B — Tech Lead / Reviewer ("Priya")
- **Context:** Reviewing a colleague's branch locally or evaluating a large refactor.
- **User Story 3:** *As a tech lead, I want newly added or removed dependency edges to be visually distinct from committed edges so I can spot unintended coupling or circular imports at a glance.*

---

## 3. Functional & Non-Functional Requirements

### Functional Requirements
| ID | Requirement | Priority |
| --- | --- | :---: |
| **FR-1** | **Working Tree Overlay Toggle:** Add an `"Include Working Tree"` toggle (default: ON when dirty files exist) in `CodeZero: Graph` and `CodeZero: Functions`. | P0 |
| **FR-2** | **Node Status Badges:** Highlight modified files/symbols in **Amber**, newly added files/symbols in **Emerald**, and deleted symbols with a **Strikethrough/Rose** badge. | P0 |
| **FR-3** | **Edge Delta Rendering:** Render newly added import/call edges as **dashed green lines** and removed edges as **dashed red lines**. | P1 |
| **FR-4** | **Blast-Radius Drawer:** Selecting any modified node opens a side drawer listing: (a) Direct Callers, (b) Downstream Dependencies, and (c) Linked Test Files (`*.test.*`, `*.spec.*`). | P0 |
| **FR-5** | **Quick Actions:** Provide **"Open Diff"** (opens VS Code SCM diff) and **"Run Impacted Tests"** (copies/runs test command in terminal with user confirmation). | P1 |
| **FR-6** | **Branch Diff Mode:** Allow comparing `HEAD` against `defaultBranch` (not just uncommitted files) so committed feature-branch work is also highlighted. | P2 |

### Non-Functional Requirements
- **NFR-1 (Privacy):** Zero uncommitted file contents may leave the local machine; all AST delta extraction runs locally via `web-tree-sitter`.
- **NFR-2 (Performance):** Delta parsing for up to 25 dirty files must complete in **< 800 ms** on a standard laptop; graph re-render must stay at **≥ 30 FPS** for graphs up to 500 nodes.
- **NFR-3 (Resilience):** Syntax errors in an in-progress unsaved file must gracefully fall back to the last valid parse of that file without crashing the WebView.
- **NFR-4 (Debouncing):** File-save/typing triggers must debounce at **500 ms** to avoid CPU spikes.

---

## 4. User Journey & Workflow Diagram

```mermaid
flowchart TD
    A["Developer edits rsvpController.js in VS Code"] --> B["File watcher / SCM change detected (500ms debounce)"]
    B --> C["Local Tree-Sitter parses dirty buffer (no upload)"]
    C --> D{"Parse valid?"}
    D -- Yes --> E["Compute symbol & edge delta vs. committed index"]
    D -- No (syntax error) --> F["Keep last valid AST + show 'Syntax incomplete' badge"]
    E --> G["Developer opens CodeZero: Graph with Working Tree Overlay ON"]
    G --> H["Graph renders Amber modified nodes & dashed delta edges"]
    H --> I["Developer clicks node -> Blast-Radius Drawer opens"]
    I --> J["Inspects callers, models & linked test files -> Runs tests / commits"]
```

---

## 5. Wireframes / UI Mockup

```text
+-----------------------------------------------------------------------------------+
|  CodeZero: Graph   [Repo: FRIGGA_SWE v]   [x] Include Working Tree (3 modified)   |
+------------------------------------------------------+----------------------------+
|                                                      | BLAST RADIUS: rsvpCtrl.js  |
|   [rsvpRoutes.js]                                    | Status: Modified (Local)   |
|         |                                            |----------------------------|
|         v                                            | Direct Callers (2):        |
|   (( rsvpController.js ))  <-- [AMBER PULSE]         |  • routes/rsvpRoutes.js    |
|     +createRsvp  [MODIFIED]                          |  • tests/api.test.js       |
|         |           \  (dashed green: new import)    |                            |
|         v            v                               | Downstream Deps (3):       |
|     [Event.js]   [auditLog.js] (NEW)                 |  • models/Event.js         |
|         |                                            |  • models/RSVP.js          |
|         v                                            |  • utils/auditLog.js (NEW) |
|     [RSVP.js]                                        |                            |
|                                                      | Linked Tests (1):          |
|  Legend:                                             |  • backend/tests/api.test  |
|  [Amber] Modified   [Green] Added   [--] New Edge    |                            |
|                                                      | [Open Diff]  [Ask Chat]    |
+------------------------------------------------------+----------------------------+
```

---

## 6. Implementation Milestones

| Phase | Scope | Duration | Exit Criteria |
| --- | --- | :---: | --- |
| **Milestone 1: Local Delta Engine** | Watch dirty VS Code buffers + `git status`; run `web-tree-sitter` to extract symbol/import deltas into an in-memory overlay map. | 2 weeks | Unit tests pass for JS/TS/Python add/modify/delete & syntax-error fallback. |
| **Milestone 2: Graph & Function UI** | Add `"Include Working Tree"` toggle, Amber/Emerald/Rose node badges, dashed delta edges, and Blast-Radius Drawer to WebView. | 2 weeks | Smooth rendering on 500-node graph; `Open Diff` and `Ask Chat` actions wired. |
| **Milestone 3: Branch Mode & QA** | Add `HEAD vs defaultBranch` comparison, telemetry (local-only), and regression tests across Windows/macOS/Linux. | 1 week | Zero P0/P1 bugs; < 800 ms parse latency verified on benchmark repo. |

---

## 7. Success Metrics & Acceptance Criteria

### Success Metrics (KPIs)
- **Adoption:** ≥ 45% of weekly active Graph users keep `"Include Working Tree"` enabled.
- **Engagement:** ≥ 25% increase in **CodeZero: Graph** / **Functions** opens per active coding session.
- **Quality:** < 1% WebView crash/parse-error rate on dirty buffers; median overlay latency ≤ 500 ms.

### Acceptance Criteria
1. Editing a function or adding an `import`/`require` in an uncommitted file updates its node badge and edge in **CodeZero: Graph** within 1 second of save without requiring a Git commit or manual re-index.
2. Toggling `"Include Working Tree"` OFF immediately restores the pure committed graph snapshot.
3. Selecting a modified node displays accurate direct callers, downstream dependencies, and matching test files matching `git diff` and actual source imports.
4. Introducing a temporary syntax error in an open file does not break the graph; fixing the syntax error restores live delta edges automatically.
5. Network inspection / `Output → CodeZero` confirms zero uncommitted file contents are transmitted to external servers.
