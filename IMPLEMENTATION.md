# Grant Writer: Implementing the Prototype in Vue (Admin 3)

This guide explains how to turn the HTML/CSS/JS prototype in this folder into production code in **Admin 3**. It is written for a developer, or for Cursor's agent, working in the Admin 3 frontend and Laravel API.

- **Admin 3 frontend:** Vue 3.4, Vite, TypeScript, Pinia, Vuetify 3, Tailwind 3 with the `tw-` prefix.
- **Admin 3 API:** Laravel 11.

> **Rule for Cursor:** treat the prototype as the source of truth for **layout, copy, states and interactions**. Do **not** copy its framework code (`js/core/gw.js`). Rebuild each screen as Vue single-file components using the mapping below.

---

## 1. Run the prototype

1. Open `index.html` in Chrome. No build step and no server are needed.
2. The **Screens** button (bottom-left) jumps to every state from the design canvas. It is prototype-only, so don't port it.
3. All data is mock data in `js/data/*.js`. Every AI result is simulated with timers and placeholder text.

---

## 2. Prototype → Vue concept map

| Prototype | Vue 3 / Admin 3 equivalent |
|---|---|
| `GW.component(name, { state, actions, render })` | One SFC with `<script setup lang="ts">`. `state` becomes `reactive()`/`ref()` or a Pinia store. `actions` become functions. `render` becomes `<template>`. |
| ``html`...` `` template strings | The `<template>` block |
| `${on('click', 'Comp.action', arg)}` | `@click="action(arg)"` |
| `${attr('disabled', cond)}` | `:disabled="cond"` |
| `inst.set({...})` + `GW.refresh()` | Automatic Vue reactivity |
| `data-keep="key"` + `GW.keep()` on contentEditable regions | A TipTap editor bound with `v-model` / `editor.getJSON()` |
| `inst.after()` / `inst.every()` timers | Real API calls plus Pusher events. Timers exist only to fake async work. |
| `GW.go('#/...')`, `GW.route(...)` | `vue-router` with `router.push()` |
| `GW.toast(msg, { kind, undo, action })` | `useNotificationsStore().push(...)` rendered by `<GwToast>` (`v-snackbar location="top right"`) |
| `GW.confirm(title, body, label, fn)` | `useConfirm()` composable plus `<GwConfirmDialog>` |
| `GW.data.*` | Laravel API responses (section 9) |
| `css/tokens.css` | Vuetify theme plus Tailwind `theme.extend` (section 4) |
| `js/core/icons.js` | `<v-icon>` with MDI icons (section 4.3) |

Each prototype file begins with a header comment naming its target Vue file(s), API endpoint(s) and store. **Read that header first.**

---

## 3. Suggested Admin 3 folder structure

```
src/modules/scientific-affairs/grant-writer/
  router.ts
  types.ts
  api/                 grants.ts, taxonomies.ts, templates.ts, sectionLibrary.ts, drafts.ts, images.ts
  stores/              grantLibrary.ts, uploadGrant.ts, templateBuilder.ts, draftWizard.ts, draftEditor.ts, notifications.ts
  composables/         useConfirm.ts, useTaxonomyGuard.ts (cleanFormat), useEcho.ts
  layouts/             GrantWriterLayout.vue           (title + Drafts | Library | Templates tab bar)
  views/
    DraftsView.vue  DraftWizardView.vue  DraftEditorView.vue
    LibraryView.vue TemplatesView.vue    TemplateBuilderView.vue
  components/
    shared/     GwToast.vue  GwConfirmDialog.vue  InfoTip.vue  NewBadge.vue  StatusDot.vue
    library/    GrantLibraryTable.vue  IngestionProgress.vue  UploadGrantDialog.vue  UploadStepDocument.vue
                UploadStepMetadata.vue  TaxonomyAutocomplete.vue  TaxonomyCombobox.vue  SectionReviewDrawer.vue  SectionReviewCard.vue
    templates/  TemplateDetailsCard.vue  SectionOutline.vue  SectionOutlineRow.vue  SectionLibraryBrowser.vue
                SectionConfigPane.vue  RulePicker.vue  RuleAiDraft.vue  RuleUseLatest.vue  RuleUseSpecific.vue
                RuleLeaveBlank.vue  TagFilterRows.vue  PastGrantPreview.vue
    drafts/     DraftsTable.vue  WizardStepper.vue  WizardFoundation.vue  WizardCoreConcept.vue  WizardComponents.vue
                ComponentPicker.vue  PartnerCombobox.vue  ConferenceFetch.vue  WizardReview.vue  DraftSummaryRail.vue
                GenerationProgress.vue
    editor/     DraftHeader.vue  DraftToc.vue  EditorToolbar.vue  DraftDocument.vue  DraftSection.vue  CoverBlocks.vue
                ProgramComponentsTable.vue  SelectionBubble.vue  AiAssistPopover.vue  RegenerateSectionPanel.vue
                ImageLibraryDialog.vue  nodes/ (TargetCalloutNode.ts/.vue, FacultyQuoteNode.ts/.vue, GrantImageNode.ts/.vue, PageBreakNode.ts)
```

