# PRIME Grant Writer Prototype — Project Context

Living map for this Nuxt 3 interactive prototype. Update this file when routes, stores, utilities, or scenario behavior change. For the target Admin 3 production architecture (TipTap AST → Direct OpenXML, concurrency, and DB lifecycle contracts), see `docs/production-architecture.md`. For detailed business rules and the Laravel API contract, see `IMPLEMENTATION.md` (Sections 8–9).

## Invariants

- **Stack:** Nuxt 3 (`ssr: false`), Vue 3 `<script setup lang="ts">`, strict TypeScript (no `any`), Pinia, Tailwind CSS, TipTap, `docx` (client-side `.docx` export), Vitest. Static build via `npm run generate` → `.output/public` (with `404.html` SPA fallback and `.nojekyll`).
- **In-memory only:** No backend, no API client, no `localStorage` persistence. All domain state lives in Pinia memory for the active session; navigating across tabs preserves state, while a hard refresh (`F5` / `Ctrl+R`) resets cleanly to the active scenario seed (`?scenario=empty|full`).
- **Timer hygiene:** Every `setTimeout` / `setInterval` must be registered through `usePrototypeStore().registerTimeout` / `registerInterval` so switching scenarios or resetting calls `cancelAllTimers()` and prevents leaked async work.
- **Two scenarios:**
  - `empty` (**Day 0 — No Files**): 0 grants, 0 templates, 0 drafts, 0 section headings, 0 images, empty learned taxonomies, and `sectionTypeCategories: []` so Upload #1 flags 100% of extracted sections as `Needs review`. The 23 master Program Components remain seeded so Wizard Step 3 works immediately.
  - `full` (**Full Library — Active Production**): 8 grants, 17 baseline section types, 7 templates, 30+ Section Library headings, 7 drafts (`Generating` / `Drafting` / `Exported`), and 8 indexed images.
- **Dynamic Section Matching & TOC Hierarchy (`utils/sectionMatcher.ts`, `stores/taxonomy.ts`):** Every ingested grant matches dynamically against `useTaxonomyStore().allSectionTypes`. In `SectionReviewDrawer.vue`, section type and category are unified: existing sections are read-only, new sections can be renamed inline, and **Save mappings** commits them in TOC order (`H1` → `H2` → `H3`) into `taxonomyStore` and `templatesStore.sectionLibrary`. Manually reviewed sections remain in `NEEDS REVIEW (0)` as `Matched` rather than moving to `AUTO-MATCHED`.
- **Toast + Bell Notification Center:** Async completions (grant ingestion, draft generation) trigger both a drawer-aware bottom-right toast (`GwToast.vue`) and a persistent top-bar Bell feed (`NotificationBell.vue`) with explicit `auto-matched` / `need review` counts and cross-tab `Review sections` routing preserving `?scenario`.
- **Archived reference:** `_claude-export/` is the original static HTML/CSS/JS prototype — do not edit it.

## Routes

- `/` (`pages/index.vue`, `layouts/default.vue`): Scenario Launcher (Day 0 Empty vs. Full Library).
- `/drafts` (`pages/drafts/index.vue`, `layouts/grant-writer.vue`): Drafts directory (default tab for Full Library).
- `/drafts/new` (`pages/drafts/new.vue`): 4-step Drafting Wizard + async Generation Progress.
- `/drafts/[id]/edit` (`pages/drafts/[id]/edit.vue`): Web Assemble Editor (`816px` Carlito print canvas, TipTap sections, Cover blocks, Page breaks, Locked sections, Selection AI Assist, Regenerate drawer, Insert blocks, Image Library, Program Components table, real `.docx` export).
- `/library` (`pages/library.vue`): Grant Library, 2-step Upload Dialog (3 sample `.docx` presets + real `.docx` drop), 4-stage inline ingestion progress, Section Review Drawer.
- `/templates` (`pages/templates/index.vue`): Templates directory.
- `/templates/new` & `/templates/[id]` (`pages/templates/new.vue`, `pages/templates/[id].vue`): Template Builder (hierarchical H1/H2/H3 outline, Section Library Browser, 4 automation rules).

## Stores (`stores/`)

- `usePrototypeStore` (`prototype.ts`): Active scenario, seed hydration, reset, timer registry, 30 QA presets.
- `useTaxonomyStore` (`taxonomy.ts`): Controlled taxonomies, `recentlyAdded` NEW tags, `sectionTypeCategories`, staged `NEW` commit helper.
- `useLibraryStore` (`library.ts`): Historical grants, 4-stage ingestion simulation, re-index & soft-delete lifecycle, Section Review Drawer state, Day-0 → Day-1 propagation.
- `useTemplatesStore` (`templates.ts`): Templates, Section Library headings, `pastGrants` / `pastGrantText`, Template Builder state.
- `useDraftsStore` (`drafts.ts`): Drafts directory, Wizard state, Image Library, Web Assemble Editor state + `.docx` export.
- `useNotificationsStore` (`notifications.ts`): Bottom-right drawer-aware toast + persistent Bell Notification Center feed.
- `useConfirmStore` (`confirm.ts`): Destructive confirmation dialog.

## Key Utilities & Data

- `utils/sectionMatcher.ts`: Dynamic section-heading matching against active taxonomy.
- `utils/outlineTree.ts`: Pure flat-list H1/H2/H3 outline helpers (`blockEnd`, `normalize`, `moveBlock`, sibling navigation).
- `utils/taxonomyGuard.ts`: `cleanFormat` TA/disease-agnostic guardrail for Program Formats.
- `utils/wizardAiPass.ts` & `utils/wizardValidation.ts`: Simulated AI component suggestions and step validation.
- `utils/exportDocx.ts`: Client-side `.docx` generation via `docx`.
- `data/seedEmpty.ts`, `data/seedFull.ts`, `data/sampleUploads.ts`: Scenario seeds and 3 selectable sample `.docx` upload presets.
- `tests/`: Vitest unit tests (`scenarioEngine.spec.ts`, `domainHelpers.spec.ts`, `sectionMatcher.spec.ts`).

## Verification Commands

```bash
npm run typecheck
npm test
npm run generate
```
