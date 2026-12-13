<script setup lang="ts">
import type { ScenarioId } from '~/types/grantWriter'

const proto = usePrototypeStore()
const library = useLibraryStore()
const notifications = useNotificationsStore()
const route = useRoute()
const router = useRouter()

interface QaPreset {
  label: string
  scenario: ScenarioId
  run: () => unknown
}

interface QaGroup {
  title: string
  items: QaPreset[]
}

const groups: QaGroup[] = [
  {
    title: 'Day 0 — First Deployed (Empty State)',
    items: [
      { label: '0.1 · Library (Empty State)', scenario: 'empty', run: () => navigateTo('/library') },
      { label: '0.2 · Upload First Grant (3 sample presets)', scenario: 'empty', run: async () => { await navigateTo('/library'); library.openUploadDialog('empty', 'aml-qi') } },
      { label: '0.3 · Templates Directory (Empty)', scenario: 'empty', run: () => navigateTo('/templates') },
      { label: '0.4 · Template Builder (Empty Section Library)', scenario: 'empty', run: () => navigateTo('/templates/new') },
      { label: '0.5 · Drafts Directory (Empty)', scenario: 'empty', run: () => navigateTo('/drafts') },
      { label: '0.6 · Wizard (Day 0 Handling)', scenario: 'empty', run: () => navigateTo('/drafts/new?step=1') },
    ],
  },
  {
    title: 'Flow 1 — Grant Ingestion (Full Library)',
    items: [
      { label: '1 · Grant Library', scenario: 'full', run: () => navigateTo('/library') },
      { label: '2 · Upload — Step 1 Document', scenario: 'full', run: async () => { await navigateTo('/library'); library.openUploadDialog('empty', 'hr-mds') } },
      { label: '3 · Upload — AI scan', scenario: 'full', run: async () => { await navigateTo('/library'); library.openUploadDialog('scanning', 'hr-mds') } },
      { label: '4 · Upload — Step 2 Metadata tags (NEW + ⓘ)', scenario: 'full', run: async () => { await navigateTo('/library'); library.openUploadDialog('review', 'hr-mds') } },
      { label: '5 · Library — ingesting (4-stage bar)', scenario: 'full', run: async () => { await navigateTo('/library'); library.ensureSampleGrant('ingesting') } },
      { label: '6 · Library — ingested (9s toast)', scenario: 'full', run: async () => { await navigateTo('/library'); library.ensureSampleGrant('ingested') } },
      { label: '7 · Review sections drawer', scenario: 'full', run: async () => { await navigateTo('/library'); library.ensureSampleGrant('review') } },
    ],
  },
  {
    title: 'Flow 2 — Template Management (Full Library)',
    items: [
      { label: '1 · Template Directory', scenario: 'full', run: () => navigateTo('/templates') },
      { label: '2 · Builder — AI Draft section', scenario: 'full', run: () => navigateTo('/templates/t1?section=s2') },
      { label: '3 · Builder — Use Latest section', scenario: 'full', run: () => navigateTo('/templates/t1?section=s8') },
      { label: '4 · New template — Section Library', scenario: 'full', run: () => navigateTo('/templates/new') },
      { label: '5 · Builder — Project Design & Methods', scenario: 'full', run: () => navigateTo('/templates/t7?section=f_pd') },
      { label: '6 · Builder — nested outline (H2 active)', scenario: 'full', run: () => navigateTo('/templates/t7?section=f_na3') },
      { label: '7 · Builder — Cover Page blocks', scenario: 'full', run: () => navigateTo('/templates/t7?section=f_cov4') },
      { label: '8 · Builder — Use Specific (locked)', scenario: 'full', run: () => navigateTo('/templates/t1?section=s7') },
    ],
  },
  {
    title: 'Flow 3 — Drafting & Editor (Full Library)',
    items: [
      { label: '1 · Drafts Directory', scenario: 'full', run: () => navigateTo('/drafts') },
      { label: '2 · Wizard — Step 1 Foundation', scenario: 'full', run: () => navigateTo('/drafts/new?step=1') },
      { label: '3 · Wizard — Step 2 Core Concept', scenario: 'full', run: () => navigateTo('/drafts/new?step=2&demo=1') },
      { label: '4 · Wizard — Step 3 AI Component Picks', scenario: 'full', run: () => navigateTo('/drafts/new?step=3&demo=1') },
      { label: '5 · Wizard — Step 4 Review', scenario: 'full', run: () => navigateTo('/drafts/new?step=4&demo=1') },
      { label: '6 · Generating the draft', scenario: 'full', run: () => navigateTo('/drafts/new?step=gen&demo=1') },
      { label: '7 · Web Assemble editor', scenario: 'full', run: () => navigateTo('/drafts/d0/edit') },
      { label: '8 · Editor — Image Library', scenario: 'full', run: () => navigateTo('/drafts/d0/edit?demo=images') },
      { label: '9 · Editor — Regenerate panel', scenario: 'full', run: () => navigateTo('/drafts/d0/edit?demo=regen') },
    ],
  },
]

