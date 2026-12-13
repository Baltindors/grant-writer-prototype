<script setup lang="ts">
import type { SectionLibraryEntry, SectionRule, TemplateSection } from '~/types/grantWriter'
import {
  blockEnd,
  issueOfSection,
  moveBlock,
  nextSibling,
  normalizeOutline,
  prevSibling,
  sectionLevel,
} from '~/utils/outlineTree'
import { hasActiveTagFilters, normalizeTagFilters } from '~/stores/templates'

const props = defineProps<{
  templateId: string | 'new'
  initialSectionId?: string
}>()

const templates = useTemplatesStore()
const notifications = useNotificationsStore()

const MAX_SECTIONS = 50
let seq = 200

const id = ref<string | null>(null)
const isNew = ref(false)
const name = ref('')
const description = ref('')
const sections = ref<TemplateSection[]>([])
const activeId = ref<string | null>(null)
const browse = ref<{ mode: 'add' | 'sub' | 'replace'; parentId?: string } | null>(null)
const collapsed = ref<Record<string, boolean>>({})
const rowMenuId = ref<string | null>(null)
const rowMenuPos = ref<{ top: number; left: number; openUp: boolean }>({ top: 0, left: 0, openUp: false })
const dragId = ref<string | null>(null)
const overId = ref<string | null>(null)
const dirty = ref(false)
const savedOnce = ref(false)

const RULE_META: Record<SectionRule, { label: string; short: string; icon: string }> = {
  unset: { label: 'Not specified', short: 'Rule not specified', icon: 'warn' },
  ai: { label: 'AI Draft', short: 'AI draft', icon: 'sparkle' },
  latest: { label: 'Use Latest', short: 'Latest past grant', icon: 'refresh' },
  specific: { label: 'Use Specific', short: 'Locked to a past grant', icon: 'lock' },
  blank: { label: 'Leave Blank', short: 'Blank', icon: 'pencil' },
}

function openRowMenu(secId: string, event: MouseEvent) {
  if (rowMenuId.value === secId) {
    rowMenuId.value = null
    return
  }
  const btn = event.currentTarget as HTMLElement | null
  if (btn) {
    const rect = btn.getBoundingClientRect()
    const menuWidth = 200
    const approxMenuHeight = 225
    const spaceBelow = window.innerHeight - rect.bottom
    const openUp = spaceBelow < approxMenuHeight && rect.top > approxMenuHeight
    const left = Math.max(8, Math.min(window.innerWidth - menuWidth - 8, rect.right - menuWidth))
    const top = openUp ? rect.top - 4 : rect.bottom + 4
    rowMenuPos.value = { top, left, openUp }
  }
  rowMenuId.value = secId
}

function closeRowMenu() {
  rowMenuId.value = null
}

function onWindowKeydown(e: KeyboardEvent) {
  if (e.key === 'Escape' && rowMenuId.value) {
    rowMenuId.value = null
  }
}

onMounted(() => window.addEventListener('keydown', onWindowKeydown))
onBeforeUnmount(() => window.removeEventListener('keydown', onWindowKeydown))

const rowMenuIndex = computed(() =>
  rowMenuId.value ? sections.value.findIndex(s => s.id === rowMenuId.value) : -1,
)
const rowMenuSection = computed(() =>
  rowMenuIndex.value >= 0 ? sections.value[rowMenuIndex.value] : null,
)

function makeNewSection(extra: Partial<TemplateSection> = {}): TemplateSection {
  seq += 1
  return {
    id: `n${seq}`,
    title: 'Untitled section',
    rule: 'unset',
    prompt: '',
    note: '',
    required: true,
    lockEdit: false,
    level: 1,
    filters: null,
    matchDraftContext: false,
    grantId: null,
    ...extra,
  }
}

