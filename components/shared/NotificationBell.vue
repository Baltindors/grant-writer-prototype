<script setup lang="ts">
const notifications = useNotificationsStore()

const badgeLabel = computed(() =>
  notifications.unreadCount > 9 ? '9+' : String(notifications.unreadCount),
)

function toggle() {
  notifications.bellOpen = !notifications.bellOpen
}

function close() {
  notifications.bellOpen = false
}

function onKeydown(e: KeyboardEvent) {
  if (e.key === 'Escape' && notifications.bellOpen) {
    close()
  }
}

onMounted(() => window.addEventListener('keydown', onKeydown))
onBeforeUnmount(() => window.removeEventListener('keydown', onKeydown))
</script>

<template>
  <div class="relative">
    <button
      type="button"
      class="gw-icon-btn relative text-gw-primary"
      :aria-label="notifications.unreadCount ? `Notifications (${notifications.unreadCount} unread)` : 'Notifications'"
      aria-haspopup="true"
      :aria-expanded="notifications.bellOpen"
      @click="toggle"
    >
      <GwIcon name="bell" :size="22" />
      <span
        v-if="notifications.unreadCount > 0"
        class="absolute right-0.5 top-0.5 flex h-[17px] min-w-[17px] items-center justify-center rounded-full bg-gw-error px-1 text-[10px] font-bold leading-none text-white ring-2 ring-white"
      >
        {{ badgeLabel }}
      </span>
    </button>

    <template v-if="notifications.bellOpen">
      <button
        type="button"
        tabindex="-1"
        aria-label="Close notifications"
        class="fixed inset-0 z-[50] cursor-default border-0 bg-transparent"
        @click="close"
      />

      <div
        role="dialog"
        aria-label="Notifications"
        class="absolute right-0 top-[calc(100%+6px)] z-[52] flex w-[min(390px,calc(100vw-24px))] flex-col overflow-hidden rounded-md border border-gw-line bg-white shadow-gw-menu"
      >
        <div class="flex items-center justify-between gap-2 border-b border-gw-surface-4 px-4 py-3">
          <div class="flex items-center gap-2">
            <span class="text-[13px] font-medium uppercase tracking-[0.04em] text-gw-ink">
              Notifications
            </span>
            <span
              v-if="notifications.unreadCount > 0"
              class="rounded-full bg-[var(--gw-primary-12)] px-2 py-0.5 text-[11px] font-medium text-gw-primary-700"
            >
              {{ notifications.unreadCount }} new
            </span>
          </div>
          <div class="flex items-center gap-1">
            <button
              type="button"
              class="gw-btn gw-btn--text gw-btn--xs normal-case tracking-normal"
              :disabled="notifications.unreadCount === 0"
              @click="notifications.markAllRead()"
            >
              Mark all read
            </button>
            <button
              type="button"
              class="gw-btn gw-btn--text gw-btn--xs normal-case tracking-normal text-gw-muted"
              :disabled="notifications.feed.length === 0"
              @click="notifications.clearFeed()"
            >
              Clear
            </button>
          </div>
        </div>

        <div
          v-if="notifications.feed.length === 0"
          class="px-5 py-8 text-center text-[13px] text-gw-muted"
        >
          No notifications yet. Completed grant ingestions and draft generations will appear here.
        </div>

        <ul v-else class="max-h-[380px] divide-y divide-gw-surface-4 overflow-y-auto">
          <li
            v-for="item in notifications.feed"
            :key="item.id"
            class="px-4 py-3 transition-colors"
            :class="item.read ? 'bg-white' : 'bg-gw-primary-50/60'"
            @click="notifications.markRead(item.id)"
          >
            <div class="flex items-start gap-2.5">
              <span
                class="mt-1.5 h-2 w-2 shrink-0 rounded-full"
                :class="item.read ? 'bg-transparent' : 'bg-gw-primary'"
                aria-hidden="true"
              />
              <div class="min-w-0 flex-1">
                <div class="flex items-baseline justify-between gap-2">
                  <span class="text-[13px] font-medium text-gw-ink">{{ item.title }}</span>
                  <span class="shrink-0 text-[11px] text-gw-faint">{{ item.timestamp }}</span>
                </div>
                <p class="mt-0.5 text-[12.5px] leading-[18px] text-gw-muted">
                  {{ item.message }}
                </p>
                <button
                  v-if="item.action"
                  type="button"
                  class="gw-btn gw-btn--text gw-btn--xs -ml-2 mt-1.5"
                  @click.stop="notifications.runBellAction(item.id)"
                >
                  {{ item.action.label }}
                </button>
              </div>
            </div>
          </li>
        </ul>
      </div>
    </template>
  </div>
</template>
