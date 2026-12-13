<script setup lang="ts">
import type { DraftStatus } from '~/types/grantWriter'

definePageMeta({ layout: 'grant-writer' })
useHead({ title: 'Drafts · Grant Writer' })

const drafts = useDraftsStore()
const templates = useTemplatesStore()
const statusFilter = ref<'All' | DraftStatus>('All')
const query = ref('')
const openMenuId = ref<string | null>(null)

const filtered = computed(() => {
  const q = query.value.toLowerCase().trim()
  return drafts.drafts.filter(
    d =>
      (statusFilter.value === 'All' || d.status === statusFilter.value)
      && (!q || `${d.name} ${d.template} ${d.meta}`.toLowerCase().includes(q)),
  )
})

function statusClass(status: DraftStatus) {
  if (status === 'Generating') return 'text-gw-primary'
  if (status === 'Exported') return 'text-gw-success'
  return 'text-gw-primary-700'
}
</script>

<template>
  <div>
    <div class="mb-5 text-xs leading-[18px] text-gw-muted">
      Scientific Affairs › Grant Writer › Drafts
    </div>

    <section class="gw-card">
      <div class="flex flex-wrap items-start justify-between gap-4 px-8 pb-4 pt-6">
        <div>
          <h2 class="text-[22px] font-normal uppercase leading-[30px] tracking-[0.5px]">
            Drafts ({{ drafts.drafts.length }})
          </h2>
          <p class="mt-1 max-w-[680px] text-gw-muted">
            Grant drafts generated from a template, your core concept and the grant library. Review happens outside this tool; export when the draft is ready.
          </p>
        </div>
        <NuxtLink to="/drafts/new" class="gw-btn gw-btn--primary">
          <GwIcon name="plus" :size="16" />
          New Draft
        </NuxtLink>
      </div>

      <!-- Day 0 Empty State -->
      <GwEmptyState
        v-if="drafts.drafts.length === 0"
        icon="pencil"
        title="No grant drafts yet"
        description="Drafts combine a Template, your Core Concept, and passages from your Grant Library into an editable proposal ready to export as .docx."
        :primary-label="templates.templates.length ? 'New Draft' : 'Upload a Historical Grant'"
        :secondary-label="templates.templates.length ? undefined : 'Open Drafting Wizard'"
        @primary="templates.templates.length ? navigateTo('/drafts/new') : navigateTo('/library')"
        @secondary="navigateTo('/drafts/new')"
      >
        <p v-if="templates.templates.length === 0" class="mt-3 text-xs text-gw-faint">
          Recommended Day-0 flow: Upload your first historical grant in Library, build a Template, then start a New Draft.
        </p>
      </GwEmptyState>

      <template v-else>
        <div class="flex flex-wrap items-center gap-x-5 gap-y-3 px-8 pb-4">
          <label class="flex h-9 min-w-[200px] flex-[0_1_300px] items-center gap-2 rounded border border-gw-line px-3">
            <GwIcon name="search" :size="16" />
            <span class="sr-only">Search drafts</span>
            <input
              v-model="query"
              type="search"
              placeholder="Search drafts"
              class="min-w-0 flex-1 border-0 bg-transparent text-[13px] outline-none"
            >
          </label>
          <span class="flex-1" />
          <div role="group" aria-label="Filter by status" class="inline-flex rounded-2xl bg-gw-surface-4 p-[3px]">
            <button
              v-for="f in (['All', 'Generating', 'Drafting', 'Exported'] as const)"
              :key="f"
              type="button"
              :aria-pressed="statusFilter === f"
              class="h-[26px] rounded-[13px] px-3.5 text-[11.5px] font-medium uppercase tracking-[0.4px]"
              :class="statusFilter === f ? 'bg-gw-primary text-white' : 'text-gw-ink-2'"
              @click="statusFilter = f"
            >
              {{ f }}
            </button>
          </div>
        </div>

        <div class="overflow-x-auto px-8">
          <table class="w-full min-w-[900px] border-collapse text-[13px] leading-[18px]">
            <thead>
              <tr class="border-b border-gw-line text-left text-[11px] font-medium uppercase tracking-[0.06em] text-gw-ink-2">
                <th class="py-2.5 pr-3">Draft</th>
                <th class="px-3 py-2.5">Template</th>
                <th class="px-3 py-2.5">Status</th>
                <th aria-sort="descending" class="whitespace-nowrap px-3 py-2.5">
                  Last Edited <GwIcon name="arrowDown" :size="12" />
                </th>
                <th class="w-11 py-2.5"><span class="sr-only">Actions</span></th>
              </tr>
            </thead>
            <tbody>
              <tr
                v-for="(d, i) in filtered"
                :key="d.id"
                class="border-b border-gw-surface-4 align-top"
                :class="d.fresh ? 'bg-gw-primary-50' : ''"
              >
                <td class="w-[34%] py-3 pr-3">
                  <NuxtLink
                    :to="`/drafts/${d.editor ? d.id : 'd0'}/edit`"
                    class="text-[13.5px] font-medium leading-5 text-gw-primary no-underline hover:underline"
                  >
                    {{ d.name }}
                  </NuxtLink>
                  <div class="text-xs text-gw-faint">{{ d.meta }}</div>
                </td>
                <td class="px-3 py-3">{{ d.template }}</td>
                <td class="px-3 py-3">
                  <span class="inline-flex items-center gap-1.5 font-medium" :class="statusClass(d.status)">
                    <GwIcon v-if="d.status === 'Generating'" name="spinner" :size="12" spin />
                    <span v-else class="h-2 w-2 rounded-full bg-current" />
                    {{ d.status }}
                  </span>
                  <div class="text-xs text-gw-faint">
                    {{ d.progress }}{{ d.editedSince ? ' · edited since' : '' }}
                  </div>
                </td>
                <td class="whitespace-nowrap px-3 py-3">
                  <div>{{ d.date }}</div>
                  <div class="text-xs text-gw-faint">{{ d.by }}</div>
                </td>
                <td class="relative w-11 py-1.5 text-right">
                  <button
                    type="button"
                    class="gw-icon-btn"
                    :aria-label="`More actions for ${d.name}`"
                    aria-haspopup="menu"
                    :aria-expanded="openMenuId === d.id"
                    @click="openMenuId = openMenuId === d.id ? null : d.id"
                  >
                    <GwIcon name="kebab" />
                  </button>
                  <div
                    v-if="openMenuId === d.id"
                    role="menu"
                    class="gw-menu right-1 w-[210px]"
                    :class="filtered.length > 3 && i >= filtered.length - 2 ? 'bottom-11' : 'top-11'"
                  >
                    <NuxtLink
                      :to="`/drafts/${d.editor ? d.id : 'd0'}/edit`"
                      role="menuitem"
                      class="gw-menu__item no-underline"
                      @click="openMenuId = null"
                    >
                      <GwIcon name="pencil" /> Open in editor
                    </NuxtLink>
                    <button type="button" role="menuitem" class="gw-menu__item" @click="drafts.duplicateDraft(d.id); openMenuId = null">
                      <GwIcon name="copy" /> Duplicate
                    </button>
                    <button
                      type="button"
                      role="menuitem"
                      class="gw-menu__item"
                      :disabled="d.status === 'Generating'"
                      @click="drafts.exportDraftDocx(d.id); openMenuId = null"
                    >
                      <GwIcon name="download" /> Export to .docx
                    </button>
                    <div class="my-1.5 h-px bg-gw-surface-4" />
                    <button type="button" role="menuitem" class="gw-menu__item text-gw-error" @click="drafts.deleteDraft(d.id); openMenuId = null">
                      <GwIcon name="trash" /> Delete
                    </button>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
          <div v-if="filtered.length === 0" class="py-12 text-center text-gw-muted">
            No drafts match.
          </div>
        </div>

        <div class="flex justify-end px-8 pb-5 pt-3 text-xs text-gw-muted">
          <span>1–{{ filtered.length }} of {{ filtered.length }}</span>
        </div>
      </template>
    </section>

    <button
      v-if="openMenuId"
      type="button"
      tabindex="-1"
      aria-label="Close menu"
      class="fixed inset-0 z-20 cursor-default border-0 bg-transparent"
      @click="openMenuId = null"
    />
  </div>
</template>
