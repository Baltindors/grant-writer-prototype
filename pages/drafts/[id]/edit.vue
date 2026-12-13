<script setup lang="ts">
import type { Editor } from '@tiptap/core'
import type { EditorBlock, EditorSection, LibraryImage, ProgramComponentRow } from '~/types/grantWriter'
import type { SelectionPayload } from '~/components/editor/DraftSectionEditor.vue'

definePageMeta({ layout: 'grant-writer' })

const route = useRoute()
const proto = usePrototypeStore()
const drafts = useDraftsStore()
const notify = useNotificationsStore()

const draftId = computed(() => String(route.params.id || 'd0'))
const hasDraft = computed(() => drafts.drafts.length > 0 || Boolean(drafts.editorDocs[draftId.value]))
const doc = computed(() => (hasDraft.value ? drafts.getOrCreateEditorDoc(draftId.value) : null))

useHead(() => ({
  title: `${doc.value?.title || 'Draft Editor'} · Grant Writer`,
}))

const activeSectionKey = ref<string>('')
const focusedEditor = ref<Editor | null>(null)
const selection = ref<SelectionPayload | null>(null)
const selPrompt = ref('')
const insertMenuOpen = ref(false)
const imageDialogOpen = ref(false)
const regenSectionKey = ref<string | null>(null)
const saveState = ref<'saved' | 'saving' | 'dirty'>('saved')
const draftingBlankKey = ref<string | null>(null)
const htmlOverrides = ref<Record<number, string>>({})

const sections = computed<EditorSection[]>(() => doc.value?.sections || [])

const regenSection = computed<EditorSection | null>(() =>
  sections.value.find(s => s.key === regenSectionKey.value) || null,
)

const regenSectionIdx = computed<number>(() =>
  sections.value.findIndex(s => s.key === regenSectionKey.value),
)

function sectionHtml(sec: EditorSection, idx: number): string {
  if (htmlOverrides.value[idx] !== undefined) return htmlOverrides.value[idx]
  return sec.paras.map(p => `<p>${p}</p>`).join('')
}

function handleDemoQuery() {
  const demo = String(route.query.demo || '')
  if (demo === 'images') {
    imageDialogOpen.value = true
  }
  else if (demo === 'regen') {
    const firstAi = sections.value.find(s => s.type === 'ai' && !s.cover) || sections.value[0]
    if (firstAi) regenSectionKey.value = firstAi.key
  }
}

watch(
  () => [route.query.demo, doc.value?.id],
  () => {
    htmlOverrides.value = {}
    if (sections.value.length && !activeSectionKey.value) {
      activeSectionKey.value = sections.value[0].key
    }
    handleDemoQuery()
  },
  { immediate: true },
)

function scheduleAutosave() {
  saveState.value = 'dirty'
  proto.registerTimeout('editor-autosave', 1200, () => {
    saveState.value = 'saving'
    proto.registerTimeout('editor-autosave-done', 300, () => {
      saveState.value = 'saved'
    })
  })
}

function saveNow() {
  proto.clearTimer('editor-autosave')
  saveState.value = 'saving'
  const rec = drafts.drafts.find(d => d.id === doc.value?.id)
  if (rec) {
    rec.date = 'Just now'
    rec.progress = 'Edited just now'
  }
  proto.registerTimeout('editor-save-done', 250, () => {
    saveState.value = 'saved'
    notify.push('Draft saved', { kind: 'ok' })
  })
}

function isSectionLocked(sec: EditorSection): boolean {
  return Boolean(sec.locked)
}

function isBlankUnwritten(sec: EditorSection, idx: number): boolean {
  if (sec.type !== 'blank' || sec.cover) return false
  const plain = sectionHtml(sec, idx).replace(/<[^>]+>/g, '').trim()
  return plain.length === 0
}

function updateSectionHtml(idx: number, html: string) {
  htmlOverrides.value = { ...htmlOverrides.value, [idx]: html }
  scheduleAutosave()
}

function updateComponentRow(rowIdx: number, patch: Partial<ProgramComponentRow>) {
  if (!doc.value?.componentRows[rowIdx]) return
  Object.assign(doc.value.componentRows[rowIdx], patch)
  scheduleAutosave()
}

