# PRIME Grant Writer Prototype — Project Context

Living map for this prototype. Update this file when routes, stores, or scenario behavior change.

## Invariants

- Nuxt 3, `ssr: false`, strict TypeScript, Vue 3 `<script setup lang="ts">`, Pinia, Tailwind CSS, TipTap. Static site via `npm run generate` → `.output/public` (including `404.html` SPA fallback and `.nojekyll`).
- No server and no API client. All domain data lives purely in **Pinia in-memory session state** (no `localStorage` persistence). Navigating across tabs preserves all uploaded grants, renamed section types, templates, drafts, and Bell notifications; a browser hard refresh (`F5` / `Ctrl+R`) resets cleanly back to the active scenario seed (`?scenario=empty|full`).
- Two interactive scenarios:
  - `empty`: **First Deployed (Day 0 — No Files)**. 0 grants, 0 templates, 0 drafts, 0 section headings, 0 images, empty learned taxonomies, and **0 known section types** (`sectionTypeCategories: []`), so Upload #1 flags 100% of extracted sections for confirmation/custom naming in the Review Sections Drawer. The 23 master Program Components remain seeded so Wizard Step 3 works immediately.
  - `full`: **Full Library (Active Production)**. Pre-populated with 8 grants, 17 baseline section types, 7 templates, 30+ Section Library headings, 7 drafts (`Generating`/`Drafting`/`Exported`), and 8 indexed images.
- **Dynamic Section Matching & TOC Hierarchy (`utils/sectionMatcher.ts`, `stores/taxonomy.ts`):** Every ingested grant is matched dynamically against `useTaxonomyStore().allSectionTypes` (0 matched on Day-0 Upload #1; exact/synonym/partial/new matching on Day-0 Upload #2+ and Full Library). In `SectionReviewDrawer.vue`, section type and category are unified—existing sections are read-only, new sections can be renamed inline, and a single **Save mappings** button commits them in Table-of-Contents (`H1` → `H2` → `H3`) order (new `H2`/`H3` under parent `H1`; new `H1` inserted right after the nearest known anchor `H1`) into `taxonomyStore` and `templatesStore.sectionLibrary`. Manually reviewed sections stay in `NEEDS REVIEW (0)` as `Matched` rather than moving into `AUTO-MATCHED`.
- **Bottom-Right Toast + Bell Notification Center:** Async completions (grant ingestion and draft generation) trigger both a drawer-aware bottom-right toast (`GwToast.vue`) and a persistent top-bar Bell feed (`NotificationBell.vue`) reporting explicit `auto-matched` and `need review` counts, with cross-tab `Review sections` routing that preserves `?scenario`.
- Switching scenarios or resetting invokes `usePrototypeStore().cancelAllTimers()` so no in-flight ingestion, generation, AI scan, assist, regenerate, lookup, or upload timer can leak across scenarios.
- `_claude-export/` preserves the original static HTML/CSS/JS prototype for side-by-side reference. `IMPLEMENTATION.md` at root is the Laravel 11 / Admin 3 engineering handoff spec.

## Routes

- `/` (`pages/index.vue`, `layouts/default.vue`): Backstage-style Scenario Launcher (Day 0 Empty vs. Full Library cards).
- `/drafts` (`pages/drafts/index.vue`, `layouts/grant-writer.vue`): Drafts directory (default tab for Full Library).
- `/drafts/new` (`pages/drafts/new.vue`): 4-step Drafting Wizard + async Generation Progress.
- `/drafts/[id]/edit` (`pages/drafts/[id]/edit.vue`): Web Assemble Editor (TipTap sections, Cover blocks, Page breaks, Locked sections, Selection AI Assist, Regenerate drawer, Insert blocks, Image Library, Program Components table, real `.docx` export).
- `/library` (`pages/library.vue`): Grant Library, 2-step Upload Dialog (3 sample `.docx` presets + real `.docx` drop), 4-stage inline ingestion progress, Section Review Drawer.
- `/templates` (`pages/templates/index.vue`): Templates directory.
- `/templates/new` & `/templates/[id]` (`pages/templates/new.vue`, `pages/templates/[id].vue`): Template Builder (hierarchical H1/H2/H3 outline, Section Library Browser, 4 automation rules).

## Stores

- `usePrototypeStore` (`stores/prototype.ts`): Active scenario, persistence hydration/save, reset, timer registry, QA preset launcher.
- `useTaxonomyStore` (`stores/taxonomy.ts`): Controlled taxonomies, `recentlyAdded` NEW tags, `sectionTypeCategories`, commit helper for staged `NEW` values.
- `useLibraryStore` (`stores/library.ts`): Historical grants, 4-stage ingestion simulation, Section Review Drawer state, live Day-0 → Day-1 propagation.
- `useTemplatesStore` (`stores/templates.ts`): Templates, Section Library headings, `pastGrants`, `pastGrantText`, Template Builder state.
- `useDraftsStore` (`stores/drafts.ts`): Drafts directory, Wizard state, Image Library, Web Assemble Editor state + `.docx` export.
- `useNotificationsStore` (`stores/notifications.ts`): Bottom-right drawer-aware toast + persistent in-memory Bell Notification Center feed with unread counts and cross-tab actions.
- `useConfirmStore` (`stores/confirm.ts`): Destructive confirmation dialog.

## Production Architecture Alignment: Single-Source Structured AST → Direct OpenXML

- **Single source of truth (TipTap JSON AST):** In production, the Web Assemble Editor persists structured TipTap JSON AST rather than raw HTML, using strict custom nodes (`targetCallout`, `facultyQuote`, `grantImage`, `programComponentsTable`, `pageBreak`) so every section and block has a deterministic schema.
- **Direct OpenXML compilation (`.dotx` + `ZipArchive` / `XMLWriter`):** On `.docx` export, the Laravel backend compiles the TipTap JSON AST directly into PRIME's master `.dotx` template using `ZipArchive` and `XMLWriter`—preserving corporate Word styles, headers/footers, and custom tables without lossy HTML-to-Word conversion.
- **8.5" × 11" Print Canvas (`816px` × `min-height: 1056px`) & Carlito Metrics:** The editor renders inside a fixed-width `816px` white print canvas using `Carlito` (Google Font metric-compatible with Microsoft Calibri, falling back cleanly) so line wrapping closely mirrors Word, while communicating clearly that final pagination is calculated by Microsoft Word on export.
- **Strict Template-Level Locking & `Use Latest` Version Pinning:** Content locking is strictly controlled at the template level (`Locked by template · not editable`; no writer-side unlock toggle in the editor). Sections configured with `Use Latest` pin their resolved boilerplate version at draft generation time so subsequent library uploads do not silently mutate an in-progress draft.
