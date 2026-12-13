<script setup lang="ts">
definePageMeta({ layout: 'grant-writer' })
useHead({ title: 'Edit Template · Grant Writer' })

const route = useRoute()
const templateId = computed(() => String(route.params.id || 't1'))
const sectionParam = computed(() => (typeof route.query.section === 'string' ? route.query.section : undefined))
</script>

<template>
  <TemplateBuilderView :template-id="templateId" :initial-section-id="sectionParam" />
</template>