function loadTemplate() {
  rowMenuId.value = null
  dragId.value = null
  overId.value = null
  dirty.value = false
  savedOnce.value = false
  collapsed.value = {}

  if (props.templateId === 'new') {
    id.value = null
    isNew.value = true
    name.value = ''
    description.value = ''
    sections.value = []
    activeId.value = null
    browse.value = { mode: 'add' }
    return
  }

  const found = templates.templates.find(t => t.id === props.templateId) || templates.templates[0]
  if (!found) {
    id.value = null
    isNew.value = true
    description.value = ''
    browse.value = { mode: 'add' }
    return
  }

  const secs = templates.sectionsForTemplate(found)
  const targetActive =
    props.initialSectionId && secs.some(s => s.id === props.initialSectionId)
      ? props.initialSectionId
      : secs[0]?.id || null

  const col: Record<string, boolean> = {}
  if (secs.length > 20 && targetActive) {
    const ai = secs.findIndex(x => x.id === targetActive)
    let k = ai
    while (k > 0 && sectionLevel(secs[k]) > 1) k -= 1
    secs.forEach((x, idx) => {
      if (sectionLevel(x) === 1 && idx !== k && secs[idx + 1] && sectionLevel(secs[idx + 1]) > 1) {
        col[x.id] = true
      }
    })
  }

  id.value = found.id
  isNew.value = false
  name.value = found.name
  description.value = found.description || ''
  sections.value = secs
  activeId.value = targetActive
  browse.value = secs.length ? null : { mode: 'add' }
  collapsed.value = col
}

watch(() => [props.templateId, props.initialSectionId], loadTemplate, { immediate: true })

const activeIndex = computed(() => sections.value.findIndex(s => s.id === activeId.value))
const activeSection = computed(() => (activeIndex.value >= 0 ? sections.value[activeIndex.value] : null))
const unsetCount = computed(() => sections.value.filter(s => s.rule === 'unset').length)
const otherIssueCount = computed(() => sections.value.filter(s => s.rule !== 'unset' && Boolean(issueOfSection(s))).length)
const issueCount = computed(() => unsetCount.value + otherIssueCount.value)
const canSave = computed(() => Boolean(name.value.trim() && sections.value.length > 0 && unsetCount.value === 0))
const activeBrowse = computed(() => browse.value || (sections.value.length === 0 ? { mode: 'add' as const } : null))

const saveDisabledReason = computed(() => {
  if (!name.value.trim()) return 'Enter a template name to save'
  if (sections.value.length === 0) return 'Add at least one section to save'
  if (unsetCount.value > 0) {
    return `Specify an automation rule for ${unsetCount.value} remaining ${unsetCount.value === 1 ? 'section' : 'sections'} before saving`
  }
  return ''
})

function focusTemplateName() {
  const el = document.getElementById('tpl-name') as HTMLInputElement | null
  if (el) {
    el.focus()
    el.scrollIntoView({ behavior: 'smooth', block: 'center' })
  }
}

function jumpToFirstUnset() {
  const idx = sections.value.findIndex(s => s.rule === 'unset')
  if (idx >= 0) {
    revealByIndex(idx)
  }
}

function zeroMatchWarning(sec: TemplateSection): string {
  if (sec.rule !== 'ai' || sec.matchDraftContext || templates.pastGrants.length === 0) return ''
  const norm = normalizeTagFilters(sec.filters)
  if (!hasActiveTagFilters(norm)) return ''
  const est = templates.estimatePassagesForSection(sec.title, norm)
  return est.passages === 0
    ? `0 matching “${sec.title}” passages for this section’s tag filters`
    : ''
}

function rowWarningTitle(sec: TemplateSection): string {
  const setupIssue = issueOfSection(sec)
  const zeroWarn = zeroMatchWarning(sec)
  if (setupIssue && zeroWarn) return `${setupIssue} · ${zeroWarn}`
  return setupIssue || zeroWarn
}

const saveStatusText = computed(() => {
  if (dirty.value) return 'Unsaved changes'
  if (savedOnce.value) return 'All changes saved'
  return isNew.value ? 'Not saved yet' : 'Last saved Oct 14, 2026'
})

const visibleIndices = computed(() => {
  const out: number[] = []
  let hiddenAbove: number | null = null
  sections.value.forEach((sec, idx) => {
    const L = sectionLevel(sec)
    if (hiddenAbove !== null && L > hiddenAbove) return
    hiddenAbove = null
    out.push(idx)
    if (collapsed.value[sec.id] && blockEnd(sections.value, idx) > idx + 1) {
      hiddenAbove = L
    }
  })
  return out
})

const dragRange = computed(() => {
  if (!dragId.value) return { from: -1, end: -1 }
  const from = sections.value.findIndex(s => s.id === dragId.value)
  return from >= 0 ? { from, end: blockEnd(sections.value, from) } : { from: -1, end: -1 }
})