### 3.1 Prototype file → Vue file

| Prototype file | Vue file(s) |
|---|---|
| `components/shared/AppShell.js` | Existing Admin 3 layout + `GrantWriterLayout.vue` (title + tab bar only) |
| `components/shared/Toast.js` | `stores/notifications.ts` + `GwToast.vue` |
| `components/shared/ConfirmDialog.js` | `useConfirm.ts` + `GwConfirmDialog.vue` |
| `components/library/GrantLibrary.js` | `LibraryView.vue`, `GrantLibraryTable.vue`, `IngestionProgress.vue` |
| `components/library/UploadDialog.js` | `UploadGrantDialog.vue`, `UploadStepDocument.vue`, `UploadStepMetadata.vue`, `stores/uploadGrant.ts` |
| `components/library/TaxonomyField.js` | `TaxonomyAutocomplete.vue` (single), `TaxonomyCombobox.vue` (multi) |
| `components/library/SectionReviewDrawer.js` | `SectionReviewDrawer.vue`, `SectionReviewCard.vue` |
| `components/templates/TemplateDirectory.js` | `TemplatesView.vue` |
| `components/templates/TemplateBuilder.js` | `TemplateBuilderView.vue`, `TemplateDetailsCard.vue`, `SectionOutline.vue`, `stores/templateBuilder.ts` |
| `components/templates/SectionLibraryBrowser.js` | `SectionLibraryBrowser.vue` |
| `components/templates/SectionConfig.js` | `SectionConfigPane.vue`, `RulePicker.vue`, `Rule*.vue`, `PastGrantPreview.vue` |
| `components/templates/TagFilterRows.js` | `TagFilterRows.vue` (+ `matchPastGrants` / `estimatePassages` become API calls) |
| `components/drafts/DraftsDirectory.js` | `DraftsView.vue`, `DraftsTable.vue` |
| `components/drafts/DraftWizard.js` | `DraftWizardView.vue` + `Wizard*.vue`, `DraftSummaryRail.vue`, `GenerationProgress.vue`, `stores/draftWizard.ts` |
| `components/drafts/ComponentPicker.js` | `ComponentPicker.vue` |
| `components/drafts/DraftEditor.js` | `DraftEditorView.vue`, `DraftHeader.vue`, `DraftToc.vue`, `EditorToolbar.vue`, `DraftDocument.vue`, `DraftSection.vue`, `CoverBlocks.vue`, `SelectionBubble.vue`, `AiAssistPopover.vue`, `stores/draftEditor.ts` |
| `components/drafts/EditorBlocks.js` | `nodes/TargetCalloutNode`, `nodes/FacultyQuoteNode`, `nodes/GrantImageNode` (TipTap NodeViews) |
| `components/drafts/ProgramComponentsTable.js` | `ProgramComponentsTable.vue` |
| `components/drafts/ImageLibraryDialog.js` | `ImageLibraryDialog.vue` |
| `components/drafts/RegeneratePanel.js` | `RegenerateSectionPanel.vue` |
| `components/dev/ScreenPicker.js` | **Do not port** |

