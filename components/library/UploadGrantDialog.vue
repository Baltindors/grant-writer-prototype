<script setup lang="ts">
import type { FundingStatus, SampleUploadPreset, TaxonomyTag } from '~/types/grantWriter'
import { SAMPLE_UPLOAD_PRESETS } from '~/data/sampleUploads'
import { cleanFormat, formatGuardrailWarning } from '~/utils/taxonomyGuard'

const library = useLibraryStore()
const taxonomy = useTaxonomyStore()
const proto = usePrototypeStore()

const step = ref<1 | 2>(1)
const stage = ref<'empty' | 'uploading' | 'scanning' | 'scanned'>('empty')
const progress = ref(0)
const scanAt = ref(0)
const fileName = ref('')
const fileSize = ref('')
const error = ref('')
const dragOver = ref(false)
const activePreset = ref<SampleUploadPreset>(SAMPLE_UPLOAD_PRESETS[0])
const scanSteps = ref<Array<[string, string]>>([])
const customFileTitle = ref<string | null>(null)
const uploadedRawFile = ref<File | null>(null)

const title = ref('')
const ta = ref<TaxonomyTag | null>(null)
const disease = ref<TaxonomyTag | null>(null)
const formats = ref<TaxonomyTag[]>([])
const supporters = ref<TaxonomyTag[]>([])
const status = ref<FundingStatus>('Approved')
const fmtWarn = ref('')

function lc(v: string) {
  return (v || '').trim().toLowerCase()
}

function summarizeTagCounts(tags: TaxonomyTag[]): string {
  const existingCount = tags.filter(t => !t.isNew).length
  const newCountVal = tags.filter(t => t.isNew).length
  if (existingCount > 0 && newCountVal > 0) return `${existingCount} existing, ${newCountVal} new`
  if (existingCount > 0) return `${existingCount} existing`
  return `${newCountVal} new`
}

