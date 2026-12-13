<script setup lang="ts">
import type { SectionMappingUpdate } from '~/types/grantWriter'

interface CardDraft {
  mode: 'existing' | 'new'
  existingType: string
  customName: string
}

const library = useLibraryStore()
const taxonomy = useTaxonomyStore()

const filter = ref<'review' | 'auto'>('review')
const draft = ref<Record<string, CardDraft>>({})
const attemptedSave = ref(false)

const grant = computed(() =>
  library.reviewDrawerGrantId
    ? library.grants.find(g => g.id === library.reviewDrawerGrantId) || null
    : null,
)

function buildInitialDraft(
  sec: NonNullable<typeof grant.value>['sections'] extends Array<infer T> | null | undefined ? T : never,
): CardDraft {
  const isNew = sec.type === '__new'
    || !taxonomy.allSectionTypes.some(t => t.toLowerCase() === (sec.type || '').toLowerCase())
  const suggestedName = sec.customTypeName || (sec.type && sec.type !== '__new' ? sec.type : sec.heading)
  return {
    mode: isNew ? 'new' : 'existing',
    existingType: isNew ? '' : sec.type,
    customName: suggestedName,
  }
}

watch(
  () => library.reviewDrawerGrantId,
  (id) => {
    attemptedSave.value = false
    if (!id) return
    const g = library.grants.find(x => x.id === id)
    if (!g || !g.sections) return
    const next: Record<string, CardDraft> = {}
    for (const sec of g.sections) {
      next[sec.id] = buildInitialDraft(sec)
    }
    draft.value = next
    const hasFlagged = g.sections.some(s => s.needsReview)
    filter.value = hasFlagged ? 'review' : 'auto'
  },
  { immediate: true },
)

const sections = computed(() => {
  if (!grant.value?.sections) return []
  const list = grant.value.sections
  const existingSet = new Set(taxonomy.allSectionTypes.map(t => t.toLowerCase()))
  return list.map((sec, idx) => {
    const d = draft.value[sec.id] || buildInitialDraft(sec)
    const needs = sec.needsReview && !sec.resolved
    const trimmed = d.customName.trim()
    const invalidName = d.mode === 'new' && !trimmed
    const duplicateExisting = d.mode === 'new' && Boolean(trimmed) && existingSet.has(trimmed.toLowerCase())

    let parentH1Label = ''
    if (sec.level > 1) {
      for (let j = idx - 1; j >= 0; j--) {
        if (list[j].level === 1) {
          const pd = draft.value[list[j].id]
          parentH1Label = pd
            ? (pd.mode === 'existing' ? pd.existingType : pd.customName.trim() || list[j].heading)
            : list[j].heading
          break
        }
      }
    }

    return {
      ...sec,
      draft: d,
      needs,
      invalidName,
      duplicateExisting,
      parentH1Label,
    }
  })
})

const needCount = computed(() => sections.value.filter(s => s.needs).length)
const flaggedCount = computed(() => sections.value.filter(s => s.needsReview).length)
const autoCount = computed(() => sections.value.length - flaggedCount.value)

const visibleList = computed(() =>
  sections.value.filter(s => (filter.value === 'review' ? s.needsReview : !s.needsReview)),
)

const inheritedTags = computed(() => {
  const g = grant.value
  if (!g) return []
  return [
    ['TA', g.ta],
    ['Disease', g.disease],
    ...g.formats.map(f => ['Format', f]),
    ...g.supporters.map(s => ['Supporter', s]),
    ['Status', g.status],
  ]
})

function unsavedNewNamesFor(excludeSecId: string): string[] {
  const seen = new Set<string>()
  const existingLc = new Set(taxonomy.allSectionTypes.map(t => t.toLowerCase()))
  const result: string[] = []
  for (const [id, d] of Object.entries(draft.value)) {
    if (id === excludeSecId || d.mode !== 'new') continue
    const clean = d.customName.trim()
    if (!clean) continue
    const key = clean.toLowerCase()
    if (existingLc.has(key) || seen.has(key)) continue
    seen.add(key)
    result.push(clean)
  }
  return result
}

function updateCard(secId: string, patch: Partial<CardDraft>) {
  const cur = draft.value[secId]
  if (!cur) return
  draft.value = {
    ...draft.value,
    [secId]: { ...cur, ...patch },
  }
}

function onSelectChange(secId: string, rawValue: string) {
  const cur = draft.value[secId]
  if (!cur) return

  if (rawValue === '__new') {
    updateCard(secId, {
      mode: 'new',
      existingType: '',
    })
    return
  }

  if (rawValue.startsWith('__draft_new::')) {
    const sharedName = rawValue.slice('__draft_new::'.length)
    updateCard(secId, {
      mode: 'new',
      existingType: '',
      customName: sharedName,
    })
    return
  }

  updateCard(secId, {
    mode: 'existing',
    existingType: rawValue,
  })
}

