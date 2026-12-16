# PRIME Admin 3 — Grant Writer Production Architecture

Reference summary of the **target production system** in PRIME Admin 3 (Vue 3.4 + Vuetify 3 + Tailwind `tw-` + Laravel 11 + Horizon). This prototype exists to validate UX, interactions, and guardrails for this build-out — do not implement backend/API code in this Nuxt 3 prototype, but keep prototype UI and data structures aligned with these contracts.

---

## 1. Core Approach: Single-Source Structured AST → Direct OpenXML

The canonical document source of truth is **TipTap JSON (ProseMirror AST)** — never raw HTML and never flat text strings.

- **Rejected approaches:**
  - *Pure HTML-to-DOCX:* Word's OpenXML does not understand web CSS (flexbox, grid, nested margins), causing broken tables, stripped borders, and manual cleanup.
  - *Fill-in-the-blanks `.docx` bookmarks:* Too rigid for dynamic grant structures (e.g., QI vs. Escape Room vs. Live Symposium) where writers add/reorder callouts, partner grids, and sub-headings.
  - *Microsoft Graph / Word Online embeds:* High licensing overhead, breaks Admin 3 ecosystem integration, and prevents enforcing mandatory compliance lock-outs.

### A. Frontend — Admin 3 (Vue 3.4 + TipTap)

The editor constrains writer input to a deterministic schema that maps 1:1 to Word styles:

- **Print Canvas:** Fixed-width `8.5" × 11"` visual container (`tw-w-[816px] tw-min-h-[1056px] tw-bg-white`) using **Carlito** (free, metric-compatible with Microsoft Calibri) so browser line breaks closely mirror Word. UX explicitly sets expectations that the web canvas is an approximate structural preview and Microsoft Word calculates final pagination on export.
- **Custom TipTap Nodes:** Strictly typed schemas for specialized grant elements:
  - `ProposalCoverPage` (structured titles, dates, partner grid arrays)
  - `CalloutBox` / `targetCallout` (constrained to PRIME brand colors)
  - `FacultyQuote` / `facultyQuote` (pre-structured speaker quote + attribution + headshot)
  - `GrantImage` / `grantImage` (image ID, alt, caption)
  - `ProgramComponentsTable` / `programComponentsTable` (fixed rows driven by wizard components)
  - `PageBreak` / `pageBreak` (non-editable page-break band)
- **Strict Template-Level Locking (Transaction Filters):** Content lock status is configured at template creation, and required/optional sections are chosen before draft generation. Locked boilerplate is held by reference; an editor-level transaction filter rejects text edits and deletions while allowing moves (no writer-side unlock toggle in the editor).
- **Boilerplate Versioning (`Use Latest`):** Locked sections configured as `Use Latest` pin their resolved boilerplate version at draft generation time. If compliance updates the master text later, the editor shows a **"Newer Version Available"** badge so the writer can manually choose to sync.

### B. Backend — Laravel 11 API (Direct OpenXML Compiler)

The official backend export path replaces third-party abstractions like PHPWord with direct XML compilation:

- **Master Template (`.dotx`):** A pristine, body-empty Word template stored in private AWS S3 holding PRIME's official Word Style IDs (`PRIME Heading 1`, `PRIME Callout`, `PRIME Table Grid`, `PRIME Cover Page`), `theme1.xml`, margins, headers, and footers.
- **Horizon Worker (`ZipArchive` + `XMLWriter`):** On export, Admin 3 sends the TipTap JSON AST over the VPN boundary. A queued Horizon job copies the master `.dotx`, opens it via PHP `ZipArchive`, and streams the AST through `XMLWriter` to emit raw WordprocessingML (`<w:pStyle>`, `<w:tbl>`, etc.) directly into `word/document.xml` without touching other template files.
- **Compliance Enforcement:** The backend compiler rejects or overrides unauthorized edits to protected boilerplate blocks before generating the `.docx`.

### C. Data Integrity, Concurrency & Async AI Generation

- **Template Version Tracking:** Drafts record `template_version_id` at creation so master template edits do not silently cascade into in-progress drafts.
- **Optimistic Locking (`HTTP 409`):** TipTap document state carries a monotonically increasing version integer; save conflicts return `409 Conflict` and prompt the writer to reload the latest state.
- **Async AI Generation:** Generating up to 20 sections runs asynchronously. The API immediately returns a Job ID, and the frontend subscribes via WebSockets / AppSync (or Laravel Echo) for per-section statuses (`queued`, `generating`, `ready`, `failed`). Failed sections can be retried individually via **Regenerate**.

---

## 2. Historical Grant Lifecycle (Library Contextual Actions)

Each historical grant row in `/library` exposes a three-dot (`⋮`) menu with four actions. Production Laravel 11 enforces these database and storage contracts (simulated in-memory in the prototype):

1. **Review sections (Remapping & Inline Section Creation):**
   - Remapping a snippet from Section A → Section B updates the snippet's section foreign key and recalculates aggregate sample counts (`n`) across both sections in a single transaction.
   - If remapping the last active snippet out of Section A leaves `remaining_active_snippets = 0`, Section A is soft-retired (`archived = true`) rather than hard-deleted, preserving `H1`/`H2`/`H3` hierarchy metadata.
   - Creating an inline section whose name matches a retired section (case-insensitive) reactivates the existing record (`archived = false`, `n = 1`) instead of creating a duplicate.
   - Unsaved edits in `SectionReviewDrawer.vue` trigger a dirty-state discard confirmation before closing.

2. **Download `.docx`:**
   - Streams the original uploaded `.docx` from private object storage (S3) with its original filename. (Prototype returns the session-uploaded `File` or synthesizes a `.docx` Blob for seeded grants.)

3. **Re-index document (Full Re-ingestion & Atomic Reconciliation):**
   - Requires explicit confirmation warning that re-indexing reprocesses from scratch and overwrites manual section remappings.
   - Mutating row actions (`Review sections`, `Re-index document`, `Remove from library`) are disabled while re-indexing runs.
   - Re-runs the ingestion/LLM pipeline against the stored `.docx`, revalidates snippets against the *current* active taxonomy, and atomically swaps snippet allocations and aggregate `n` counts on completion (keeping existing counts intact during Stages 1–3).

4. **Remove from library (Soft-Delete & Cascading `n = 0` Retirement):**
   - Destructive confirmation dialog displays exact impact counts (snippets to archive + unique sections dropping to `n = 0`).
   - Soft-archives the grant (`archived = true`, `archived_at`), child snippets, and `pastGrants` index entry. Archived snippets are excluded from `activeSectionLibrary`, new templates, passage estimation, and RAG retrieval. Existing drafts keep their copied text.
   - Subtracts the grant's exact per-section snippet contribution (handling multi-snippet contributions from the same grant). Any section hitting `0` is soft-retired in both `sectionLibrary` and `taxonomy` (`archivedItems`), cascading upward if retiring children leaves an empty parent.
   - Previously saved templates referencing a retired section never crash: `SectionConfigPane.vue` shows a non-blocking `0 active library samples · Source archived` warning banner with one-click **Replace section** or **Leave Blank**, and retrieval falls back to `tier: 'none'`.
