<script setup lang="ts">
const notifications = useNotificationsStore()
const library = useLibraryStore()
const proto = usePrototypeStore()

const borderClass = computed(() => {
  if (notifications.kind === 'info') return 'border-l-gw-primary'
  if (notifications.kind === 'neutral') return 'border-l-gw-ink-2'
  if (notifications.kind === 'warn') return 'border-l-gw-unsaved'
  return 'border-l-gw-success'
})

const positionClass = computed(() => {
  if (library.reviewDrawerGrantId) {
    return 'bottom-4 right-4 md:right-[780px]'
  }
  if (proto.qaDrawerOpen) {
    return 'bottom-4 right-4 md:right-[440px]'
  }
  return 'bottom-[60px] right-4'
})
</script>

<template>
  <div
    v-if="notifications.msg"
    :key="notifications.id"
    role="status"
    aria-live="polite"
    class="gw-toast-in fixed z-[80] flex w-[min(420px,calc(100%-32px))] items-start gap-3 rounded border border-gw-line/70 border-l-4 bg-white py-3.5 pl-4 pr-2.5 shadow-gw-toast transition-[right,bottom] duration-200"
    :class="[borderClass, positionClass]"
  >
    <span v-if="notifications.kind === 'ok'" class="text-gw-success">
      <GwIcon name="checkCircle" :size="20" />
    </span>
    <span v-else-if="notifications.kind === 'info'" class="text-gw-primary">
      <GwIcon name="info" :size="20" />
    </span>
    <span v-else-if="notifications.kind === 'warn'" class="text-gw-warning">
      <GwIcon name="warn" :size="20" />
    </span>
    <div class="min-w-0 flex-1">
      <template v-if="notifications.title">
        <div class="font-medium text-gw-ink">{{ notifications.title }}</div>
        <div class="text-[13px] leading-[18px] text-gw-muted">{{ notifications.msg }}</div>
      </template>
      <div v-else class="text-[13.5px] leading-5 text-gw-ink">
        {{ notifications.msg }}
      </div>
      <button
        v-if="notifications.actionObj"
        type="button"
        class="gw-btn gw-btn--text gw-btn--xs -ml-2 mt-1.5"
        @click="notifications.triggerAction()"
      >
        {{ notifications.actionObj.label }}
      </button>
    </div>
    <button
      v-if="notifications.undoFn"
      type="button"
      class="gw-btn gw-btn--text gw-btn--sm"
      @click="notifications.triggerUndo()"
    >
      Undo
    </button>
    <button
      type="button"
      class="gw-icon-btn gw-icon-btn--sm"
      aria-label="Dismiss"
      @click="notifications.dismiss()"
    >
      <GwIcon name="close" :size="16" />
    </button>
  </div>
</template>