---

## 4. Design tokens

All values are in `css/tokens.css` and follow the Prime Admin 3 design system.

### 4.1 Vuetify theme

```ts
// plugins/vuetify.ts (extend the existing Admin 3 theme; do not replace it)
colors: {
  primary: '#1976D2', 'primary-darken-1': '#1147A1',
  success: '#2E7D32', error: '#D32F2F', warning: '#ED6C02', info: '#1976D2',
  'surface-variant': '#FAFAFA',
}
```

### 4.2 Tailwind (prefix `tw-`)

```js
theme: { extend: {
  colors: {
    'gw-primary-50': '#EEF5FC', 'gw-primary-700': '#1147A1',
    'gw-warning-bg': '#FFF4E5', 'gw-warning-ink': '#663C00', 'gw-success-bg': '#E8F5E9',
    'gw-ink': '#212121', 'gw-ink-2': '#424242', 'gw-ink-3': '#616161', 'gw-muted': '#666666',
  },
  boxShadow: { 'gw-menu': '0 5px 5px -3px rgba(0,0,0,.2),0 8px 10px 1px rgba(0,0,0,.14),0 3px 14px 2px rgba(0,0,0,.12)' },
  fontFamily: { title: ['Inter', 'Roboto', 'sans-serif'] },
}}
```

### 4.3 Conventions

- **Fonts:** Roboto for body text. Inter, uppercase, for modal and drawer titles.
- **Tab bar:** solid blue (`primary`). The active tab uses `#1147A1`.
- **Toasts:** top-right, fly in from the right, 5 s. Ingestion-complete toasts stay 9 s and carry an action.
- **NEW badge:** orange (`#ED6C02`) for staged taxonomy values. A blue tonal "NEW" marks freshly added rows.
- **Icons (prototype name → MDI):** `sparkle`→`mdi-creation`, `refresh`→`mdi-sync`, `lock`→`mdi-lock-outline`, `pencil`→`mdi-pencil-outline`, `info`→`mdi-information-outline`, `kebab`→`mdi-dots-vertical`, `drag`→`mdi-drag`, `target`→`mdi-bullseye-arrow`, `quote`→`mdi-format-quote-open`, `image`→`mdi-image-outline`, `puzzle`→`mdi-puzzle-outline`.

### 4.4 Vuetify component choices

| UI | Vuetify |
|---|---|
| Buttons | `v-btn` (`variant="flat"` primary, `"outlined"`, `"text"`) |
| Underlined fields (upload dialog) | `v-text-field` / `v-autocomplete` / `v-combobox` with `variant="underlined"` |
| Outlined fields (builder, wizard) | the same components with `variant="outlined" density="compact"` |
| Chips | `v-chip` (`closable` for removable values) |
| Segmented filters | `v-btn-toggle` (`mandatory`, rounded) |
| Toggles | `v-switch` (`inset`, `color="primary"`) |
| Tables | `v-data-table` (or `v-table` for simple lists) |
| Menus | `v-menu` + `v-list`. Vuetify handles click-away, so drop the prototype's `.click-away` layer. |
| Dialogs | `v-dialog` (`max-width` 900 upload, 1040 image library, 480 confirm) |
| Drawers | `v-navigation-drawer location="right" temporary` (760 section review, 520 regenerate) |
| Tooltips (ⓘ) | `v-tooltip location="top"` on an `v-icon` that can take focus (`tabindex="0"`) |
| Progress | `v-progress-linear` |
| Stepper | Custom: the visual is simpler than `v-stepper`. Reuse `WizardStepper.vue` for the 2-step upload stepper. |

---

## 5. Routes