function onCustomNameInput(secId: string, val: string) {
  updateCard(secId, { customName: val })
}

function saveMappings() {
  if (!grant.value) return

  const hasInvalid = sections.value.some(
    s => s.invalidName || s.duplicateExisting,
  )
  if (hasInvalid) {
    attemptedSave.value = true
    return
  }

  const payload: Record<string, SectionMappingUpdate> = {}
  for (const sec of sections.value) {
    const d = sec.draft
    payload[sec.id] = {
      mode: d.mode,
      type: d.mode === 'existing' ? d.existingType : '__new',
      customName: d.mode === 'new' ? d.customName.trim() : undefined,
      resolved: true,
    }
  }

  library.saveSectionMappings(grant.value.id, payload)
}

function onKeydown(e: KeyboardEvent) {
  if (e.key === 'Escape' && library.reviewDrawerGrantId) {
    library.closeReviewDrawer()
  }
}

onMounted(() => window.addEventListener('keydown', onKeydown))
onBeforeUnmount(() => window.removeEventListener('keydown', onKeydown))
</script>

<template>
  <template v-if="grant && grant.sections">
    <button
      type="button"
      class="fixed inset-0 z-[55] border-0 bg-[var(--gw-scrim)]"
      aria-label="Close"
      tabindex="-1"
      @click="library.closeReviewDrawer()"
    />
    <aside
      role="dialog"
      aria-modal="true"
      aria-labelledby="sd-title"
      class="gw-drawer-in fixed inset-y-0 right-0 z-[56] flex w-full max-w-[760px] flex-col bg-white shadow-[-8px_0_24px_rgba(0,0,0,0.18)]"
    >
      <div class="flex items-start gap-3 border-b border-gw-surface-4 pb-3 pl-7 pr-5 pt-5">
        <div class="min-w-0 flex-1">
          <h2 id="sd-title" class="font-title text-lg font-medium uppercase tracking-[0.02em] text-gw-ink">
            Review sections
          </h2>
          <p class="mt-0.5 text-gw-muted">{{ grant.title }}</p>
        </div>
        <button type="button" class="gw-icon-btn" aria-label="Close" @click="library.closeReviewDrawer()">
          <GwIcon name="close" />
        </button>
      </div>

      <div class="border-b border-[#E3EDF8] bg-gw-primary-50 px-7 py-3">
        <div class="mb-1.5 text-[11.5px] font-medium uppercase tracking-[0.04em] text-gw-primary-700">
          Every section inherits these tags
        </div>
        <div class="flex flex-wrap gap-1.5">
          <span v-for="(tag, idx) in inheritedTags" :key="idx" class="gw-chip gw-chip--outline">
            <span class="text-gw-faint">{{ tag[0] }}:</span>
            {{ tag[1] }}
          </span>
        </div>
      </div>

      <div class="flex flex-wrap items-center gap-x-3 gap-y-2.5 px-7 pb-2.5 pt-3.5">
        <span class="text-[13px] text-gw-ink-2">
          <template v-if="needCount && autoCount === 0">
            {{ needCount }} of {{ sections.length }} sections are new. Rename any section below, then click Save mappings.
          </template>
          <template v-else-if="needCount">
            {{ needCount }} of {{ sections.length }} sections need a quick check. {{ autoCount }} matched automatically.
          </template>
          <template v-else>
            All {{ sections.length }} sections are matched.
          </template>
        </span>

        <div role="group" aria-label="Filter sections" class="ml-auto inline-flex rounded-2xl bg-gw-surface-4 p-[3px]">
          <button
            type="button"
            :aria-pressed="filter === 'review'"
            class="h-[26px] rounded-[13px] px-3.5 text-[11.5px] font-medium uppercase tracking-[0.4px]"
            :class="filter === 'review' ? 'bg-gw-primary text-white' : 'text-gw-ink-2'"
            @click="filter = 'review'"
          >
            Needs review ({{ needCount }})
          </button>
          <button
            type="button"
            :aria-pressed="filter === 'auto'"
            class="h-[26px] rounded-[13px] px-3.5 text-[11.5px] font-medium uppercase tracking-[0.4px]"
            :class="filter === 'auto' ? 'bg-gw-primary text-white' : 'text-gw-ink-2'"
            @click="filter = 'auto'"
          >
            Auto-matched ({{ autoCount }})
          </button>
        </div>
      </div>

      <ol class="flex-1 space-y-2.5 overflow-y-auto px-7 pb-5 pt-1">
        <li
          v-if="visibleList.length === 0"
          class="rounded-md border border-dashed border-gw-line px-5 py-8 text-center text-[13px] text-gw-muted"
        >
          {{ filter === 'review' ? 'No sections flagged for review in this grant.' : 'No auto-matched sections yet — save new sections so future uploads auto-match.' }}
        </li>

        <li
          v-for="sec in visibleList"
          :key="sec.id"
          class="rounded-md border border-l-4 bg-white px-3.5 py-3"
          :class="sec.needs ? 'border-gw-warning-line border-l-gw-warning' : 'border-gw-line border-l-gw-success'"
          :style="{ marginLeft: sec.level === 2 ? '24px' : sec.level === 3 ? '48px' : '0px' }"
        >
          <div class="flex flex-wrap items-center gap-x-2.5 gap-y-1.5">
            <span class="rounded bg-gw-surface-4 px-1.5 py-0.5 font-mono text-[10.5px] font-medium text-gw-ink-3">
              H{{ sec.level }}
            </span>
            <span class="min-w-0 flex-1 text-sm font-medium leading-5 text-gw-ink">{{ sec.heading }}</span>
            <span
              v-if="sec.draft.mode === 'new'"
              class="gw-badge-new"
              title="Will be saved as a new section"
            >
              NEW
            </span>
            <span
              v-else
              class="gw-chip gw-chip--primary h-5 px-2 text-[10.5px] leading-5"
            >
              Existing
            </span>
            <span class="gw-chip" :class="sec.needs ? 'gw-chip--warning' : 'gw-chip--success'">
              {{ sec.needs ? 'Needs review' : 'Matched' }}
            </span>
          </div>

          <p class="my-1.5 line-clamp-2 text-[12.5px] leading-[18px] text-gw-faint">
            {{ sec.excerpt }}
          </p>

          <div class="flex flex-wrap items-end gap-x-3 gap-y-2">
            <label class="flex min-w-[220px] flex-1 flex-col gap-0.5 text-[11.5px] text-gw-muted">
              Section
              <select
                class="gw-outlined-select"
                :value="sec.draft.mode === 'new' ? '__new' : sec.draft.existingType"
                @change="onSelectChange(sec.id, ($event.target as HTMLSelectElement).value)"
              >
                <optgroup
                  v-for="cat in taxonomy.sectionTypeCategories"
                  :key="cat.name"
                  :label="cat.name"
                >
                  <option v-for="item in cat.items" :key="item" :value="item">{{ item }}</option>
                </optgroup>
                <optgroup
                  v-if="unsavedNewNamesFor(sec.id).length > 0"
                  label="New sections in this grant"
                >
                  <option
                    v-for="name in unsavedNewNamesFor(sec.id)"
                    :key="name"
                    :value="`__draft_new::${name}`"
                  >
                    {{ name }} (new)
                  </option>
                </optgroup>
                <option value="__new">+ Create / name new section…</option>
              </select>
            </label>
          </div>

          <!-- Inline Editable New Section Name (one and the same as the category/section) -->
          <div
            v-if="sec.draft.mode === 'new'"
            class="mt-2.5 rounded bg-gw-surface-2 px-3 py-2.5"
          >
            <label class="flex flex-col gap-0.5 text-[11.5px] text-gw-muted">
              New section name
              <input
                type="text"
                class="gw-outlined-input h-[34px]"
                :class="(attemptedSave && sec.invalidName) || sec.duplicateExisting ? 'border-gw-error outline-gw-error' : ''"
                :value="sec.draft.customName"
                placeholder="Enter a section name"
                @input="onCustomNameInput(sec.id, ($event.target as HTMLInputElement).value)"
              >
              <span v-if="attemptedSave && sec.invalidName" class="text-[11px] text-gw-error">
                Enter a section name or pick an existing section.
              </span>
              <span v-else-if="sec.duplicateExisting" class="text-[11px] text-gw-error">
                “{{ sec.draft.customName.trim() }}” already exists. Select it from the Section dropdown above or enter a different name.
              </span>
              <span v-else-if="sec.level > 1 && sec.parentH1Label" class="text-[11px] text-gw-faint">
                Will be added under “{{ sec.parentH1Label }}”.
              </span>
              <span v-else class="text-[11px] text-gw-faint">
                Will be saved as a top-level section (H1) in Table of Contents order.
              </span>
            </label>
          </div>

          <p v-if="sec.needs" class="mt-1.5 text-xs text-gw-warning-ink-2">
            {{ sec.help }}
          </p>
        </li>
      </ol>

      <div class="flex flex-wrap items-center gap-3 border-t border-[var(--gw-line-2)] py-3.5 pl-7 pr-5">
        <span class="min-w-[200px] flex-1 text-xs text-gw-muted">
          The grant is already live. Saving updates its section tags and adds new sections to the Template Builder.
        </span>
        <button type="button" class="gw-btn gw-btn--outlined" @click="library.closeReviewDrawer()">
          Cancel
        </button>
        <button type="button" class="gw-btn gw-btn--primary" @click="saveMappings">
          Save mappings
        </button>
      </div>
    </aside>
  </template>
</template>