function updateComponentMeta(patch: { audiencePrimary?: string; audienceSecondary?: string; budget?: string }) {
  if (!doc.value) return
  if (patch.audiencePrimary !== undefined) doc.value.audiencePrimary = patch.audiencePrimary
  if (patch.audienceSecondary !== undefined) doc.value.audienceSecondary = patch.audienceSecondary
  if (patch.budget !== undefined) doc.value.budget = patch.budget
  scheduleAutosave()
}

function draftBlankWithAi(sec: EditorSection, idx: number) {
  draftingBlankKey.value = sec.key
  proto.registerTimeout(`blank-ai-${sec.key}`, 850, () => {
    const generated = `<p><strong>${sec.title}</strong> — Drafted from your Core Concept and selected program components.</p><p>This section outlines the operational responsibilities, compliance checkpoints, and learner engagement metrics tailored to ${doc.value?.title || 'this proposal'}. Review and customize institution-specific details before final export.</p>`
    htmlOverrides.value = { ...htmlOverrides.value, [idx]: generated }
    draftingBlankKey.value = null
    scheduleAutosave()
    notify.push(`AI drafted “${sec.title}”`, { kind: 'ok' })
  })
}

function targetSectionForInsert(): EditorSection | null {
  return (
    sections.value.find(s => s.key === activeSectionKey.value && !s.cover && !s.locked && s.type !== 'component' && s.type !== 'group')
    || sections.value.find(s => !s.cover && !s.locked && s.type !== 'component' && s.type !== 'group')
    || null
  )
}

function insertBlock(block: Omit<EditorBlock, 'id' | 'rev'>) {
  if (!doc.value) return
  const sec = targetSectionForInsert()
  if (!sec) return
  if (!doc.value.blocks[sec.key]) doc.value.blocks[sec.key] = []
  const newBlock: EditorBlock = {
    ...block,
    id: `blk-${Date.now()}-${Math.floor(Math.random() * 999)}`,
    rev: 1,
  }
  doc.value.blocks[sec.key].push(newBlock)
  insertMenuOpen.value = false
  scheduleAutosave()
  notify.push(`Inserted ${block.type} into “${sec.title}”`, { kind: 'info' })
}

function insertCallout() {
  insertBlock({
    type: 'callout',
    text: 'Community hematology-oncology teams applying standardized MRD monitoring achieve earlier relapse detection and improved frontline treatment selection.',
  })
}

function insertQuote() {
  insertBlock({
    type: 'quote',
    text: '“Integrating practical case-based MRD workflows directly into community tumor boards closes the widest gap in frontline AML care.”',
    attr: '— Dr. Elena Rostova, MD, PhD · Program Chair, Academic Leukemia Center',
  })
}

function onInsertImageAsset(asset: LibraryImage) {
  insertBlock({
    type: 'image',
    item: asset,
    caption: `${asset.file} — ${asset.desc}`,
    alt: asset.alt,
  })
}

function updateBlock(secKey: string, blockId: string, patch: Partial<EditorBlock>) {
  const list = doc.value?.blocks[secKey]
  const blk = list?.find(b => b.id === blockId)
  if (!blk) return
  Object.assign(blk, patch)
  scheduleAutosave()
}

function removeBlock(secKey: string, blockId: string) {
  const list = doc.value?.blocks[secKey]
  if (!list) return
  const idx = list.findIndex(b => b.id === blockId)
  if (idx === -1) return
  const removed = list[idx]
  list.splice(idx, 1)
  scheduleAutosave()
  notify.push('Block removed', {
    kind: 'neutral',
    undo: () => {
      list.splice(idx, 0, removed)
      scheduleAutosave()
    },
  })
}

function rewriteBlockWithAi(secKey: string, blockId: string, instruction: string) {
  const blk = doc.value?.blocks[secKey]?.find(b => b.id === blockId)
  if (!blk) return
  if (blk.type === 'callout') {
    blk.text = `${blk.text || ''} [Refined: ${instruction}]`
  }
  else if (blk.type === 'quote') {
    blk.text = `“${(blk.text || '').replace(/^[“"]|[”"]$/g, '')} — refined for ${instruction.toLowerCase()}.”`
  }
  else if (blk.type === 'image') {
    blk.caption = `${blk.caption || 'Figure'} · ${instruction}`
  }
  blk.rev += 1
  scheduleAutosave()
  notify.push('Block updated by AI', { kind: 'ok' })
}