```ts
{ path: '/scientific-affairs/grant-writer', component: GrantWriterLayout, redirect: { name: 'gw-drafts' }, children: [
  { path: 'drafts',          name: 'gw-drafts',          component: DraftsView },        // default tab
  { path: 'drafts/new',      name: 'gw-draft-new',       component: DraftWizardView },
  { path: 'drafts/:id/edit', name: 'gw-draft-edit',      component: DraftEditorView },
  { path: 'library',         name: 'gw-library',         component: LibraryView },
  { path: 'templates',       name: 'gw-templates',       component: TemplatesView },
  { path: 'templates/new',   name: 'gw-template-new',    component: TemplateBuilderView, props: { mode: 'new' } },
  { path: 'templates/:id',   name: 'gw-template-edit',   component: TemplateBuilderView },
]}
```

- **Drafts is the default tab.**
- Every route checks permissions (Spatie). Super admins bypass the checks through `Gate::before`.

---

## 6. TypeScript types (`types.ts`)

```ts
export type FundingStatus = 'Approved' | 'Rejected'
export interface TaxonomyValue { id?: string; name: string; isNew: boolean; matchNote?: string }   // matchNote → ⓘ tooltip
export interface Grant {
  id: string; title: string; fileName: string; therapeuticArea: string; diseaseState: string
  programFormats: string[]; supporters: string[]; fundingStatus: FundingStatus; ingestedAt: string
  ingestion?: { stage: 0 | 1 | 2 | 3; label: string } | null      // present while the Horizon job runs
  sectionSummary?: { total: number; needsReview: number }
}
export interface GrantSection {
  id: string; level: 1 | 2 | 3; heading: string; excerpt: string
  sectionType: string | null; grouping: string; needsReview: boolean; reviewNote?: string; confirmed: boolean
}
export interface SectionTypeCategory { grouping: string; types: string[] }

export type SectionRule = 'ai' | 'latest' | 'specific' | 'blank'
export type TagDim = 'ta' | 'disease' | 'component' | 'supporter' | 'partner'
export interface TemplateSection {
  id: string; title: string; level: 1 | 2 | 3; rule: SectionRule
  prompt: string; note: string; required: boolean; lockEdit: boolean
  filters: Partial<Record<TagDim, string[]>> | null; grantId: string | null   // grantId only for 'specific'
}
export interface Template { id: string; name: string; therapeuticArea: string; diseaseState: string; programFormat: string; sections: TemplateSection[]; updatedAt: string; updatedBy: string }
export interface PastGrantMatch { id: string; title: string; ingestedAt: string; status: FundingStatus; tags: Record<TagDim, string[]>; sectionText?: string }

export type DraftStatus = 'Generating' | 'Drafting' | 'Exported'
export interface ProgramComponent { id: string; category: 'live' | 'digital' | 'poc' | 'data'; label: string; description: string; evaluationRules: string[] }
export interface ComponentSuggestion { componentId: string; reason: string }
export interface DraftSectionDoc { key: string; title: string; level: 1 | 2 | 3; kind: 'ai' | 'latest' | 'blank' | 'component' | 'group' | 'cover'; locked: boolean; content: object /* TipTap JSON */; sourceTag?: string; sources?: number }
export interface ProgramComponentsTable { rows: { componentId: string; typeLabel: string; source: string; content: object; dates: string; estLearners: string }[]; audiencePrimary: string; audienceSecondary: string; totalBudget: string }
```

---

## 7. Pinia setup stores

| Store | State | Actions |
|---|---|---|
| `grantLibrary` | `grants`, `ingesting: Record<id, stage>` | `fetch()`, `remove(id)`, `reindex(id)`, `download(id)`, `subscribe(id)` (Echo) |
| `uploadGrant` | `step`, `file`, `uploadProgress`, `scanStage`, `form` (title, ta, disease, formats[], supporters[], status), `fmtWarning` | `upload(file)`, `setTa()`, `addFormat(raw)` (runs `cleanFormat`), `renameChip()`, `swapToExisting()`, `ingest()` |
| `templateBuilder` | `template`, `sections`, `activeId`, `browse`, `collapsed`, `dirty` | `load(id)`, `patchActive()`, `add/addSub/duplicate/remove/move(block)`, `save()` |
| `draftWizard` | `foundation`, `conceptHtml`, `components`, `aiPicks`, `partners`, `conference`, `optOff` | `suggestComponents()`, `fetchConference(url)`, `generate()` |
| `draftEditor` | `draft`, `sections`, `blocks`, `componentsTable`, `saveState`, `regen`, `assist` | `load(id)`, `save()` (debounced autosave), `export()`, `assist()`, `regenerate()` |
| `notifications` | `current` | `push(msg, opts)`, `dismiss()` |

