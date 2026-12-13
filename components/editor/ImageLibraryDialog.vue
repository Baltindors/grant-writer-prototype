<script setup lang="ts">
import type { LibraryImage } from '~/types/grantWriter'

const props = defineProps<{
  open: boolean
  targetSectionTitle?: string
}>()

const emit = defineEmits<{
  close: []
  insert: [asset: LibraryImage]
}>()

const drafts = useDraftsStore()
const query = ref('')
const selectedId = ref<string | null>(null)
const fileInput = ref<HTMLInputElement | null>(null)

const filtered = computed(() => {
  const q = query.value.toLowerCase().trim()
  if (!q) return drafts.images
  return drafts.images.filter(img =>
    `${img.file} ${img.desc} ${img.section} ${img.alt} ${img.tags}`.toLowerCase().includes(q),
  )
})

const selectedAsset = computed(() =>
  drafts.images.find(img => img.id === selectedId.value) || null,
)

function handleUpload(e: Event) {
  const file = (e.target as HTMLInputElement).files?.[0]
  if (!file) return
  const asset = drafts.uploadImage(file, props.targetSectionTitle || 'Unassigned')
  selectedId.value = asset.id
}

function insertSelected() {
  if (!selectedAsset.value) return
  emit('insert', selectedAsset.value)
  emit('close')
}
</script>

<template>
  <Teleport to="body">
    <div
      v-if="open"
      role="dialog"
      aria-modal="true"
      aria-labelledby="imglib-title"
      class="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-5"
      @click.self="$emit('close')"
    >
      <div class="flex max-h-[88vh] w-[min(860px,100%)] flex-col overflow-hidden rounded-lg bg-white shadow-gw-dialog">
        <div class="flex items-center justify-between border-b border-gw-surface-4 px-6 py-4">
          <div>
            <h3 id="imglib-title" class="text-lg font-medium leading-6">Grant Image Library</h3>
            <p class="mt-0.5 text-xs text-gw-muted">
              Search AI-indexed figures and charts from ingested grants, or upload a new figure from your computer.
            </p>
          </div>
          <button type="button" class="gw-icon-btn" aria-label="Close" @click="$emit('close')">
            <GwIcon name="close" />
          </button>
        </div>

        <div class="flex flex-wrap items-center gap-3 border-b border-gw-surface-4 px-6 py-3">
          <label class="flex h-9 min-w-[220px] flex-1 items-center gap-2 rounded border border-gw-line px-3">
            <GwIcon name="search" :size="16" />
            <input
              v-model="query"
              type="search"
              placeholder="Semantic search (e.g., outcomes bar chart, learner map, AML pathway)…"
              class="min-w-0 flex-1 border-0 bg-transparent text-[13px] outline-none"
            >
          </label>
          <button type="button" class="gw-btn gw-btn--outlined gw-btn--sm" @click="fileInput?.click()">
            <GwIcon name="upload" :size="14" /> Upload from Computer
          </button>
          <input ref="fileInput" type="file" accept="image/*" class="hidden" @change="handleUpload">
        </div>

        <div class="flex-1 overflow-y-auto px-6 py-5">
          <GwEmptyState
            v-if="drafts.images.length === 0"
            icon="image"
            title="No images in your library yet"
            description="Figures and charts extracted from ingested grants appear here with AI-generated semantic descriptions. You can also upload an image directly."
            primary-label="Upload from Computer"
            @primary="fileInput?.click()"
          />

          <div v-else-if="filtered.length === 0" class="py-12 text-center text-gw-muted">
            No images match “{{ query }}”.
          </div>

          <div v-else class="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
            <button
              v-for="img in filtered"
              :key="img.id"
              type="button"
              class="group relative flex flex-col overflow-hidden rounded-md border-2 bg-white text-left transition-all"
              :class="selectedId === img.id ? 'border-gw-primary ring-2 ring-gw-primary/20' : 'border-gw-line hover:border-gw-primary/60'"
              @click="selectedId = img.id"
              @dblclick="selectedId = img.id; insertSelected()"
            >
              <div class="relative flex h-[126px] items-center justify-center bg-gradient-to-br from-[#F4F8FC] to-[#E3F2FD] p-3">
                <img v-if="img.src" :src="img.src" :alt="img.alt || img.file" class="max-h-full max-w-full object-contain">
                <div v-else class="text-center">
                  <GwIcon name="image" :size="30" class="text-gw-primary" />
                  <div class="mt-1 text-[11px] font-medium text-[#1A355E]">{{ img.section }}</div>
                </div>
                <div class="absolute inset-0 flex items-end bg-black/75 p-2.5 text-[11px] leading-[15px] text-white opacity-0 transition-opacity group-hover:opacity-100">
                  {{ img.desc }}
                </div>
              </div>
              <div class="p-2.5">
                <div class="truncate text-[13px] font-medium text-gw-ink">{{ img.file }}</div>
                <div class="mt-0.5 truncate text-[11.5px] text-gw-faint">{{ img.section }} · {{ img.tags }}</div>
              </div>
            </button>
          </div>
        </div>

        <div class="flex items-center justify-between border-t border-gw-surface-4 px-6 py-3">
          <span class="text-xs text-gw-muted">
            {{ selectedAsset ? `Selected: ${selectedAsset.file}` : 'Select an image (or double-click to insert)' }}
          </span>
          <div class="flex gap-2">
            <button type="button" class="gw-btn gw-btn--text" @click="$emit('close')">Cancel</button>
            <button type="button" class="gw-btn gw-btn--primary" :disabled="!selectedAsset" @click="insertSelected">
              Insert Figure
            </button>
          </div>
        </div>
      </div>
    </div>
  </Teleport>
</template>