function applySelectionAi(mode: string) {
  if (!selection.value) return
  const { editor, from, to, text } = selection.value
  let replacement = text
  if (mode === 'tighten') {
    const words = text.split(/\s+/)
    replacement = words.length > 10 ? `${words.slice(0, Math.ceil(words.length * 0.7)).join(' ')}.` : text
  }
  else if (mode === 'expand') {
    replacement = `${text} Furthermore, structured multidisciplinary follow-up ensures consistent translation of guideline-concordant care into community clinical workflows.`
  }
  else if (mode === 'formal') {
    replacement = `${text} (aligned with ACCME Standards for Integrity and Independence in Accredited Continuing Education).`
  }
  else {
    replacement = `${text} [${mode}]`
  }
  editor.chain().focus().insertContentAt({ from, to }, replacement).run()
  selection.value = null
  selPrompt.value = ''
  scheduleAutosave()
  notify.push('Selection updated (Ctrl+Z to undo)', { kind: 'ok' })
}

function replaceSectionFromRegen(html: string) {
  const idx = regenSectionIdx.value
  const sec = regenSection.value
  if (idx < 0 || !sec) return
  const prevHtml = sectionHtml(sec, idx)
  htmlOverrides.value = { ...htmlOverrides.value, [idx]: html }
  scheduleAutosave()
  notify.push(`Replaced “${sec.title}”`, {
    kind: 'ok',
    undo: () => {
      htmlOverrides.value = { ...htmlOverrides.value, [idx]: prevHtml }
      scheduleAutosave()
    },
  })
}

function scrollToSection(key: string) {
  activeSectionKey.value = key
  const el = document.getElementById(`sec-${key}`)
  el?.scrollIntoView({ behavior: 'smooth', block: 'start' })
}

function hasPageBreakBefore(sec: EditorSection, idx: number): boolean {
  if (!doc.value || idx === 0 || sec.level !== 1) return false
  return doc.value.pageBreakBefore.includes(sec.title)
}

function pageIndexBefore(idx: number): number {
  let page = 1
  for (let i = 1; i <= idx; i += 1) {
    if (hasPageBreakBefore(sections.value[i], i)) page += 1
  }
  return page
}

function exportDocx() {
  if (!doc.value) return
  drafts.exportDraftDocx(doc.value.id, htmlOverrides.value, {}, doc.value.budget)
}
</script>