### 7.1 Outline tree helpers

The Template Builder stores sections as a **flat ordered list** with `level`. Port these helpers unchanged from `TemplateBuilder.js` into `stores/templateBuilder.ts`:

- `blockEnd`: a section plus all its descendants.
- `normalize`: the first item is always H1, and a level can't jump more than +1.
- `prevSibling` / `nextSibling`
- `moveBlock`: dragging moves a section together with its subsections.

They are pure functions, so unit-test them.

---

## 8. Business rules to preserve

### Flow 1: Ingestion (user story "Upload historical grants")

1. **Two-step modal:** (1) Document & AI scan → (2) Metadata tags. Section review is **not** a step in the modal.
2. **Stage 1 scan:**
   - The AI reads the title page and executive summary.
   - It fills **Title**, a single-select **TA**, a single-select **Disease State** filtered by TA, multi-select **Program Format(s)** chips and multi-select **Supporter(s)** chips.
   - **Funding Status** defaults to **Approved**.
3. **Matching to existing records:** values are matched to existing taxonomy even when wording differs, e.g. "Hematologic Oncology" → Oncology. The reason appears only in an **ⓘ tooltip** next to auto-matched or auto-cleaned values, never as inline text.
4. **Unmatched values** are returned with `is_new: true` and shown with an orange **NEW** badge. The writer can:
   - rename a NEW chip by clicking it,
   - remove it,
   - pick an existing value,
   - for Disease State, use the one-click "Use '<similar existing>'" swap.
5. **Staging:** new values are committed to the master tables **only on Process & Ingest**. Cancelling discards them. The banner explains this.
6. **TA-agnostic guardrail:** program formats must never contain a TA or disease term. See `GW.data.cleanFormat` in `js/data/taxonomy.js`.
   - Apply it on scan, on manual add and on rename.
   - Show the warning: "Removed 'X'. Program formats can't include a therapeutic area or disease state."
   - **Enforce the same rule in Laravel validation.**
7. **Process & Ingest:**
   - The dialog closes immediately and the new row appears **at the top** of the Library.
   - The row shows a 4-stage inline progress bar: Splitting by heading hierarchy → Classifying sections into groupings → Matching sections to the library → Indexing chunks with inherited tags.
   - **The grant is live and usable immediately**, even if section review is skipped.
8. **Completion (Pusher):** shows a toast with a **Review sections** action. The row shows "15 sections · 3 need review · Review sections". The ⋮ menu also has **Review sections**.
9. **Section review drawer:**
   - Opens on **Needs review (n)**. **Auto-matched (n)** is the second filter.
   - Each card shows: heading, excerpt, status badge ("Needs review" amber / "Matched" green), **one** "Section type" dropdown grouped by category, and a Confirm button plus one plain-English helper line on flagged items.
   - **No** H1 tags and **no** match percentages.
   - Picking a section type sets its grouping behind the scenes (`groupOfSectionType`).
   - "+ Add '<heading>' as a new section type" creates a library section type.
   - Flagged cards stay in the list after you resolve them; their badge turns green.
10. **Inheritance:** every section chunk (in the database and Elasticsearch) inherits TA, Disease, Formats, Supporters and Funding Status.
11. **Out of scope:** Library search, TA filter pills and status filter pills. They have already been removed from the prototype.

### Flow 2: Templates

1. **Detail fields:** TA, Disease state and Program format carry an **Auto-updated** badge. Recently added values are tagged NEW.
2. **Adding sections:** sections come from the **Section Library**, which is built from headings in ingested grants. "Add Section" and ⋮ → "Add subsection" open the browser.
   - The browser filters by the template's TA and disease; "Show all areas" turns the filter off.
   - It has H1/H2/H3 level filters.
   - "Change" replaces the title but keeps the section's settings.
