<script setup lang="ts">
defineProps<{
  icon: string
  title: string
  description: string
  primaryLabel?: string
  secondaryLabel?: string
}>()

defineEmits<{
  primary: []
  secondary: []
}>()
</script>

<template>
  <div class="mx-auto flex max-w-[540px] flex-col items-center px-6 py-12 text-center">
    <div class="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-gw-primary-50 text-gw-primary">
      <GwIcon :name="icon" :size="28" />
    </div>
    <h3 class="text-base font-medium text-gw-ink">{{ title }}</h3>
    <p class="mt-2 text-[13.5px] leading-5 text-gw-muted">{{ description }}</p>
    <div v-if="primaryLabel || secondaryLabel" class="mt-5 flex flex-wrap items-center justify-center gap-3">
      <button v-if="primaryLabel" type="button" class="gw-btn gw-btn--primary" @click="$emit('primary')">
        {{ primaryLabel }}
      </button>
      <button v-if="secondaryLabel" type="button" class="gw-btn gw-btn--outlined" @click="$emit('secondary')">
        {{ secondaryLabel }}
      </button>
    </div>
    <slot />
  </div>
</template>