function toggleScenario() {
  const next: ScenarioId = proto.scenario === 'empty' ? 'full' : 'empty'
  proto.switchScenario(next)
  void navigateTo({ path: next === 'empty' ? '/library' : '/drafts', query: { scenario: next } })
}

async function runPreset(preset: QaPreset) {
  proto.qaDrawerOpen = false
  library.closeUploadDialog()
  library.closeReviewDrawer()
  notifications.dismiss()
  if (proto.scenario !== preset.scenario) {
    proto.switchScenario(preset.scenario, true)
  }
  await preset.run()
  if (route.query.scenario !== preset.scenario) {
    await router.replace({ query: { ...route.query, scenario: preset.scenario } })
  }
}

function onKeydown(e: KeyboardEvent) {
  if (e.key === 'Escape' && proto.qaDrawerOpen) {
    proto.qaDrawerOpen = false
  }
}

onMounted(() => window.addEventListener('keydown', onKeydown))
onBeforeUnmount(() => window.removeEventListener('keydown', onKeydown))
</script>

<template>
  <!-- Compact Floating Scenario & QA Dock (bottom-right, keeps Admin 3 top bar flush at top) -->
  <div class="fixed bottom-3 right-4 z-40 flex flex-wrap items-center gap-1.5 rounded-full border border-gw-line bg-white/95 px-2.5 py-1.5 text-xs shadow-gw-menu backdrop-blur-sm">
    <span
      class="inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-medium"
      :class="proto.scenario === 'empty' ? 'bg-gw-warning-bg text-gw-warning-ink' : 'bg-[var(--gw-primary-12)] text-gw-primary-700'"
    >
      <span
        class="h-1.5 w-1.5 rounded-full"
        :class="proto.scenario === 'empty' ? 'bg-gw-warning' : 'bg-gw-primary'"
      />
      {{ proto.scenario === 'empty' ? 'Day 0 Empty' : 'Full Library' }}
    </span>

    <button
      type="button"
      class="gw-btn gw-btn--outlined gw-btn--xs rounded-full"
      @click="toggleScenario"
    >
      {{ proto.scenario === 'empty' ? 'Full Library' : 'Day 0' }}
    </button>

    <button
      type="button"
      class="gw-icon-btn gw-icon-btn--sm h-6 w-6"
      title="Clear session edits and restore this scenario's initial seed state"
      aria-label="Reset Scenario"
      @click="proto.resetCurrentScenario()"
    >
      <GwIcon name="refresh" :size="13" />
    </button>

    <NuxtLink to="/" class="gw-btn gw-btn--text gw-btn--xs rounded-full">
      Launcher
    </NuxtLink>

    <button
      type="button"
      class="gw-btn gw-btn--primary gw-btn--xs rounded-full"
      :aria-expanded="proto.qaDrawerOpen"
      @click="proto.qaDrawerOpen = true"
    >
      <GwIcon name="layers" :size="13" />
      QA Presets
    </button>
  </div>

  <!-- Slide-over QA Presets Drawer -->
  <template v-if="proto.qaDrawerOpen">
    <button
      type="button"
      class="fixed inset-0 z-[55] border-0 bg-[var(--gw-scrim)]"
      aria-label="Close QA Presets"
      tabindex="-1"
      @click="proto.qaDrawerOpen = false"
    />
    <aside
      role="dialog"
      aria-modal="true"
      aria-labelledby="qa-drawer-title"
      class="gw-drawer-in fixed inset-y-0 right-0 z-[56] flex w-full max-w-[420px] flex-col bg-white shadow-[-8px_0_24px_rgba(0,0,0,0.18)]"
    >
      <div class="flex items-start justify-between gap-3 border-b border-gw-surface-4 px-6 py-4">
        <div>
          <h2 id="qa-drawer-title" class="font-title text-lg font-medium uppercase tracking-[0.02em] text-gw-ink">
            QA Presets &amp; States
          </h2>
          <p class="mt-0.5 text-xs text-gw-muted">
            Jump directly to any Day-0 or Full Library review state.
          </p>
        </div>
        <button type="button" class="gw-icon-btn" aria-label="Close" @click="proto.qaDrawerOpen = false">
          <GwIcon name="close" />
        </button>
      </div>

      <div class="flex-1 overflow-y-auto py-2">
        <div v-for="group in groups" :key="group.title" class="mb-2">
          <div class="px-5 pb-1 pt-3 text-[11px] font-medium uppercase tracking-[0.05em] text-gw-faint">
            {{ group.title }}
          </div>
          <button
            v-for="item in group.items"
            :key="item.label"
            type="button"
            class="gw-menu__item min-h-[34px] text-[13px]"
            @click="runPreset(item)"
          >
            {{ item.label }}
          </button>
        </div>
      </div>

      <div class="flex items-center justify-between border-t border-gw-line px-5 py-3">
        <button type="button" class="gw-btn gw-btn--outlined gw-btn--sm" @click="proto.resetCurrentScenario()">
          <GwIcon name="refresh" :size="14" />
          Reset Current Scenario
        </button>
        <button type="button" class="gw-btn gw-btn--text gw-btn--sm" @click="proto.qaDrawerOpen = false">
          Close
        </button>
      </div>
    </aside>
  </template>
</template>
