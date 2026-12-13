# Grant Writer — Interactive Nuxt 3 Prototype

A 100% client-side, GitHub Pages-hosted **Nuxt 3 + Vue 3 + TypeScript + Pinia + Tailwind CSS + TipTap** interactive prototype for the **PRIME Admin 3 — Grant Writer** module.

## Features

- **Scenario Launcher (`/`) & Persistent Controller:** Switch at any time between **Day 0 (Empty State — No Files)** and **Full Library (Active Production)**, reset the active in-memory session, or jump directly to **30 QA & User-Story Presets**. All domain state lives purely in Pinia memory for the active browser session—performing a hard refresh (`F5` / `Ctrl+R`) resets back to a clean baseline while preserving `?scenario=empty|full`.
- **Flow 1 — Grant Library (`/library`):**
  - 2-step **Upload Historical Grant** dialog with **3 selectable sample `.docx` presets** (`AML_Frontline_QI_FINAL.docx`, `HR-MDS_CaseChallenge_ELP_FINAL.docx`, and `Psoriasis_Biologics_ELP_FINAL.docx`) so stakeholders can test Day-0 → Day-1 → Day-2 live taxonomy and section-type learning.
  - **Dynamic Section Matching & Hierarchical Naming:** Day 0 starts with 0 known section types so Upload #1 flags 100% of extracted sections as new (`Needs review`) with AI-suggested names in the **Section Review Drawer**. Section type and category are unified (no separate category picker): existing sections are read-only, new sections can be renamed inline, and a single **Save mappings** action commits everything into Table-of-Contents (`H1` → `H2` → `H3`) order (placing new `H2`/`H3` sections under their parent `H1` and new `H1`s right after the nearest known `H1`). Manually reviewed sections remain in `NEEDS REVIEW (0)` as `Matched` rather than moving into `AUTO-MATCHED`.
  - **Bottom-Right Toast & Top-Bar Bell Notification Center:** Completed async ingestions (and draft generations) surface both a drawer-aware bottom-right toast and a persistent Bell Notification Center item showing explicit `auto-matched` and `need review` counts, with cross-tab `Review sections` routing.
- **Flow 2 — Grant Templates (`/templates`, `/templates/new`, `/templates/[id]`):**
  - Template Builder with flat-list hierarchical Section Outline, block-preserving drag/move/indent/outdent, Section Library Browser, and all 4 Section Rules (`AI Draft`, `Most Recent`, `Specific Grant`, `Leave Blank`) with Tag Filters and Live Past-Grant Previews.
- **Flow 3a — Drafts & 4-Step Drafting Wizard (`/drafts`, `/drafts/new`):**
  - Foundation (TA + General template filtering), Core Concept (TipTap rich-text editor with live word count), AI Pre-selected Program Components Picker (4-category accordions + live union of evaluation rules), Partners combobox, Conference URL `Fetch Details`, Section Review, and async 6-stage Generation Progress.
- **Flow 3b — Web Assemble Editor (`/drafts/[id]/edit`):**
  - Sticky outline TOC, sticky formatting toolbar + `Insert ▾` (Target Callout, Faculty Quote with headshot upload, Grant Image Library with semantic search & computer upload), grey page-break bands, locked boilerplate sections, editable Program Components Table with auto-summed learners, Selection AI Assist floating bubble (`Ctrl+Z` undoable), Regenerate Drawer, and **real `.docx` browser download** powered by `docx`.

## Local Development

```bash
npm install
npm run dev
```

## Verification & Testing

```bash
npm run typecheck
npm test
npm run generate
```

## GitHub Pages Deployment

`.github/workflows/deploy.yml` builds the static SPA using `nitro.preset: 'github-pages'` and automatically sets `NUXT_APP_BASE_URL=/<repo-name>/`. After `npm run generate`, `.output/public/404.html` and `.output/public/.nojekyll` are emitted for clean deep-link routing on GitHub Pages.

> The original static HTML/CSS/JS prototype export is preserved untouched under `_claude-export/` for reference.
