<script setup lang="ts">
import type { ComponentCategoryId } from '~/types/grantWriter'
import { COMPONENT_CATEGORIES, MASTER_COMPONENTS } from '~/data/sampleUploads'

const props = defineProps<{
  selected: Record<string, boolean>
  aiEnabled: boolean
  aiReasons: Record<string, string>
  basis: string
}>()

const emit = defineEmits<{
  toggle: [componentId: string]
}>()

const catOpen = ref<Record<string, boolean>>({ live: true })

function isAiPick(id: string) {
  return props.aiEnabled && Boolean(props.aiReasons[id])
}

function categoryName(id: ComponentCategoryId) {
  return COMPONENT_CATEGORIES.find(c => c.id === id)?.name || ''
}

const selectedList = computed(() =>
  MASTER_COMPONENTS.filter(c => props.selected[c.id]).sort(
    (a, b) => Number(isAiPick(b.id)) - Number(isAiPick(a.id)),
  ),
)

const availableList = computed(() =>
  MASTER_COMPONENTS.filter(c => !props.selected[c.id]),
)

function itemsInCategory(catId: ComponentCategoryId) {
  return availableList.value.filter(c => c.cat === catId)
}

function toggleCategory(catId: ComponentCategoryId) {
  const cur = catOpen.value[catId] !== undefined ? catOpen.value[catId] : catId === 'live'
  catOpen.value = { ...catOpen.value, [catId]: !cur }
}

function isCatOpen(catId: ComponentCategoryId) {
  return catOpen.value[catId] !== undefined ? catOpen.value[catId] : catId === 'live'
}
</script>

<template>
  <fieldset class="min-w-0 border-0 p-0">
    <legend class="sr-only">Program components *</legend>

    <!-- Section A: Selected / AI pre-selected -->
    <section aria-labelledby="sel-title" class="rounded-lg border border-[#BBDEFB] bg-gw-primary-50 px-[18px] py-4">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <h4 id="sel-title" class="flex items-center gap-2 text-[15px] font-medium leading-[22px] text-gw-primary-700">
          <GwIcon name="sparkle" :size="18" />
          {{ aiEnabled ? 'AI pre-selected components' : 'Selected program components' }}
        </h4>
        <span class="gw-chip gw-chip--primary">{{ selectedList.length }} selected</span>
      </div>
      <p class="mb-3 mt-1 text-[12.5px] text-gw-muted">
        <template v-if="aiEnabled">
          Detected from {{ basis }}. Click a card to remove it; it moves to Available components.
        </template>
        <template v-else>
          Select components from the master list below to build the Program Components table and evaluation plan.
        </template>
      </p>

      <div v-if="selectedList.length" class="grid grid-cols-1 gap-2.5 md:grid-cols-2">
        <label
          v-for="comp in selectedList"
          :key="comp.id"
          class="flex cursor-pointer items-start gap-2.5 rounded-md border-[1.5px] border-gw-primary bg-white p-3"
        >
          <input
            type="checkbox"
            checked
            class="mt-0.5 accent-gw-primary"
            @change="$emit('toggle', comp.id)"
          >
          <span class="flex min-w-0 flex-1 flex-col gap-1">
            <span class="flex flex-wrap items-center gap-1.5">
              <span class="text-[13.5px] font-medium leading-[19px] text-gw-ink">{{ comp.label }}</span>
              <span
                v-if="isAiPick(comp.id)"
                class="gw-chip gw-chip--primary h-5 text-[10.5px] leading-5"
              >
                <GwIcon name="sparkle" :size="11" /> AI suggested
              </span>
              <span v-else class="gw-chip h-5 text-[10.5px] leading-5">Added by you</span>
            </span>
            <span class="text-[11.5px] text-gw-faint">{{ categoryName(comp.cat) }}</span>
            <span v-if="isAiPick(comp.id)" class="text-xs italic text-gw-ink-3">
              {{ aiReasons[comp.id] }}
            </span>
            <span class="flex flex-wrap gap-1">
              <span
                v-for="rule in comp.rules"
                :key="rule"
                class="gw-chip gw-chip--success h-5 text-[10.5px] leading-5"
              >
                {{ rule }}
              </span>
            </span>
          </span>
        </label>
      </div>
      <div v-else class="py-4 text-center text-xs text-gw-muted">
        No components selected. Add at least one from the list below.
      </div>
    </section>

    <!-- Section B: Available master components grouped in 4 accordions -->
    <section aria-labelledby="avail-title" class="mt-4">
      <div class="mb-2 flex flex-wrap items-center justify-between gap-2">
        <h4 id="avail-title" class="text-[15px] font-medium leading-[22px] text-gw-ink">Available components</h4>
        <span class="text-xs text-gw-faint">{{ availableList.length }} more in the master list · click one to add it</span>
      </div>

      <div class="divide-y divide-gw-line overflow-hidden rounded-md border border-gw-line">
        <div v-for="cat in COMPONENT_CATEGORIES" :key="cat.id">
          <button
            type="button"
            :aria-expanded="isCatOpen(cat.id)"
            class="flex w-full items-center gap-2.5 border-0 px-3.5 py-3 text-left text-[13.5px] text-gw-ink"
            :class="isCatOpen(cat.id) ? 'bg-gw-surface-2' : 'bg-white'"
            @click="toggleCategory(cat.id)"
          >
            <GwIcon :name="isCatOpen(cat.id) ? 'chevronDown' : 'chevronRight'" :size="16" />
            <span class="min-w-0 flex-1 font-medium">{{ cat.name }}</span>
            <span
              v-if="aiEnabled && itemsInCategory(cat.id).some(x => Boolean(aiReasons[x.id]))"
              class="gw-chip gw-chip--primary h-5 text-[10.5px] leading-5"
            >
              Removed AI pick
            </span>
            <span class="text-xs text-gw-faint">{{ itemsInCategory(cat.id).length }} available</span>
          </button>

          <div v-if="isCatOpen(cat.id)" class="grid grid-cols-1 gap-2.5 bg-white px-3 pb-3.5 pt-2.5 md:grid-cols-2">
            <label
              v-for="comp in itemsInCategory(cat.id)"
              :key="comp.id"
              class="flex cursor-pointer items-start gap-2.5 rounded-md border bg-white p-3 hover:border-gw-primary"
              :class="isAiPick(comp.id) ? 'border-dashed border-gw-primary/50' : 'border-[var(--gw-line-2)]'"
            >
              <input
                type="checkbox"
                class="mt-0.5 accent-gw-primary"
                @change="$emit('toggle', comp.id)"
              >
              <span class="flex min-w-0 flex-1 flex-col gap-0.5">
                <span class="text-[13px] font-medium leading-[18px] text-gw-ink">{{ comp.label }}</span>
                <span class="line-clamp-2 text-xs leading-[17px] text-gw-ink-3">{{ comp.desc }}</span>
                <span v-if="isAiPick(comp.id)" class="text-[11px] text-gw-primary">AI suggested · removed by you</span>
              </span>
              <span class="inline-flex shrink-0 items-center gap-0.5 text-[11.5px] font-medium uppercase text-gw-primary">
                <GwIcon name="plus" :size="14" /> Add
              </span>
            </label>
            <div v-if="itemsInCategory(cat.id).length === 0" class="col-span-full p-2 text-xs text-gw-faint">
              Every component in this category is already selected.
            </div>
          </div>
        </div>
      </div>
    </section>
  </fieldset>
</template>
