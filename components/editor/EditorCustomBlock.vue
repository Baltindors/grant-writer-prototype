<script setup lang="ts">
import type { EditorBlock } from '~/types/grantWriter'

const props = defineProps<{
  block: EditorBlock
}>()

const emit = defineEmits<{
  update: [patch: Partial<EditorBlock>]
  remove: []
  aiRewrite: [instruction: string]
}>()

const aiOpen = ref(false)
const aiInstruction = ref('')
const headshotInput = ref<HTMLInputElement | null>(null)

function submitAi() {
  if (!aiInstruction.value.trim()) return
  emit('aiRewrite', aiInstruction.value.trim())
  aiInstruction.value = ''
  aiOpen.value = false
}

function onHeadshotSelected(e: Event) {
  const file = (e.target as HTMLInputElement).files?.[0]
  if (!file) return
  const reader = new FileReader()
  reader.onload = () => {
    if (typeof reader.result === 'string') {
      emit('update', { img: reader.result })
    }
  }
  reader.readAsDataURL(file)
}

const initials = computed(() => {
  const name = props.block.attr || 'Faculty'
  return name
    .replace(/^[—-]\s*/, '')
    .replace(/,.*$/, '')
    .split(/\s+/)
    .filter((w: string) => !/^(Dr\.|Prof\.|MD|PhD)$/i.test(w))
    .slice(0, 2)
    .map((w: string) => w[0]?.toUpperCase() || '')
    .join('') || 'FA'
})
</script>

<template>
  <div class="group relative my-3 rounded-md transition-shadow hover:ring-1 hover:ring-gw-primary/40">
    <!-- Hover / Focus Toolbar -->
    <div class="absolute right-2 top-2 z-10 flex items-center gap-1 rounded bg-white/95 p-0.5 opacity-0 shadow-sm ring-1 ring-black/10 transition-opacity group-focus-within:opacity-100 group-hover:opacity-100">
      <button
        type="button"
        class="inline-flex h-6 items-center gap-1 rounded px-2 text-[11px] font-medium text-gw-primary hover:bg-gw-primary-50"
        @click="aiOpen = !aiOpen"
      >
        <GwIcon name="sparkle" :size="12" /> Ask AI
      </button>
      <button
        type="button"
        aria-label="Remove block"
        class="inline-flex h-6 w-6 items-center justify-center rounded text-gw-muted hover:bg-gw-error-bg hover:text-gw-error"
        @click="$emit('remove')"
      >
        <GwIcon name="trash" :size="13" />
      </button>
    </div>

    <!-- Inline AI Popover -->
    <div v-if="aiOpen" class="mb-2 rounded-md border border-[#BBDEFB] bg-gw-primary-50 p-2.5 text-xs">
      <div class="mb-1.5 flex items-center justify-between font-medium text-gw-primary-700">
        <span class="flex items-center gap-1"><GwIcon name="sparkle" :size="13" /> Ask AI to refine this block</span>
        <button type="button" class="text-gw-muted hover:text-gw-ink" @click="aiOpen = false">
          <GwIcon name="close" :size="13" />
        </button>
      </div>
      <div class="flex gap-1.5">
        <input
          v-model="aiInstruction"
          type="text"
          class="gw-outlined-input h-8 flex-1 bg-white text-xs"
          placeholder="e.g., Make more concise, emphasize community oncology impact…"
          @keydown.enter.prevent="submitAi"
        >
        <button type="button" class="gw-btn gw-btn--primary gw-btn--sm" :disabled="!aiInstruction.trim()" @click="submitAi">
          Apply
        </button>
      </div>
    </div>

    <!-- Callout Block -->
    <div
      v-if="block.type === 'callout'"
      class="flex items-start gap-3 rounded-r-md border-l-4 border-gw-primary bg-gw-primary-50/70 px-4 py-3"
    >
      <span class="mt-0.5 shrink-0 text-gw-primary"><GwIcon name="target" :size="18" /></span>
      <div class="min-w-0 flex-1">
        <div class="text-[11px] font-semibold uppercase tracking-[0.06em] text-gw-primary-700">Target Callout</div>
        <textarea
          :value="block.text || ''"
          rows="2"
          aria-label="Callout text"
          class="mt-1 w-full resize-none border-0 bg-transparent text-[13.5px] leading-[20px] text-gw-ink outline-none"
          @input="$emit('update', { text: ($event.target as HTMLTextAreaElement).value })"
        />
      </div>
    </div>

    <!-- Faculty Quote Block -->
    <div
      v-else-if="block.type === 'quote'"
      class="flex items-start gap-3.5 rounded-md border border-gw-line bg-gw-surface-2 px-4 py-3.5"
    >
      <button
        type="button"
        title="Upload faculty headshot"
        class="relative flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-full border border-gw-line bg-[#1A355E] text-sm font-semibold text-white"
        @click="headshotInput?.click()"
      >
        <img v-if="block.img" :src="block.img" alt="Faculty headshot" class="h-full w-full object-cover">
        <span v-else>{{ initials }}</span>
      </button>
      <input ref="headshotInput" type="file" accept="image/*" class="hidden" @change="onHeadshotSelected">
      <div class="min-w-0 flex-1">
        <textarea
          :value="block.text || ''"
          rows="2"
          aria-label="Faculty quote"
          class="w-full resize-none border-0 bg-transparent text-[13.5px] italic leading-[21px] text-gw-ink outline-none"
          @input="$emit('update', { text: ($event.target as HTMLTextAreaElement).value })"
        />
        <input
          type="text"
          :value="block.attr || ''"
          aria-label="Faculty attribution"
          class="mt-1 w-full border-0 bg-transparent text-xs font-medium text-gw-ink-2 outline-none"
          @input="$emit('update', { attr: ($event.target as HTMLInputElement).value })"
        >
      </div>
    </div>

    <!-- Grant Image Block -->
    <figure
      v-else-if="block.type === 'image'"
      class="overflow-hidden rounded-md border border-gw-line bg-white"
    >
      <div v-if="block.item?.src" class="flex max-h-[280px] justify-center bg-gw-surface-2 p-3">
        <img :src="block.item.src" :alt="block.alt || block.caption || 'Inserted figure'" class="max-h-[250px] object-contain">
      </div>
      <div v-else class="flex h-[170px] items-center justify-center bg-gradient-to-br from-[#F4F8FC] to-[#E3F2FD] px-6 text-center">
        <div>
          <GwIcon name="image" :size="34" class="text-gw-primary" />
          <div class="mt-2 text-[13px] font-medium text-[#1A355E]">
            {{ block.item?.file || 'Grant Figure Placeholder' }}
          </div>
          <div class="mt-0.5 text-xs text-gw-muted">{{ block.item?.desc || 'Embedded vector figure · Included in .docx export' }}</div>
        </div>
      </div>
      <figcaption class="border-t border-gw-surface-4 px-3.5 py-2">
        <input
          type="text"
          :value="block.caption || ''"
          aria-label="Figure caption"
          placeholder="Add figure caption…"
          class="w-full border-0 bg-transparent text-xs text-gw-muted outline-none"
          @input="$emit('update', { caption: ($event.target as HTMLInputElement).value })"
        >
      </figcaption>
    </figure>
  </div>
</template>