3. **Outline:**
   - H1 bold with a collapse caret; H2 indented 16px; H3 indented 32px and lighter.
   - A ⋮ menu offers Add subsection, Duplicate, Move up/down and Delete (delete has Undo).
   - Drag moves a section together with its subsections.
   - Limit: 50 sections.
4. **Rules (four only):**
   - **AI Draft:** prompt (max 2000 chars) plus variables `{Therapeutic Area} {Disease State} {Program Format} {Supporters}`, tag filters, and a passage estimate.
   - **Use Latest:** tag filters plus a **live preview** of the newest matching past grant's section. Nothing to pick.
   - **Use Specific:** tag filters plus a list of matching past grants (newest first). Picking one shows a lock confirmation ("locked to the text from X… will not update automatically") and a preview.
   - **Leave Blank:** optional guidance shown to the writer as placeholder text.
5. **Toggles:** **Required section** and **Lock editing in Drafts**. Locked sections are read-only in the editor.
6. **Needs setup:** an AI section without a prompt, or a Use Specific section without a grant, is flagged in the outline and counted in the header.

### Flow 3: Drafting

1. **Draft statuses:** `Generating → Drafting → Exported` only. Review happens outside the tool.
2. **Wizard Step 1:** templates are filtered by TA plus General templates.
3. **Wizard Step 2:** the core concept is required (word count shown, with hints).
4. **Wizard Step 3:**
   - **AI pre-selects components** (Section A, "Auto-detected" with a reason).
   - Unticking a component moves it to Section B. Section B lists the master components grouped in 4 categories as accordions; "Live" is open by default.
   - A removed AI pick shows "AI suggested · removed by you".
   - Evaluation rules are the union of the selected components' rules.
   - Partners combobox.
   - Conference URL → **Fetch Details** fills the name and dates. It shows success or error states.
5. **Wizard Step 4:** required sections are locked. Optional sections can be toggled; some auto-include, e.g. Clinical Case Challenges if that component is selected, or Partner Roles if partners exist.
6. **Generation:** async with progress stages. The user can leave the page; the draft appears in Drafts as Generating.
7. **Editor:**
   - **Header:** only **Save Draft** and **Export to .docx** (Export marks the draft Exported).
   - **Contents:** sticky TOC with rule icons and "To write" badges.
   - **Cover page:** cover blocks (header band, partners grid, awards list, TA conference logos, footer).
   - **Page breaks:** shown before key H1s as a grey band reading "Page break · Page N begins".
   - **Locked sections:** greyed out, marked "Locked by template · not editable".
   - **Selection bubble:** selecting text shows **AI Assist** (Make shorter / Make longer / Change tone ▾ / Fix grammar / free text). It rewrites in place, and Ctrl+Z undoes.
   - **Blank sections:** show "Draft this for me with AI" (the same popover in draft mode).
   - **Regenerate…** pill on AI sections opens a right panel: current text, instructions, quick chips, Generate → Try again / **Replace section** (with Undo).
   - **Insert ▾:** Target Callout, Faculty Quote (headshot upload), Image. Each block has a toolbar with **Ask AI** and Delete (Undo).
   - **Image Library:** semantic search over AI metadata (description, section, alt text, tags); hover shows the metadata; Upload generates metadata asynchronously; double-click inserts.
   - **Program Components table:** one row per wizard component.
     - All text is editable: bullets, dates, learners, audience and budget.
     - **The number of rows can't be changed in the editor**; components change in the wizard.
     - Total learners is the sum of the rows.
     - It exports as a Word table.

---

## 9. API contract (Laravel 11, private routes on the private domain)

**Common rules for every endpoint:**
- All endpoints sit behind the PaloAlto VPN on `private_domain`.
- They are gated by Spatie permissions: `grant-writer.library.create`, `grant-writer.templates.manage` and `grant-writer.drafts.manage`.
- IDs are exposed as **Sqids** (minimum length 15).
- Files go to a private S3 bucket via Flysystem.

