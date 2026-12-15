<script setup lang="ts">
import { INGEST_STAGES } from '~/data/sampleUploads'

definePageMeta({ layout: 'grant-writer' })
useHead({ title: 'Grant Library · Grant Writer' })

const library = useLibraryStore()
const notifications = useNotificationsStore()
const openMenuId = ref<string | null>(null)
const menuPos = ref<{ top: number; left: number }>({ top: 0, left: 0 })

const openMenuGrant = computed(() =>
  openMenuId.value ? library.activeGrants.find(g => g.id === openMenuId.value) || null : null,
)

function closeMenu() {
  openMenuId.value = null
}

function toggleMenu(id: string, event: MouseEvent) {
  if (openMenuId.value === id) {
    openMenuId.value = null
    return
  }
  const btn = event.currentTarget as HTMLElement | null
  if (btn) {
    const rect = btn.getBoundingClientRect()
    const menuWidth = 220
    const menuHeight = 190
    const left = Math.max(8, Math.min(rect.right - menuWidth, window.innerWidth - menuWidth - 8))
    const openUp = rect.bottom + menuHeight > window.innerHeight - 8
    const top = openUp ? Math.max(8, rect.top - menuHeight - 4) : rect.bottom + 4
    menuPos.value = { top, left }
  }
  openMenuId.value = id
}

function onKeydown(e: KeyboardEvent) {
  if (e.key === 'Escape' && openMenuId.value) closeMenu()
}

onMounted(() => {
  window.addEventListener('keydown', onKeydown)
  window.addEventListener('scroll', closeMenu, true)
  window.addEventListener('resize', closeMenu)
})
onBeforeUnmount(() => {
  window.removeEventListener('keydown', onKeydown)
  window.removeEventListener('scroll', closeMenu, true)
  window.removeEventListener('resize', closeMenu)
})

function handleReview(id: string) {
  openMenuId.value = null
  const g = library.grants.find(x => x.id === id)
  if (!g) return
  if (g.ingest) {
    notifications.push('Sections are still being processed.', { kind: 'info' })
    return
  }
  library.openReviewDrawer(id)
}

function handleDownload(id: string) {
  openMenuId.value = null
  library.downloadGrantDocx(id)
}

function handleReindex(id: string) {
  openMenuId.value = null
  library.reindexGrant(id)
}

function handleRemove(id: string) {
  openMenuId.value = null
  library.removeGrant(id)
}
</script>

