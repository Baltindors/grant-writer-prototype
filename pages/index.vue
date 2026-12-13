<script setup lang="ts">
import type { ScenarioId } from '~/types/grantWriter'

definePageMeta({ layout: 'default' })
useHead({ title: 'Select Scenario · PRIME Grant Writer Prototype' })

const proto = usePrototypeStore()

interface ScenarioCard {
  id: ScenarioId
  title: string
  badge: string
  badgeClass: string
  description: string
  highlights: string[]
  cta: string
  startRoute: string
  icon: string
}

const scenarios: ScenarioCard[] = [
  {
    id: 'empty',
    title: 'First Deployed — Day 0 (Empty)',
    badge: 'Day 0 · No Files',
    badgeClass: 'bg-gw-warning-bg text-gw-warning-ink',
    description:
      'Simulates the exact moment Grant Writer launches with zero historical grants. Experience onboarding empty states and upload your first .docx grant to watch taxonomies, the Section Library, Templates, and Drafts come alive in real time.',
    highlights: [
      '0 ingested grants, 0 templates, 0 drafts, 0 library images',
      '3 sample .docx presets to test Day-0 -> Day-1 -> Day-2 learning',
      'Graceful zero-data states across Section Library, Rules, Wizard & Images',
    ],
    cta: 'Launch Day 0 (Library)',
    startRoute: '/library',
    icon: 'upload',
  },
  {
    id: 'full',
    title: 'Full Library — Active Production',
    badge: 'Mature Library',
    badgeClass: 'bg-[var(--gw-primary-12)] text-gw-primary-700',
    description:
      'Pre-populated production environment with historical grants across Oncology, Infectious Disease, Cardiology, and Neurology, complete Templates using all 4 automation rules, indexed graphics, and active Drafts.',
    highlights: [
      '8 ingested grants + Section Review Drawer & taxonomy auto-matching',
      '7 templates with H1/H2/H3 outline, AI Draft, Use Latest, Use Specific & Blank',
      '7 drafts + 4-Step Wizard, Web Assemble TipTap editor & .docx export',
    ],
    cta: 'Launch Full Library (Drafts)',
    startRoute: '/drafts',
    icon: 'layers',
  },
]

function launch(card: ScenarioCard) {
  proto.switchScenario(card.id, true)
  return navigateTo({ path: card.startRoute, query: { scenario: card.id } })
}
</script>

<template>
  <main class="mx-auto flex min-h-screen w-full max-w-[1040px] flex-col justify-center gap-8 px-5 py-10">
    <header class="flex flex-col items-center gap-2 text-center">
      <p class="text-xs font-medium uppercase tracking-[0.14em] text-gw-primary">
        PRIME Education · Admin 3 Interactive Prototype
      </p>
      <h1 class="font-title text-3xl font-medium tracking-tight text-gw-ink">
        Scientific Affairs › Grant Writer
      </h1>
      <p class="max-w-[680px] text-[15px] leading-6 text-gw-muted">
        Choose a starting dataset to explore the interactive prototype. You can switch scenarios, jump to QA presets, or reset your edits at any time from the top bar.
      </p>
    </header>

    <div class="grid grid-cols-1 gap-6 md:grid-cols-2">
      <article
        v-for="card in scenarios"
        :key="card.id"
        class="gw-card flex flex-col justify-between rounded-xl border border-gw-line bg-white p-7 shadow-sm transition-shadow hover:shadow-md"
      >
        <div>
          <div class="flex items-start justify-between gap-3">
            <div class="flex h-11 w-11 items-center justify-center rounded-lg bg-gw-primary-50 text-gw-primary">
              <GwIcon :name="card.icon" :size="22" />
            </div>
            <span class="rounded-full px-3 py-1 text-xs font-medium" :class="card.badgeClass">
              {{ card.badge }}
            </span>
          </div>

          <h2 class="mt-4 text-xl font-medium text-gw-ink">
            {{ card.title }}
          </h2>
          <p class="mt-2 text-[13.5px] leading-5 text-gw-muted">
            {{ card.description }}
          </p>

          <ul class="mt-4 space-y-2 text-[13px] text-gw-ink-2">
            <li v-for="item in card.highlights" :key="item" class="flex items-start gap-2">
              <span class="mt-0.5 text-gw-success">
                <GwIcon name="check" :size="15" />
              </span>
              <span>{{ item }}</span>
            </li>
          </ul>
        </div>

        <div class="mt-6 pt-4 border-t border-gw-surface-4">
          <button
            type="button"
            class="gw-btn gw-btn--primary w-full"
            @click="launch(card)"
          >
            {{ card.cta }}
            <GwIcon name="chevronRight" :size="16" />
          </button>
        </div>
      </article>
    </div>

    <p class="text-center text-xs text-gw-faint">
      100% client-side interactive prototype · State lives in memory for this session · Hard refresh resets to clean baseline
    </p>
  </main>
</template>
