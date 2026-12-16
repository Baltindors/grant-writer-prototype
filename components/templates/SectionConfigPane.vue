<script setup lang="ts">
import type { ConfiguredSectionRule, SectionRule, TagDim, TemplateSection } from '~/types/grantWriter'
import { hasActiveTagFilters, normalizeTagFilters } from '~/stores/templates'

const props = defineProps<{
  section: TemplateSection
  index: number
  total: number
  parentTitle: string
  levelOptions: Array<{ value: 1 | 2 | 3; label: string; disabled: boolean }>
}>()

const emit = defineEmits<{
  patch: [fields: Partial<TemplateSection>]
  setLevel: [level: 1 | 2 | 3]
  openReplace: []
  remove: []
  prev: []
  next: []
}>()

const templates = useTemplatesStore()
const ruleMenuOpen = ref(false)

/** Preserves AI Draft filters in UI memory when toggling away from AI Draft, without leaking them into boilerplate rules. */
const cachedAiFiltersBySectionId = ref<
  Record<string, { filters: Record<TagDim, string[]>; matchDraftContext: boolean }>
>({})

/** Preserves manual TA/Disease chips in UI memory when toggling Match Draft Context on/off. */
const cachedManualTaDiseaseBySectionId = ref<
  Record<string, { ta: string[]; disease: string[] }>
>({})

const RULES: Record<SectionRule, { label: string; icon: string; desc: string }> = {
  unset: { label: 'Not specified', icon: 'warn', desc: 'Choose an automation rule for this section before saving the template' },
  ai: { label: 'AI Draft', icon: 'sparkle', desc: 'Uses the vector database to generate a starting point' },
  latest: { label: 'Use Latest', icon: 'refresh', desc: 'Copies this section from the most recent past grant that matches the tags' },
  specific: { label: 'Use Specific', icon: 'lock', desc: 'Locks this section to the text from one past grant you choose; it will not auto-update' },
  blank: { label: 'Leave Blank', icon: 'pencil', desc: 'Inserts the header and leaves the body for manual writing' },
}

const CONFIGURABLE_RULES: ConfiguredSectionRule[] = ['ai', 'latest', 'specific', 'blank']

const VARS = ['{Therapeutic Area}', '{Disease State}', '{Program Format}', '{Supporters}']

const effectiveFilters = computed<Record<TagDim, string[]>>(() =>
  normalizeTagFilters(props.section.filters),
)

const matches = computed(() =>
  templates.matchPastGrantsForSection(props.section.title, effectiveFilters.value),
)

const chosenGrant = computed(() => {
  if (props.section.rule === 'specific') {
    return templates.pastGrants.find(g => g.id === props.section.grantId) || null
  }
  return matches.value[0] || null
})

const passageEst = computed(() =>
  templates.estimatePassagesForSection(props.section.title, effectiveFilters.value),
)

const libEntry = computed(() =>
  templates.sectionLibrary.find(
    e => e.title.toLowerCase() === props.section.title.toLowerCase(),
  ) || null,
)

const libCount = computed(() => (libEntry.value && !libEntry.value.archived ? libEntry.value.count : 0))
const isArchivedSource = computed(() => templates.isSectionArchived(props.section.title))

function addTag(dim: TagDim, val: string) {
  const next = structuredClone(effectiveFilters.value)
  if (!next[dim].includes(val)) next[dim].push(val)
  emit('patch', { filters: next })
}

function removeTag(dim: TagDim, val: string) {
  const next = structuredClone(effectiveFilters.value)
  next[dim] = next[dim].filter(x => x !== val)
  emit('patch', { filters: hasActiveTagFilters(next) ? next : null })
}

function toggleMatchDraftContext() {
  const enabling = !props.section.matchDraftContext
  const next = structuredClone(effectiveFilters.value)
  if (enabling) {
    cachedManualTaDiseaseBySectionId.value[props.section.id] = {
      ta: [...next.ta],
      disease: [...next.disease],
    }
    next.ta = []
    next.disease = []
    emit('patch', {
      matchDraftContext: true,
      filters: hasActiveTagFilters(next) ? next : null,
    })
  }
  else {
    const cached = cachedManualTaDiseaseBySectionId.value[props.section.id]
    if (cached) {
      next.ta = [...cached.ta]
      next.disease = [...cached.disease]
    }
    emit('patch', {
      matchDraftContext: false,
      filters: hasActiveTagFilters(next) ? next : null,
    })
  }
}