<template>
  <div>
    <div class="mb-5 text-xs leading-[18px] text-gw-muted">
      Scientific Affairs › Grant Writer › Library
    </div>

    <section class="gw-card" aria-labelledby="lib-title">
      <div class="flex flex-wrap items-start justify-between gap-4 px-8 pb-4 pt-6">
        <div>
          <h2 id="lib-title" class="text-[22px] font-normal uppercase leading-[30px] tracking-[0.5px]">
            Grant Library ({{ library.activeGrants.length }})
          </h2>
          <p class="mt-1 max-w-[680px] text-gw-muted">
            Finalized historical grants, parsed and stored in the semantic database for retrieval when drafting new proposals.
          </p>
        </div>
        <button type="button" class="gw-btn gw-btn--primary" @click="library.openUploadDialog()">
          <GwIcon name="upload" :size="16" />
          Upload Historical Grant
        </button>
      </div>

      <!-- Day 0 Empty State -->
      <GwEmptyState
        v-if="library.activeGrants.length === 0"
        icon="upload"
        title="No historical grants ingested yet"
        description="Upload finalized .docx proposals to build your semantic library, automatically seed controlled taxonomies (Therapeutic Areas, Disease States, Program Formats, Supporters), and extract reusable headings for the Section Library."
        primary-label="Upload Historical Grant"
        @primary="library.openUploadDialog('empty', 'aml-qi')"
      >
        <p class="mt-3 text-xs text-gw-faint">
          Tip: Inside the Upload dialog, pick from 3 sample .docx files to watch Day 0 transition live into Day 1 and Day 2.
        </p>
      </GwEmptyState>

      <!-- Grants Table -->
      <template v-else>
        <div class="overflow-x-auto px-8">
          <table class="w-full min-w-[1000px] border-collapse text-[13px] leading-[18px]">
            <thead>
              <tr class="border-b border-gw-line text-left text-[11px] font-medium uppercase tracking-[0.06em] text-gw-ink-2">
                <th scope="col" class="py-2.5 pr-3">Grant Title</th>
                <th scope="col" class="px-3 py-2.5">Therapeutic Area</th>
                <th scope="col" class="px-3 py-2.5">Disease State</th>
                <th scope="col" class="px-3 py-2.5">Supporter(s)</th>
                <th scope="col" class="px-3 py-2.5">Program Format(s)</th>
                <th scope="col" class="px-3 py-2.5">Status</th>
                <th scope="col" aria-sort="descending" class="whitespace-nowrap px-3 py-2.5">
                  Date Ingested <GwIcon name="arrowDown" :size="12" />
                </th>
                <th scope="col" class="w-11 py-2.5"><span class="sr-only">Actions</span></th>
              </tr>
            </thead>
            <tbody>
              <tr
                v-for="g in library.activeGrants"
                :key="g.id"
                class="border-b border-gw-surface-4 align-top"
                :class="g.isFresh ? 'bg-gw-primary-50' : ''"
              >
                <td class="w-[28%] py-3 pr-3">
                  <div class="flex flex-wrap items-center gap-2">
                    <span class="text-[13.5px] font-medium leading-5 text-gw-primary">{{ g.title }}</span>
                    <span v-if="g.isFresh && !g.ingest" class="gw-badge-new gw-badge-new--blue">NEW</span>
                  </div>
                  <div class="mt-0.5 flex items-center gap-1 text-[11.5px] text-gw-muted">
                    <GwIcon name="file" :size="12" />
                    {{ g.file }}
                  </div>

                  <!-- 4-Stage Inline Ingestion Progress -->
                  <div v-if="g.ingest" role="status" aria-live="polite" class="mt-2 max-w-[320px]">
                    <div class="flex items-center gap-1.5 text-[11.5px] font-medium leading-4 text-gw-primary">
                      <GwIcon name="spinner" :size="12" spin />
                      {{ g.ingest.isReindex ? 'Re-indexing' : 'Ingesting' }} · {{ INGEST_STAGES[Math.min(g.ingest.at, 3)] }} ({{ Math.min(g.ingest.at, 3) + 1 }} of 4)
                    </div>
                    <div
                      role="progressbar"
                      aria-label="Ingestion progress"
                      aria-valuemin="0"
                      aria-valuemax="100"
                      :aria-valuenow="Math.round(((g.ingest.at + 0.5) / 4) * 100)"
                      class="mt-1.5 h-1 overflow-hidden rounded bg-[#e0e0e0]"
                    >
                      <div
                        class="h-full bg-gw-primary transition-all duration-300"
                        :style="{ width: `${Math.round(((g.ingest.at + 0.5) / 4) * 100)}%` }"
                      />
                    </div>
                  </div>

                  <!-- Post-Ingest Section Summary -->
                  <div
                    v-if="!g.ingest && g.sections"
                    class="mt-1.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-gw-ink-2"
                  >
                    <span>{{ g.sections.length }} sections</span>
                    <span
                      v-if="library.reviewCount(g)"
                      class="inline-flex items-center gap-1 font-medium text-gw-warning"
                    >
                      <span class="h-1.5 w-1.5 rounded-full bg-current" />
                      {{ library.reviewCount(g) }} need review
                    </span>
                    <span
                      v-else
                      class="inline-flex items-center gap-1 font-medium text-gw-success"
                    >
                      <span class="h-1.5 w-1.5 rounded-full bg-current" />
                      All {{ g.sections.length }} matched
                    </span>
                    <button
                      type="button"
                      class="gw-btn gw-btn--text gw-btn--xs"
                      @click="handleReview(g.id)"
                    >
                      Review sections
                    </button>
                  </div>
                </td>

                <td class="px-3 py-3">{{ g.ta }}</td>
                <td class="px-3 py-3">{{ g.disease }}</td>
                <td class="px-3 py-3">
                  <div class="flex flex-wrap gap-1">
                    <span v-for="sup in g.supporters" :key="sup" class="gw-chip">{{ sup }}</span>
                  </div>
                </td>
                <td class="px-3 py-3">
                  <div class="flex flex-col gap-0.5">
                    <span v-for="fmt in g.formats" :key="fmt">{{ fmt }}</span>
                  </div>
                </td>
                <td class="px-3 py-3">
                  <span
                    v-if="g.ingest"
                    class="inline-flex items-center gap-1.5 font-medium text-gw-primary"
                  >
                    <GwIcon name="spinner" :size="12" spin />
                    {{ g.ingest.isReindex ? 'Re-indexing' : 'Indexing' }}
                  </span>
                  <span
                    v-else
                    class="inline-flex items-center gap-1.5 font-medium"
                    :class="g.status === 'Approved' ? 'text-gw-success' : 'text-gw-error'"
                  >
                    <span class="h-2 w-2 rounded-full bg-current" />
                    {{ g.status }}
                  </span>
                </td>
                <td class="whitespace-nowrap px-3 py-3 text-gw-ink-2">{{ g.date }}</td>
                <td class="relative w-11 py-1.5 text-right">
                  <button
                    type="button"
                    class="gw-icon-btn"
                    :aria-label="`More actions for ${g.title}`"
                    aria-haspopup="menu"
                    :aria-expanded="openMenuId === g.id"
                    @click="toggleMenu(g.id, $event)"
                  >
                    <GwIcon name="kebab" />
                  </button>
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <div class="flex flex-wrap items-center justify-end gap-6 px-8 pb-5 pt-3 text-xs text-gw-muted">
          <label class="flex items-center gap-2">
            Rows per page
            <select class="gw-outlined-select h-[30px] w-[72px]">
              <option>10</option>
              <option>25</option>
            </select>
          </label>
          <span>1–{{ library.activeGrants.length }} of {{ library.activeGrants.length }}</span>
        </div>
      </template>
    </section>

    <Teleport to="body">
      <button
        v-if="openMenuGrant"
        type="button"
        tabindex="-1"
        aria-label="Close menu"
        class="fixed inset-0 z-[50] cursor-default border-0 bg-transparent"
        @click="closeMenu"
      />
      <div
        v-if="openMenuGrant"
        role="menu"
        class="gw-menu fixed z-[51] w-[220px]"
        :style="{ top: `${menuPos.top}px`, left: `${menuPos.left}px` }"
      >
        <button
          type="button"
          role="menuitem"
          class="gw-menu__item disabled:cursor-not-allowed disabled:opacity-45"
          :disabled="Boolean(openMenuGrant.ingest)"
          @click="handleReview(openMenuGrant.id)"
        >
          <GwIcon name="list" /> Review sections
        </button>
        <button
          type="button"
          role="menuitem"
          class="gw-menu__item"
          @click="handleDownload(openMenuGrant.id)"
        >
          <GwIcon name="download" /> Download .docx
        </button>
        <button
          type="button"
          role="menuitem"
          class="gw-menu__item disabled:cursor-not-allowed disabled:opacity-45"
          :disabled="Boolean(openMenuGrant.ingest)"
          @click="handleReindex(openMenuGrant.id)"
        >
          <GwIcon name="refresh" /> Re-index document
        </button>
        <div class="my-1.5 h-px bg-gw-surface-4" />
        <button
          type="button"
          role="menuitem"
          class="gw-menu__item text-gw-error disabled:cursor-not-allowed disabled:opacity-45"
          :disabled="Boolean(openMenuGrant.ingest)"
          @click="handleRemove(openMenuGrant.id)"
        >
          <GwIcon name="trash" /> Remove from library
        </button>
      </div>
    </Teleport>

    <UploadGrantDialog />
    <SectionReviewDrawer />
  </div>
</template>
