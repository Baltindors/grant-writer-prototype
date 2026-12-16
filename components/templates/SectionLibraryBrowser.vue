<script setup lang="ts">
import type { ConfiguredSectionRule, SectionLibraryEntry } from '~/types/grantWriter'

const props = defineProps<{
  mode: 'add' | 'sub' | 'replace'
  parentTitle?: string
  forcedLevel?: 1 | 2 | 3
  existingTitles: string[]
  canClose: boolean
  activeTitle?: string
}>()

const emit = defineEmits<{
  pick: [entry: SectionLibraryEntry]
  close: []
}>()

const templates = useTemplatesStore()
const library = useLibraryStore()

const query = ref('')
const levelFilter = ref<'All' | 'H1' | 'H2' | 'H3'>('All')

const RULE_LABELS: Record<ConfiguredSectionRule, string> = {
  ai: 'AI Draft',
  latest: 'Use Latest',
  specific: 'Use Specific',
  blank: 'Leave Blank',
}

const filtered = computed(() => {
  const q = query.value.toLowerCase().trim()
  return templates.activeSectionLibrary
    .filter((entry) => {
      if (levelFilter.value !== 'All' && `H${entry.level}` !== levelFilter.value) return false
      return !q || entry.title.toLowerCase().includes(q)
    })
    .sort((a, b) => a.level - b.level || b.count - a.count || a.title.localeCompare(b.title))
})

const headingTitle = computed(() => {
  if (props.mode === 'replace') return `Replace “${props.activeTitle}”`
  if (props.mode === 'sub' && props.parentTitle) return `Add a subsection under “${props.parentTitle}”`
  return 'Add sections to outline'
})

const headingSub = computed(() => {
  if (props.mode === 'replace') return 'Choose the canonical library section this one should use. Its rule and settings are kept.'
  if (props.mode === 'sub' && props.parentTitle) return `Click + Add to append H${props.forcedLevel || 2} subsections under “${props.parentTitle}”. Rules start as Not specified.`
  return 'Click + Add on each canonical section to build your outline first. New sections start as Not specified — click Done adding or any section on the left to configure its rule.'
})

const ingestedCount = computed(() => Math.max(library.activeGrants.length, templates.activePastGrants.length))

function isAlreadyInOutline(title: string): boolean {
  const lower = title.toLowerCase()
  if (props.mode === 'replace' && props.activeTitle?.toLowerCase() === lower) {
    return false
  }
  return props.existingTitles.includes(lower)
}

function levelTagClass(level: 1 | 2 | 3) {
  if (level === 1) return 'border-gw-primary-700 bg-gw-primary-700 text-white'
  if (level === 2) return 'border-gw-primary-700 bg-white text-gw-primary-700'
  return 'border-[#BDBDBD] bg-gw-surface-3 text-gw-ink-3'
}

function addDay0Starter(title: string, rule: ConfiguredSectionRule) {
  emit('pick', {
    title,
    level: props.forcedLevel || 1,
    rule,
    count: 0,
  })
}
</script>