function insertVar(v: string) {
  const cur = props.section.prompt
  const next = `${cur ? cur.replace(/\s*$/, ' ') : ''}${v}`
  emit('patch', { prompt: next })
}

function pickRule(nextRule: SectionRule) {
  ruleMenuOpen.value = false
  const prevRule = props.section.rule
  if (prevRule === nextRule) return

  if (prevRule === 'ai') {
    cachedAiFiltersBySectionId.value[props.section.id] = {
      filters: structuredClone(effectiveFilters.value),
      matchDraftContext: Boolean(props.section.matchDraftContext),
    }
    emit('patch', {
      rule: nextRule,
      filters: null,
      matchDraftContext: false,
    })
    return
  }

  if (nextRule === 'ai') {
    const cached = cachedAiFiltersBySectionId.value[props.section.id]
    emit('patch', {
      rule: 'ai',
      filters: cached && hasActiveTagFilters(cached.filters) ? structuredClone(cached.filters) : null,
      matchDraftContext: cached ? cached.matchDraftContext : false,
    })
    return
  }

  emit('patch', {
    rule: nextRule,
    ...(nextRule === 'blank' ? { filters: null, matchDraftContext: false } : { matchDraftContext: false }),
  })
}
</script>

<template>
  <div class="flex flex-1 flex-col">
    <!-- Pane Head -->
    <div class="flex items-start gap-2 border-b border-gw-surface-4 px-5 pb-3.5 pt-[18px]">
      <div class="min-w-0 flex-1">
        <div class="text-[11px] font-medium uppercase tracking-[0.06em] text-gw-faint">
          {{ section.level === 1 ? 'H1 · Section' : section.level === 2 ? 'H2 · Subsection' : 'H3 · Sub-subsection' }}
          <span v-if="parentTitle" class="font-normal normal-case tracking-normal"> · in {{ parentTitle }}</span>
        </div>
        <h3 class="mt-0.5 text-lg font-medium leading-6 text-gw-ink">{{ section.title }}</h3>
      </div>
      <button type="button" class="gw-icon-btn" title="Delete section" aria-label="Delete section" @click="$emit('remove')">
        <GwIcon name="trash" />
      </button>
    </div>

    <!-- Pane Body -->
    <div class="flex flex-col gap-[18px] px-5 py-[18px]">
      <!-- Retired / Archived Source Warning -->
      <div
        v-if="isArchivedSource"
        role="status"
        class="flex flex-wrap items-center gap-3 rounded-md border border-gw-warning-line bg-gw-warning-50 px-3.5 py-2.5 text-xs text-gw-warning-ink-2"
      >
        <GwIcon name="warn" :size="16" class="shrink-0 text-gw-warning" />
        <div class="min-w-0 flex-1">
          <span class="font-medium text-gw-ink">0 active library samples · Source archived.</span>
          The historical grant backing “{{ section.title }}” was removed or remapped. Replace this section with an active library heading or switch its rule to Leave Blank.
        </div>
        <div class="flex shrink-0 items-center gap-1.5">
          <button type="button" class="gw-btn gw-btn--outlined gw-btn--xs bg-white" @click="$emit('openReplace')">
            Replace section
          </button>
          <button
            v-if="section.rule !== 'blank'"
            type="button"
            class="gw-btn gw-btn--text gw-btn--xs"
            @click="pickRule('blank')"
          >
            Leave Blank
          </button>
        </div>
      </div>

      <!-- Section Picker & Heading Level -->
      <div class="grid grid-cols-1 gap-4 md:grid-cols-[minmax(0,1.6fr)_minmax(180px,1fr)]">
        <div class="flex flex-col gap-1">
          <span class="text-[11.5px] text-gw-muted">Section *</span>
          <div class="flex items-center gap-2.5 rounded border border-gw-line bg-gw-surface-2 py-2 pl-2.5 pr-2">
            <span
              class="inline-flex h-5 min-w-[26px] shrink-0 items-center justify-center rounded border px-1 text-[10.5px] font-semibold"
              :class="section.level === 1 ? 'border-gw-primary-700 bg-gw-primary-700 text-white' : section.level === 2 ? 'border-gw-primary-700 bg-white text-gw-primary-700' : 'border-[#BDBDBD] bg-gw-surface-3 text-gw-ink-3'"
            >
              H{{ section.level }}
            </span>
            <span class="flex min-w-0 flex-1 flex-col">
              <span class="font-medium text-gw-ink">{{ section.title }}</span>
              <span class="text-[11.5px] text-gw-faint">
                {{
                  isArchivedSource
                    ? '0 active library samples · Source archived'
                    : libCount
                      ? `From the section library · found in ${libCount} ${libCount === 1 ? 'grant' : 'grants'}`
                      : 'From the section library'
                }}
              </span>
            </span>
            <button type="button" class="gw-btn gw-btn--text gw-btn--sm" @click="$emit('openReplace')">
              Change
            </button>
          </div>
          <span class="text-xs text-gw-muted">Titles come from the section library so headings match past grants.</span>
        </div>

        <div class="flex flex-col gap-1">
          <label for="lvl-select" class="text-[11.5px] text-gw-muted">Heading level *</label>
          <select
            id="lvl-select"
            class="gw-outlined-select"
            :value="String(section.level)"
            @change="$emit('setLevel', Number(($event.target as HTMLSelectElement).value) as 1 | 2 | 3)"
          >
            <option
              v-for="opt in levelOptions"
              :key="opt.value"
              :value="String(opt.value)"
              :disabled="opt.disabled"
            >
              {{ opt.label }}
            </option>
          </select>
          <span class="text-xs text-gw-muted">
            {{ index === 0 ? 'The first section is always H1.' : section.level === 1 ? 'Top-level section in the table of contents.' : 'Nested under the section above it.' }}
          </span>
        </div>
      </div>

      <!-- Automation Rule Picker -->
      <div class="relative flex flex-col gap-1">
        <span class="text-[11.5px] text-gw-muted">Automation rule *</span>
        <button
          type="button"
          aria-haspopup="listbox"
          :aria-expanded="ruleMenuOpen"
          class="flex w-full items-center gap-3 rounded border bg-white px-3 py-2.5 text-left"
          :class="
            ruleMenuOpen
              ? 'border-gw-primary ring-2 ring-gw-primary/15'
              : section.rule === 'unset'
                ? 'border-gw-warning bg-gw-warning-bg/30'
                : 'border-black/30'
          "
          @click="ruleMenuOpen = !ruleMenuOpen"
        >
          <span class="gw-rule-ico" :class="`gw-rule-ico--${section.rule}`">
            <GwIcon :name="RULES[section.rule].icon" :size="16" />
          </span>
          <span class="min-w-0 flex-1">
            <span class="block font-medium" :class="section.rule === 'unset' ? 'text-gw-warning-ink' : 'text-gw-ink'">
              {{ RULES[section.rule].label }}
            </span>
            <span class="text-xs text-gw-muted">{{ RULES[section.rule].desc }}</span>
          </span>
          <GwIcon name="chevronDown" :size="16" />
        </button>

        <ul v-if="ruleMenuOpen" role="listbox" class="gw-menu left-0 right-0 top-full mt-1 max-h-none">
          <li
            v-for="k in CONFIGURABLE_RULES"
            :key="k"
            role="option"
            :aria-selected="section.rule === k"
            class="gw-menu__item py-2"
            @click="pickRule(k)"
          >
            <span class="gw-rule-ico" :class="`gw-rule-ico--${k}`">
              <GwIcon :name="RULES[k].icon" :size="16" />
            </span>
            <span class="min-w-0 flex-1">
              <span class="block font-medium text-gw-ink">{{ RULES[k].label }}</span>
              <span class="text-xs text-gw-muted">{{ RULES[k].desc }}</span>
            </span>
            <span v-if="section.rule === k" class="ml-auto text-gw-primary">
              <GwIcon name="check" :size="16" />
            </span>
          </li>
        </ul>
      </div>

      <!-- Rule Panel: Not Specified -->
      <div
        v-if="section.rule === 'unset'"
        class="flex flex-col gap-3 rounded-lg border border-gw-warning/40 bg-gw-warning-bg/40 p-4"
      >
        <div class="flex items-start gap-2 text-xs text-gw-warning-ink">
          <GwIcon name="warn" :size="16" class="mt-0.5 shrink-0 text-gw-warning" />
          <div>
            <div class="font-medium">Automation rule required before saving</div>
            <p class="mt-0.5 text-gw-ink-2">
              Choose how <strong class="font-medium">“{{ section.title }}”</strong> should be populated when a writer generates a draft from this template.
            </p>
          </div>
        </div>

        <div class="grid grid-cols-1 gap-2 sm:grid-cols-2">
          <button
            v-for="k in CONFIGURABLE_RULES"
            :key="k"
            type="button"
            class="flex cursor-pointer items-start gap-2.5 rounded-md border border-gw-line bg-white p-3 text-left transition-colors hover:border-gw-primary hover:bg-gw-primary-50/40"
            @click="pickRule(k)"
          >
            <span class="gw-rule-ico mt-0.5" :class="`gw-rule-ico--${k}`">
              <GwIcon :name="RULES[k].icon" :size="16" />
            </span>
            <span class="min-w-0 flex-1">
              <span class="flex flex-wrap items-center gap-1.5">
                <span class="text-[13px] font-medium text-gw-ink">{{ RULES[k].label }}</span>
                <span
                  v-if="libEntry && libEntry.rule === k"
                  class="gw-chip gw-chip--primary h-[18px] px-1.5 text-[10px] leading-[18px]"
                >
                  Usually used
                </span>
              </span>
              <span class="mt-0.5 block text-[11.5px] leading-4 text-gw-muted">{{ RULES[k].desc }}</span>
            </span>
          </button>
        </div>
      </div>

      <!-- Rule Panel: AI Draft -->
      <div v-else-if="section.rule === 'ai'" class="flex flex-col gap-3.5 rounded-lg border border-gw-surface-4 bg-gw-surface-2 p-4">
        <div class="text-[11px] font-medium uppercase tracking-[0.06em] text-gw-faint">AI draft settings</div>
        <div class="flex flex-col gap-1">
          <label for="ai-prompt" class="text-[11.5px] text-gw-muted">AI prompt instructions *</label>
          <textarea
            id="ai-prompt"
            rows="6"
            maxlength="2000"
            class="gw-outlined-textarea"
            placeholder="e.g., Summarize the needs assessment and state the learning objectives."
            :value="section.prompt"
            @input="$emit('patch', { prompt: ($event.target as HTMLTextAreaElement).value })"
          />
          <div class="flex items-center justify-between gap-3 text-xs text-gw-muted">
            <span>Tell the AI what this section must accomplish. Use variables to inject context entered when a writer starts a draft.</span>
            <span class="whitespace-nowrap">{{ section.prompt.length }} / 2,000</span>
          </div>
        </div>

        <div class="flex flex-wrap items-center gap-1.5">
          <span class="text-xs text-gw-faint">Insert variable:</span>
          <button
            v-for="v in VARS"
            :key="v"
            type="button"
            class="gw-chip gw-chip--outline cursor-pointer font-mono text-[11px]"
            @click="insertVar(v)"
          >
            {{ v }}
          </button>
        </div>

        <fieldset class="rounded-md border border-gw-line bg-white px-3.5 pb-3.5 pt-2.5">
          <legend class="px-1.5 text-xs font-medium text-gw-ink-2">Source material · tag filters</legend>
          <p class="mb-2.5 text-xs text-gw-muted">
            Filter which historical sample passages of <strong class="font-medium text-gw-ink">{{ section.title }}</strong> the AI references for this template. Leave a filter empty to allow any value across all ingested grants.
          </p>

          <!-- Dynamic Match Draft Context Toggle -->
          <div class="mb-2.5 flex items-center justify-between gap-3 rounded border border-gw-surface-4 bg-gw-surface-2 px-3 py-2">
            <div class="min-w-0">
              <div class="text-xs font-medium text-gw-ink">
                Match Draft’s Therapeutic Area &amp; Disease State at generation time
              </div>
              <div class="text-[11px] text-gw-muted">
                Dynamically scopes TA &amp; Disease to each writer’s Draft selections. If no matching samples exist, the AI drafts using the draft’s context and prompt instructions with no previous samples.
              </div>
            </div>
            <button
              type="button"
              role="switch"
              :aria-checked="Boolean(section.matchDraftContext)"
              aria-label="Match Draft’s Therapeutic Area and Disease State at generation time"
              class="relative h-6 w-11 shrink-0 cursor-pointer border-0 bg-transparent p-0"
              @click="toggleMatchDraftContext"
            >
              <span
                class="absolute inset-x-1 top-[5px] h-3.5 rounded-full transition-colors"
                :class="section.matchDraftContext ? 'bg-gw-primary/50' : 'bg-black/35'"
              />
              <span
                class="absolute top-0.5 h-5 w-5 rounded-full shadow transition-all"
                :class="section.matchDraftContext ? 'left-[22px] bg-gw-primary' : 'left-0.5 bg-[#fafafa]'"
              />
            </button>
          </div>

          <TagFilterRows
            :filters="effectiveFilters"
            :match-draft-context="Boolean(section.matchDraftContext)"
            @add="addTag"
            @remove="removeTag"
          />

          <div
            v-if="templates.pastGrants.length === 0"
            class="mt-2.5 flex items-center gap-1.5 rounded bg-gw-warning-bg px-2.5 py-2 text-xs text-gw-warning-ink"
          >
            <GwIcon name="warn" :size="14" class="text-gw-warning" />
            <span>
              0 passages available —
              <NuxtLink to="/library" class="font-medium underline">ingest historical grants</NuxtLink>
              to ground AI drafts.
            </span>
          </div>
          <div
            v-else-if="section.matchDraftContext"
            class="mt-2.5 flex items-start gap-1.5 text-xs text-gw-primary-700"
          >
            <GwIcon name="sparkle" :size="14" class="mt-0.5 shrink-0" />
            <span>
              Dynamic retrieval: scopes to the Draft’s TA &amp; Disease at generation time
              ({{ passageEst.passages }} {{ section.title }} {{ passageEst.passages === 1 ? 'passage' : 'passages' }} in current pool). If no samples match a draft’s TA or Disease State, the AI will draft using the draft’s context and prompt instructions with no previous samples.
            </span>
          </div>
          <div
            v-else-if="passageEst.passages > 0"
            class="mt-2.5 flex items-center gap-1.5 text-xs text-gw-primary-700"
          >
            <GwIcon name="sparkle" :size="14" />
            <span v-if="passageEst.isUnfiltered">
              All {{ passageEst.passages }} {{ section.title }} {{ passageEst.passages === 1 ? 'passage' : 'passages' }} available across ingested grants
            </span>
            <span v-else>
              {{ passageEst.passages }} matching {{ section.title }} {{ passageEst.passages === 1 ? 'passage' : 'passages' }} from {{ passageEst.grants }} ingested {{ passageEst.grants === 1 ? 'grant' : 'grants' }}
            </span>
          </div>
          <div
            v-else
            class="mt-2.5 flex items-start gap-2 rounded bg-gw-warning-bg px-3 py-2 text-xs text-gw-warning-ink"
          >
            <GwIcon name="warn" :size="14" class="mt-0.5 shrink-0 text-gw-warning" />
            <span>
              0 matching “{{ section.title }}” passages for this filter combination. The AI will draft using the draft’s context and prompt instructions with no previous samples — or remove/widen a filter to include reference samples.
            </span>
          </div>
        </fieldset>
      </div>

      <!-- Rule Panel: Use Latest -->
      <div v-else-if="section.rule === 'latest'" class="flex flex-col gap-3.5 rounded-lg border border-gw-surface-4 bg-gw-surface-2 p-4">
        <div class="text-[11px] font-medium uppercase tracking-[0.06em] text-gw-faint">Use Latest settings</div>
        <p class="text-[13px]">
          This section copies the <strong class="font-medium">“{{ section.title }}”</strong> section from the
          <strong class="font-medium">most recent past grant</strong> that matches these tags. Leave filters empty to use the latest org-wide boilerplate.
        </p>
        <fieldset class="rounded-md border border-gw-line bg-white px-3.5 pb-3.5 pt-2.5">
          <legend class="px-1.5 text-xs font-medium text-gw-ink-2">Match past grants by tag</legend>

          <!-- Dynamic Match Draft Context Toggle -->
          <div class="mb-2.5 flex items-center justify-between gap-3 rounded border border-gw-surface-4 bg-gw-surface-2 px-3 py-2">
            <div class="min-w-0">
              <div class="text-xs font-medium text-gw-ink">
                Match Draft’s Therapeutic Area &amp; Disease State at generation time
              </div>
              <div class="text-[11px] text-gw-muted">
                Dynamically scopes TA &amp; Disease to each writer’s Draft selections. If no matching past grant exists for that TA or Disease State, this section will be left blank.
              </div>
            </div>
            <button
              type="button"
              role="switch"
              :aria-checked="Boolean(section.matchDraftContext)"
              aria-label="Match Draft’s Therapeutic Area and Disease State at generation time"
              class="relative h-6 w-11 shrink-0 cursor-pointer border-0 bg-transparent p-0"
              @click="toggleMatchDraftContext"
            >
              <span
                class="absolute inset-x-1 top-[5px] h-3.5 rounded-full transition-colors"
                :class="section.matchDraftContext ? 'bg-gw-primary/50' : 'bg-black/35'"
              />
              <span
                class="absolute top-0.5 h-5 w-5 rounded-full shadow transition-all"
                :class="section.matchDraftContext ? 'left-[22px] bg-gw-primary' : 'left-0.5 bg-[#fafafa]'"
              />
            </button>
          </div>

          <TagFilterRows
            :filters="effectiveFilters"
            :match-draft-context="Boolean(section.matchDraftContext)"
            @add="addTag"
            @remove="removeTag"
          />

          <div
            v-if="section.matchDraftContext && templates.pastGrants.length > 0"
            class="mt-2.5 flex items-start gap-1.5 text-xs text-gw-primary-700"
          >
            <GwIcon name="sparkle" :size="14" class="mt-0.5 shrink-0" />
            <span>
              Dynamic latest match: copies the most recent “{{ section.title }}” section matching the Draft’s TA &amp; Disease State at generation time
              ({{ matches.length }} {{ matches.length === 1 ? 'past grant' : 'past grants' }} in current pool). If no matching grant exists for that TA or Disease State, this section will be left blank.
            </span>
          </div>
        </fieldset>
        <PastGrantPreview
          v-if="chosenGrant && !section.matchDraftContext"
          :grant="chosenGrant"
          :section-title="section.title"
          rule="latest"
          :match-count="matches.length"
          label="Previewing latest match:"
        />
        <div
          v-else-if="templates.pastGrants.length === 0"
          class="flex items-start gap-2.5 rounded bg-gw-warning-bg px-3.5 py-3 text-[13px] text-gw-warning-ink"
        >
          <GwIcon name="warn" :size="16" class="mt-0.5 shrink-0 text-gw-warning" />
          <span>
            No historical grants match yet. <NuxtLink to="/library" class="font-medium underline">Ingest grants in the Library</NuxtLink> to enable automatic latest-match previews — until then, this section will be left blank.
          </span>
        </div>
        <div
          v-else-if="!chosenGrant"
          class="flex items-start gap-2.5 rounded bg-gw-warning-bg px-3.5 py-3 text-[13px] text-gw-warning-ink"
        >
          <GwIcon name="warn" :size="16" class="mt-0.5 shrink-0 text-gw-warning" />
          <span>
            No past grant has a “{{ section.title }}” section with these tags. This section will be left blank at generation time unless you remove a filter to widen the match.
          </span>
        </div>
      </div>

      <!-- Rule Panel: Use Specific -->
      <div v-else-if="section.rule === 'specific'" class="flex flex-col gap-3.5 rounded-lg border border-gw-surface-4 bg-gw-surface-2 p-4">
        <div class="text-[11px] font-medium uppercase tracking-[0.06em] text-gw-faint">Use Specific settings</div>
        <p class="text-[13px]">
          Pick the past grant whose <strong class="font-medium">“{{ section.title }}”</strong> section should be used. That exact text is
          <strong class="font-medium">locked</strong> into every draft, even when newer grants are ingested.
        </p>
        <fieldset class="rounded-md border border-gw-line bg-white px-3.5 pb-3.5 pt-2.5">
          <legend class="px-1.5 text-xs font-medium text-gw-ink-2">Match past grants by tag</legend>
          <TagFilterRows
            :filters="effectiveFilters"
            @add="addTag"
            @remove="removeTag"
          />
        </fieldset>

        <div>
          <div class="mb-1.5 flex items-center justify-between text-xs">
            <span>{{ matches.length }} past grants have a “{{ section.title }}” section with these tags</span>
            <span class="text-gw-faint">Newest first</span>
          </div>
          <div role="radiogroup" aria-label="Source grant" class="flex max-h-[280px] flex-col gap-1.5 overflow-y-auto">
            <label
              v-for="g in matches"
              :key="g.id"
              class="flex cursor-pointer items-center gap-2.5 rounded-md border px-3 py-2.5"
              :class="section.grantId === g.id ? 'border-gw-primary bg-gw-primary-50' : 'border-[var(--gw-line-2)] bg-white'"
            >
              <input
                type="radio"
                name="src-grant"
                :checked="section.grantId === g.id"
                @change="$emit('patch', { grantId: g.id })"
              >
              <span class="flex min-w-0 flex-1 flex-col gap-1">
                <span class="text-[13px] font-medium leading-[18px]">
                  {{ g.title }} <span class="font-normal text-gw-faint">· {{ g.month }}</span>
                </span>
                <span class="flex flex-wrap items-center gap-1">
                  <span
                    class="inline-flex items-center gap-1.5 text-[11.5px] font-medium"
                    :class="g.status === 'Approved' ? 'text-gw-success' : 'text-gw-error'"
                  >
                    <span class="h-1.5 w-1.5 rounded-full bg-current" />
                    {{ g.status }}
                  </span>
                  <span
                    v-for="tag in [...g.ta.slice(0, 1), ...g.disease.slice(0, 2)]"
                    :key="tag"
                    class="gw-chip h-[18px] text-[10.5px] leading-[18px]"
                  >
                    {{ tag }}
                  </span>
                </span>
              </span>
              <span v-if="section.grantId === g.id" class="text-gw-primary">
                <GwIcon name="lock" :size="16" />
              </span>
            </label>

            <div v-if="matches.length === 0" class="rounded border border-dashed border-gw-line bg-white px-4 py-5 text-center text-xs text-gw-muted">
              <template v-if="templates.pastGrants.length === 0">
                0 historical grants available. <NuxtLink to="/library" class="font-medium underline">Upload and ingest past grants in the Library</NuxtLink> before locking a section to a specific source.
              </template>
              <template v-else>
                No past grant has a “{{ section.title }}” section with these tags. Remove a filter to see more.
              </template>
            </div>
          </div>
        </div>

        <div v-if="!chosenGrant && matches.length" class="flex items-start gap-2.5 rounded bg-gw-primary-50 px-3.5 py-2.5 text-xs text-gw-ink-2">
          <GwIcon name="info" :size="16" class="text-gw-primary" />
          <span>Select a grant above to preview its “{{ section.title }}” text.</span>
        </div>
        <template v-if="chosenGrant">
          <div class="flex items-start gap-2.5 rounded bg-gw-warning-bg px-3.5 py-2.5 text-[13px] text-gw-warning-ink">
            <GwIcon name="lock" :size="16" class="mt-0.5 text-gw-warning" />
            <span>This section is locked to the text from <strong class="font-medium">{{ chosenGrant.title }}</strong>. It will not update automatically.</span>
          </div>
          <PastGrantPreview
            :grant="chosenGrant"
            :section-title="section.title"
            rule="specific"
            :match-count="matches.length"
            label="Locked to:"
          />
        </template>
      </div>

      <!-- Rule Panel: Leave Blank -->
      <div v-else class="flex flex-col gap-3 rounded-lg border border-gw-surface-4 bg-gw-surface-2 p-4">
        <div class="text-[11px] font-medium uppercase tracking-[0.06em] text-gw-faint">Blank section</div>
        <p class="text-[13px]">The heading is inserted with an empty body. The writer completes this section by hand.</p>
        <div class="flex flex-col gap-1">
          <label for="blank-note" class="text-[11.5px] text-gw-muted">Guidance for the writer (optional)</label>
          <textarea
            id="blank-note"
            rows="3"
            class="gw-outlined-textarea"
            placeholder="e.g., List faculty with credentials and planned role."
            :value="section.note"
            @input="$emit('patch', { note: ($event.target as HTMLTextAreaElement).value })"
          />
          <span class="text-xs text-gw-muted">Shown to the writer as placeholder text in the draft.</span>
        </div>
      </div>

      <!-- Toggles: Required & Lock editing in Drafts -->
      <div class="divide-y divide-gw-surface-4 rounded-md border border-gw-line">
        <div class="flex items-center gap-3 px-3.5 py-3">
          <div class="min-w-0 flex-1">
            <div class="font-medium text-gw-ink">{{ section.required ? 'Required section' : 'Optional section' }}</div>
            <div class="text-xs text-gw-muted">
              {{ section.required ? 'Writers can’t remove this section from their draft.' : 'Writers can remove this section from their draft.' }}
            </div>
          </div>
          <button
            type="button"
            role="switch"
            :aria-checked="section.required"
            aria-label="Required section"
            class="relative h-6 w-11 shrink-0 cursor-pointer border-0 bg-transparent p-0"
            @click="$emit('patch', { required: !section.required })"
          >
            <span
              class="absolute inset-x-1 top-[5px] h-3.5 rounded-full transition-colors"
              :class="section.required ? 'bg-gw-primary/50' : 'bg-black/35'"
            />
            <span
              class="absolute top-0.5 h-5 w-5 rounded-full shadow transition-all"
              :class="section.required ? 'left-[22px] bg-gw-primary' : 'left-0.5 bg-[#fafafa]'"
            />
          </button>
        </div>

        <div class="flex items-center gap-3 px-3.5 py-3">
          <span :class="section.lockEdit ? 'text-gw-primary-700' : 'text-gw-faint'">
            <GwIcon name="lock" :size="18" />
          </span>
          <div class="min-w-0 flex-1">
            <div class="font-medium text-gw-ink">Lock editing in Drafts</div>
            <div class="text-xs text-gw-muted">
              {{ section.lockEdit ? 'Writers can read this section in the draft but can’t change it before export.' : 'Writers can edit this section in the draft.' }}
            </div>
          </div>
          <button
            type="button"
            role="switch"
            :aria-checked="section.lockEdit"
            aria-label="Lock editing in Drafts"
            class="relative h-6 w-11 shrink-0 cursor-pointer border-0 bg-transparent p-0"
            @click="$emit('patch', { lockEdit: !section.lockEdit })"
          >
            <span
              class="absolute inset-x-1 top-[5px] h-3.5 rounded-full transition-colors"
              :class="section.lockEdit ? 'bg-gw-primary/50' : 'bg-black/35'"
            />
            <span
              class="absolute top-0.5 h-5 w-5 rounded-full shadow transition-all"
              :class="section.lockEdit ? 'left-[22px] bg-gw-primary' : 'left-0.5 bg-[#fafafa]'"
            />
          </button>
        </div>
      </div>
    </div>

    <!-- Pane Footer -->
    <div class="mt-auto flex justify-between border-t border-gw-surface-4 px-3 py-2.5">
      <button type="button" class="gw-btn gw-btn--text" :disabled="index === 0" @click="$emit('prev')">
        <GwIcon name="chevronLeft" :size="16" />
        Previous section
      </button>
      <button type="button" class="gw-btn gw-btn--text" :disabled="index >= total - 1" @click="$emit('next')">
        Next section
        <GwIcon name="chevronRight" :size="16" />
      </button>
    </div>

    <button
      v-if="ruleMenuOpen"
      type="button"
      tabindex="-1"
      aria-label="Close rule menu"
      class="fixed inset-0 z-20 cursor-default border-0 bg-transparent"
      @click="ruleMenuOpen = false"
    />
  </div>
</template>