| Method & path | Purpose |
|---|---|
| `GET /api/grant-writer/taxonomies` | TAs, disease states by TA, formats, supporters, partners |
| `POST /api/grant-writer/grants/scan` (multipart) | Stage 1: store the .docx, run LLM structured extraction, return the fields with `is_new` and `match_note` |
| `POST /api/grant-writer/grants` | Commit staged taxonomy and the grant; dispatch the Horizon job; returns `202 { grant_id }` |
| `GET /api/grant-writer/grants` | Library rows, newest first |
| `GET /api/grant-writer/grants/{id}/sections` | Sections plus suggested types for review |
| `PATCH /api/grant-writer/grants/{id}/sections` | Save types and confirmations; re-tag the Elasticsearch chunks |
| `GET /api/grant-writer/section-types` | Section-type categories (for the review dropdown) |
| `GET/POST/PUT/DELETE /api/grant-writer/templates[/{id}]`, `POST /templates/{id}/duplicate` | Templates |
| `GET /api/grant-writer/section-library?ta=&disease=&level=&q=` | Section Library browser |
| `POST /api/grant-writer/past-grants/match` `{ section_title, filters }` | Use Latest / Use Specific candidates plus preview text |
| `POST /api/grant-writer/drafts/suggest-components` | AI component picks with reasons |
| `POST /api/grant-writer/conferences/lookup` `{ url }` | Conference name and dates |
| `POST /api/grant-writer/drafts` | Start generation (Horizon); returns `202` |
| `GET/PUT /api/grant-writer/drafts/{id}` | Load and save the editor document |
| `POST /api/grant-writer/drafts/{id}/assist` `{ mode: 'selection' \| 'blank', text?, instruction, preset }` | AI Assist |
| `POST /api/grant-writer/drafts/{id}/sections/{key}/regenerate` | Regenerate a section |
| `POST /api/grant-writer/drafts/{id}/export` | Build the .docx (tables, callouts, page breaks); set status Exported |
| `GET /api/grant-writer/images?q=`, `POST /api/grant-writer/images` | Image library search and upload |

### 9.1 Real-time (Laravel Echo + Pusher)

| Private channel | Events | Who listens |
|---|---|---|
| `grant-writer.grants.{id}` | `GrantIngestionProgressed { stage }`, `GrantIngested { section_total, needs_review, new_values }` | `grantLibrary` store |
| `grant-writer.drafts.{id}` | `DraftGenerationProgressed { stage, section }`, `DraftGenerated` | `draftWizard` / `DraftsView` |
| `grant-writer.images.{id}` | `ImageMetadataReady` | Image Library |

---

## 10. Rich-text editor (TipTap recommended)

- **Setup:** use `@tiptap/vue-3` with StarterKit, Underline and Placeholder. Heading levels map as: H1 section → `h2`, H2 → `h3` (bold, dark blue, 2px underline), H3 → `h4`.
- **Custom nodes:** `targetCallout`, `facultyQuote` (attrs: `imageUrl`, `attribution`), `grantImage` (attrs: `imageId`, `alt`, `caption`) and `pageBreak` (not editable).
- **Locked sections:** `editable: false` for that section's editor instance, or a read-only node.
- **One editor per section** (as the prototype does) keeps "Regenerate" and "Replace section" simple and makes locking easy.
- **Selection bubble:** TipTap `BubbleMenu`. Replace the selection with `editor.chain().focus().insertContentAt(range, text).run()` so Ctrl+Z works.
- **Program Components table:** a separate component (not free-form TipTap). Each row's content is a small TipTap instance; dates and learners are plain inputs.
- **Autosave:** debounce `PUT /drafts/{id}` by about 1.5 s and show "Saved just now".
- **Single-Source Structured AST → Direct OpenXML (`.dotx`):** Persist TipTap JSON AST as the single source of truth; on `.docx` export, compile the AST directly into PRIME's master `.dotx` via `ZipArchive` / `XMLWriter` rather than HTML-to-Word scraping. Render the document inside an `816px` (`min-height: 1056px`) white print canvas using `Carlito` (Calibri metric-compatible) with explicit guidance that Microsoft Word calculates final pagination on export. Enforce strict template-level locking (no writer-side unlock toggle) and pin `Use Latest` boilerplate versions at draft generation time.

