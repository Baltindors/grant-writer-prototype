<script setup lang="ts">
const route = useRoute()
const proto = usePrototypeStore()
const collapsed = ref(false)

const scenarioQuery = computed(() => ({ scenario: proto.scenario }))

const navTop = [
  { icon: 'program', label: 'Program Management' },
  { icon: 'chart', label: 'Marketing' },
  { icon: 'grid', label: 'Outcomes' },
]

const navBottom = [
  { icon: 'report', label: 'Reporting' },
  { icon: 'tools', label: 'Tools' },
  { icon: 'users', label: 'User Manager' },
]

const activeTab = computed<'drafts' | 'library' | 'templates'>(() => {
  if (route.path.startsWith('/library')) return 'library'
  if (route.path.startsWith('/templates')) return 'templates'
  return 'drafts'
})
</script>

<template>
  <div class="flex min-h-screen bg-white text-gw-ink">
    <!-- Admin 3 Dark Sidebar -->
    <nav
      aria-label="Main"
      class="hidden shrink-0 flex-col bg-gw-sidebar pb-6 text-white transition-[width] duration-150 md:flex"
      :class="collapsed ? 'w-[56px]' : 'w-[190px]'"
    >
      <div class="flex min-h-[58px] items-center justify-between pl-2.5 pr-2 pt-1.5">
        <NuxtLink
          v-if="!collapsed"
          to="/"
          class="flex flex-col text-[20px] font-normal leading-[1.08] tracking-[1.5px] text-white no-underline hover:text-white"
        >
          <span>PRIME</span>
          <b class="font-normal text-gw-brand-cyan">ADMIN</b>
        </NuxtLink>
        <button
          type="button"
          class="gw-icon-btn gw-icon-btn--sm text-white"
          :aria-label="collapsed ? 'Expand sidebar' : 'Collapse sidebar'"
          @click="collapsed = !collapsed"
        >
          <GwIcon :name="collapsed ? 'chevronRight' : 'chevronLeft'" :size="16" />
        </button>
      </div>

      <div class="mt-3 flex flex-col">
        <button
          v-for="item in navTop"
          :key="item.label"
          type="button"
          :title="item.label"
          class="flex h-10 w-full items-center gap-3 pl-2.5 pr-3.5 text-left text-xs font-medium leading-[15px] text-white hover:bg-white/10"
        >
          <GwIcon :name="item.icon" :size="18" />
          <template v-if="!collapsed">
            <span class="flex-1">{{ item.label }}</span>
            <GwIcon name="chevronDown" :size="14" class="opacity-80" />
          </template>
        </button>

        <button
          type="button"
          title="Scientific Affairs"
          aria-expanded="true"
          class="flex h-10 w-full items-center gap-3 pl-2.5 pr-3.5 text-left text-xs font-medium leading-[15px] text-white hover:bg-white/10"
        >
          <GwIcon name="flask" :size="18" />
          <template v-if="!collapsed">
            <span class="flex-1">Scientific Affairs</span>
            <GwIcon name="chevronUp" :size="14" class="opacity-80" />
          </template>
        </button>
        <NuxtLink
          v-if="!collapsed"
          :to="{ path: '/drafts', query: scenarioQuery }"
          aria-current="page"
          class="flex h-8 items-center bg-gw-sidebar-active pl-10 pr-4 text-xs font-medium text-white no-underline hover:text-white"
        >
          Grant Writer
        </NuxtLink>

        <button
          v-for="item in navBottom"
          :key="item.label"
          type="button"
          :title="item.label"
          class="flex h-10 w-full items-center gap-3 pl-2.5 pr-3.5 text-left text-xs font-medium leading-[15px] text-white hover:bg-white/10"
        >
          <GwIcon :name="item.icon" :size="18" />
          <template v-if="!collapsed">
            <span class="flex-1">{{ item.label }}</span>
            <GwIcon name="chevronDown" :size="14" class="opacity-80" />
          </template>
        </button>
      </div>
    </nav>

    <!-- Main Column -->
    <div class="flex min-w-0 flex-1 flex-col px-4 pb-16 md:pl-3.5 md:pr-7">
      <!-- Admin 3 Topbar (flush at top, aligned with PRIME ADMIN brand) -->
      <header class="flex min-h-[50px] flex-wrap items-center gap-3.5 border-b border-gw-surface-4 py-1.5">
        <label class="flex h-9 min-w-[220px] flex-[0_1_594px] items-center gap-2 rounded border border-gw-line px-3">
          <span class="sr-only">Search</span>
          <input
            type="search"
            placeholder="Search for [Grant]"
            class="min-w-0 flex-1 border-0 bg-transparent text-[13px] outline-none"
          >
          <GwIcon name="search" :size="18" class="text-gw-ink-3" />
        </label>
        <NuxtLink :to="{ path: '/drafts/new', query: scenarioQuery }" class="gw-btn gw-btn--primary">
          <GwIcon name="plus" :size="14" />
          Create
        </NuxtLink>
        <div class="flex-1" />
        <NotificationBell />
        <div
          role="img"
          aria-label="Signed in as LS"
          class="flex h-[34px] w-[34px] items-center justify-center rounded-full bg-[#4CAF50] text-[13px] font-medium text-white"
        >
          LS
        </div>
      </header>

      <h1 class="pb-3 pt-2.5 text-[26px] font-normal uppercase leading-[34px] tracking-[1.3px] text-gw-primary">
        Grant Writer
      </h1>

      <nav aria-label="Grant Writer" class="mb-3.5 flex bg-gw-primary">
        <NuxtLink
          :to="{ path: '/drafts', query: scenarioQuery }"
          :aria-current="activeTab === 'drafts' ? 'page' : undefined"
          class="flex h-10 flex-1 items-center justify-center text-xs font-medium uppercase tracking-[0.6px] text-white no-underline hover:text-white"
          :class="activeTab === 'drafts' ? 'bg-gw-primary-700' : 'hover:bg-white/10'"
        >
          Drafts
        </NuxtLink>
        <NuxtLink
          :to="{ path: '/library', query: scenarioQuery }"
          :aria-current="activeTab === 'library' ? 'page' : undefined"
          class="flex h-10 flex-1 items-center justify-center text-xs font-medium uppercase tracking-[0.6px] text-white no-underline hover:text-white"
          :class="activeTab === 'library' ? 'bg-gw-primary-700' : 'hover:bg-white/10'"
        >
          Library
        </NuxtLink>
        <NuxtLink
          :to="{ path: '/templates', query: scenarioQuery }"
          :aria-current="activeTab === 'templates' ? 'page' : undefined"
          class="flex h-10 flex-1 items-center justify-center text-xs font-medium uppercase tracking-[0.6px] text-white no-underline hover:text-white"
          :class="activeTab === 'templates' ? 'bg-gw-primary-700' : 'hover:bg-white/10'"
        >
          Templates
        </NuxtLink>
      </nav>

      <main class="min-w-0 flex-1">
        <slot />
      </main>
    </div>

    <!-- Floating Prototype Scenario & QA Dock -->
    <ScenarioController />
    <GwToast />
    <GwConfirmDialog />
  </div>
</template>
