<script setup lang="ts">
const confirm = useConfirmStore()

function onKeydown(e: KeyboardEvent) {
  if (e.key === 'Escape' && confirm.open) {
    confirm.cancel()
  }
}

onMounted(() => window.addEventListener('keydown', onKeydown))
onBeforeUnmount(() => window.removeEventListener('keydown', onKeydown))
</script>

<template>
  <div
    v-if="confirm.open"
    class="fixed inset-0 z-[70] overflow-y-auto bg-[var(--gw-scrim)] px-4 py-8"
    @click.self="confirm.cancel()"
  >
    <div
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="gw-confirm-title"
      class="mx-auto mt-28 flex w-full max-w-[480px] flex-col rounded-lg bg-white shadow-gw-dialog"
    >
      <div class="px-7 pb-2 pt-6">
        <h2 id="gw-confirm-title" class="mb-2 font-title text-xl font-medium uppercase tracking-[0.02em] text-gw-ink">
          {{ confirm.title }}
        </h2>
        <p class="text-gw-ink-2">{{ confirm.body }}</p>
      </div>
      <div class="flex justify-end gap-3 px-5 py-4">
        <button type="button" class="gw-btn gw-btn--outlined" @click="confirm.cancel()">
          Cancel
        </button>
        <button
          type="button"
          class="gw-btn"
          :class="confirm.tone === 'primary' ? 'gw-btn--primary' : 'gw-btn--danger'"
          @click="confirm.confirm()"
        >
          {{ confirm.confirmLabel }}
        </button>
      </div>
    </div>
  </div>
</template>