---

## 11. Accessibility checklist (already in the prototype; keep it)

- Comboboxes use `role="combobox"` and `aria-expanded`. Listboxes have options with `aria-selected`.
- Segmented controls use `aria-pressed`. The funding status uses `role="radiogroup"`.
- Dialogs and drawers use `aria-modal` and are labelled by their title. Toasts use `role="status"`.
- ⓘ tooltips can take focus and announce their text (`aria-label`).
- Icon-only buttons have `aria-label`.
- Progress bars use `role="progressbar"` with values.

---

## 12. What is simulated (replace with real services)

- **AI scan, section matching, AI Assist, Regenerate and component suggestions:** timers plus placeholder text.
- **Ingestion and generation progress:** `setInterval` stands in for Pusher events.
- **Past-grant previews:** only a few have real text (`pastGrantText`); the rest show a placeholder.
- **Evaluation rules per component:** placeholders. **Confirm with the Outcomes team.**
- **Section types and categories:** placeholders. **Confirm against PRIME's real taxonomy.**
- **Images:** SVG thumbnails stand in for S3 signed URLs.

---

## 13. Build order and Cursor prompts

Build one flow at a time. After each, compare against the prototype using the **Screens** menu.

**Prompt 1: Foundation**
> Read `IMPLEMENTATION.md` sections 2–7. Create the `grant-writer` module skeleton: routes, `GrantWriterLayout.vue` (title + Drafts | Library | Templates tab bar matching `css/layout.css`), `types.ts`, the `notifications` store with `GwToast.vue`, `useConfirm` with `GwConfirmDialog.vue`, and the Vuetify/Tailwind token extensions in section 4. No feature screens yet.

**Prompt 2: Flow 1 (Library + Upload + Section review)**
> Implement Flow 1 from the prototype files `js/components/library/*.js` and `js/data/library.js`, following section 8 › Flow 1 and the API in section 9. Use `v-autocomplete` (single) and `v-combobox multiple chips closable` (multi). Port `cleanFormat` to `composables/useTaxonomyGuard.ts` with unit tests. Ingestion progress and completion come from Echo events. Match the prototype screens 1–7 under "Flow 1" in the Screens menu.

**Prompt 3: Flow 2 (Templates)**
> Implement `TemplatesView` and `TemplateBuilderView` from `js/components/templates/*.js` and `js/data/templates.js`. Port the outline tree helpers (section 7.1) with unit tests. Use `vuedraggable` (SortableJS) for drag that moves a section with its children. Rules: AI Draft, Use Latest, Use Specific, Leave Blank only (section 8 › Flow 2).

**Prompt 4: Flow 3a (Drafts + Wizard)**
> Implement `DraftsView` and `DraftWizardView` from `DraftsDirectory.js`, `DraftWizard.js` and `ComponentPicker.js`. Statuses: Generating → Drafting → Exported. Generation progress comes from Echo.

**Prompt 5: Flow 3b (Editor)**
> Implement `DraftEditorView` from `DraftEditor.js`, `EditorBlocks.js`, `ProgramComponentsTable.js`, `ImageLibraryDialog.js` and `RegeneratePanel.js`, using TipTap as described in section 10. Keep locked sections read-only, page-break bands, the selection AI Assist and the Regenerate panel.

### Acceptance check after each flow

- [ ] Every state in the Screens menu for that flow is reproducible in the Vue app.
- [ ] Copy matches the prototype word for word, unless product changes it.
- [ ] Keyboard: every control can be reached and used; Esc closes menus, dialogs and drawers.
- [ ] No hard-coded colors outside the theme or Tailwind tokens.
- [ ] Unit tests cover `cleanFormat`, the outline tree helpers, wizard step validation and the learners total.
