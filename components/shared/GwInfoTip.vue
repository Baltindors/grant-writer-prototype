<script setup lang="ts">
defineProps<{
  text: string
}>()
</script>

<template>
  <span
    v-if="text"
    class="group relative inline-flex h-5 w-5 shrink-0 cursor-help items-center justify-center rounded-full text-gw-disabled outline-none hover:text-gw-primary focus:text-gw-primary focus-visible:ring-2 focus-visible:ring-gw-primary"
    tabindex="0"
    role="img"
    :aria-label="text"
  >
    <GwIcon name="info" :size="15" />
    <span
      role="tooltip"
      class="pointer-events-none absolute bottom-[calc(100%+6px)] left-1/2 z-40 hidden w-max max-w-[260px] -translate-x-1/2 whitespace-normal rounded bg-[#424242] px-2.5 py-1.5 text-left text-xs font-normal leading-[17px] tracking-normal text-white shadow-md group-hover:block group-focus:block"
    >
      {{ text }}
    </span>
  </span>
</template>
