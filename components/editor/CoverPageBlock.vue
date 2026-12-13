<script setup lang="ts">
import type { EditorDraftDoc, EditorSection } from '~/types/grantWriter'

defineProps<{
  section: EditorSection
  doc: EditorDraftDoc
}>()
</script>

<template>
  <!-- Header -->
  <div v-if="section.cover === 'header'" class="pb-1">
    <div class="flex items-start justify-between gap-4 border-b-2 border-[#1A355E] pb-3">
      <div>
        <div class="text-xs font-semibold uppercase tracking-[0.14em] text-[#1A355E]">PRIME Education</div>
        <div class="mt-0.5 text-[11px] uppercase tracking-[0.06em] text-gw-faint">Independent Medical Education Grant Proposal</div>
      </div>
      <span class="gw-chip gw-chip--primary">{{ doc.scope }}</span>
    </div>
    <h1 class="mt-5 text-2xl font-medium leading-[32px] text-[#1A355E]">
      {{ section.paras[0] || doc.title }}
    </h1>
    <p v-if="section.paras[1]" class="mt-2 text-[14.5px] leading-[22px] text-gw-ink-2">
      {{ section.paras[1] }}
    </p>
  </div>

  <!-- Partners -->
  <div v-else-if="section.cover === 'partners'" class="py-1">
    <div class="mb-2 text-[11px] font-medium uppercase tracking-[0.06em] text-gw-faint">In Collaboration With</div>
    <div class="flex flex-wrap gap-2">
      <span v-for="p in section.items || []" :key="p" class="rounded border border-gw-line bg-gw-surface-2 px-3 py-1.5 text-[13px] font-medium text-gw-ink">
        {{ p }}
      </span>
    </div>
  </div>

  <!-- Awards -->
  <div v-else-if="section.cover === 'awards'" class="rounded border border-[#BBDEFB] bg-gw-primary-50 px-4 py-3 text-[13px] leading-[20px] text-gw-primary-700">
    <div class="mb-1.5 text-[11px] font-semibold uppercase tracking-[0.06em]">Accreditation &amp; Recognition</div>
    <ul v-if="section.awards?.length" class="space-y-1">
      <li v-for="aw in section.awards" :key="aw.name" class="flex gap-2">
        <span class="font-semibold">{{ aw.years }}</span>
        <span>{{ aw.name }}</span>
      </li>
    </ul>
    <p v-else>{{ section.paras[0] }}</p>
  </div>

  <!-- Conference -->
  <div v-else-if="section.cover === 'conf'" class="rounded-md border border-gw-line bg-gw-surface-2 px-4 py-3 text-[13px]">
    <div class="text-[11px] font-medium uppercase tracking-[0.06em] text-gw-faint">Target Live Meeting</div>
    <div class="mt-1 font-medium text-gw-ink">{{ section.paras[0] }}</div>
    <div v-if="section.paras[1]" class="mt-0.5 text-xs text-gw-muted">{{ section.paras[1] }}</div>
  </div>

  <!-- Footer -->
  <div v-else-if="section.cover === 'footer'" class="border-t border-gw-line pt-3 text-xs leading-[18px] text-gw-muted">
    <p v-for="(p, idx) in section.paras" :key="idx">{{ p }}</p>
  </div>
</template>
