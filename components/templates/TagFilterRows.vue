<script setup lang="ts">
import type { TagDim } from '~/types/grantWriter'

const props = defineProps<{
  filters: Record<TagDim, string[]>
  matchDraftContext?: boolean
}>()

const emit = defineEmits<{
  remove: [dim: TagDim, value: string]
  add: [dim: TagDim, value: string]
}>()

const taxonomy = useTaxonomyStore()

const DIMS: Array<{ k: TagDim; label: string; any: string }> = [
  { k: 'ta', label: 'Therapeutic area', any: 'area' },
  { k: 'disease', label: 'Disease state', any: 'disease state' },
  { k: 'component', label: 'Format / Component', any: 'format or component' },
  { k: 'supporter', label: 'Supporter', any: 'supporter' },
  { k: 'partner', label: 'Partner', any: 'partner' },
]

const COMPONENT_OPTS = [
  'Live Audit-Feedback Sessions',
  'Online QI Navigator',
  'Collaborative Summit',
  'On-Demand Video',
  'Live Webinar',
  'National Symposium',
  'Clinical Case Challenges',
  'Baseline Chart Audits',
]

function isDynamicRow(dim: TagDim): boolean {
  return Boolean(props.matchDraftContext && (dim === 'ta' || dim === 'disease'))
}

function optionsFor(dim: TagDim): string[] {
  const sel = props.filters[dim] || []
  let opts: string[] = []
  if (dim === 'ta') {
    opts = taxonomy.therapeuticAreas
  }
  else if (dim === 'disease') {
    const tas = props.filters.ta.length ? props.filters.ta : Object.keys(taxonomy.diseaseStates)
    const set = new Set<string>()
    for (const t of tas) {
      for (const d of taxonomy.diseaseStates[t] || []) set.add(d)
    }
    opts = Array.from(set)
  }
  else if (dim === 'component') {
    const merged = new Set<string>([...taxonomy.programFormats, ...COMPONENT_OPTS])
    opts = Array.from(merged)
  }
  else if (dim === 'supporter') {
    opts = taxonomy.supporters
  }
  else if (dim === 'partner') {
    opts = taxonomy.partners
  }
  return opts.filter(o => !sel.includes(o))
}

function onSelectChange(dim: TagDim, e: Event) {
  const select = e.target as HTMLSelectElement
  const val = select.value
  if (!val) return
  emit('add', dim, val)
  select.value = ''
}
</script>

<template>
  <div class="flex flex-col">
    <div
      v-for="dim in DIMS"
      :key="dim.k"
      class="grid grid-cols-[132px_minmax(0,1fr)_96px] items-center gap-2.5 border-b border-gw-surface-4 py-1.5 last:border-b-0"
    >
      <span class="text-xs text-gw-ink-3">{{ dim.label }}</span>
      <span class="flex flex-wrap gap-1">
        <span
          v-if="isDynamicRow(dim.k)"
          class="gw-chip gw-chip--primary gap-1"
          title="Resolved dynamically from the Draft’s selected Therapeutic Area and Disease State at generation time"
        >
          <GwIcon name="sparkle" :size="11" />
          Dynamic: Matches Draft’s {{ dim.k === 'ta' ? 'TA' : 'Disease' }}
        </span>
        <template v-else>
          <span
            v-for="val in filters[dim.k] || []"
            :key="val"
            class="gw-chip gw-chip--primary pr-0.5"
          >
            {{ val }}
            <button
              type="button"
              :aria-label="`Remove ${val}`"
              class="inline-flex h-5 w-5 items-center justify-center rounded-full border-0 bg-transparent text-inherit hover:bg-black/10"
              @click="$emit('remove', dim.k, val)"
            >
              <GwIcon name="close" :size="11" />
            </button>
          </span>
          <span v-if="!(filters[dim.k] || []).length" class="text-xs italic text-gw-faint">
            Any {{ dim.any }}
          </span>
        </template>
      </span>
      <select
        v-if="!isDynamicRow(dim.k)"
        :aria-label="`Add ${dim.label}`"
        class="gw-outlined-select h-7 text-xs text-gw-primary"
        @change="onSelectChange(dim.k, $event)"
      >
        <option value="" selected>+ Add</option>
        <option v-for="opt in optionsFor(dim.k)" :key="opt" :value="opt">{{ opt }}</option>
      </select>
      <span v-else class="text-right text-[11px] text-gw-faint">Auto</span>
    </div>
  </div>
</template>
