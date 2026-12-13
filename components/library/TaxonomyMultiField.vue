<script setup lang="ts">
import type { TaxonomyTag } from '~/types/grantWriter'

const props = defineProps<{
  id: string
  label: string
  hint?: string
  placeholder?: string
  chips: TaxonomyTag[]
  options: string[]
  addKindLabel: string
  warn?: string
  up?: boolean
  cleanValue?: (raw: string) => string
}>()

const emit = defineEmits<{
  add: [raw: string]
  remove: [index: number]
  rename: [index: number, newText: string]
}>()

const open = ref(false)
const query = ref('')
const editingIndex = ref<number | null>(null)
const editingText = ref('')
const editInputRef = ref<HTMLInputElement | null>(null)

const cleanedQuery = computed(() => {
  const raw = query.value.trim()
  return props.cleanValue ? props.cleanValue(raw) : raw
})

const available = computed(() => {
  const q = cleanedQuery.value.toLowerCase()
  return props.options.filter(
    m =>
      !props.chips.some(c => c.value.toLowerCase() === m.toLowerCase())
      && (!q || m.toLowerCase().includes(q)),
  )
})

const canAdd = computed(() => {
  const q = cleanedQuery.value
  if (!q) return false
  const all = [...props.options, ...props.chips.map(c => c.value)]
  return !all.some(x => x.toLowerCase() === q.toLowerCase())
})

function onFocus() {
  open.value = true
}

function onBlur() {
  open.value = false
}

function onKeydown(e: KeyboardEvent) {
  if (e.key === 'Enter') {
    e.preventDefault()
    if (query.value.trim()) {
      emit('add', query.value)
      query.value = ''
    }
  }
  else if (e.key === 'Backspace' && !query.value && props.chips.length) {
    emit('remove', props.chips.length - 1)
  }
  else if (e.key === 'Escape') {
    open.value = false
  }
}

function pickOption(val: string) {
  emit('add', val)
  query.value = ''
}

function addNewOption() {
  if (!query.value.trim()) return
  emit('add', query.value)
  query.value = ''
}

function startEdit(idx: number) {
  editingIndex.value = idx
  editingText.value = props.chips[idx].value
  nextTick(() => {
    const el = Array.isArray(editInputRef.value) ? editInputRef.value[0] : editInputRef.value
    if (el) {
      el.focus()
      el.select()
    }
  })
}

function commitEdit(idx: number) {
  if (editingIndex.value !== idx) return
  const text = editingText.value
  editingIndex.value = null
  emit('rename', idx, text)
}
</script>

<template>
  <div class="relative flex min-w-0 flex-col gap-0.5 md:col-span-2">
    <label :for="id" class="text-[11.5px] leading-4 text-gw-muted">
      {{ label }}
      <span v-if="hint" class="text-gw-disabled">{{ hint }}</span>
    </label>

    <div
      class="relative flex min-h-[36px] flex-wrap items-center gap-1.5 border-b border-[var(--gw-line-input)] py-1.5 focus-within:-mb-px focus-within:border-b-2 focus-within:border-black"
    >
      <template v-for="(chip, idx) in chips" :key="`${chip.value}-${idx}`">
        <input
          v-if="editingIndex === idx"
          ref="editInputRef"
          v-model="editingText"
          type="text"
          :aria-label="`Rename ${chip.value}`"
          class="h-7 w-[240px] rounded-full border border-gw-primary px-2.5 text-[12.5px] font-medium outline-none"
          @keydown.enter.prevent="($event.target as HTMLInputElement).blur()"
          @keydown.escape="editingIndex = null"
          @blur="commitEdit(idx)"
        >
        <span
          v-else
          class="gw-chip h-7 pl-3 pr-0.5 text-[12.5px]"
          :class="chip.isNew ? 'gw-chip--new' : 'gw-chip--primary'"
        >
          <button
            v-if="chip.isNew"
            type="button"
            title="Click to rename"
            class="cursor-text border-0 bg-transparent p-0 font-inherit text-inherit hover:underline"
            @click="startEdit(idx)"
          >
            {{ chip.value }}
          </button>
          <span v-else>{{ chip.value }}</span>
          <span v-if="chip.isNew" class="gw-badge-new">NEW</span>
          <GwInfoTip v-if="chip.from" :text="chip.from" />
          <button
            type="button"
            :aria-label="`Remove ${chip.value}`"
            class="inline-flex h-6 w-6 items-center justify-center rounded-full border-0 bg-transparent text-inherit hover:bg-black/10"
            @click="$emit('remove', idx)"
          >
            <GwIcon name="close" :size="12" />
          </button>
        </span>
      </template>

      <input
        :id="id"
        v-model="query"
        type="text"
        role="combobox"
        autocomplete="off"
        :aria-expanded="open"
        :aria-controls="`${id}-list`"
        :placeholder="placeholder"
        class="min-w-[140px] flex-1 border-0 bg-transparent py-0.5 text-[13.5px] leading-5 text-gw-ink outline-none"
        @focus="onFocus"
        @blur="onBlur"
        @keydown="onKeydown"
      >
    </div>

    <span v-if="warn" role="alert" class="text-xs font-medium leading-[18px] text-gw-warning">
      {{ warn }}
    </span>

    <ul
      v-if="open && (available.length || canAdd)"
      :id="`${id}-list`"
      role="listbox"
      aria-multiselectable="true"
      class="gw-menu left-0 w-[min(380px,100%)]"
      :class="up ? 'bottom-full mb-1' : 'top-full mt-1'"
    >
      <li
        v-for="opt in available"
        :key="opt"
        role="option"
        aria-selected="false"
        class="gw-menu__item"
        @mousedown.prevent="pickOption(opt)"
      >
        {{ opt }}
      </li>
      <li
        v-if="canAdd"
        role="option"
        aria-selected="false"
        class="gw-menu__item border-t border-gw-surface-4 font-medium text-gw-primary"
        @mousedown.prevent="addNewOption"
      >
        <GwIcon name="plus" :size="14" />
        Add “{{ cleanedQuery }}” as a new {{ addKindLabel }}
      </li>
    </ul>
  </div>
</template>
