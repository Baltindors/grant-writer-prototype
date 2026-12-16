<script setup lang="ts">
definePageMeta({ layout: 'grant-writer' })
useHead({ title: 'Templates · Grant Writer' })

const templates = useTemplatesStore()
const scopeFilter = ref('All')
const query = ref('')
const openMenuId = ref<string | null>(null)
const menuPos = ref<{ top: number; left: number; openUp: boolean }>({ top: 0, left: 0, openUp: false })

const openMenuTemplate = computed(() =>
  openMenuId.value ? templates.templates.find(t => t.id === openMenuId.value) ?? null : null,
)

function toggleRowMenu(tplId: string, event: MouseEvent) {
  if (openMenuId.value === tplId) {
    openMenuId.value = null
    return
  }
  const btn = event.currentTarget as HTMLElement | null
  if (btn) {
    const rect = btn.getBoundingClientRect()
    const menuWidth = 200
    const menuHeight = 160
    const openUp = rect.bottom + menuHeight > window.innerHeight - 16
    menuPos.value = {
      top: openUp ? rect.top - 4 : rect.bottom + 4,
      left: Math.max(8, Math.min(rect.right - menuWidth, window.innerWidth - menuWidth - 8)),
      openUp,
    }
  }
  openMenuId.value = tplId
}

const SCOPE_FILTERS = computed(() => {
  const uniqueTas = new Set<string>()
  for (const t of templates.templates) {
    const scope = templates.derivedScopeForTemplate(t)
    for (const ta of scope.tas) uniqueTas.add(ta)
  }
  return ['All', 'Unfiltered', ...Array.from(uniqueTas)]
})

const filtered = computed(() => {
  const q = query.value.toLowerCase().trim()
  return templates.templates.filter((t) => {
    const scope = templates.derivedScopeForTemplate(t)
    const matchesScope =
      scopeFilter.value === 'All'
      || (scopeFilter.value === 'Unfiltered' && scope.tas.length === 0 && scope.diseases.length === 0)
      || scope.tas.includes(scopeFilter.value)
    const haystack = `${t.name} ${t.description || ''} ${scope.tas.join(' ')} ${scope.diseases.join(' ')}`.toLowerCase()
    return matchesScope && (!q || haystack.includes(q))
  })
})
</script>