<template>
  <div class="flex flex-1 flex-col">
    <div class="flex items-start gap-2 border-b border-gw-surface-4 px-5 pb-3.5 pt-[18px]">
      <div class="min-w-0 flex-1">
        <div class="text-[11px] font-medium uppercase tracking-[0.06em] text-gw-faint">Section library</div>
        <h3 class="mt-0.5 text-lg font-medium leading-6 text-gw-ink">{{ headingTitle }}</h3>
        <div class="mt-0.5 text-[12.5px] text-gw-muted">{{ headingSub }}</div>
      </div>
      <div v-if="canClose" class="flex shrink-0 items-center gap-1.5">
        <button
          v-if="mode !== 'replace'"
          type="button"
          class="gw-btn gw-btn--primary gw-btn--sm"
          @click="$emit('close')"
        >
          Done adding · Configure rules
        </button>
        <button type="button" class="gw-icon-btn" aria-label="Close section library" @click="$emit('close')">
          <GwIcon name="close" />
        </button>
      </div>
    </div>

    <!-- Day 0 Empty Section Library State -->
    <div v-if="templates.activeSectionLibrary.length === 0" class="flex flex-1 flex-col items-center justify-center px-6 py-10 text-center">
      <div class="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-gw-primary-50 text-gw-primary">
        <GwIcon name="list" :size="24" />
      </div>
      <h4 class="text-[15px] font-medium text-gw-ink">Your Section Library is empty</h4>
      <p class="mt-1.5 max-w-[460px] text-[13px] leading-5 text-gw-muted">
        Reusable section headings are extracted automatically once historical .docx grants are ingested in the Library.
      </p>
      <div class="mt-4 flex flex-wrap items-center justify-center gap-2.5">
        <NuxtLink to="/library" class="gw-btn gw-btn--primary gw-btn--sm">
          <GwIcon name="upload" :size="14" />
          Go to Library &amp; Upload Grant
        </NuxtLink>
      </div>

      <div class="mt-6 w-full max-w-[480px] rounded-lg border border-gw-line bg-gw-surface-2 p-4 text-left">
        <div class="text-[11px] font-medium uppercase tracking-[0.05em] text-gw-faint">
          Or add a starter outline section to test Day-0 rule states
        </div>
        <div class="mt-2.5 flex flex-wrap gap-2">
          <button
            type="button"
            class="gw-btn gw-btn--outlined gw-btn--xs"
            :disabled="isAlreadyInOutline('Executive Summary')"
            @click="addDay0Starter('Executive Summary', 'ai')"
          >
            + Executive Summary (AI Draft)
          </button>
          <button
            type="button"
            class="gw-btn gw-btn--outlined gw-btn--xs"
            :disabled="isAlreadyInOutline('Outcomes Measurement Plan')"
            @click="addDay0Starter('Outcomes Measurement Plan', 'latest')"
          >
            + Outcomes Plan (Use Latest)
          </button>
          <button
            type="button"
            class="gw-btn gw-btn--outlined gw-btn--xs"
            :disabled="isAlreadyInOutline('Quality Improvement Methodology')"
            @click="addDay0Starter('Quality Improvement Methodology', 'specific')"
          >
            + QI Methodology (Use Specific)
          </button>
        </div>
      </div>
    </div>

    <!-- Populated Section Library Browser -->
    <div v-else class="flex min-h-0 flex-1 flex-col gap-3 px-5 py-4">
      <label class="flex h-9 items-center gap-2 rounded border border-gw-line px-3">
        <GwIcon name="search" :size="16" />
        <span class="sr-only">Search the section library</span>
        <input
          v-model="query"
          type="search"
          placeholder="Search sections from past grants, e.g. Needs Assessment"
          class="min-w-0 flex-1 border-0 bg-transparent text-[13px] outline-none"
        >
      </label>

      <div class="flex flex-wrap items-center gap-2">
        <span class="text-xs text-gw-faint">
          Showing all unique canonical sections across {{ ingestedCount }} ingested {{ ingestedCount === 1 ? 'grant' : 'grants' }}
        </span>
        <span class="flex-1" />
        <div role="group" aria-label="Heading level" class="inline-flex rounded-2xl bg-gw-surface-4 p-[3px]">
          <button
            v-for="lvl in (['All', 'H1', 'H2', 'H3'] as const)"
            :key="lvl"
            type="button"
            :aria-pressed="levelFilter === lvl"
            class="h-[26px] rounded-[13px] px-3 text-[11.5px] font-medium uppercase tracking-[0.4px]"
            :class="levelFilter === lvl ? 'bg-gw-primary text-white' : 'text-gw-ink-2'"
            @click="levelFilter = lvl"
          >
            {{ lvl }}
          </button>
        </div>
      </div>

      <div class="text-xs text-gw-faint">
        {{ filtered.length }} of {{ templates.activeSectionLibrary.length }} canonical sections
      </div>

      <ul class="max-h-[540px] flex-1 divide-y divide-gw-surface-4 overflow-y-auto rounded-md border border-gw-line">
        <li v-for="entry in filtered" :key="entry.title">
          <button
            type="button"
            :disabled="isAlreadyInOutline(entry.title)"
            class="flex w-full items-center gap-3 px-3.5 py-2.5 text-left"
            :class="isAlreadyInOutline(entry.title)
              ? 'cursor-not-allowed bg-gw-surface-2 opacity-65'
              : 'cursor-pointer bg-white hover:bg-gw-primary-50'"
            @click="$emit('pick', entry)"
          >
            <span
              class="inline-flex h-5 min-w-[26px] shrink-0 items-center justify-center rounded border px-1 text-[10.5px] font-semibold"
              :class="levelTagClass(forcedLevel || entry.level)"
            >
              H{{ forcedLevel || entry.level }}
            </span>
            <span class="flex min-w-0 flex-1 flex-col gap-0.5">
              <span class="text-[13.5px] font-medium leading-[19px] text-gw-ink">{{ entry.title }}</span>
              <span class="flex flex-wrap items-center gap-x-2 gap-y-1 text-[11.5px] text-gw-faint">
                <span>{{ entry.count }} sample {{ entry.count === 1 ? 'passage' : 'passages' }} across ingested grants</span>
                <span>·</span>
                <span>Usually {{ RULE_LABELS[entry.rule] }}</span>
              </span>
            </span>
            <span
              v-if="isAlreadyInOutline(entry.title)"
              class="gw-chip h-5 shrink-0 text-[10.5px] leading-5"
            >
              In outline
            </span>
            <span
              v-else
              class="inline-flex shrink-0 items-center gap-1 text-xs font-medium uppercase tracking-[0.4px] text-gw-primary"
            >
              <GwIcon name="plus" :size="14" />
              {{ mode === 'replace' ? 'Use' : 'Add' }}
            </span>
          </button>
        </li>
        <li v-if="filtered.length === 0" class="px-4 py-6 text-center text-gw-muted">
          No canonical sections match your search or heading level filter.
        </li>
      </ul>

      <div class="flex items-start gap-2.5 rounded bg-gw-primary-50 px-3.5 py-2.5 text-xs text-gw-ink-2">
        <GwIcon name="info" :size="16" class="mt-0.5 text-gw-primary" />
        <span>
          Can’t find a section? The library grows automatically: headings from every grant ingested in the
          <NuxtLink to="/library">Library</NuxtLink> are added here.
        </span>
      </div>
    </div>
  </div>
</template>
