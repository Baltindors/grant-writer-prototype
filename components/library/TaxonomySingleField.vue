<script setup lang="ts">
import type { TaxonomyTag } from '~/types/grantWriter'

const props = defineProps<{
  id: string
  label: string
  hint?: string
  placeholder?: string
  disabled?: boolean
  modelValue: TaxonomyTag | null
  options: Array<{ value: string; isNew?: boolean }>
  addKindLabel: string
}>()

const emit = defineEmits<{
  pick: [value: string]
  addNew: [value: string]
}>()

const open = ref(false)
const query = ref('')

const filtered = computed(() => {
  const q = query.value.trim().toLowerCase()
  return props.options.filter(o => !q || o.value.toLowerCase().includes(q))
})

const canAdd = computed(() => {
  const q = query.value.trim()
  if (!q) return false
  return !props.options.some(o => o.value.toLowerCase() === q.toLowerCase())
})

const displayValue = computed(() => (open.value ? query.value : (props.modelValue?.value ?? '')))

function onFocus() {
  if (props.disabled) return
  query.value = ''
  open.value = true
}

function onBlur() {
  open.value = false
  query.value = ''
}

function onInput(e: Event) {
  query.value = (e.target as HTMLInputElement).value
  open.value = true
}

function handlePick(val: string) {
  open.value = false
  query.value = ''
  emit('pick', val)
}

function handleAddNew() {
  const val = query.value.trim()
  if (!val) return
  open.value = false
  query.value = ''
  emit('addNew', val)
}
</script>

<template>
  <div class="relative flex min-w-0 flex-col gap-0.5">
    <label :for="id" class="text-[11.5px] leading-4 text-gw-muted">
      {{ label }}
      <span v-if="hint" class="text-gw-disabled">{{ hint }}</span>
    </label>
    <div
      class="relative flex min-h-[32px] items-center gap-1.5 border-b border-[var(--gw-line-input)] focus-within:-mb-px focus-within:border-b-2 focus-within:border-black"
    >
      <input
        :id="id"
        type="text"
        role="combobox"
        autocomplete="off"
        :aria-expanded="open"
        :aria-controls="`${id}-list`"
        :placeholder="placeholder"
        :value="displayValue"
        :disabled="disabled"
        class="min-w-[120px] flex-1 border-0 bg-transparent py-1.5 text-[13.5px] leading-5 text-gw-ink outline-none disabled:text-gw-disabled"
        @focus="onFocus"
        @blur="onBlur"
        @input="onInput"
        @keydown.escape="open = false"
      >
      <span v-if="modelValue?.isNew && !open" class="gw-badge-new">NEW</span>
      <GwInfoTip v-if="modelValue?.from && !open" :text="modelValue.from" />
      <GwIcon name="chevronDown" :size="16" class="text-gw-ink-2" />
    </div>
    <slot name="after" :open="open" />

    <ul
      v-if="open && !disabled"
      :id="`${id}-list`"
      role="listbox"
      class="gw-menu left-0 right-0 top-[54px]"
    >
      <li
        v-for="opt in filtered"
        :key="opt.value"
        role="option"
        :aria-selected="modelValue?.value === opt.value"
        class="gw-menu__item"
        @mousedown.prevent="handlePick(opt.value)"
      >
        <span>
          {{ opt.value }}
          <span v-if="opt.isNew" class="gw-badge-new ml-1">NEW</span>
        </span>
        <span v-if="modelValue?.value === opt.value" class="ml-auto text-gw-primary">
          <GwIcon name="check" :size="16" />
        </span>
      </li>
      <li v-if="!filtered.length && !canAdd" class="gw-menu__item cursor-default text-gw-muted">
        No matches
      </li>
      <li
        v-if="canAdd"
        role="option"
        aria-selected="false"
        class="gw-menu__item border-t border-gw-surface-4 font-medium text-gw-primary"
        @mousedown.prevent="handleAddNew"
      >
        <GwIcon name="plus" :size="14" />
        Use “{{ query.trim() }}” as a new {{ addKindLabel }}
      </li>
    </ul>
  </div>
</template>