const parentOfActive = computed(() => {
  const idx = activeIndex.value
  const sec = activeSection.value
  if (idx < 0 || !sec || sectionLevel(sec) === 1) return ''
  let k = idx - 1
  while (k >= 0 && sectionLevel(sections.value[k]) >= sectionLevel(sec)) k -= 1
  return k >= 0 ? sections.value[k].title : ''
})

const levelOptionsForActive = computed(() => {
  const idx = activeIndex.value
  const maxAllowed = idx <= 0 ? 1 : Math.min(3, sectionLevel(sections.value[idx - 1]) + 1)
  return ([1, 2, 3] as const).map(L => ({
    value: L,
    label: ['H1 (Section)', 'H2 (Subsection)', 'H3 (Sub-subsection)'][L - 1],
    disabled: L > maxAllowed,
  }))
})

function save() {
  if (!canSave.value) return
  const saved = templates.saveTemplate({
    id: id.value,
    isNew: isNew.value,
    name: name.value.trim(),
    description: description.value.trim(),
    sections: sections.value,
  })
  const wasNew = isNew.value
  id.value = saved.id
  isNew.value = false
  dirty.value = false
  savedOnce.value = true
  notifications.push(
    issueCount.value
      ? `Template saved. ${issueCount.value} ${issueCount.value === 1 ? 'section still needs' : 'sections still need'} setup.`
      : 'Template saved.',
    { kind: issueCount.value ? 'warn' : 'ok' },
  )
  if (wasNew) {
    void navigateTo(`/templates/${saved.id}`, { replace: true })
  }
}

function patchActive(fields: Partial<TemplateSection>) {
  if (!activeId.value) return
  sections.value = sections.value.map(s => (s.id === activeId.value ? { ...s, ...fields } : s))
  dirty.value = true
}

function setActiveLevel(newLevel: 1 | 2 | 3) {
  const idx = activeIndex.value
  if (idx < 0) return
  const delta = newLevel - sectionLevel(sections.value[idx])
  const end = blockEnd(sections.value, idx)
  sections.value = normalizeOutline(
    sections.value.map((sec, k) =>
      k >= idx && k < end
        ? { ...sec, level: Math.max(1, Math.min(3, sectionLevel(sec) + delta)) as 1 | 2 | 3 }
        : sec,
    ),
  )
  dirty.value = true
}

function selectSection(secId: string) {
  activeId.value = secId
  browse.value = null
  rowMenuId.value = null
}

function toggleCollapse(secId: string) {
  collapsed.value = { ...collapsed.value, [secId]: !collapsed.value[secId] }
  rowMenuId.value = null
}

function openAddSub(parentId: string) {
  collapsed.value = { ...collapsed.value, [parentId]: false }
  browse.value = { mode: 'sub', parentId }
  rowMenuId.value = null
}

function duplicateSection(secId: string) {
  const idx = sections.value.findIndex(s => s.id === secId)
  if (idx < 0 || sections.value.length >= MAX_SECTIONS) return
  const copy = makeNewSection({ ...structuredClone(sections.value[idx]), title: `${sections.value[idx].title} (copy)` })
  const end = blockEnd(sections.value, idx)
  sections.value = [...sections.value.slice(0, end), copy, ...sections.value.slice(end)]
  activeId.value = copy.id
  browse.value = null
  rowMenuId.value = null
  dirty.value = true
  notifications.push('Section duplicated.')
}

function removeSection(secId: string) {
  const idx = sections.value.findIndex(s => s.id === secId)
  if (idx < 0) return
  const end = blockEnd(sections.value, idx)
  const kids = end - idx - 1
  const before = structuredClone(sections.value)
  const prevActive = activeId.value
  const removedTitle = sections.value[idx].title
  const removedIncludesActive = sections.value.slice(idx, end).some(s => s.id === activeId.value)
  const nextActive = removedIncludesActive
    ? sections.value[end]?.id || sections.value[idx - 1]?.id || null
    : activeId.value

  sections.value = normalizeOutline([...sections.value.slice(0, idx), ...sections.value.slice(end)])
  activeId.value = nextActive
  rowMenuId.value = null
  dirty.value = true

  notifications.push(
    `Deleted “${removedTitle}”${kids ? ` and ${kids} ${kids === 1 ? 'subsection' : 'subsections'}` : ''}.`,
    {
      kind: 'neutral',
      undo: () => {
        sections.value = before
        activeId.value = prevActive
      },
    },
  )
}

