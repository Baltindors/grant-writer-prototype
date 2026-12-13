<script setup lang="ts">
import type { ProgramComponentRow } from '~/types/grantWriter'
import { sumLearners } from '~/utils/exportDocx'

const props = defineProps<{
  rows: ProgramComponentRow[]
  audiencePrimary: string
  audienceSecondary: string
  budget: string
}>()

const emit = defineEmits<{
  updateRow: [index: number, patch: Partial<ProgramComponentRow>]
  updateMeta: [patch: { audiencePrimary?: string; audienceSecondary?: string; budget?: string }]
}>()

const totalLearners = computed(() => sumLearners(props.rows, {}))

function onField(idx: number, field: 'title' | 'dates' | 'learners', value: string) {
  emit('updateRow', idx, { [field]: value })
}
</script>

<template>
  <div>
    <div class="mb-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-gw-muted">
      <span>
        One row per component selected in Wizard Step 3 ({{ rows.length }} rows). Edit cells directly; totals recalculate automatically.
      </span>
      <NuxtLink to="/drafts/new?step=3" class="font-medium text-gw-primary no-underline hover:underline">
        Change components in wizard →
      </NuxtLink>
    </div>

    <div class="overflow-x-auto rounded border border-gw-line">
      <table class="w-full min-w-[640px] border-collapse text-[12.5px] leading-[18px]">
        <thead>
          <tr class="border-b border-gw-line bg-gw-surface-2 text-left text-[11px] font-medium uppercase tracking-[0.04em] text-gw-ink-2">
            <th class="px-2.5 py-2">Program Component</th>
            <th class="w-[155px] px-2.5 py-2">Anticipated Dates</th>
            <th class="w-[115px] px-2.5 py-2">Est. Learners</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="(row, i) in rows" :key="row.id" class="border-b border-gw-surface-4 align-top">
            <td class="px-2.5 py-2">
              <div class="flex items-center justify-between gap-2">
                <input
                  type="text"
                  :value="row.title"
                  :aria-label="`Title for ${row.type}`"
                  class="flex-1 rounded border border-transparent bg-transparent px-1 py-0.5 font-medium text-gw-ink hover:border-gw-line focus:border-gw-primary focus:bg-white focus:outline-none"
                  @input="onField(i, 'title', ($event.target as HTMLInputElement).value)"
                >
                <span class="shrink-0 text-[10.5px] text-gw-faint">{{ row.src }}</span>
              </div>
              <ul v-if="row.bullets.length" class="mt-1 space-y-0.5 pl-4 text-xs text-gw-ink-2">
                <li v-for="(b, bi) in row.bullets" :key="bi" class="list-disc">{{ b.t }}</li>
              </ul>
            </td>
            <td class="px-2 py-2">
              <input
                type="text"
                :value="row.dates"
                :aria-label="`Dates for ${row.title}`"
                class="w-full rounded border border-transparent bg-transparent px-1.5 py-1 text-xs hover:border-gw-line focus:border-gw-primary focus:bg-white focus:outline-none"
                @input="onField(i, 'dates', ($event.target as HTMLInputElement).value)"
              >
            </td>
            <td class="px-2 py-2">
              <input
                type="text"
                :value="row.learners"
                :aria-label="`Estimated learners for ${row.title}`"
                class="w-full rounded border border-transparent bg-transparent px-1.5 py-1 text-xs font-medium hover:border-gw-line focus:border-gw-primary focus:bg-white focus:outline-none"
                @input="onField(i, 'learners', ($event.target as HTMLInputElement).value)"
              >
            </td>
          </tr>
        </tbody>
        <tfoot>
          <tr class="border-t border-gw-line bg-gw-surface-2 font-medium text-gw-ink">
            <td class="px-2.5 py-2" colspan="2">Total estimated learners</td>
            <td class="px-2.5 py-2 text-gw-primary">{{ totalLearners.toLocaleString() }}</td>
          </tr>
        </tfoot>
      </table>
    </div>

    <div class="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
      <label class="flex flex-col gap-1 text-xs text-gw-muted">
        <span>Primary audience</span>
        <input
          type="text"
          :value="audiencePrimary"
          class="gw-outlined-input h-8 text-xs"
          @input="$emit('updateMeta', { audiencePrimary: ($event.target as HTMLInputElement).value })"
        >
      </label>
      <label class="flex flex-col gap-1 text-xs text-gw-muted">
        <span>Secondary audience</span>
        <input
          type="text"
          :value="audienceSecondary"
          class="gw-outlined-input h-8 text-xs"
          @input="$emit('updateMeta', { audienceSecondary: ($event.target as HTMLInputElement).value })"
        >
      </label>
      <label class="flex flex-col gap-1 text-xs text-gw-muted">
        <span>Estimated total budget</span>
        <input
          type="text"
          :value="budget"
          class="gw-outlined-input h-8 text-xs font-medium"
          @input="$emit('updateMeta', { budget: ($event.target as HTMLInputElement).value })"
        >
      </label>
    </div>
  </div>
</template>
