<script setup lang="ts">
import type { PastGrantMatch, SectionRule } from '~/types/grantWriter'
import { TA_CONFERENCE_VARIANTS } from '~/data/sampleUploads'

const props = defineProps<{
  grant: PastGrantMatch
  sectionTitle: string
  rule: SectionRule
  matchCount: number
  label: string
}>()

const templates = useTemplatesStore()

const titleKey = computed(() => (props.sectionTitle || '').toLowerCase())

const knownText = computed(() => templates.pastGrantText[props.grant.id]?.[titleKey.value] || '')

const logoGrid = computed<string[] | null>(() => {
  if (titleKey.value === 'ta conference presentations') {
    return TA_CONFERENCE_VARIANTS[props.grant.ta[0]] || TA_CONFERENCE_VARIANTS['General (all TAs)']
  }
  if (titleKey.value === 'partners grid') {
    return props.grant.partner
  }
  return null
})

const footerNote = computed(() => {
  if (props.rule === 'specific') return 'Fixed text · newer grants won’t change it'
  if (props.matchCount > 1) {
    return `${props.matchCount - 1} older matching grants · the newest match is used each time a draft is generated`
  }
  return 'Only matching grant so far · newer matches will replace it automatically'
})
</script>

<template>
  <div class="overflow-hidden rounded-lg border border-[#C8E6C9] bg-white">
    <div class="flex flex-wrap items-center gap-x-2.5 gap-y-1.5 border-b border-[#C8E6C9] bg-[#F1F8F1] px-3.5 py-2.5">
      <span class="gw-chip gw-chip--success h-5 leading-5">● Live preview</span>
      <span class="min-w-0 flex-1 text-[12.5px]">
        {{ label }} <strong class="font-medium">{{ grant.title }}</strong>
      </span>
      <span class="text-xs text-gw-faint">Ingested {{ grant.date }}</span>
    </div>

    <div class="px-4 py-3.5 font-serif text-[13px] leading-5 text-gw-ink">
      <div class="mb-1.5 font-sans text-[11px] font-medium uppercase tracking-[0.06em] text-gw-faint">
        Section: {{ sectionTitle }}
      </div>
      <div v-if="logoGrid" class="text-center font-sans">
        <div class="mb-2 text-[13px] font-semibold text-gw-primary-700">
          {{ titleKey === 'partners grid' ? 'Partners' : 'Leading the Industry in Peer-Reviewed Publications & Conference Presentations' }}
        </div>
        <div class="flex flex-wrap justify-center gap-2">
          <span
            v-for="item in logoGrid"
            :key="item"
            class="rounded border border-gw-line bg-gw-surface-2 px-3 py-2 text-xs font-semibold text-gw-ink-2"
          >
            {{ item }}
          </span>
        </div>
      </div>
      <p v-else :class="knownText ? '' : 'italic text-gw-ink-3'">
        {{ knownText || `[The “${sectionTitle}” section from “${grant.title}” appears here exactly as ingested.]` }}
      </p>
    </div>

    <div class="border-t border-gw-surface-4 px-3.5 py-2 text-[11.5px] text-gw-faint">
      {{ footerNote }}
    </div>
  </div>
</template>