function moveUp(secId: string) {
  const idx = sections.value.findIndex(s => s.id === secId)
  const target = prevSibling(sections.value, idx)
  rowMenuId.value = null
  if (target >= 0) {
    sections.value = moveBlock(sections.value, idx, target)
    dirty.value = true
  }
}

function moveDown(secId: string) {
  const idx = sections.value.findIndex(s => s.id === secId)
  const target = nextSibling(sections.value, idx)
  rowMenuId.value = null
  if (target >= 0) {
    sections.value = moveBlock(sections.value, idx, target)
    dirty.value = true
  }
}

function onDrop(targetId: string) {
  const from = sections.value.findIndex(s => s.id === dragId.value)
  const to = sections.value.findIndex(s => s.id === targetId)
  if (from >= 0 && to >= 0 && from !== to) {
    sections.value = moveBlock(sections.value, from, to)
    dirty.value = true
  }
  dragId.value = null
  overId.value = null
}

function pickFromLibrary(entry: SectionLibraryEntry) {
  const br = activeBrowse.value
  if (!br) return
  if (br.mode === 'replace') {
    patchActive({ title: entry.title })
    browse.value = null
    notifications.push(`Section changed to “${entry.title}”.`)
    return
  }
  if (sections.value.length >= MAX_SECTIONS) return

  let nextList: TemplateSection[]
  let created: TemplateSection
  if (br.mode === 'sub' && br.parentId) {
    const pi = sections.value.findIndex(s => s.id === br.parentId)
    const parent = sections.value[pi]
    const lvl = Math.min(3, sectionLevel(parent) + 1) as 1 | 2 | 3
    created = makeNewSection({ title: entry.title, rule: 'unset', level: lvl })
    const at = blockEnd(sections.value, pi)
    nextList = [...sections.value.slice(0, at), created, ...sections.value.slice(at)]
  }
  else {
    created = makeNewSection({ title: entry.title, rule: 'unset', level: entry.level })
    nextList = [...sections.value, created]
  }

  sections.value = normalizeOutline(nextList)
  activeId.value = created.id
  dirty.value = true
  notifications.push(`Added “${entry.title}” to outline (rule not specified).`)
}

function revealByIndex(targetIndex: number) {
  const sec = sections.value[targetIndex]
  if (!sec) return
  const nextCol = { ...collapsed.value }
  let curLevel = sectionLevel(sec)
  for (let j = targetIndex - 1; j >= 0 && curLevel > 1; j -= 1) {
    if (sectionLevel(sections.value[j]) < curLevel) {
      nextCol[sections.value[j].id] = false
      curLevel = sectionLevel(sections.value[j])
    }
  }
  collapsed.value = nextCol
  activeId.value = sec.id
  browse.value = null
}

const browseParent = computed(() =>
  activeBrowse.value?.mode === 'sub' && activeBrowse.value.parentId
    ? sections.value.find(s => s.id === activeBrowse.value!.parentId) || null
    : null,
)
</script>

