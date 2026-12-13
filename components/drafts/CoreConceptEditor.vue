<script setup lang="ts">
import { EditorContent, useEditor } from '@tiptap/vue-3'
import StarterKit from '@tiptap/starter-kit'
import Underline from '@tiptap/extension-underline'
import Placeholder from '@tiptap/extension-placeholder'
import { MIN_CONCEPT_WORDS, countHtmlWords } from '~/utils/wizardValidation'

const props = defineProps<{
  modelValue: string
}>()

const emit = defineEmits<{
  'update:modelValue': [html: string]
}>()

const editor = useEditor({
  content: props.modelValue,
  extensions: [
    StarterKit,
    Underline,
    Placeholder.configure({
      placeholder: 'Paste or write the executive summary or core needs assessment…',
    }),
  ],
  onUpdate({ editor: ed }) {
    emit('update:modelValue', ed.getHTML())
  },
})

watch(
  () => props.modelValue,
  (val) => {
    if (editor.value && editor.value.getHTML() !== val) {
      editor.value.commands.setContent(val, false)
    }
  },
)

onBeforeUnmount(() => {
  editor.value?.destroy()
})

const words = computed(() => countHtmlWords(props.modelValue))

const hint = computed(() => {
  if (words.value === 0) return `Required — add at least ${MIN_CONCEPT_WORDS} words so AI can analyze your concept`
  if (words.value < MIN_CONCEPT_WORDS) return `Add at least ${MIN_CONCEPT_WORDS} words so AI has enough context to analyze (${words.value} / ${MIN_CONCEPT_WORDS})`
  if (words.value < 80) return 'Ready to continue. Aim for 150–500 words for richer section grounding.'
  if (words.value > 800) return 'Long concepts are fine; the AI prioritizes the opening paragraphs.'
  return 'Good length'
})
</script>

<template>
  <div class="overflow-hidden rounded border border-black/30 focus-within:border-gw-primary focus-within:ring-2 focus-within:ring-gw-primary/15">
    <div class="flex items-center gap-0.5 border-b border-gw-surface-4 bg-gw-surface-2 px-1.5 py-1">
      <button type="button" class="gw-icon-btn gw-icon-btn--sm" title="Bold" aria-label="Bold" @mousedown.prevent="editor?.chain().focus().toggleBold().run()">
        <b>B</b>
      </button>
      <button type="button" class="gw-icon-btn gw-icon-btn--sm" title="Italic" aria-label="Italic" @mousedown.prevent="editor?.chain().focus().toggleItalic().run()">
        <i>I</i>
      </button>
      <button type="button" class="gw-icon-btn gw-icon-btn--sm" title="Underline" aria-label="Underline" @mousedown.prevent="editor?.chain().focus().toggleUnderline().run()">
        <u>U</u>
      </button>
      <span class="mx-1.5 h-5 w-px bg-gw-line" />
      <button type="button" class="gw-icon-btn gw-icon-btn--sm" title="Bulleted list" aria-label="Bulleted list" @mousedown.prevent="editor?.chain().focus().toggleBulletList().run()">
        <GwIcon name="bullets" :size="16" />
      </button>
      <button type="button" class="gw-icon-btn gw-icon-btn--sm" title="Numbered list" aria-label="Numbered list" @mousedown.prevent="editor?.chain().focus().toggleOrderedList().run()">
        <GwIcon name="numbers" :size="16" />
      </button>
      <button type="button" class="gw-icon-btn gw-icon-btn--sm" title="Clear formatting" aria-label="Clear formatting" @mousedown.prevent="editor?.chain().focus().unsetAllMarks().clearNodes().run()">
        <GwIcon name="clearFmt" :size="16" />
      </button>
    </div>

    <EditorContent :editor="editor" class="min-h-[220px] px-3.5 py-3 text-sm leading-[22px]" />

    <div class="flex justify-between border-t border-gw-surface-4 px-3 py-1.5 text-xs text-gw-muted">
      <span>{{ hint }}</span>
      <span>{{ words }} words</span>
    </div>
  </div>
</template>