function deriveTitleFromFilename(name: string): string {
  return name
    .replace(/\.docx$/i, '')
    .replace(/[_]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

/**
 * Single source of truth: dynamically evaluates any preset or real .docx upload
 * against the live taxonomyStore to produce BOTH the 5-line Step 1 scan checklist
 * and the Step 2 metadata tags (isNew, matchNote, similar).
 */
function evaluatePresetAgainstTaxonomy(preset: SampleUploadPreset, titleOverride?: string | null) {
  const existingTa = taxonomy.therapeuticAreas.find(t => lc(t) === lc(preset.canonicalTa))
  const resolvedTaName = existingTa || preset.canonicalTa
  const taTag: TaxonomyTag = existingTa
    ? {
        value: existingTa,
        isNew: false,
        from: preset.rawTa !== existingTa ? preset.taMatchNote : `Auto-matched to existing therapeutic area “${existingTa}”.`,
      }
    : {
        value: preset.canonicalTa,
        isNew: true,
        from: preset.rawTa !== preset.canonicalTa
          ? `Normalized from “${preset.rawTa}”. Not in PRIME’s controlled TA list yet.`
          : 'Not in PRIME’s controlled TA list yet.',
      }

  const taDiseases = existingTa ? (taxonomy.diseaseStates[existingTa] || []) : []
  const existingDis = taDiseases.find(d => lc(d) === lc(preset.canonicalDisease))
  const hasSimilar = Boolean(preset.diseaseSimilar && taDiseases.includes(preset.diseaseSimilar))
  const diseaseTag: TaxonomyTag = existingDis
    ? { value: existingDis, isNew: false, from: '' }
    : {
        value: preset.canonicalDisease,
        isNew: true,
        from: existingTa
          ? `Not in the ${existingTa} list yet. Found as “${preset.rawDisease}”.`
          : `Not in PRIME’s controlled disease list yet. Found as “${preset.rawDisease}”.`,
        similar: hasSimilar ? preset.diseaseSimilar : undefined,
      }

  const formatTags: TaxonomyTag[] = preset.rawFormats.map((item) => {
    const cleaned = cleanFormat(item.raw, taxonomy)
    const finalVal = cleaned.value || item.canonical
    const existing = taxonomy.programFormats.find(f => lc(f) === lc(finalVal))
    const note = cleaned.removed.length
      ? `Auto-cleaned: found as “${item.raw}”. “${cleaned.removed.join('”, “')}” removed.`
      : ''
    return {
      value: existing || finalVal,
      isNew: !existing,
      from: note,
    }
  })

  const supporterTags: TaxonomyTag[] = preset.rawSupporters.map((item) => {
    const existing = taxonomy.supporters.find(s => lc(s) === lc(item.canonical))
    return {
      value: existing || item.canonical,
      isNew: !existing,
      from: existing && item.raw !== existing ? `Auto-matched: the document says “${item.raw}”` : '',
    }
  })

  const computedSteps: Array<[string, string]> = [
    ['Reading the title page and executive summary', 'found the title'],
    ['Matching therapeutic area', existingTa ? `${existingTa} (existing)` : '1 new value'],
    [`Matching disease state in ${resolvedTaName}`, existingDis ? `${existingDis} (existing)` : '1 new value'],
    ['Matching program formats, without TA or disease terms', summarizeTagCounts(formatTags)],
    ['Matching supporters', summarizeTagCounts(supporterTags)],
  ]

  return {
    steps: computedSteps,
    title: titleOverride || preset.title,
    ta: taTag,
    disease: diseaseTag,
    formats: formatTags,
    supporters: supporterTags,
    status: preset.status,
  }
}

function applyDynamicScanResult(preset: SampleUploadPreset, titleOverride?: string | null) {
  const evaluated = evaluatePresetAgainstTaxonomy(preset, titleOverride)
  scanSteps.value = evaluated.steps
  title.value = evaluated.title
  ta.value = evaluated.ta
  disease.value = evaluated.disease
  formats.value = evaluated.formats
  supporters.value = evaluated.supporters
  status.value = evaluated.status
  fmtWarn.value = ''
}

function resetLocal() {
  proto.clearTimer('upload-sim')
  step.value = 1
  stage.value = 'empty'
  progress.value = 0
  scanAt.value = 0
  fileName.value = ''
  fileSize.value = ''
  error.value = ''
  dragOver.value = false
  scanSteps.value = []
  customFileTitle.value = null
  title.value = ''
  ta.value = null
  disease.value = null
  formats.value = []
  supporters.value = []
  status.value = 'Approved'
  fmtWarn.value = ''
  uploadedRawFile.value = null
}

function runScan(preset: SampleUploadPreset, titleOverride?: string | null) {
  const evaluated = evaluatePresetAgainstTaxonomy(preset, titleOverride)
  scanSteps.value = evaluated.steps
  scanAt.value = 0
  proto.registerInterval('upload-sim', 750, () => {
    scanAt.value += 1
    if (scanAt.value >= evaluated.steps.length) {
      proto.clearTimer('upload-sim')
      stage.value = 'scanned'
      applyDynamicScanResult(preset, titleOverride)
    }
  })
}

function parsePresetBytes(sizeLabel: string): number {
  const match = sizeLabel.match(/([\d.]+)/)
  const mb = match ? Number.parseFloat(match[1]) : 2.1
  return Math.round(mb * 1024 * 1024)
}

function takeFile(file: File | { name: string; size: number } | null, presetOverride?: SampleUploadPreset) {
  if (!file) return
  if (!/\.docx$/i.test(file.name)) {
    stage.value = 'empty'
    error.value = `“${file.name}” isn’t a .docx file. Save it from Word as .docx and try again.`
    dragOver.value = false
    return
  }
  uploadedRawFile.value = typeof File !== 'undefined' && file instanceof File ? file : null
  const matchedPreset = presetOverride || SAMPLE_UPLOAD_PRESETS.find(p => lc(p.fileName) === lc(file.name))
  const chosenPreset = matchedPreset || SAMPLE_UPLOAD_PRESETS[0]
  activePreset.value = chosenPreset
  customFileTitle.value = matchedPreset ? null : deriveTitleFromFilename(file.name)

  const mb = file.size / (1024 * 1024)
  fileName.value = file.name
  fileSize.value = `${mb < 0.1 ? '<0.1' : mb.toFixed(1)} MB`
  error.value = ''
  dragOver.value = false
  stage.value = 'uploading'
  progress.value = 0

  proto.registerInterval('upload-sim', 95, () => {
    progress.value = Math.min(100, progress.value + 10)
    if (progress.value >= 100) {
      proto.clearTimer('upload-sim')
      stage.value = 'scanning'
      runScan(chosenPreset, customFileTitle.value)
    }
  })
}

function useSamplePreset(preset: SampleUploadPreset) {
  takeFile({ name: preset.fileName, size: parsePresetBytes(preset.fileSize) }, preset)
}

function onDrop(e: DragEvent) {
  dragOver.value = false
  const f = e.dataTransfer?.files?.[0] || null
  takeFile(f)
}

function onFileChange(e: Event) {
  const input = e.target as HTMLInputElement
  takeFile(input.files?.[0] || null)
  input.value = ''
}

function pickTa(val: string) {
  const existing = taxonomy.therapeuticAreas.find(t => lc(t) === lc(val))
  const keepDis = disease.value && (disease.value.isNew || (taxonomy.diseaseStates[val] || []).includes(disease.value.value))
  ta.value = { value: existing || val, isNew: !existing, from: '' }
  if (!keepDis) disease.value = null
}

function addNewTa(val: string) {
  ta.value = { value: val, isNew: true, from: '' }
  disease.value = null
}

function pickDisease(val: string) {
  if (disease.value?.isNew && disease.value.value === val) return
  disease.value = { value: val, isNew: false, from: '' }
}

function addNewDisease(val: string) {
  disease.value = { value: val, isNew: true, from: '' }
}

function useSuggestedDisease() {
  if (disease.value?.similar) {
    disease.value = { value: disease.value.similar, isNew: false, from: '' }
  }
}

function addFormat(raw: string) {
  const cleaned = cleanFormat(raw, taxonomy)
  fmtWarn.value = formatGuardrailWarning(cleaned.removed)
  if (!cleaned.value) return
  if (formats.value.some(f => lc(f.value) === lc(cleaned.value))) return
  const existing = taxonomy.programFormats.find(m => lc(m) === lc(cleaned.value))
  formats.value = [...formats.value, { value: existing || cleaned.value, isNew: !existing, from: '' }]
}

function renameFormat(idx: number, newText: string) {
  const cleaned = cleanFormat(newText, taxonomy)
  fmtWarn.value = formatGuardrailWarning(cleaned.removed)
  if (!cleaned.value) return
  const existing = taxonomy.programFormats.find(m => lc(m) === lc(cleaned.value))
  formats.value = formats.value.map((item, j) =>
    j === idx ? { value: existing || cleaned.value, isNew: !existing, from: '' } : item,
  )
}

function addSupporter(raw: string) {
  const val = raw.trim()
  if (!val || supporters.value.some(s => lc(s.value) === lc(val))) return
  const existing = taxonomy.supporters.find(m => lc(m) === lc(val))
  supporters.value = [...supporters.value, { value: existing || val, isNew: !existing, from: '' }]
}

function renameSupporter(idx: number, newText: string) {
  const val = newText.trim()
  if (!val) return
  const existing = taxonomy.supporters.find(m => lc(m) === lc(val))
  supporters.value = supporters.value.map((item, j) =>
    j === idx ? { value: existing || val, isNew: !existing, from: '' } : item,
  )
}

const taOptions = computed(() => {
  const base = taxonomy.therapeuticAreas.map(v => ({ value: v, isNew: false }))
  if (ta.value?.isNew && !base.some(b => lc(b.value) === lc(ta.value!.value))) {
    base.unshift({ value: ta.value.value, isNew: true })
  }
  return base
})

const diseaseOptions = computed(() => {
  if (!ta.value) return []
  const list = (taxonomy.diseaseStates[ta.value.value] || []).map(v => ({ value: v, isNew: false }))
  if (disease.value?.isNew && !list.some(d => lc(d.value) === lc(disease.value!.value))) {
    list.unshift({ value: disease.value.value, isNew: true })
  }
  return list
})

const missingFields = computed(() => {
  const m: string[] = []
  if (!title.value.trim()) m.push('title')
  if (!ta.value) m.push('therapeutic area')
  if (!disease.value) m.push('disease state')
  if (!formats.value.length) m.push('program format')
  if (!supporters.value.length) m.push('supporter')
  return m
})

const newCount = computed(() => {
  return (
    (ta.value?.isNew ? 1 : 0)
    + (disease.value?.isNew ? 1 : 0)
    + formats.value.filter(f => f.isNew).length
    + supporters.value.filter(s => s.isNew).length
  )
})

const isValid = computed(() => step.value === 2 && missingFields.value.length === 0)

const footerStatus = computed(() => {
  if (step.value === 1) {
    const map = {
      empty: 'Upload a .docx to start the AI scan.',
      uploading: 'Uploading…',
      scanning: 'Scanning the document. This usually takes a few seconds.',
      scanned: '✓ Scan complete. Review the tags it found.',
    }
    return { text: map[stage.value], ok: stage.value === 'scanned' }
  }
  if (missingFields.value.length) {
    return { text: `Still needed: ${missingFields.value.join(', ')}.`, ok: false }
  }
  return {
    text: newCount.value
      ? `✓ Ready. ${newCount.value} new ${newCount.value === 1 ? 'value' : 'values'} will be added to the master lists.`
      : '✓ Ready to process and ingest',
    ok: true,
  }
})

function close() {
  resetLocal()
  library.closeUploadDialog()
}

function submitIngest() {
  if (!isValid.value || !ta.value || !disease.value) return
  library.ingestGrant({
    title: title.value.trim(),
    file: fileName.value || activePreset.value.fileName,
    ta: ta.value.value,
    disease: disease.value.value,
    formats: formats.value.map(f => f.value),
    supporters: supporters.value.map(s => s.value),
    status: status.value,
    newValues: newCount.value,
    sections: activePreset.value.sections,
    rawFile: uploadedRawFile.value || undefined,
  })
  resetLocal()
}

watch(
  () => library.uploadDialogOpen,
  (isOpen) => {
    if (!isOpen) {
      resetLocal()
      return
    }
    resetLocal()
    const preset =
      SAMPLE_UPLOAD_PRESETS.find(p => p.id === library.uploadInitialPresetId)
      || SAMPLE_UPLOAD_PRESETS[0]
    activePreset.value = preset
    if (library.uploadInitialScenario === 'scanning') {
      fileName.value = preset.fileName
      fileSize.value = preset.fileSize
      progress.value = 100
      stage.value = 'scanning'
      runScan(preset)
    }
    else if (library.uploadInitialScenario === 'review') {
      fileName.value = preset.fileName
      fileSize.value = preset.fileSize
      progress.value = 100
      stage.value = 'scanned'
      step.value = 2
      applyDynamicScanResult(preset)
      scanAt.value = scanSteps.value.length
    }
  },
)

function onKeydown(e: KeyboardEvent) {
  if (e.key === 'Escape' && library.uploadDialogOpen) close()
}
onMounted(() => window.addEventListener('keydown', onKeydown))
onBeforeUnmount(() => window.removeEventListener('keydown', onKeydown))
</script>

<template>
  <div
    v-if="library.uploadDialogOpen"
    class="fixed inset-0 z-50 overflow-y-auto bg-[var(--gw-scrim)] px-4 py-8"
  >
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="up-title"
      class="relative mx-auto flex w-full max-w-[900px] flex-col rounded-lg bg-white shadow-gw-dialog"
    >
      <!-- Head -->
      <div class="flex items-start gap-4 px-8 pb-3 pt-6">
        <div class="min-w-0 flex-1">
          <h2 id="up-title" class="font-title text-xl font-medium uppercase tracking-[0.02em] text-gw-ink">
            Upload Historical Grant
          </h2>
          <p class="mt-1.5 max-w-[680px] text-gw-muted">
            Upload a finalized proposal. AI reads the title page and executive summary to fill the tags. After you confirm them, background ingestion starts and the grant is live right away.
          </p>
        </div>
        <button type="button" class="gw-icon-btn" aria-label="Close" @click="close">
          <GwIcon name="close" />
        </button>
      </div>

      <!-- 2-Step Stepper -->
      <ol aria-label="Upload steps" class="flex flex-wrap items-center gap-y-2 px-8 pb-4 pt-2">
        <li
          v-for="(label, idx) in ['Document & AI scan', 'Metadata tags']"
          :key="label"
          :aria-current="idx === step - 1 ? 'step' : undefined"
          class="flex items-center gap-2 text-[12.5px]"
          :class="idx === step - 1 ? 'font-medium text-gw-ink' : 'text-gw-ink-3'"
        >
          <span
            aria-hidden="true"
            class="flex h-[22px] w-[22px] items-center justify-center rounded-full text-[11px] font-bold text-white"
            :class="idx < step - 1 ? 'bg-gw-success' : idx === step - 1 ? 'bg-gw-primary' : 'bg-[#BDBDBD]'"
          >
            {{ idx < step - 1 ? '✓' : idx + 1 }}
          </span>
          {{ label }}
          <span v-if="idx === 0" aria-hidden="true" class="mx-2.5 h-px w-10 bg-[#BDBDBD]" />
        </li>
      </ol>

      <!-- Step 1: Document & AI scan -->
      <div v-if="step === 1" class="border-t border-gw-surface-4 px-8 pb-7 pt-1">
        <h3 class="mb-3 mt-4 text-[15px] font-normal uppercase tracking-[0.3px]">Document</h3>

        <template v-if="stage === 'empty'">
          <div
            class="flex min-h-[190px] flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed p-6 text-center transition-colors"
            :class="dragOver ? 'border-gw-primary bg-gw-primary-50' : 'border-[#9E9E9E]'"
            @dragover.prevent="dragOver = true"
            @dragleave="dragOver = false"
            @drop.prevent="onDrop"
          >
            <span class="text-gw-primary"><GwIcon name="cloudUpload" :size="40" /></span>
            <div class="text-[15px] font-medium">
              Drag and drop your .docx file here or
              <label class="relative cursor-pointer text-gw-primary underline underline-offset-2">
                Browse files
                <input
                  type="file"
                  accept=".docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                  class="absolute inset-0 cursor-pointer opacity-0"
                  @change="onFileChange"
                >
              </label>
            </div>
            <div class="text-xs text-gw-muted">
              Supported format: <strong class="font-medium text-gw-ink-2">.docx</strong> only. Files are stored in PRIME’s private document storage.
            </div>
            <div v-if="error" role="alert" class="mt-1 text-xs font-medium text-gw-error">
              {{ error }}
            </div>
          </div>

          <!-- Discreet Prototype Sample Helper Strip (below dropzone) -->
          <div class="mt-3 flex flex-wrap items-center gap-2 rounded-md border border-gw-surface-4 bg-gw-surface-2 px-3 py-2 text-xs">
            <span class="text-[11px] font-medium uppercase tracking-[0.05em] text-gw-faint">
              Prototype sample .docx:
            </span>
            <button
              v-for="preset in SAMPLE_UPLOAD_PRESETS"
              :key="preset.id"
              type="button"
              class="gw-btn gw-btn--text gw-btn--xs h-6 normal-case tracking-normal"
              :title="preset.badge"
              @click="useSamplePreset(preset)"
            >
              {{ preset.label }}
            </button>
          </div>
        </template>

        <div v-else class="flex items-center gap-3.5 rounded border border-[var(--gw-line-2)] py-3.5 pl-4 pr-3">
          <GwWordIcon />
          <div class="flex min-w-0 flex-1 flex-col gap-1.5">
            <div class="flex flex-wrap items-baseline gap-x-3 gap-y-1">
              <strong class="font-medium text-gw-ink">{{ fileName }}</strong>
              <span class="text-xs text-gw-muted">{{ fileSize }}</span>
            </div>
            <div v-if="stage === 'uploading'" class="flex items-center gap-3">
              <div
                role="progressbar"
                aria-label="Upload progress"
                aria-valuemin="0"
                aria-valuemax="100"
                :aria-valuenow="progress"
                class="h-1 flex-1 overflow-hidden rounded bg-[#e0e0e0]"
              >
                <div class="h-full bg-gw-primary transition-all duration-150" :style="{ width: `${progress}%` }" />
              </div>
              <span class="min-w-[88px] text-xs font-medium text-gw-primary">Uploading {{ progress }}%</span>
            </div>
            <div v-else class="flex items-center gap-1.5 text-xs font-medium text-gw-success">
              <GwIcon name="check" :size="14" />
              Uploaded
            </div>
          </div>
          <button type="button" class="gw-icon-btn" aria-label="Remove file" @click="resetLocal">
            <GwIcon name="trash" />
          </button>
        </div>

        <!-- Stage 1 AI Scan Checklist -->
        <div
          v-if="stage === 'scanning' || stage === 'scanned'"
          role="status"
          aria-live="polite"
          class="mt-4 rounded-lg border border-[#BBDEFB] bg-gw-primary-50 px-5 py-4"
        >
          <div class="mb-2.5 flex items-center gap-2 text-sm font-medium text-gw-primary-700">
            <GwIcon name="sparkle" :size="16" />
            {{ stage === 'scanned' ? 'Scan complete' : 'AI is scanning the document…' }}
          </div>
          <ul class="space-y-2">
            <li
              v-for="(item, idx) in scanSteps"
              :key="item[0]"
              class="flex items-start gap-2.5 text-[13px] leading-[18px]"
              :class="idx >= scanAt && !(stage === 'scanning' && idx === scanAt) ? 'text-gw-disabled' : 'text-gw-ink'"
            >
              <span class="flex h-[18px] w-[18px] shrink-0 items-center justify-center">
                <GwIcon v-if="idx < scanAt" name="check" :size="16" class="text-gw-success" />
                <GwIcon v-else-if="stage === 'scanning' && idx === scanAt" name="spinner" :size="16" spin class="text-gw-primary" />
                <span v-else class="h-2 w-2 rounded-full border border-[#BDBDBD]" />
              </span>
              <span>
                {{ item[0] }}
                <span v-if="idx < scanAt" class="text-gw-faint"> · {{ item[1] }}</span>
              </span>
            </li>
          </ul>
        </div>
      </div>

      <!-- Step 2: Metadata tags -->
      <div v-else class="border-t border-gw-surface-4">
        <div class="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-gw-surface-4 bg-gw-surface-2 px-8 py-3.5 text-[12.5px] text-gw-ink-2">
          <span class="flex min-w-0 items-center gap-2">
            <span class="flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-[3px] bg-[#185ABD] text-[11px] font-bold text-white">W</span>
            <strong class="font-medium text-gw-ink">{{ fileName }}</strong>
            <span>{{ fileSize }}</span>
          </span>
          <span class="flex items-center gap-1.5 text-gw-primary-700">
            <GwIcon name="sparkle" :size="14" />
            Filled by AI from the title page and executive summary. Check each tag before ingesting.
          </span>
          <button type="button" class="gw-btn gw-btn--text gw-btn--xs ml-auto" @click="resetLocal">
            Replace file
          </button>
        </div>

        <div
          v-if="newCount"
          role="note"
          class="mx-8 mt-4 flex items-start gap-2.5 rounded bg-gw-warning-bg px-3.5 py-3 text-[13px] leading-[19px] text-gw-warning-ink"
        >
          <GwIcon name="warn" :size="18" class="mt-0.5 text-gw-warning" />
          <span>
            <strong class="font-medium">
              {{ newCount === 1 ? '1 value isn’t in PRIME’s controlled lists yet' : `${newCount} values aren’t in PRIME’s controlled lists yet` }}
            </strong>
            {{ newCount === 1 ? 'and is marked' : 'and are marked' }}
            <span class="gw-badge-new">NEW</span>. Keep, rename, remove, or swap them for an existing value. They’re added to the master lists only when you click Process &amp; Ingest; cancelling discards them.
          </span>
        </div>

        <fieldset class="grid grid-cols-1 gap-x-10 gap-y-5 border-0 px-8 pb-6 pt-5 md:grid-cols-2">
          <legend class="sr-only">Metadata tags</legend>

          <div class="flex flex-col gap-0.5 md:col-span-2">
            <label for="f-title" class="text-[11.5px] leading-4 text-gw-muted">Grant title *</label>
            <div class="flex min-h-[32px] items-center border-b border-[var(--gw-line-input)] focus-within:-mb-px focus-within:border-b-2 focus-within:border-black">
              <input
                id="f-title"
                v-model="title"
                type="text"
                placeholder="Grant title"
                class="w-full border-0 bg-transparent py-1.5 text-[13.5px] leading-5 text-gw-ink outline-none"
              >
            </div>
          </div>

          <TaxonomySingleField
            id="f-ta"
            label="Therapeutic area (TA) *"
            hint="· single"
            placeholder="Search therapeutic areas"
            :model-value="ta"
            :options="taOptions"
            add-kind-label="therapeutic area"
            @pick="pickTa"
            @add-new="addNewTa"
          />

          <TaxonomySingleField
            id="f-disease"
            label="Disease state *"
            hint="· single, filtered by TA"
            :placeholder="ta ? `Search disease states in ${ta.value}` : 'Select a TA first'"
            :disabled="!ta"
            :model-value="disease"
            :options="diseaseOptions"
            add-kind-label="disease state"
            @pick="pickDisease"
            @add-new="addNewDisease"
          >
            <template #after="{ open }">
              <div v-if="disease?.isNew && disease.similar && !open" class="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-gw-ink-2">
                Similar existing value:
                <button
                  type="button"
                  class="gw-chip gw-chip--outline cursor-pointer border-gw-primary text-gw-primary"
                  @click="useSuggestedDisease"
                >
                  Use “{{ disease.similar }}”
                </button>
              </div>
            </template>
          </TaxonomySingleField>

          <TaxonomyMultiField
            id="f-formats"
            label="Program format(s) *"
            hint="· multiple · no therapeutic areas or disease states"
            placeholder="Search or add a format"
            :chips="formats"
            :options="taxonomy.programFormats"
            add-kind-label="format"
            :warn="fmtWarn"
            :clean-value="(raw: string) => cleanFormat(raw, taxonomy).value"
            @add="addFormat"
            @remove="(idx: number) => formats = formats.filter((_, j) => j !== idx)"
            @rename="renameFormat"
          />

          <TaxonomyMultiField
            id="f-supporters"
            label="Supporter(s) *"
            hint="· multiple"
            placeholder="Search or add a supporter"
            :chips="supporters"
            :options="taxonomy.supporters"
            add-kind-label="supporter"
            up
            @add="addSupporter"
            @remove="(idx: number) => supporters = supporters.filter((_, j) => j !== idx)"
            @rename="renameSupporter"
          />

          <div class="flex flex-col gap-1">
            <span id="status-label" class="text-[11.5px] leading-4 text-gw-muted">Funding status *</span>
            <div role="radiogroup" aria-labelledby="status-label" class="inline-flex self-start gap-1 rounded-[20px] bg-gw-surface-4 p-1">
              <button
                type="button"
                role="radio"
                :aria-checked="status === 'Approved'"
                class="inline-flex h-[34px] items-center gap-1.5 rounded-[17px] border px-4 text-xs font-medium uppercase tracking-[0.4px]"
                :class="status === 'Approved' ? 'border-gw-success bg-gw-success-bg text-gw-success-ink' : 'border-transparent text-gw-ink-2'"
                @click="status = 'Approved'"
              >
                <GwIcon name="check" :size="14" class="text-gw-success" />
                Approved
              </button>
              <button
                type="button"
                role="radio"
                :aria-checked="status === 'Rejected'"
                class="inline-flex h-[34px] items-center gap-1.5 rounded-[17px] border px-4 text-xs font-medium uppercase tracking-[0.4px]"
                :class="status === 'Rejected' ? 'border-gw-error bg-gw-error-bg text-[#b71c1c]' : 'border-transparent text-gw-ink-2'"
                @click="status = 'Rejected'"
              >
                <GwIcon name="close" :size="14" class="text-gw-error" />
                Rejected
              </button>
            </div>
            <span class="text-xs text-gw-muted">Defaults to Approved. Every section inherits it.</span>
          </div>

          <p class="text-xs text-gw-faint md:col-span-2">
            After you click Process &amp; Ingest, the grant is usable right away. Sections are matched in the background, and you can review them in the Library at any time.
          </p>
        </fieldset>
      </div>

      <!-- Footer -->
      <div class="flex flex-wrap items-center justify-end gap-x-4 gap-y-3 border-t border-[var(--gw-line-2)] px-8 py-4">
        <span
          role="status"
          class="min-w-[220px] flex-1 text-[12.5px]"
          :class="footerStatus.ok ? 'text-gw-success' : 'text-gw-muted'"
        >
          {{ footerStatus.text }}
        </span>
        <button type="button" class="gw-btn gw-btn--outlined" @click="close">
          Cancel
        </button>
        <button
          v-if="step === 1"
          type="button"
          class="gw-btn gw-btn--primary"
          :disabled="stage !== 'scanned'"
          @click="step = 2"
        >
          Review tags
        </button>
        <button
          v-else
          type="button"
          class="gw-btn gw-btn--primary"
          :disabled="!isValid"
          @click="submitIngest"
        >
          Process &amp; Ingest
        </button>
      </div>
    </div>
  </div>
</template>