<template>
  <div>
    <div class="mb-5 text-xs leading-[18px] text-gw-muted">
      <NuxtLink to="/templates" class="no-underline">Templates</NuxtLink>
      › {{ isNew ? 'New template' : (name || 'Untitled template') }}
    </div>

    <div class="mb-4 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h2 class="text-[22px] font-normal uppercase leading-[30px] tracking-[0.5px]">
          {{ isNew && !name ? 'New Template' : (name || 'Untitled template') }}
        </h2>
        <div class="mt-0.5 flex items-center gap-1.5 text-xs text-gw-muted">
          <span
            class="h-2 w-2 rounded-full"
            :class="dirty || (isNew && !savedOnce) ? 'bg-gw-unsaved' : 'bg-gw-success'"
          />
          {{ saveStatusText }}
        </div>
      </div>

      <div class="flex flex-wrap items-center gap-3">
        <button
          v-if="!name.trim()"
          type="button"
          class="gw-chip gw-chip--warning cursor-pointer border border-gw-warning/40 hover:brightness-95"
          title="Click to focus the Template name field"
          @click="focusTemplateName"
        >
          <GwIcon name="warn" :size="14" />
          Template name required
        </button>
        <span v-else-if="sections.length === 0" class="gw-chip gw-chip--warning">
          <GwIcon name="warn" :size="14" />
          Add at least 1 section
        </span>
        <button
          v-if="unsetCount > 0"
          type="button"
          class="gw-chip gw-chip--warning cursor-pointer border border-gw-warning/40 hover:brightness-95"
          title="Click to jump to the first section without an automation rule"
          @click="jumpToFirstUnset"
        >
          <GwIcon name="warn" :size="14" />
          {{ unsetCount }} {{ unsetCount === 1 ? 'section needs' : 'sections need' }} a rule
        </button>
        <span v-else-if="otherIssueCount" class="gw-chip gw-chip--warning">
          <GwIcon name="warn" :size="14" />
          {{ otherIssueCount }} {{ otherIssueCount === 1 ? 'section needs' : 'sections need' }} setup
        </span>
        <NuxtLink to="/templates" class="gw-btn gw-btn--outlined">Cancel</NuxtLink>
        <button
          type="button"
          class="gw-btn gw-btn--primary"
          :disabled="!canSave"
          :title="saveDisabledReason || 'Save template'"
          @click="save"
        >
          Save Template
        </button>
      </div>
    </div>

    <!-- Template Details Card -->
    <section class="gw-card mb-4 grid grid-cols-1 gap-x-5 gap-y-4 px-5 py-[18px] lg:grid-cols-[minmax(260px,1.15fr)_minmax(0,1.85fr)]">
      <div class="flex flex-col gap-1">
        <label for="tpl-name" class="text-[11.5px] text-gw-muted">Template name *</label>
        <input
          id="tpl-name"
          v-model="name"
          type="text"
          class="gw-outlined-input"
          placeholder="e.g., Standard QI Proposal, HIV Live Symposium, General Oncology"
          @input="dirty = true"
        >
      </div>

      <div class="flex flex-col gap-1">
        <label for="tpl-desc" class="text-[11.5px] text-gw-muted">
          Description / Notes <span class="text-gw-faint">(optional)</span>
        </label>
        <input
          id="tpl-desc"
          v-model="description"
          type="text"
          class="gw-outlined-input"
          placeholder="Describe when writers should pick this template (tag filtering is configured per section below)"
          @input="dirty = true"
        >
      </div>
    </section>

    <!-- Two-Pane Builder -->
    <div class="grid grid-cols-1 items-start gap-4 lg:grid-cols-[minmax(300px,380px)_minmax(0,1fr)]">
      <!-- Left: Section Outline -->
      <section aria-label="Section outline" class="gw-card flex max-h-[calc(100vh-24px)] flex-col lg:sticky lg:top-3 lg:z-20">
        <div class="border-b border-gw-surface-4 px-4 pb-2.5 pt-4">
          <div class="flex items-center justify-between">
            <h3 class="text-sm font-medium uppercase tracking-[0.04em]">Section Outline</h3>
            <span class="text-xs text-gw-faint">{{ sections.length }} / {{ MAX_SECTIONS }}</span>
          </div>
          <div class="my-2 h-1 overflow-hidden rounded bg-[#e0e0e0]">
            <div class="h-full bg-gw-primary transition-all" :style="{ width: `${Math.round((sections.length / MAX_SECTIONS) * 100)}%` }" />
          </div>
          <div class="flex flex-wrap gap-2.5 text-[11.5px] text-gw-ink-3">
            <span v-for="k in (['ai', 'latest', 'specific', 'blank', 'unset'] as SectionRule[])" :key="k" class="inline-flex items-center gap-1">
              <span class="gw-rule-ico gw-rule-ico--sm" :class="`gw-rule-ico--${k}`">
                <GwIcon :name="RULE_META[k].icon" :size="12" />
              </span>
              {{ RULE_META[k].label }}
            </span>
          </div>
        </div>

        <div v-if="sections.length === 0" class="px-4 py-6 text-center text-xs text-gw-muted">
          No sections yet. Pick the first one from the section library on the right.
        </div>

        <ol class="flex-1 overflow-y-auto py-1.5">
          <li
            v-for="(secIdx, visIdx) in visibleIndices"
            :key="sections[secIdx].id"
            draggable="true"
            class="group relative"
            :class="[
              sections[secIdx].id === activeId ? 'bg-gw-primary-50 shadow-[inset_3px_0_0_var(--gw-primary)]' : '',
              overId === sections[secIdx].id && dragId && dragId !== sections[secIdx].id
                ? (dragRange.from < secIdx ? 'shadow-[inset_0_-2px_0_var(--gw-primary)]' : 'shadow-[inset_0_2px_0_var(--gw-primary)]')
                : '',
            ]"
            :style="{ opacity: dragRange.from >= 0 && secIdx >= dragRange.from && secIdx < dragRange.end ? 0.4 : 1 }"
            @dragstart="dragId = sections[secIdx].id"
            @dragover.prevent="overId = sections[secIdx].id"
            @drop.prevent="onDrop(sections[secIdx].id)"
            @dragend="dragId = null; overId = null"
          >
            <div
              class="flex items-center gap-0.5 pr-1.5"
              :style="{ paddingLeft: `${(sectionLevel(sections[secIdx]) - 1) * 16}px` }"
            >
              <span class="inline-flex w-[18px] cursor-grab justify-center text-[#BDBDBD] opacity-0 group-hover:opacity-100" title="Drag to reorder">
                <GwIcon name="drag" :size="14" />
              </span>

              <button
                v-if="blockEnd(sections, secIdx) - secIdx - 1 > 0"
                type="button"
                class="inline-flex h-[22px] w-[22px] items-center justify-center rounded border-0 bg-transparent text-gw-ink-2 hover:bg-black/5"
                :aria-expanded="!collapsed[sections[secIdx].id]"
                :aria-label="`${collapsed[sections[secIdx].id] ? 'Expand' : 'Collapse'} ${sections[secIdx].title}`"
                @click="toggleCollapse(sections[secIdx].id)"
              >
                <GwIcon :name="collapsed[sections[secIdx].id] ? 'chevronRight' : 'chevronDown'" :size="14" />
              </button>
              <span v-else class="w-[22px] shrink-0" />

              <button
                type="button"
                :aria-current="sections[secIdx].id === activeId ? 'true' : 'false'"
                :title="`${sections[secIdx].title} · ${RULE_META[sections[secIdx].rule].short}`"
                class="flex min-w-0 flex-1 items-center gap-1.5 border-0 bg-transparent px-1 text-left"
                :class="[
                  sectionLevel(sections[secIdx]) === 1 ? 'min-h-[40px] text-[13.5px] font-semibold' : 'min-h-[36px] text-[13px]',
                  sectionLevel(sections[secIdx]) === 3 ? 'text-gw-ink-3' : 'text-gw-ink',
                  sections[secIdx].id === activeId ? 'text-gw-primary-700' : '',
                ]"
                @click="selectSection(sections[secIdx].id)"
              >
                <span class="min-w-0 flex-1 truncate">{{ sections[secIdx].title }}</span>
                <span
                  v-if="collapsed[sections[secIdx].id] && blockEnd(sections, secIdx) - secIdx - 1 > 0"
                  class="gw-chip h-[18px] px-1.5 text-[10.5px] leading-[18px]"
                >
                  {{ blockEnd(sections, secIdx) - secIdx - 1 }}
                </span>
                <span
                  v-if="rowWarningTitle(sections[secIdx])"
                  :title="rowWarningTitle(sections[secIdx])"
                  class="inline-flex items-center gap-0.5 text-gw-warning"
                >
                  <GwIcon name="warn" :size="14" />
                  <span
                    v-if="!issueOfSection(sections[secIdx]) && zeroMatchWarning(sections[secIdx])"
                    class="rounded bg-gw-warning-bg px-1 text-[10px] font-medium text-gw-warning-ink"
                  >
                    0
                  </span>
                </span>
                <span v-if="sections[secIdx].lockEdit" title="Locked in Drafts" class="text-gw-faint">
                  <GwIcon name="lock" :size="12" />
                </span>
                <span class="gw-rule-ico gw-rule-ico--sm" :class="`gw-rule-ico--${sections[secIdx].rule}`">
                  <GwIcon :name="RULE_META[sections[secIdx].rule].icon" :size="12" />
                </span>
              </button>

              <button
                type="button"
                class="gw-icon-btn gw-icon-btn--sm"
                :class="sections[secIdx].id === activeId || rowMenuId === sections[secIdx].id ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'"
                :aria-label="`More actions for ${sections[secIdx].title}`"
                aria-haspopup="menu"
                :aria-expanded="rowMenuId === sections[secIdx].id"
                @click.stop="openRowMenu(sections[secIdx].id, $event)"
              >
                <GwIcon name="kebab" :size="16" />
              </button>
            </div>
          </li>
        </ol>

        <div class="border-t border-gw-surface-4 px-4 py-3">
          <button
            type="button"
            class="gw-btn gw-btn--outlined w-full"
            :disabled="sections.length >= MAX_SECTIONS"
            @click="browse = { mode: 'add' }; rowMenuId = null"
          >
            <GwIcon name="plus" :size="16" />
            Add Section
          </button>
          <div class="mt-1.5 text-center text-[11.5px] text-gw-faint">
            Opens the section library · {{ sections.length >= MAX_SECTIONS ? 'This template has reached the 50-section limit.' : `${MAX_SECTIONS - sections.length} of ${MAX_SECTIONS} sections remaining` }}
          </div>
        </div>
      </section>

      <!-- Right Pane: Section Library Browser OR Section Config -->
      <section class="gw-card flex min-h-[640px] flex-col">
        <SectionLibraryBrowser
          v-if="activeBrowse"
          :mode="activeBrowse.mode"
          :parent-title="browseParent?.title"
          :forced-level="browseParent ? (Math.min(3, sectionLevel(browseParent) + 1) as 1 | 2 | 3) : undefined"
          :existing-titles="sections.map(s => s.title.toLowerCase())"
          :can-close="sections.length > 0"
          :active-title="activeSection?.title"
          @pick="pickFromLibrary"
          @close="browse = null"
        />
        <SectionConfigPane
          v-else-if="activeSection"
          :section="activeSection"
          :index="activeIndex"
          :total="sections.length"
          :parent-title="parentOfActive"
          :level-options="levelOptionsForActive"
          @patch="patchActive"
          @set-level="setActiveLevel"
          @open-replace="browse = { mode: 'replace' }"
          @duplicate="duplicateSection(activeSection.id)"
          @remove="removeSection(activeSection.id)"
          @prev="revealByIndex(activeIndex - 1)"
          @next="revealByIndex(activeIndex + 1)"
        />
      </section>
    </div>

    <Teleport to="body">
      <button
        v-if="rowMenuId"
        type="button"
        tabindex="-1"
        aria-label="Close menu"
        class="fixed inset-0 z-40 cursor-default border-0 bg-transparent"
        @click="closeRowMenu"
      />
      <div
        v-if="rowMenuSection && rowMenuIndex >= 0"
        role="menu"
        class="gw-menu fixed z-50 w-[200px]"
        :style="{
          top: `${rowMenuPos.top}px`,
          left: `${rowMenuPos.left}px`,
          transform: rowMenuPos.openUp ? 'translateY(-100%)' : undefined,
        }"
      >
        <button
          v-if="sectionLevel(rowMenuSection) < 3 && sections.length < MAX_SECTIONS"
          type="button"
          role="menuitem"
          class="gw-menu__item"
          @click="openAddSub(rowMenuSection.id)"
        >
          <GwIcon name="plus" /> Add subsection
        </button>
        <button type="button" role="menuitem" class="gw-menu__item" @click="duplicateSection(rowMenuSection.id)">
          <GwIcon name="copy" /> Duplicate
        </button>
        <button
          type="button"
          role="menuitem"
          class="gw-menu__item"
          :disabled="prevSibling(sections, rowMenuIndex) < 0"
          @click="moveUp(rowMenuSection.id)"
        >
          <GwIcon name="arrowUp" /> Move up
        </button>
        <button
          type="button"
          role="menuitem"
          class="gw-menu__item"
          :disabled="nextSibling(sections, rowMenuIndex) < 0"
          @click="moveDown(rowMenuSection.id)"
        >
          <GwIcon name="arrowDown" /> Move down
        </button>
        <div class="my-1.5 h-px bg-gw-surface-4" />
        <button type="button" role="menuitem" class="gw-menu__item text-gw-error" @click="removeSection(rowMenuSection.id)">
          <GwIcon name="trash" /> Delete
        </button>
      </div>
    </Teleport>
  </div>
</template>
