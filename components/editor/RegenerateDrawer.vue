<script setup lang="ts">
import type { EditorSection } from '~/types/grantWriter'

const props = defineProps<{
  section: EditorSection | null
  currentHtml: string
}>()

const emit = defineEmits<{
  close: []
  replace: [html: string]
}>()

const proto = usePrototypeStore()
const instructions = ref('')
const generating = ref(false)
const candidateHtml = ref('')

const QUICK_CHIPS = [
  'Shorten by 30%',
  'Add community oncology context',
  'Make tone more formal for grant reviewers',
  'Emphasize Moore’s Level 4–5 outcomes',
]

watch(
  () => props.section?.key,
  () => {
    instructions.value = ''
    candidateHtml.value = ''
    generating.value = false
    proto.clearTimer('editor-regen')
  },
)

function generate() {
  if (!props.section || generating.value) return
  generating.value = true
  candidateHtml.value = ''
  const sec = props.section
  const note = instructions.value.trim() || 'Refine clarity and tighten clinical evidence.'
  proto.registerTimeout('editor-regen', 900, () => {
    generating.value = false
    candidateHtml.value = `<p><strong>[AI Regenerated — ${note}]</strong></p><p>In alignment with recent hematologic oncology consensus updates, this ${sec.title.toLowerCase()} addresses critical community-practice gaps in MRD-guided frontline AML management. By pairing accredited live case-based education with longitudinal audit-and-feedback checkpoints, learners demonstrate measurable improvements in diagnostic risk stratification, targeted therapy selection, and multidisciplinary care coordination.</p><p>All educational design elements are independently developed and evaluated against Moore’s Levels 3–5 to verify sustained competence and performance gains across community and academic settings.</p>`
  })
}
</script>

<template>
  <Teleport to="body">
    <div v-if="section" class="fixed inset-0 z-50 flex justify-end bg-black/40" @click.self="$emit('close')">
      <aside
        role="dialog"
        aria-modal="true"
        aria-labelledby="regen-title"
        class="flex h-full w-[min(520px,100%)] flex-col bg-white shadow-gw-dialog"
      >
        <div class="flex items-start justify-between border-b border-gw-surface-4 px-6 py-4">
          <div>
            <div class="text-[11px] font-medium uppercase tracking-[0.06em] text-gw-primary">AI Section Regeneration</div>
            <h3 id="regen-title" class="mt-0.5 text-lg font-medium leading-6">{{ section.title }}</h3>
          </div>
          <button type="button" class="gw-icon-btn" aria-label="Close" @click="$emit('close')">
            <GwIcon name="close" />
          </button>
        </div>

        <div class="flex-1 overflow-y-auto px-6 py-5">
          <div class="mb-4">
            <div class="mb-1 text-[11.5px] font-medium uppercase tracking-[0.05em] text-gw-faint">Current section</div>
            <div class="max-h-[160px] overflow-y-auto rounded border border-gw-line bg-gw-surface-2 p-3 text-xs leading-[18px] text-gw-ink-2">
              <div v-html="currentHtml || '<p><em>Empty section</em></p>'" />
            </div>
          </div>

          <div class="flex flex-col gap-1">
            <label for="regen-inst" class="text-[11.5px] text-gw-muted">Instructions for AI</label>
            <textarea
              id="regen-inst"
              v-model="instructions"
              rows="3"
              class="gw-outlined-textarea"
              placeholder="Describe what to change, add, or emphasize…"
            />
          </div>

          <div class="mt-2.5 flex flex-wrap gap-1.5">
            <button
              v-for="chip in QUICK_CHIPS"
              :key="chip"
              type="button"
              class="gw-chip gw-chip--outline cursor-pointer hover:border-gw-primary hover:text-gw-primary"
              @click="instructions = instructions ? `${instructions}; ${chip}` : chip"
            >
              {{ chip }}
            </button>
          </div>

          <div class="mt-4">
            <button type="button" class="gw-btn gw-btn--primary" :disabled="generating" @click="generate">
              <GwIcon :name="generating ? 'spinner' : 'sparkle'" :size="15" :spin="generating" />
              {{ generating ? 'Generating…' : candidateHtml ? 'Try Again' : 'Generate Replacement' }}
            </button>
          </div>

          <div v-if="candidateHtml" class="mt-5">
            <div class="mb-1.5 text-[11.5px] font-medium uppercase tracking-[0.05em] text-gw-primary">Proposed replacement</div>
            <div class="rounded-md border border-[#BBDEFB] bg-gw-primary-50/40 p-3.5 text-[13.5px] leading-[21px] text-gw-ink" v-html="candidateHtml" />
          </div>
        </div>

        <div class="flex justify-end gap-2 border-t border-gw-surface-4 px-6 py-3.5">
          <button type="button" class="gw-btn gw-btn--text" @click="$emit('close')">Cancel</button>
          <button
            type="button"
            class="gw-btn gw-btn--primary"
            :disabled="!candidateHtml"
            @click="$emit('replace', candidateHtml); $emit('close')"
          >
            Replace Section
          </button>
        </div>
      </aside>
    </div>
  </Teleport>
</template>