<template>
  <div>
    <!-- Empty / Missing Draft Guard -->
    <section v-if="!doc" class="gw-card">
      <GwEmptyState
        icon="doc"
        title="No draft open in editor"
        description="Start a new draft in the 4-step Drafting Wizard or switch to Full Library to inspect a fully assembled multi-section proposal."
        primary-label="New Draft"
        secondary-label="Back to Drafts"
        @primary="navigateTo('/drafts/new')"
        @secondary="navigateTo('/drafts')"
      />
    </section>

    <template v-else>
      <!-- Top Breadcrumb & Action Bar -->
      <div class="mb-3 flex flex-wrap items-center justify-between gap-3">
        <div class="min-w-0">
          <div class="text-xs leading-[18px] text-gw-muted">
            <NuxtLink to="/drafts" class="no-underline">Drafts</NuxtLink> › Editor
          </div>
          <div class="mt-0.5 flex flex-wrap items-center gap-2">
            <h2 class="text-[20px] font-medium leading-7 text-gw-ink">{{ doc.title }}</h2>
            <span class="gw-chip">{{ doc.template }}</span>
            <span class="text-xs text-gw-faint">
              {{ saveState === 'saving' ? 'Saving…' : saveState === 'dirty' ? 'Unsaved changes' : 'All changes saved' }}
            </span>
          </div>
        </div>
        <div class="flex flex-wrap items-center gap-2">
          <button type="button" class="gw-btn gw-btn--outlined" @click="saveNow">
            <GwIcon name="save" :size="15" /> Save Draft
          </button>
          <button type="button" class="gw-btn gw-btn--primary" @click="exportDocx">
            <GwIcon name="download" :size="15" /> Export .docx
          </button>
        </div>
      </div>

      <!-- Sticky Formatting Toolbar -->
      <div class="sticky top-0 z-20 mb-4 flex flex-wrap items-center gap-1 rounded-md border border-gw-line bg-white px-3 py-1.5 shadow-gw-card">
        <button type="button" class="gw-icon-btn gw-icon-btn--sm" title="Bold" aria-label="Bold" :disabled="!focusedEditor" @mousedown.prevent="focusedEditor?.chain().focus().toggleBold().run()">
          <b>B</b>
        </button>
        <button type="button" class="gw-icon-btn gw-icon-btn--sm" title="Italic" aria-label="Italic" :disabled="!focusedEditor" @mousedown.prevent="focusedEditor?.chain().focus().toggleItalic().run()">
          <i>I</i>
        </button>
        <button type="button" class="gw-icon-btn gw-icon-btn--sm" title="Underline" aria-label="Underline" :disabled="!focusedEditor" @mousedown.prevent="focusedEditor?.chain().focus().toggleUnderline().run()">
          <u>U</u>
        </button>
        <span class="mx-1 h-5 w-px bg-gw-line" />
        <button type="button" class="gw-icon-btn gw-icon-btn--sm text-xs font-semibold" title="Heading 2" aria-label="Heading 2" :disabled="!focusedEditor" @mousedown.prevent="focusedEditor?.chain().focus().toggleHeading({ level: 2 }).run()">
          H2
        </button>
        <button type="button" class="gw-icon-btn gw-icon-btn--sm text-xs font-semibold" title="Heading 3" aria-label="Heading 3" :disabled="!focusedEditor" @mousedown.prevent="focusedEditor?.chain().focus().toggleHeading({ level: 3 }).run()">
          H3
        </button>
        <span class="mx-1 h-5 w-px bg-gw-line" />
        <button type="button" class="gw-icon-btn gw-icon-btn--sm" title="Bulleted list" aria-label="Bulleted list" :disabled="!focusedEditor" @mousedown.prevent="focusedEditor?.chain().focus().toggleBulletList().run()">
          <GwIcon name="bullets" :size="16" />
        </button>
        <button type="button" class="gw-icon-btn gw-icon-btn--sm" title="Numbered list" aria-label="Numbered list" :disabled="!focusedEditor" @mousedown.prevent="focusedEditor?.chain().focus().toggleOrderedList().run()">
          <GwIcon name="numbers" :size="16" />
        </button>
        <button type="button" class="gw-icon-btn gw-icon-btn--sm" title="Clear formatting" aria-label="Clear formatting" :disabled="!focusedEditor" @mousedown.prevent="focusedEditor?.chain().focus().unsetAllMarks().clearNodes().run()">
          <GwIcon name="clearFmt" :size="16" />
        </button>

        <span class="mx-2 h-5 w-px bg-gw-line" />

        <!-- Insert Dropdown -->
        <div class="relative">
          <button
            type="button"
            class="gw-btn gw-btn--outlined gw-btn--sm"
            aria-haspopup="menu"
            :aria-expanded="insertMenuOpen"
            @click="insertMenuOpen = !insertMenuOpen"
          >
            <GwIcon name="plus" :size="14" /> Insert
            <GwIcon name="chevronDown" :size="13" />
          </button>
          <div v-if="insertMenuOpen" role="menu" class="gw-menu left-0 top-9 w-[210px]">
            <button type="button" role="menuitem" class="gw-menu__item" @click="insertCallout">
              <GwIcon name="target" :size="15" /> Target Callout
            </button>
            <button type="button" role="menuitem" class="gw-menu__item" @click="insertQuote">
              <GwIcon name="quote" :size="15" /> Faculty Quote
            </button>
            <button type="button" role="menuitem" class="gw-menu__item" @click="insertMenuOpen = false; imageDialogOpen = true">
              <GwIcon name="image" :size="15" /> Grant Image…
            </button>
          </div>
        </div>

        <span class="flex-1" />
        <span class="hidden text-xs text-gw-faint md:inline">
          Highlight text in any section for AI Assist · Ctrl+Z to undo
        </span>
      </div>

      <!-- Main Editor Grid: Sticky TOC + Document Canvas -->
      <div class="grid grid-cols-1 items-start gap-5 lg:grid-cols-[260px_minmax(0,1fr)]">
        <!-- Sticky TOC -->
        <aside class="gw-card hidden max-h-[calc(100vh-140px)] overflow-y-auto p-3.5 lg:sticky lg:top-[58px] lg:block">
          <div class="mb-2 px-2 text-[11px] font-medium uppercase tracking-[0.06em] text-gw-faint">
            Outline ({{ sections.length }})
          </div>
          <nav aria-label="Document sections" class="space-y-0.5">
            <button
              v-for="(sec, idx) in sections"
              :key="sec.key"
              type="button"
              class="flex w-full items-center gap-2 rounded px-2 py-1.5 text-left text-[12.5px] leading-[17px] transition-colors"
              :class="[
                activeSectionKey === sec.key ? 'bg-gw-primary-50 font-medium text-gw-primary-700' : 'text-gw-ink-2 hover:bg-gw-surface-2',
                sec.level === 2 ? 'pl-5' : sec.level === 3 ? 'pl-8' : '',
              ]"
              @click="scrollToSection(sec.key)"
            >
              <span
                class="gw-rule-ico gw-rule-ico--sm shrink-0"
                :class="sec.type === 'component' || sec.type === 'group' ? 'gw-rule-ico--ai' : `gw-rule-ico--${sec.type}`"
              >
                <GwIcon
                  :name="sec.locked ? 'lock' : sec.type === 'component' ? 'puzzle' : sec.type === 'ai' ? 'sparkle' : sec.type === 'latest' ? 'refresh' : 'pencil'"
                  :size="11"
                />
              </span>
              <span class="min-w-0 flex-1 truncate">{{ sec.title }}</span>
              <span
                v-if="isBlankUnwritten(sec, idx)"
                class="shrink-0 rounded bg-gw-warning-bg px-1.5 py-0.5 text-[10px] font-medium text-gw-warning-ink"
              >
                To write
              </span>
            </button>
          </nav>
        </aside>

        <!-- Document Canvas (8.5" x 11" Fixed-Width Print Canvas) -->
        <div class="overflow-x-auto rounded bg-[#F3F4F6] p-4 sm:p-6">
          <div class="gw-print-canvas mx-auto bg-white px-8 py-10 shadow-[0_1px_3px_rgba(0,0,0,0.12),0_1px_2px_rgba(0,0,0,0.06)] sm:px-16 sm:py-14">
            <template v-for="(sec, idx) in sections" :key="sec.key">
              <!-- Full-Bleed Grey Page Break Band -->
              <div
                v-if="hasPageBreakBefore(sec, idx)"
                role="separator"
                aria-label="Page break"
                class="-mx-8 my-8 flex h-[34px] items-center justify-center border-y border-dashed border-[#BDBDBD] bg-[#F3F4F6] text-[11px] font-medium uppercase tracking-[0.06em] text-gw-faint sm:-mx-16"
                style="font-family: var(--gw-font)"
              >
                <span class="inline-flex items-center gap-1.5">
                  <GwIcon name="file" :size="12" />
                  Page break · Page {{ pageIndexBefore(idx) }} begins
                </span>
              </div>

              <article
                :id="`sec-${sec.key}`"
                class="scroll-mt-[70px] rounded px-2 py-3 transition-colors"
                :class="activeSectionKey === sec.key ? 'bg-gw-primary-50/30 ring-1 ring-gw-primary/25' : ''"
                @click="activeSectionKey = sec.key"
              >
                <!-- Cover Page Block -->
                <CoverPageBlock v-if="sec.cover" :section="sec" :doc="doc" />

                <!-- Group Heading -->
                <div v-else-if="sec.type === 'group'" class="mt-4 border-b-2 border-[#1A355E] pb-1.5">
                  <h2 class="text-lg font-bold uppercase tracking-[0.04em] text-[#1A355E]">{{ sec.title }}</h2>
                </div>

                <!-- Standard / Table / Blank Section -->
                <template v-else>
                  <div
                    class="mb-2.5 flex flex-wrap items-center justify-between gap-2 border-b border-gw-surface-4 pb-2"
                    style="font-family: var(--gw-font)"
                  >
                    <div class="flex min-w-0 flex-wrap items-center gap-1.5">
                      <span
                        class="gw-rule-ico gw-rule-ico--sm"
                        :class="sec.type === 'component' ? 'gw-rule-ico--ai' : `gw-rule-ico--${sec.type}`"
                      >
                        <GwIcon
                          :name="sec.locked ? 'lock' : sec.type === 'component' ? 'puzzle' : sec.type === 'ai' ? 'sparkle' : sec.type === 'latest' ? 'refresh' : 'pencil'"
                          :size="12"
                        />
                      </span>
                      <span v-if="sec.type === 'ai' && sec.sources" class="gw-chip gw-chip--primary">
                        AI draft · {{ sec.sources }} library sources
                      </span>
                      <span v-else-if="sec.type === 'latest'" class="gw-chip">
                        Boilerplate · <span class="font-mono text-[10.5px]">{{ sec.tag || 'Use Latest' }}</span> · pinned latest version{{ sec.variant || '' }}
                      </span>
                      <span v-else-if="sec.type === 'blank'" class="gw-chip gw-chip--warning">
                        To write · left blank by template
                      </span>
                      <span v-else-if="sec.type === 'component'" class="gw-chip">
                        Generated table · rows set by Drafting Wizard
                      </span>
                      <span
                        v-if="isSectionLocked(sec)"
                        class="gw-chip"
                        title="The template locks this section in Drafts"
                      >
                        <GwIcon name="lock" :size="11" /> Locked by template · not editable
                      </span>
                    </div>

                    <div class="flex items-center gap-1.5">
                      <button
                        v-if="sec.type !== 'component' && !isSectionLocked(sec)"
                        type="button"
                        class="gw-btn gw-btn--outlined gw-btn--sm"
                        @click="regenSectionKey = sec.key"
                      >
                        <GwIcon name="sparkle" :size="13" /> Regenerate
                      </button>
                    </div>
                  </div>

                  <h2
                    v-if="sec.level === 1"
                    class="mb-2.5 text-[20px] font-bold leading-[26px] text-[#1A355E]"
                  >
                    {{ sec.title }}
                  </h2>
                  <h3
                    v-else-if="sec.level === 2"
                    class="mb-2 border-b-2 border-gw-primary-700 pb-1 text-[16px] font-bold leading-[22px] text-gw-primary-700"
                  >
                    {{ sec.title }}
                  </h3>
                  <h4
                    v-else
                    class="mb-1.5 text-[14.5px] font-bold leading-[20px] text-gw-ink"
                  >
                    {{ sec.title }}
                  </h4>

                  <!-- Program Components Table -->
                  <ProgramComponentsTable
                    v-if="sec.type === 'component'"
                    :rows="doc.componentRows"
                    :audience-primary="doc.audiencePrimary"
                    :audience-secondary="doc.audienceSecondary"
                    :budget="doc.budget"
                    @update-row="updateComponentRow"
                    @update-meta="updateComponentMeta"
                  />

                  <!-- Blank Section Prompt -->
                  <div
                    v-else-if="isBlankUnwritten(sec, idx)"
                    class="rounded-md border border-dashed border-gw-line bg-gw-surface-2 px-5 py-6 text-center"
                    style="font-family: var(--gw-font)"
                  >
                    <p class="text-[13px] text-gw-muted">
                      This section is configured as <strong class="font-medium text-gw-ink">Leave Blank</strong> in the template. Start typing below or let AI create a first draft.
                    </p>
                    <div class="mt-3 flex justify-center gap-2">
                      <button
                        type="button"
                        class="gw-btn gw-btn--primary gw-btn--sm"
                        :disabled="draftingBlankKey === sec.key"
                        @click="draftBlankWithAi(sec, idx)"
                      >
                        <GwIcon :name="draftingBlankKey === sec.key ? 'spinner' : 'sparkle'" :size="14" :spin="draftingBlankKey === sec.key" />
                        {{ draftingBlankKey === sec.key ? 'Drafting…' : 'Draft this for me with AI' }}
                      </button>
                      <button
                        type="button"
                        class="gw-btn gw-btn--outlined gw-btn--sm"
                        @click="updateSectionHtml(idx, '<p>Start writing here…</p>')"
                      >
                        Write manually
                      </button>
                    </div>
                  </div>

                  <!-- TipTap Rich Text Section -->
                  <DraftSectionEditor
                    v-else
                    :section-id="sec.key"
                    :model-value="sectionHtml(sec, idx)"
                    :locked="isSectionLocked(sec)"
                    :placeholder="sec.placeholder"
                    @update:model-value="updateSectionHtml(idx, $event)"
                    @focused="focusedEditor = $event"
                    @selection-change="selection = $event"
                  />

                  <!-- Inserted Custom Blocks -->
                  <EditorCustomBlock
                    v-for="blk in doc.blocks[sec.key] || []"
                    :key="blk.id"
                    :block="blk"
                    @update="updateBlock(sec.key, blk.id, $event)"
                    @remove="removeBlock(sec.key, blk.id)"
                    @ai-rewrite="rewriteBlockWithAi(sec.key, blk.id, $event)"
                  />
                </template>
              </article>
            </template>
          </div>

          <div class="mx-auto mt-2.5 flex max-w-[816px] flex-wrap items-center justify-between gap-2 px-1 text-xs text-gw-faint">
            <span>{{ sections.length }} sections · 8.5&quot; × 11&quot; print canvas (Carlito / Calibri metrics)</span>
            <span>Final pagination is calculated by Microsoft Word on export</span>
          </div>
        </div>
      </div>

      <!-- Floating Selection AI Assist Bubble -->
      <Teleport to="body">
        <div
          v-if="selection"
          class="fixed z-40 flex flex-wrap items-center gap-1 rounded-lg border border-[#BBDEFB] bg-white px-2.5 py-1.5 shadow-gw-dialog"
          :style="{
            top: `${Math.max(12, selection.rect.top - 50)}px`,
            left: `${Math.max(12, Math.min(selection.rect.left, 820))}px`,
          }"
        >
          <span class="mr-1 flex items-center gap-1 text-[11.5px] font-medium text-gw-primary">
            <GwIcon name="sparkle" :size="13" /> AI Assist
          </span>
          <button type="button" class="gw-btn gw-btn--text gw-btn--sm h-6 px-2 text-[11px]" @mousedown.prevent="applySelectionAi('tighten')">
            Tighten
          </button>
          <button type="button" class="gw-btn gw-btn--text gw-btn--sm h-6 px-2 text-[11px]" @mousedown.prevent="applySelectionAi('expand')">
            Expand
          </button>
          <button type="button" class="gw-btn gw-btn--text gw-btn--sm h-6 px-2 text-[11px]" @mousedown.prevent="applySelectionAi('formal')">
            Clinical tone
          </button>
          <input
            v-model="selPrompt"
            type="text"
            placeholder="Custom prompt…"
            class="h-6 w-[140px] rounded border border-gw-line px-2 text-[11.5px] outline-none focus:border-gw-primary"
            @keydown.enter.prevent="selPrompt.trim() && applySelectionAi(selPrompt.trim())"
          >
          <button type="button" class="gw-icon-btn gw-icon-btn--sm h-6 w-6" aria-label="Dismiss AI Assist" @click="selection = null">
            <GwIcon name="close" :size="12" />
          </button>
        </div>
      </Teleport>

      <!-- Image Library Dialog -->
      <ImageLibraryDialog
        :open="imageDialogOpen"
        :target-section-title="targetSectionForInsert()?.title"
        @close="imageDialogOpen = false"
        @insert="onInsertImageAsset"
      />

      <!-- Regenerate Drawer -->
      <RegenerateDrawer
        :section="regenSection"
        :current-html="regenSection && regenSectionIdx >= 0 ? sectionHtml(regenSection, regenSectionIdx) : ''"
        @close="regenSectionKey = null"
        @replace="replaceSectionFromRegen"
      />

      <button
        v-if="insertMenuOpen"
        type="button"
        tabindex="-1"
        aria-label="Close insert menu"
        class="fixed inset-0 z-10 cursor-default border-0 bg-transparent"
        @click="insertMenuOpen = false"
      />
    </template>
  </div>
</template>
