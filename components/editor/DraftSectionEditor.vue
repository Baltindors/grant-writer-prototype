<script setup lang="ts">
import type { Editor } from '@tiptap/core'
import { EditorContent, useEditor } from '@tiptap/vue-3'
import StarterKit from '@tiptap/starter-kit'
import Underline from '@tiptap/extension-underline'
import Placeholder from '@tiptap/extension-placeholder'

export interface SelectionPayload {
  sectionId: string
  from: number
  to: number
  text: string
  rect: { top: number; left: number }
  editor: Editor
}

const props = defineProps<{
  sectionId: string
  modelValue: string
  locked?: boolean
  placeholder?: string
}>()

const emit = defineEmits<{
  'update:modelValue': [html: string]
  focused: [editor: Editor]
  selectionChange: [payload: SelectionPayload | null]
}>()

const editor = useEditor({
  content: props.modelValue,
  editable: !props.locked,
  extensions: [
    StarterKit,
    Underline,
    Placeholder.configure({
      placeholder: props.placeholder || 'Write this section…',
    }),
  ],
  onUpdate({ editor: ed }) {
    emit('update:modelValue', ed.getHTML())
  },
  onFocus({ editor: ed }) {
    emit('focused', ed as Editor)
  },
  onSelectionUpdate({ editor: ed }) {
    if (props.locked) {
      emit('selectionChange', null)
      return
    }
    const { from, to } = ed.state.selection
    if (from === to) {
      emit('selectionChange', null)
      return
    }
    const text = ed.state.doc.textBetween(from, to, ' ').trim()
    if (text.length < 4) {
      emit('selectionChange', null)
      return
    }
    const coords = ed.view.coordsAtPos(from)
    emit('selectionChange', {
      sectionId: props.sectionId,
      from,
      to,
      text,
      rect: { top: coords.top, left: coords.left },
      editor: ed as Editor,
    })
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

watch(
  () => props.locked,
  (locked) => {
    editor.value?.setEditable(!locked)
  },
)

onBeforeUnmount(() => {
  editor.value?.destroy()
})
</script>

<template>
  <div :class="locked ? 'cursor-default opacity-90' : ''">
    <EditorContent :editor="editor" class="text-[14px] leading-[22px] text-gw-ink" />
  </div>
</template>