<template>
  <div>
    <div class="mb-5 text-xs leading-[18px] text-gw-muted">
      Scientific Affairs › Grant Writer › Templates
    </div>

    <section class="gw-card">
      <div class="flex flex-wrap items-start justify-between gap-4 px-8 pb-4 pt-6">
        <div>
          <h2 class="text-[22px] font-normal uppercase leading-[30px] tracking-[0.5px]">
            Templates ({{ templates.templates.length }})
          </h2>
          <p class="mt-1 max-w-[680px] text-gw-muted">
            Section structures and automation rules used to generate new drafts.
          </p>
        </div>
        <NuxtLink to="/templates/new" class="gw-btn gw-btn--primary">
          <GwIcon name="plus" :size="16" />
          Build New Template
        </NuxtLink>
      </div>

      <!-- Day 0 Empty State -->
      <GwEmptyState
        v-if="templates.templates.length === 0"
        icon="layers"
        title="No templates created yet"
        description="Templates define the section outline (H1/H2/H3) and automation rules (AI Draft, Use Latest, Use Specific, Leave Blank) used to assemble new grant proposals."
        primary-label="Build New Template"
        secondary-label="Upload a Historical Grant First"
        @primary="navigateTo('/templates/new')"
        @secondary="navigateTo('/library')"
      />

      <template v-else>
        <div class="flex flex-wrap items-center gap-x-5 gap-y-3 px-8 pb-4">
          <label class="flex h-9 min-w-[200px] flex-[0_1_300px] items-center gap-2 rounded border border-gw-line px-3">
            <GwIcon name="search" :size="16" />
            <span class="sr-only">Search templates</span>
            <input
              v-model="query"
              type="search"
              placeholder="Search templates"
              class="min-w-0 flex-1 border-0 bg-transparent text-[13px] outline-none"
            >
          </label>
          <div role="group" aria-label="Filter by source scope" class="flex flex-wrap gap-2">
            <button
              v-for="sf in SCOPE_FILTERS"
              :key="sf"
              type="button"
              :aria-pressed="scopeFilter === sf"
              class="gw-chip h-[30px] cursor-pointer text-[10.5px] font-bold uppercase tracking-[0.05em]"
              :class="scopeFilter === sf ? 'gw-chip--primary' : ''"
              @click="scopeFilter = sf"
            >
              {{ sf === 'All' ? 'All templates' : sf === 'Unfiltered' ? 'All areas (unfiltered)' : sf }}
            </button>
          </div>
        </div>

        <div class="overflow-x-auto px-8">
          <table class="w-full min-w-[860px] border-collapse text-[13px] leading-[18px]">
            <thead>
              <tr class="border-b border-gw-line text-left text-[11px] font-medium uppercase tracking-[0.06em] text-gw-ink-2">
                <th class="py-2.5 pr-3">Template</th>
                <th class="px-3 py-2.5">Source Scope (Per-Section Filters)</th>
                <th class="px-3 py-2.5">Sections</th>
                <th class="px-3 py-2.5">Last Updated</th>
                <th class="w-11 py-2.5"><span class="sr-only">Actions</span></th>
              </tr>
            </thead>
            <tbody>
              <tr
                v-for="(tpl, i) in filtered"
                :key="tpl.id"
                class="border-b border-gw-surface-4 align-top"
                :class="tpl.fresh ? 'bg-gw-primary-50' : ''"
              >
                <td class="max-w-[360px] py-3 pr-3">
                  <div class="flex flex-wrap items-center gap-2">
                    <NuxtLink :to="`/templates/${tpl.id}`" class="text-[13.5px] font-medium leading-5 text-gw-primary no-underline hover:underline">
                      {{ tpl.name }}
                    </NuxtLink>
                    <span v-if="tpl.fresh" class="gw-badge-new gw-badge-new--blue">NEW</span>
                  </div>
                  <p v-if="tpl.description" class="mt-0.5 line-clamp-2 text-xs text-gw-muted">
                    {{ tpl.description }}
                  </p>
                </td>
                <td class="px-3 py-3">
                  <div class="flex flex-wrap gap-1">
                    <span
                      v-for="tag in [...templates.derivedScopeForTemplate(tpl).tas, ...templates.derivedScopeForTemplate(tpl).diseases]"
                      :key="tag"
                      class="gw-chip gw-chip--primary"
                    >
                      {{ tag }}
                    </span>
                    <span
                      v-if="templates.derivedScopeForTemplate(tpl).hasMatchDraftContext"
                      class="gw-chip"
                      title="One or more sections dynamically match the Draft’s TA & Disease at generation time"
                    >
                      <GwIcon name="sparkle" :size="11" /> Matches Draft TA/Disease
                    </span>
                    <span
                      v-if="templates.derivedScopeForTemplate(tpl).tas.length === 0 && templates.derivedScopeForTemplate(tpl).diseases.length === 0 && !templates.derivedScopeForTemplate(tpl).hasMatchDraftContext"
                      class="text-xs italic text-gw-faint"
                    >
                      All areas (unfiltered)
                    </span>
                  </div>
                </td>
                <td class="px-3 py-3">
                  <div>{{ templates.templateCounts(tpl).sections }} sections</div>
                  <div class="mt-1 flex flex-wrap gap-1">
                    <span class="gw-chip gw-chip--primary">
                      <GwIcon name="sparkle" :size="12" /> {{ templates.templateCounts(tpl).ai }} AI
                    </span>
                    <span class="gw-chip">
                      <GwIcon name="refresh" :size="12" /> {{ templates.templateCounts(tpl).bp }} boilerplate
                    </span>
                    <span class="gw-chip">
                      <GwIcon name="pencil" :size="12" /> {{ templates.templateCounts(tpl).blank }} blank
                    </span>
                  </div>
                </td>
                <td class="whitespace-nowrap px-3 py-3">
                  <div>{{ tpl.updated }}</div>
                  <div class="text-xs text-gw-faint">{{ tpl.by }}</div>
                </td>
                <td class="relative w-11 py-1.5 text-right">
                  <button
                    type="button"
                    class="gw-icon-btn"
                    :aria-label="`More actions for ${tpl.name}`"
                    aria-haspopup="menu"
                    :aria-expanded="openMenuId === tpl.id"
                    @click="toggleRowMenu(tpl.id, $event)"
                  >
                    <GwIcon name="kebab" />
                  </button>
                </td>
              </tr>
            </tbody>
          </table>
          <div v-if="filtered.length === 0" class="py-12 text-center text-gw-muted">
            No templates match. Try another area or clear the search.
          </div>
        </div>

        <div class="flex justify-end px-8 pb-5 pt-3 text-xs text-gw-muted">
          <span>1–{{ filtered.length }} of {{ filtered.length }}</span>
        </div>
      </template>
    </section>

    <Teleport to="body">
      <button
        v-if="openMenuId"
        type="button"
        tabindex="-1"
        aria-label="Close menu"
        class="fixed inset-0 z-40 cursor-default border-0 bg-transparent"
        @click="openMenuId = null"
      />
      <div
        v-if="openMenuTemplate"
        role="menu"
        class="gw-menu fixed z-50 w-[200px]"
        :style="{
          top: `${menuPos.top}px`,
          left: `${menuPos.left}px`,
          transform: menuPos.openUp ? 'translateY(-100%)' : undefined,
        }"
      >
        <NuxtLink
          :to="`/templates/${openMenuTemplate.id}`"
          role="menuitem"
          class="gw-menu__item no-underline"
          @click="openMenuId = null"
        >
          <GwIcon name="pencil" /> Edit template
        </NuxtLink>
        <button
          type="button"
          role="menuitem"
          class="gw-menu__item"
          @click="templates.duplicateTemplate(openMenuTemplate.id); openMenuId = null"
        >
          <GwIcon name="copy" /> Duplicate
        </button>
        <div class="my-1.5 h-px bg-gw-surface-4" />
        <button
          type="button"
          role="menuitem"
          class="gw-menu__item text-gw-error"
          @click="templates.deleteTemplate(openMenuTemplate.id); openMenuId = null"
        >
          <GwIcon name="trash" /> Delete
        </button>
      </div>
    </Teleport>
  </div>
</template>
