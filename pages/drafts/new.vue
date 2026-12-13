<script setup lang="ts">
import type { ConferenceContext, ConferenceContextSource, WizardSectionSpec } from '~/types/grantWriter'
import {
  MASTER_COMPONENTS,
  lookupConference,
  wizardSectionsForTemplate,
} from '~/data/sampleUploads'
import {
  analyzeCoreConcept,
  conferencesForTa,
  evaluateConceptPillars,
  getSampleWizardData,
  stripHtmlToText,
  synthesizeConferenceContext,
  toConferenceContext,
} from '~/utils/wizardAiPass'
import type { ConferenceCatalogEntry } from '~/utils/wizardAiPass'
import { MIN_CONCEPT_WORDS, countHtmlWords, isWizardStepValid, unionEvaluationRules } from '~/utils/wizardValidation'

definePageMeta({ layout: 'grant-writer' })
useHead({ title: 'New Grant Draft · Grant Writer' })

const route = useRoute()
const proto = usePrototypeStore()
const taxonomy = useTaxonomyStore()
const templates = useTemplatesStore()
const drafts = useDraftsStore()
const library = useLibraryStore()

const isEmptyScenario = computed(() => proto.scenario === 'empty' && templates.templates.length === 0)

const step = ref<1 | 2 | 3 | 4>(1)
const phase = ref<'form' | 'gen'>('form')
const genTick = ref(0)
const generatedDraftId = ref<string>('d0')

// Step 1: Foundation
const name = ref('')
const ta = ref('')
const disease = ref('')
const templateId = ref('')

// Step 2: Core Concept & Live Pillar Guidance
const conceptHtml = ref('')
const showPillarGuide = ref(false)
const focusedPillarId = ref<string | null>(null)

// Step 2 -> Step 3 AI Initial Pass state
const analyzingConcept = ref(false)
const aiPassRan = ref(false)
const aiWasFallback = ref(false)
const aiBannerDismissed = ref(false)
const aiReasons = ref<Record<string, string>>({})
const aiLastDetectedConfName = ref('')
const lastAnalyzedConcept = ref('')
const step3ManuallyEdited = ref(false)
const reanalyzeDismissed = ref(false)

// Step 3: Components, Partners & Conference Details
const selectedComps = ref<Record<string, boolean>>({})
const partners = ref<string[]>([])
const partnerQuery = ref('')
const partnerOpen = ref(false)

const confUrl = ref('')
const conference = ref('')
const startDate = ref('')
const endDate = ref('')
const confLocationFormat = ref('')
const confAudienceProfile = ref('')
const confScientificContext = ref('')
const confSource = ref<ConferenceContextSource>('manual')
const confTaHint = ref('')
const fetchState = ref<'idle' | 'loading' | 'done' | 'invalid' | 'notfound'>('idle')
const synthesizingConf = ref(false)

// Step 4: Optional sections toggle
const optOff = ref<Record<number, boolean>>({})

const conceptFingerprint = computed(() => stripHtmlToText(conceptHtml.value).toLowerCase())

const currentConferenceContext = computed<ConferenceContext | null>(() => {
  if (!conference.value.trim()) return null
  return {
    name: conference.value.trim(),
    url: confUrl.value.trim(),
    startDate: startDate.value,
    endDate: endDate.value,
    locationFormat: confLocationFormat.value.trim(),
    audienceProfile: confAudienceProfile.value.trim(),
    scientificContext: confScientificContext.value.trim(),
    source: confSource.value,
    taHint: confTaHint.value || undefined,
  }
})

function clearConferenceFields() {
  proto.clearTimer('wizard-fetch')
  proto.clearTimer('wizard-conf-ai')
  confUrl.value = ''
  conference.value = ''
  startDate.value = ''
  endDate.value = ''
  confLocationFormat.value = ''
  confAudienceProfile.value = ''
  confScientificContext.value = ''
  confSource.value = 'manual'
  confTaHint.value = ''
  fetchState.value = 'idle'
  synthesizingConf.value = false
}

function applyConferenceContext(ctx: ConferenceContext) {
  conference.value = ctx.name
  confUrl.value = ctx.url
  startDate.value = ctx.startDate
  endDate.value = ctx.endDate
  confLocationFormat.value = ctx.locationFormat
  confAudienceProfile.value = ctx.audienceProfile
  confScientificContext.value = ctx.scientificContext
  confSource.value = ctx.source
  confTaHint.value = ctx.taHint || ''
}

function applyAiAnalysisResult(markAnalyzed = true) {
  const result = analyzeCoreConcept({
    conceptHtml: conceptHtml.value,
    ta: ta.value,
    disease: disease.value,
    templateId: templateId.value,
    templateName: selectedTemplate.value?.name,
    knownPartners: taxonomy.partners,
  })

  const nextComps: Record<string, boolean> = {}
  for (const cid of result.componentIds) {
    nextComps[cid] = true
  }
  selectedComps.value = nextComps
  aiReasons.value = result.reasons
  aiWasFallback.value = result.isFallback

  if (result.partners.length) {
    const merged = new Set([...partners.value, ...result.partners])
    partners.value = Array.from(merged)
  }

  if (result.conference) {
    applyConferenceContext(result.conference)
    aiLastDetectedConfName.value = result.conference.name
  }
  else {
    aiLastDetectedConfName.value = ''
  }

  if (markAnalyzed) {
    aiPassRan.value = true
    aiBannerDismissed.value = false
    reanalyzeDismissed.value = false
    step3ManuallyEdited.value = false
    lastAnalyzedConcept.value = conceptFingerprint.value
  }
}

function resetToCleanSlate() {
  proto.clearTimer('wizard-gen')
  proto.clearTimer('wizard-fetch')
  proto.clearTimer('wizard-ai-pass')
  proto.clearTimer('wizard-conf-ai')
  phase.value = 'form'
  genTick.value = 0
  optOff.value = {}

  name.value = ''
  ta.value = ''
  disease.value = ''
  templateId.value = ''
  conceptHtml.value = ''
  showPillarGuide.value = false
  focusedPillarId.value = null

  analyzingConcept.value = false
  aiPassRan.value = false
  aiWasFallback.value = false
  aiBannerDismissed.value = false
  aiReasons.value = {}
  aiLastDetectedConfName.value = ''
  lastAnalyzedConcept.value = ''
  step3ManuallyEdited.value = false
  reanalyzeDismissed.value = false

  selectedComps.value = {}
  partners.value = []
  partnerQuery.value = ''
  partnerOpen.value = false
  clearConferenceFields()
}

function insertSampleFoundation(includeConcept = false) {
  const sample = getSampleWizardData(ta.value || undefined)
  const targetTa = taxonomy.therapeuticAreas.includes(sample.ta)
    ? sample.ta
    : (taxonomy.therapeuticAreas[0] || sample.ta)
  const taDiseases = taxonomy.diseaseStates[targetTa] || []
  const targetDisease = taDiseases.includes(sample.disease)
    ? sample.disease
    : (taDiseases[0] || '')
  const targetTpl =
    templates.templates.find(t => t.id === sample.preferredTemplateId)
    || templates.templates[0]

  name.value = sample.name
  ta.value = targetTa
  disease.value = targetDisease
  templateId.value = targetTpl?.id || ''
  optOff.value = {}

  if (includeConcept) {
    conceptHtml.value = sample.conceptHtml
  }
}

function insertSampleConcept() {
  const sample = getSampleWizardData(ta.value || undefined)
  conceptHtml.value = sample.conceptHtml
}

function initWizardState() {
  resetToCleanSlate()

  const qStep = String(route.query.step || '1')
  const isDemoDeepLink = route.query.demo === '1' && templates.templates.length > 0

  if (isDemoDeepLink) {
    insertSampleFoundation(true)
    if (qStep === '3' || qStep === '4' || qStep === 'gen') {
      applyAiAnalysisResult(true)
    }
    if (qStep === 'gen' && templateId.value) {
      step.value = 4
      startGeneration()
      return
    }
    step.value = Math.max(1, Math.min(4, Number.parseInt(qStep, 10) || 1)) as 1 | 2 | 3 | 4
    return
  }

  step.value = 1
}

watch(() => [route.query.step, route.query.demo, proto.scenario], initWizardState, { immediate: true })

const tailoredTemplates = computed(() => {
  if (!ta.value) return []
  return templates.templates.filter(t => templates.derivedScopeForTemplate(t).tas.includes(ta.value))
})

const otherTemplates = computed(() => {
  const tailoredIds = new Set(tailoredTemplates.value.map(t => t.id))
  return templates.templates.filter(t => !tailoredIds.has(t.id))
})

const selectedTemplate = computed(() =>
  templates.templates.find(t => t.id === templateId.value) || null,
)

const templateSections = computed<WizardSectionSpec[]>(() => {
  if (!templateId.value) return []
  const tpl = selectedTemplate.value
  if (tpl && tpl.sections && tpl.sections.length && tpl.id !== 't4' && tpl.id !== 't2' && tpl.id !== 't1') {
    return tpl.sections.map(s => ({
      title: s.title,
      rule: s.rule === 'specific' ? 'latest' : s.rule === 'unset' ? 'blank' : s.rule,
      required: s.required,
      link: '',
    }))
  }
  return wizardSectionsForTemplate(templateId.value)
})

const conceptWords = computed(() => countHtmlWords(conceptHtml.value))
const conceptPillars = computed(() => evaluateConceptPillars(conceptHtml.value))
const coveredPillarCount = computed(() => conceptPillars.value.filter(p => p.covered).length)

const activeComponents = computed(() =>
  MASTER_COMPONENTS.filter(c => selectedComps.value[c.id]),
)

const evalRules = computed(() => unionEvaluationRules(activeComponents.value))

const aiPreSelectedCount = computed(() =>
  Object.keys(aiReasons.value).filter(id => selectedComps.value[id]).length,
)

const conceptChangedSinceAnalysis = computed(() =>
  aiPassRan.value && Boolean(lastAnalyzedConcept.value) && conceptFingerprint.value !== lastAnalyzedConcept.value,
)

const showReanalyzePrompt = computed(() =>
  step.value === 3 && step3ManuallyEdited.value && conceptChangedSinceAnalysis.value && !reanalyzeDismissed.value,
)

const conferenceTaMismatch = computed(() =>
  Boolean(conference.value.trim() && confTaHint.value && ta.value && confTaHint.value !== ta.value),
)

const suggestedConferences = computed(() => conferencesForTa(ta.value))

const canSynthesizeManualContext = computed(() =>
  Boolean(conference.value.trim())
  && (!confLocationFormat.value.trim() || !confAudienceProfile.value.trim() || !confScientificContext.value.trim()),
)

function isSectionIncluded(sec: WizardSectionSpec, idx: number): boolean {
  if (sec.required) return true
  if (optOff.value[idx] !== undefined) return !optOff.value[idx]
  if (sec.link === 'cases') return Boolean(selectedComps.value.cases)
  if (sec.link === 'partners') return partners.value.length > 0
  return sec.title === 'Organizational Overview & Awards'
}

const includedSections = computed(() =>
  templateSections.value.filter((s, i) => isSectionIncluded(s, i)),
)

const validationInput = computed(() => ({
  name: name.value,
  ta: ta.value,
  disease: disease.value,
  templateId: templateId.value,
  conceptWords: conceptWords.value,
  selectedComponentCount: activeComponents.value.length,
}))

function stepValid(n: 1 | 2 | 3 | 4): boolean {
  return isWizardStepValid(validationInput.value, n)
}

function reachable(n: 1 | 2 | 3 | 4): boolean {
  if (n === 1) return true
  return stepValid((n - 1) as 1 | 2 | 3)
}

function onTaChange(val: string) {
  ta.value = val
  const diseases = taxonomy.diseaseStates[val] || []
  if (!diseases.includes(disease.value)) disease.value = ''
  optOff.value = {}
}

function togglePillarFocus(pillarId: string) {
  if (showPillarGuide.value && focusedPillarId.value === pillarId) {
    showPillarGuide.value = false
    focusedPillarId.value = null
  }
  else {
    focusedPillarId.value = pillarId
    showPillarGuide.value = true
  }
}

function triggerAiInitialPassAndGoToStep3() {
  if (analyzingConcept.value) return
  analyzingConcept.value = true
  proto.registerTimeout('wizard-ai-pass', 1200, () => {
    applyAiAnalysisResult(true)
    analyzingConcept.value = false
    step.value = 3
  })
}

function handleNext() {
  if (step.value === 2) {
    const shouldAutoAnalyze = !aiPassRan.value || (!step3ManuallyEdited.value && conceptChangedSinceAnalysis.value)
    if (shouldAutoAnalyze) {
      triggerAiInitialPassAndGoToStep3()
      return
    }
    if (step3ManuallyEdited.value && conceptChangedSinceAnalysis.value) {
      reanalyzeDismissed.value = false
    }
    step.value = 3
    return
  }
  if (step.value < 4) {
    step.value = (step.value + 1) as 1 | 2 | 3 | 4
  }
}

function goToStep(target: 1 | 2 | 3 | 4) {
  if (analyzingConcept.value || !reachable(target) || target === step.value) return
  if (step.value === 2 && target === 3) {
    handleNext()
    return
  }
  step.value = target
}

function reanalyzeFromStep3() {
  triggerAiInitialPassAndGoToStep3()
}

function toggleComp(id: string) {
  step3ManuallyEdited.value = true
  selectedComps.value = { ...selectedComps.value, [id]: !selectedComps.value[id] }
}

const partnerOptions = computed(() => {
  const q = partnerQuery.value.toLowerCase().trim()
  return taxonomy.partners.filter(
    p => !partners.value.includes(p) && (!q || p.toLowerCase().includes(q)),
  )
})

function addPartner(val: string) {
  const clean = val.trim()
  if (!clean || partners.value.includes(clean)) return
  step3ManuallyEdited.value = true
  partners.value = [...partners.value, clean]
  partnerQuery.value = ''
}

function removePartner(val: string) {
  step3ManuallyEdited.value = true
  partners.value = partners.value.filter(x => x !== val)
}

function selectCatalogConference(entry: ConferenceCatalogEntry) {
  step3ManuallyEdited.value = true
  applyConferenceContext(toConferenceContext(entry, 'catalog'))
  fetchState.value = 'idle'
}

function onConferenceNameInput(val: string) {
  step3ManuallyEdited.value = true
  conference.value = val
  if (!val.trim()) {
    confSource.value = 'manual'
    confTaHint.value = ''
  }
  else if (confSource.value !== 'manual') {
    confSource.value = 'manual'
    confTaHint.value = ''
  }
}

function synthesizeManualConferenceContext() {
  if (!conference.value.trim() || synthesizingConf.value) return
  synthesizingConf.value = true
  step3ManuallyEdited.value = true
  proto.registerTimeout('wizard-conf-ai', 750, () => {
    const generated = synthesizeConferenceContext(conference.value, ta.value, disease.value)
    if (!confLocationFormat.value.trim()) confLocationFormat.value = generated.locationFormat
    if (!confAudienceProfile.value.trim()) confAudienceProfile.value = generated.audienceProfile
    if (!confScientificContext.value.trim()) confScientificContext.value = generated.scientificContext
    confTaHint.value = ta.value || ''
    synthesizingConf.value = false
  })
}

function updateConferenceForCurrentTa() {
  const candidates = conferencesForTa(ta.value)
  if (candidates.length) {
    selectCatalogConference(candidates[0])
  }
  else {
    clearConferenceFields()
  }
}

function fetchConference() {
  const u = confUrl.value.trim()
  if (!u || fetchState.value === 'loading') return
  step3ManuallyEdited.value = true
  fetchState.value = 'loading'
  proto.registerTimeout('wizard-fetch', 1100, () => {
    const res = lookupConference(u)
    if ('error' in res) {
      fetchState.value = res.error
    }
    else {
      fetchState.value = 'done'
      conference.value = res.conference
      startDate.value = res.start
      endDate.value = res.end
      confLocationFormat.value = res.locationFormat
      confAudienceProfile.value = res.audienceProfile
      confScientificContext.value = res.scientificContext
      confSource.value = 'url'
      confTaHint.value = res.taHint || ''
    }
  })
}

const confHost = computed(() => {
  try {
    return new URL(confUrl.value).hostname.replace(/^www\./, '')
  }
  catch {
    return 'the page'
  }
})

function toggleOptionalSection(idx: number) {
  const sec = templateSections.value[idx]
  if (!sec || sec.required) return
  optOff.value = { ...optOff.value, [idx]: isSectionIncluded(sec, idx) }
}

const genDurations = computed(() => {
  const aiCount = includedSections.value.filter(s => s.rule === 'ai').length
  return [4, 7, 5, Math.max(6, aiCount * 2), 4, 5]
})

const genTotal = computed(() => genDurations.value.reduce((a, b) => a + b, 0))

const genProgress = computed(() => {
  const total = genTotal.value
  const t = Math.min(genTick.value, total)
  let acc = 0
  let active = genDurations.value.length
  let within = 0
  for (let i = 0; i < genDurations.value.length; i += 1) {
    if (t < acc + genDurations.value[i]) {
      active = i
      within = (t - acc) / genDurations.value[i]
      break
    }
    acc += genDurations.value[i]
  }
  const aiSecs = includedSections.value.filter(s => s.rule === 'ai')
  const aiNow = active > 3 ? aiSecs.length : active === 3 ? Math.min(aiSecs.length, Math.floor(aiSecs.length * within) + 1) : 0
  return {
    pct: Math.round((t / Math.max(1, total)) * 100),
    active,
    done: genTick.value >= total,
    aiSecs,
    aiNow,
  }
})

const genSteps = computed(() => {
  const inc = includedSections.value
  const ai = genProgress.value.aiSecs
  const active = genProgress.value.active
  const aiNow = genProgress.value.aiNow
  const confNote = currentConferenceContext.value
    ? ` · grounded with ${currentConferenceContext.value.name}`
    : ''
  return [
    ['Reading your core concept', `${conceptWords.value} words · key themes extracted${confNote}`],
    [
      'Querying the grant library',
      library.grants.length
        ? `Matching approved ${ta.value} · ${disease.value} grants and related formats`
        : '0 library grants ingested — grounding solely in your core concept',
    ],
    ['Pulling the latest boilerplate', `${inc.filter(s => s.rule === 'latest').length} sections, e.g. Accreditation`],
    [
      'Drafting AI sections',
      active === 3
        ? `Section ${aiNow} of ${ai.length}: ${ai[aiNow - 1]?.title || ''}`
        : `${ai.length} sections grounded in your concept`,
    ],
    ['Building the Program Components table', `${activeComponents.value.length} rows from your Step 3 selections`],
    ['Applying evaluation rules & assembling', `${evalRules.value.length} rules · ${inc.length} sections in template order`],
  ]
})

function startGeneration() {
  const created = drafts.createGeneratedDraft({
    name: name.value.trim() || 'Untitled Grant Draft',
    ta: ta.value || 'General',
    disease: disease.value || 'General',
    templateId: templateId.value || 't4',
    templateName: selectedTemplate.value?.name || 'Custom Template',
    componentIds: activeComponents.value.map(c => c.id),
    includedCount: includedSections.value.length,
    aiCount: includedSections.value.filter(s => s.rule === 'ai').length,
    conceptHtml: conceptHtml.value,
    conferenceContext: currentConferenceContext.value,
  })
  generatedDraftId.value = created.id
  phase.value = 'gen'
  genTick.value = 0

  proto.registerInterval('wizard-gen', 130, () => {
    const total = genTotal.value
    genTick.value = Math.min(genTick.value + 1, total)
    const targetDraft = drafts.drafts.find(d => d.id === created.id)
    if (targetDraft) {
      targetDraft.progress = `Drafting section ${Math.min(includedSections.value.length, Math.ceil(genTick.value / 2))} of ${includedSections.value.length}`
    }
    if (genTick.value >= total) {
      proto.clearTimer('wizard-gen')
      if (targetDraft) {
        targetDraft.status = 'Drafting'
        targetDraft.progress = 'Not edited yet'
      }
      useNotificationsStore().pushAsyncNotification({
        title: 'Draft ready',
        message: `“${created.name}” finished generating with ${includedSections.value.length} sections and is ready to edit.`,
        kind: 'ok',
        ms: 8000,
        action: {
          label: 'Open editor',
          kind: 'open-draft',
          draftId: created.id,
        },
      })
    }
  })
}

const footerHint = computed(() => {
  if (analyzingConcept.value) return 'Running AI initial pass on your core concept…'
  if (step.value === 1) return stepValid(1) ? 'Next: write the core concept' : 'Name the draft and choose a TA, disease state and template'
  if (step.value === 2) {
    if (stepValid(2)) return 'Next: AI analyzes your concept & suggests components'
    return conceptWords.value === 0
      ? `Add at least ${MIN_CONCEPT_WORDS} words to continue`
      : `Add at least ${MIN_CONCEPT_WORDS} words so AI has enough context (${conceptWords.value} / ${MIN_CONCEPT_WORDS})`
  }
  if (step.value === 3) return stepValid(3) ? 'Next: review sections' : 'Select at least one program component'
  const inc = includedSections.value
  return `${inc.length} sections · ${inc.filter(x => x.rule === 'ai').length} drafted by AI · ${inc.filter(x => x.rule === 'blank').length} left for you to write`
})

const STEP_LABELS = ['Foundation', 'Core Concept', 'Components & Logistics', 'Review & Generate']
</script>

<template>
  <div>
    <div class="mb-5 text-xs leading-[18px] text-gw-muted">
      <NuxtLink to="/drafts" class="no-underline">Drafts</NuxtLink> › New draft
    </div>

    <!-- Generation Progress Phase -->
    <section v-if="phase === 'gen'" aria-live="polite" class="gw-card mx-auto max-w-[760px] px-8 py-7">
      <template v-if="!genProgress.done">
        <h3 class="mb-1 text-lg font-medium leading-6">Generating your draft</h3>
        <p class="text-gw-muted">
          Assembling <strong class="font-medium text-gw-ink">{{ name }}</strong> from {{ selectedTemplate?.name || 'Template' }}, your core concept and the grant library.
        </p>

        <div class="mb-2 mt-5">
          <div class="mb-1.5 flex justify-between text-xs font-medium text-gw-primary">
            <span>{{ genProgress.active < genSteps.length ? `${genSteps[genProgress.active][0]}…` : 'Done' }}</span>
            <span>{{ genProgress.pct }}%</span>
          </div>
          <div
            role="progressbar"
            aria-label="Generation progress"
            aria-valuemin="0"
            aria-valuemax="100"
            :aria-valuenow="genProgress.pct"
            class="h-1 overflow-hidden rounded bg-[#e0e0e0]"
          >
            <div class="h-full bg-gw-primary transition-all duration-200" :style="{ width: `${genProgress.pct}%` }" />
          </div>
        </div>

        <ul class="mt-4 space-y-3">
          <li
            v-for="(item, idx) in genSteps"
            :key="item[0]"
            class="flex items-start gap-2.5 text-[13px] leading-[18px]"
            :class="idx > genProgress.active ? 'text-gw-disabled' : 'text-gw-ink'"
          >
            <span class="flex h-[18px] w-[18px] shrink-0 items-center justify-center">
              <GwIcon v-if="idx < genProgress.active" name="check" :size="16" class="text-gw-success" />
              <GwIcon v-else-if="idx === genProgress.active" name="spinner" :size="16" spin class="text-gw-primary" />
              <span v-else class="h-2 w-2 rounded-full border border-[#BDBDBD]" />
            </span>
            <span>
              <span :class="idx === genProgress.active ? 'font-medium' : ''">{{ item[0] }}</span>
              <span class="block text-xs text-gw-muted">{{ item[1] }}</span>
            </span>
          </li>
        </ul>

        <div class="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-gw-surface-4 pt-4">
          <span class="text-[12.5px] text-gw-muted">
            You can leave this page. The draft keeps generating and appears in Drafts when it’s ready.
          </span>
          <NuxtLink to="/drafts" class="gw-btn gw-btn--text">Go to Drafts</NuxtLink>
        </div>
      </template>

      <template v-else>
        <div class="text-center">
          <span class="text-gw-success"><GwIcon name="checkCircle" :size="48" /></span>
          <h3 class="mt-2 text-lg font-medium leading-6">Draft ready</h3>
          <p class="mt-1 text-gw-muted">
            “{{ name }}” is assembled. Review the AI-drafted sections and complete the ones marked for writing.
          </p>
        </div>

        <dl class="mt-5 grid grid-cols-2 divide-x divide-gw-surface-4 rounded border border-gw-surface-4 sm:grid-cols-4">
          <div class="px-4 py-3.5">
            <dt class="text-xs uppercase tracking-[0.04em] text-gw-muted">Sections</dt>
            <dd class="mt-1 text-xl font-medium">{{ includedSections.length }}</dd>
          </div>
          <div class="px-4 py-3.5">
            <dt class="text-xs uppercase tracking-[0.04em] text-gw-muted">AI drafted</dt>
            <dd class="mt-1 text-xl font-medium">{{ includedSections.filter(s => s.rule === 'ai').length }}</dd>
          </div>
          <div class="px-4 py-3.5">
            <dt class="text-xs uppercase tracking-[0.04em] text-gw-muted">Boilerplate</dt>
            <dd class="mt-1 text-xl font-medium">{{ includedSections.filter(s => s.rule === 'latest').length }}</dd>
          </div>
          <div class="px-4 py-3.5">
            <dt class="text-xs uppercase tracking-[0.04em] text-gw-muted">To write</dt>
            <dd class="mt-1 text-xl font-medium">{{ includedSections.filter(s => s.rule === 'blank').length }}</dd>
          </div>
        </dl>

        <div class="mt-5 flex justify-center gap-3">
          <NuxtLink to="/drafts" class="gw-btn gw-btn--outlined">Back to Drafts</NuxtLink>
          <NuxtLink :to="`/drafts/${generatedDraftId}/edit`" class="gw-btn gw-btn--primary">Open in Editor</NuxtLink>
        </div>
      </template>
    </section>

    <!-- Wizard Form Phase -->
    <template v-else>
      <div class="mb-4 flex flex-wrap items-end justify-between gap-3">
        <h2 class="text-[22px] font-normal uppercase leading-[30px] tracking-[0.5px]">New Grant Draft</h2>
        <NuxtLink to="/drafts" class="gw-btn gw-btn--outlined">Cancel</NuxtLink>
      </div>

      <div class="grid grid-cols-1 items-start gap-4 lg:grid-cols-[minmax(0,1fr)_300px]">
        <!-- Main Wizard Card -->
        <section class="gw-card flex flex-col">
          <!-- Stepper -->
          <div class="px-7 pt-[18px]">
            <div class="text-[11px] font-medium uppercase tracking-[0.06em] text-gw-faint">Step {{ step }} of 4</div>
            <ol class="mt-2.5 grid grid-cols-2 gap-2 sm:grid-cols-4">
              <li v-for="(label, idx) in STEP_LABELS" :key="label">
                <div
                  class="mb-2 h-1 rounded-sm"
                  :class="idx + 1 <= step ? 'bg-gw-primary' : 'bg-[#e0e0e0]'"
                />
                <button
                  type="button"
                  :aria-current="idx + 1 === step ? 'step' : undefined"
                  :disabled="analyzingConcept || !reachable((idx + 1) as 1 | 2 | 3 | 4) || idx + 1 === step"
                  class="flex items-center gap-2 border-0 bg-transparent pb-1 text-left text-[12.5px] disabled:cursor-default"
                  :class="idx + 1 === step ? 'font-medium text-gw-ink' : idx + 1 < step ? 'text-gw-ink-2' : 'text-gw-faint'"
                  @click="goToStep((idx + 1) as 1 | 2 | 3 | 4)"
                >
                  <span
                    class="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-[1.5px] text-[11.5px] font-medium"
                    :class="
                      idx + 1 < step
                        ? 'border-gw-primary bg-gw-primary text-white'
                        : idx + 1 === step
                          ? 'border-gw-primary bg-white text-gw-primary'
                          : 'border-[#BDBDBD] bg-white'
                    "
                  >
                    {{ idx + 1 < step ? '✓' : idx + 1 }}
                  </span>
                  <span>{{ label }}</span>
                </button>
              </li>
            </ol>
          </div>

          <!-- Step Body -->
          <div class="px-7 pb-6 pt-5">
            <!-- Step 2 -> Step 3 AI Initial Pass Transition State -->
            <div
              v-if="analyzingConcept"
              role="status"
              aria-live="polite"
              class="flex flex-col items-center justify-center rounded-lg border border-[#BBDEFB] bg-gw-primary-50 px-6 py-14 text-center"
            >
              <GwIcon name="spinner" :size="30" spin class="text-gw-primary" />
              <h3 class="mt-3 text-base font-medium text-gw-ink">Analyzing your core concept…</h3>
              <p class="mt-1 max-w-[460px] text-[13px] leading-5 text-gw-muted">
                Scanning your concept and Foundation context to suggest program components, evaluation rules, historical partners, and conference alignment.
              </p>
            </div>

            <!-- Step 1: Foundation -->
            <template v-else-if="step === 1">
              <div class="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <h3 class="mb-1 text-lg font-medium leading-6">Foundation</h3>
                  <p class="text-gw-muted">Name the draft, set its therapeutic area and disease state, and choose any template for its section structure.</p>
                </div>
                <button
                  v-if="!isEmptyScenario"
                  type="button"
                  class="gw-btn gw-btn--outlined gw-btn--xs shrink-0"
                  title="Prototype helper: fill Step 1 with sample Foundation values"
                  @click="insertSampleFoundation(false)"
                >
                  <GwIcon name="sparkle" :size="13" />
                  Insert sample input
                </button>
              </div>

              <div
                v-if="isEmptyScenario"
                class="mt-4 flex items-start gap-2.5 rounded bg-gw-warning-bg px-3.5 py-3 text-[13px] text-gw-warning-ink"
              >
                <GwIcon name="warn" :size="18" class="mt-0.5 text-gw-warning" />
                <span>
                  <strong class="font-medium">No templates available yet.</strong>
                  In Day 0, upload a historical grant in the <NuxtLink to="/library" class="font-medium underline">Library</NuxtLink> and create a template in <NuxtLink to="/templates/new" class="font-medium underline">Templates</NuxtLink> (or switch to Full Library from the top bar).
                </span>
              </div>

              <div class="mt-4 grid grid-cols-1 gap-x-5 gap-y-4 sm:grid-cols-2">
                <div class="flex flex-col gap-1 sm:col-span-2">
                  <label for="wz-name" class="text-[11.5px] text-gw-muted">Internal draft name *</label>
                  <input id="wz-name" v-model="name" type="text" class="gw-outlined-input" placeholder="e.g., MRD-Guided AML Pathway — 2027 Cycle">
                  <span class="text-xs text-gw-muted">Only your team sees this name. It isn’t used in the proposal.</span>
                </div>

                <div class="flex flex-col gap-1">
                  <label for="wz-ta" class="text-[11.5px] text-gw-muted">Therapeutic area *</label>
                  <select id="wz-ta" class="gw-outlined-select" :value="ta" @change="onTaChange(($event.target as HTMLSelectElement).value)">
                    <option value="">Select a therapeutic area</option>
                    <option v-for="t in taxonomy.therapeuticAreas" :key="t" :value="t">{{ t }}</option>
                  </select>
                </div>

                <div class="flex flex-col gap-1">
                  <label for="wz-dis" class="text-[11.5px] text-gw-muted">Disease state *</label>
                  <select id="wz-dis" v-model="disease" class="gw-outlined-select" :disabled="!ta">
                    <option value="">{{ ta ? 'Select a disease state' : 'Select a TA first' }}</option>
                    <option v-for="d in taxonomy.diseaseStates[ta] || []" :key="d" :value="d">{{ d }}</option>
                  </select>
                  <span class="text-xs text-gw-muted">{{ ta ? `Showing disease states in ${ta}` : 'Filtered by the therapeutic area' }}</span>
                </div>

                <div class="flex flex-col gap-1 sm:col-span-2">
                  <label for="wz-tpl" class="text-[11.5px] text-gw-muted">Template *</label>
                  <select id="wz-tpl" v-model="templateId" class="gw-outlined-select" :disabled="templates.templates.length === 0" @change="optOff = {}">
                    <option value="">{{ templates.templates.length ? 'Select a template' : 'No templates available yet' }}</option>
                    <optgroup v-if="tailoredTemplates.length" :label="`Tailored for ${ta}`">
                      <option v-for="t in tailoredTemplates" :key="t.id" :value="t.id">{{ t.name }}</option>
                    </optgroup>
                    <optgroup v-if="otherTemplates.length" :label="tailoredTemplates.length ? 'All other templates' : 'All templates'">
                      <option v-for="t in otherTemplates" :key="t.id" :value="t.id">{{ t.name }}</option>
                    </optgroup>
                  </select>
                  <span class="text-xs text-gw-muted">Every template is available for any therapeutic area. Your Draft TA &amp; disease hydrate prompt variables and dynamic section filters.</span>
                </div>
              </div>

              <div v-if="selectedTemplate" class="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2.5 rounded-lg border border-[#BBDEFB] bg-gw-primary-50 px-4 py-3.5">
                <div class="min-w-0 flex-1">
                  <div class="text-[11px] font-medium uppercase tracking-[0.06em] text-gw-faint">Selected template</div>
                  <div class="my-0.5 font-medium text-gw-ink">{{ selectedTemplate.name }}</div>
                  <p v-if="selectedTemplate.description" class="text-xs text-gw-muted">{{ selectedTemplate.description }}</p>
                  <div class="mt-1.5 flex flex-wrap gap-1.5">
                    <span class="gw-chip">{{ templateSections.length }} sections</span>
                    <span class="gw-chip gw-chip--primary">{{ templateSections.filter(s => s.rule === 'ai').length }} AI draft</span>
                    <span class="gw-chip">{{ templateSections.filter(s => s.rule === 'latest').length }} boilerplate</span>
                    <span class="gw-chip">{{ templateSections.filter(s => s.rule === 'blank').length }} blank</span>
                    <span class="gw-chip">{{ templateSections.filter(s => !s.required).length }} optional</span>
                  </div>
                </div>
                <NuxtLink :to="`/templates/${selectedTemplate.id === 't4' ? 't1' : selectedTemplate.id}`" class="gw-btn gw-btn--text gw-btn--sm">
                  View template
                </NuxtLink>
              </div>
            </template>

            <!-- Step 2: Core Concept -->
            <template v-else-if="step === 2">
              <div class="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <h3 class="mb-1 text-lg font-medium leading-6">Core Concept</h3>
                  <p class="text-gw-muted">This is the single most important input. Every AI-drafted section is grounded in it.</p>
                </div>
                <button
                  type="button"
                  class="gw-btn gw-btn--outlined gw-btn--xs shrink-0"
                  title="Prototype helper: insert a realistic sample Core Concept for the selected TA"
                  @click="insertSampleConcept"
                >
                  <GwIcon name="sparkle" :size="13" />
                  Insert sample concept
                </button>
              </div>

              <div class="mt-4 flex flex-col gap-1">
                <span class="text-[11.5px] text-gw-muted">Executive Summary / Core Concept *</span>
                <CoreConceptEditor v-model="conceptHtml" />
                <span class="text-xs text-gw-muted">
                  Provide the executive summary or core needs assessment here. The AI will analyze this text to suggest components in Step 3 and ground every AI-drafted section.
                </span>
              </div>

              <!-- Live Advisory Coverage Panel -->
              <div class="mt-4 rounded-lg border border-gw-line bg-gw-surface-2 px-4 py-3">
                <div class="flex flex-wrap items-center justify-between gap-2">
                  <div class="flex flex-wrap items-center gap-2">
                    <span class="text-[11px] font-medium uppercase tracking-[0.06em] text-gw-ink-2">
                      Strong concepts cover
                    </span>
                    <span class="gw-chip h-5 text-[11px] leading-5" :class="coveredPillarCount === 4 ? 'gw-chip--success' : ''">
                      {{ coveredPillarCount }} of 4 covered
                    </span>
                    <span class="text-[11.5px] text-gw-faint">· Advisory (non-blocking)</span>
                  </div>
                  <button
                    type="button"
                    class="gw-btn gw-btn--text gw-btn--xs"
                    :aria-expanded="showPillarGuide"
                    @click="showPillarGuide = !showPillarGuide; if (!showPillarGuide) focusedPillarId = null"
                  >
                    <GwIcon name="info" :size="13" />
                    {{ showPillarGuide ? 'Hide guidance' : 'What makes a strong concept?' }}
                  </button>
                </div>

                <p class="mt-1 text-xs leading-[18px] text-gw-muted">
                  As you write, we check in real time whether your summary covers the 4 pillars below. Covering each pillar prevents the AI from making generic assumptions in your
                  <strong class="font-medium text-gw-ink-2">Needs Assessment</strong>,
                  <strong class="font-medium text-gw-ink-2">Target Audience</strong>,
                  <strong class="font-medium text-gw-ink-2">Educational Design</strong>, and
                  <strong class="font-medium text-gw-ink-2">Outcomes</strong> sections.
                </p>

                <div class="mt-2.5 flex flex-wrap items-center gap-1.5">
                  <button
                    v-for="pillar in conceptPillars"
                    :key="pillar.id"
                    type="button"
                    class="gw-chip cursor-pointer transition-colors"
                    :class="[
                      pillar.covered ? 'gw-chip--success' : 'gw-chip--outline bg-white text-gw-ink-2',
                      showPillarGuide && focusedPillarId === pillar.id ? 'ring-2 ring-gw-primary/40' : '',
                    ]"
                    @click="togglePillarFocus(pillar.id)"
                  >
                    <GwIcon v-if="pillar.covered" name="check" :size="12" />
                    <span v-else class="inline-block h-2.5 w-2.5 rounded-full border border-gw-faint" />
                    {{ pillar.label }}
                  </button>
                </div>

                <!-- Instant Styled Inline Guidance (no hover-only title tooltips) -->
                <div
                  v-if="showPillarGuide"
                  class="mt-3 grid grid-cols-1 gap-2 border-t border-gw-surface-4 pt-3 sm:grid-cols-2"
                >
                  <div
                    v-for="pillar in conceptPillars"
                    :key="pillar.id"
                    class="rounded border px-3 py-2 text-xs transition-colors"
                    :class="
                      focusedPillarId === pillar.id
                        ? 'border-gw-primary bg-gw-primary-50'
                        : pillar.covered
                          ? 'border-gw-success/30 bg-white'
                          : 'border-gw-line bg-white'
                    "
                  >
                    <div class="flex items-center justify-between gap-1.5 font-medium text-gw-ink">
                      <span class="flex items-center gap-1.5">
                        <GwIcon v-if="pillar.covered" name="checkCircle" :size="14" class="text-gw-success" />
                        <span v-else class="inline-block h-2.5 w-2.5 rounded-full border border-gw-faint" />
                        {{ pillar.label }}
                      </span>
                      <span class="text-[10.5px] font-normal" :class="pillar.covered ? 'text-gw-success' : 'text-gw-faint'">
                        {{ pillar.covered ? 'Covered' : 'Not detected yet' }}
                      </span>
                    </div>
                    <p class="mt-1 text-gw-ink-2">{{ pillar.hint }}</p>
                    <p class="mt-0.5 italic text-gw-faint">{{ pillar.examples }}</p>
                    <p class="mt-1 text-[11px] text-gw-primary-700">Grounds: {{ pillar.sectionsGrounded }}</p>
                  </div>
                </div>
              </div>
            </template>

            <!-- Step 3: Components & Logistics -->
            <template v-else-if="step === 3">
              <h3 class="mb-1 text-lg font-medium leading-6">Program Components &amp; Logistics</h3>
              <p class="text-gw-muted">
                Review the suggested components below, adjust anything that doesn’t fit, and add partners or conference details if relevant. Each component adds its evaluation rules automatically.
              </p>

              <!-- Re-analyze prompt when user edited Step 3 and later changed Step 2 -->
              <div
                v-if="showReanalyzePrompt"
                class="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-md border border-gw-warning-line bg-gw-warning-bg px-3.5 py-2.5 text-[12.5px] text-gw-warning-ink"
              >
                <span class="flex items-center gap-2">
                  <GwIcon name="warn" :size="16" class="shrink-0 text-gw-warning" />
                  Your Core Concept changed after you customized Step 3. Your manual selections were preserved.
                </span>
                <div class="flex items-center gap-2">
                  <button type="button" class="gw-btn gw-btn--outlined gw-btn--xs bg-white" @click="reanalyzeFromStep3">
                    <GwIcon name="sparkle" :size="13" />
                    Re-analyze Core Concept
                  </button>
                  <button type="button" class="gw-btn gw-btn--text gw-btn--xs" @click="reanalyzeDismissed = true">
                    Dismiss
                  </button>
                </div>
              </div>

              <!-- Dismissible AI Initial Pass Summary Banner -->
              <div
                v-else-if="aiPassRan && !aiBannerDismissed"
                class="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-md border border-[#BBDEFB] bg-gw-primary-50 px-3.5 py-2.5 text-[12.5px] text-gw-primary-700"
              >
                <span class="flex items-start gap-2">
                  <GwIcon name="sparkle" :size="16" class="mt-0.5 shrink-0" />
                  <span>
                    <template v-if="aiWasFallback">
                      No specific format keywords were found in your Core Concept, so AI pre-selected
                      <strong class="font-medium">{{ aiPreSelectedCount }} baseline {{ aiPreSelectedCount === 1 ? 'component' : 'components' }}</strong>
                      aligned with your template. Review and adjust anything below.
                    </template>
                    <template v-else>
                      AI pre-selected
                      <strong class="font-medium">{{ aiPreSelectedCount }} {{ aiPreSelectedCount === 1 ? 'component' : 'components' }}</strong>
                      <template v-if="aiLastDetectedConfName">
                        and detected <strong class="font-medium">{{ aiLastDetectedConfName }}</strong>
                      </template>
                      based on your Core Concept. Review and adjust anything below.
                    </template>
                  </span>
                </span>
                <button
                  type="button"
                  class="gw-icon-btn gw-icon-btn--sm"
                  aria-label="Dismiss AI summary"
                  @click="aiBannerDismissed = true"
                >
                  <GwIcon name="close" :size="14" />
                </button>
              </div>

              <div class="mt-4">
                <ComponentPicker
                  :selected="selectedComps"
                  :ai-enabled="aiPassRan && Object.keys(aiReasons).length > 0"
                  :ai-reasons="aiReasons"
                  :basis="`${ta}${disease ? ` · ${disease}` : ''}${selectedTemplate ? ` · ${selectedTemplate.name}` : ''} and your core concept`"
                  @toggle="toggleComp"
                />
              </div>

              <div v-if="evalRules.length" class="mt-4 flex items-start gap-2 rounded bg-gw-success-bg px-3 py-2.5 text-[12.5px] text-gw-success-ink">
                <GwIcon name="checkCircle" :size="16" class="mt-0.5 shrink-0" />
                <span>
                  <strong class="font-medium">{{ evalRules.length }} evaluation rules will be applied</strong>
                  to the Outcomes Measurement Plan and Evaluation Methodology sections.
                </span>
              </div>

              <!-- Partners Combobox -->
              <div class="relative mt-5 flex flex-col gap-1">
                <label for="wz-partner" class="text-[11.5px] text-gw-muted">Partners</label>
                <div class="flex min-h-[36px] flex-wrap items-center gap-1.5 border-b border-[var(--gw-line-input)] py-1.5 focus-within:border-b-2 focus-within:border-black">
                  <span v-for="p in partners" :key="p" class="gw-chip gw-chip--primary h-7 pl-3 pr-0.5 text-[12.5px]">
                    {{ p }}
                    <button
                      type="button"
                      :aria-label="`Remove ${p}`"
                      class="inline-flex h-6 w-6 items-center justify-center rounded-full border-0 bg-transparent text-inherit hover:bg-black/10"
                      @click="removePartner(p)"
                    >
                      <GwIcon name="close" :size="12" />
                    </button>
                  </span>
                  <input
                    id="wz-partner"
                    v-model="partnerQuery"
                    type="text"
                    :placeholder="taxonomy.partners.length ? 'Search historical partners' : 'No historical partners yet — type and press Enter to add'"
                    class="min-w-[160px] flex-1 border-0 bg-transparent py-0.5 text-[13.5px] outline-none"
                    @focus="partnerOpen = true"
                    @blur="partnerOpen = false"
                    @keydown.enter.prevent="addPartner(partnerQuery)"
                  >
                </div>
                <span class="text-xs text-gw-muted">Partners are named in the Partner Roles and Recruitment sections.</span>
                <ul v-if="partnerOpen && partnerOptions.length" role="listbox" class="gw-menu left-0 top-full mt-1 w-[min(360px,100%)]">
                  <li
                    v-for="p in partnerOptions"
                    :key="p"
                    role="option"
                    aria-selected="false"
                    class="gw-menu__item"
                    @mousedown.prevent="addPartner(p)"
                  >
                    {{ p }}
                  </li>
                </ul>
              </div>

              <!-- Conference Details (Optional & Enriched) -->
              <fieldset class="mt-5 rounded-md border border-gw-line px-4 pb-4 pt-3">
                <legend class="flex items-center gap-2 px-1.5 text-[13px] font-medium">
                  <span>Conference details <span class="font-normal text-gw-faint">(optional)</span></span>
                  <span v-if="conference && confSource === 'concept'" class="gw-chip gw-chip--primary h-5 text-[10.5px] leading-5">
                    <GwIcon name="sparkle" :size="11" /> Auto-detected from Core Concept
                  </span>
                </legend>

                <p class="text-xs leading-[18px] text-gw-muted">
                  If this grant aligns with a medical conference, identifying it gives the AI background context (dates, location, expected attendee profile, and scientific focus) to ground Live Symposium logistics, learner recruitment, and Timeline &amp; Milestones sections.
                </p>

                <!-- TA Mismatch Warning Banner -->
                <div
                  v-if="conferenceTaMismatch"
                  class="mt-3 flex flex-wrap items-center justify-between gap-2 rounded bg-gw-warning-bg px-3 py-2 text-xs text-gw-warning-ink"
                >
                  <span class="flex items-center gap-1.5">
                    <GwIcon name="warn" :size="15" class="shrink-0 text-gw-warning" />
                    <span>
                      <strong class="font-medium">{{ conference }}</strong> is typically associated with {{ confTaHint }}, but your draft is set to {{ ta }}.
                    </span>
                  </span>
                  <div class="flex items-center gap-1.5">
                    <button type="button" class="gw-btn gw-btn--outlined gw-btn--xs bg-white" @click="updateConferenceForCurrentTa">
                      Update for {{ ta }}
                    </button>
                    <button type="button" class="gw-btn gw-btn--text gw-btn--xs" @click="clearConferenceFields">
                      Clear conference
                    </button>
                  </div>
                </div>

                <!-- Quick-select TA Conferences -->
                <div class="mt-3">
                  <div class="mb-1.5 text-[11px] font-medium uppercase tracking-[0.05em] text-gw-faint">
                    {{ ta ? `Common ${ta} conferences` : 'Major medical conferences' }}
                  </div>
                  <div class="flex flex-wrap gap-1.5">
                    <button
                      v-for="entry in suggestedConferences"
                      :key="entry.id"
                      type="button"
                      class="gw-chip cursor-pointer transition-colors"
                      :class="conference === entry.name ? 'gw-chip--primary' : 'gw-chip--outline bg-white hover:border-gw-primary'"
                      @click="selectCatalogConference(entry)"
                    >
                      {{ entry.shortName }}
                    </button>
                    <button
                      v-if="conference"
                      type="button"
                      class="gw-btn gw-btn--text gw-btn--xs ml-auto"
                      @click="clearConferenceFields"
                    >
                      Clear
                    </button>
                  </div>
                </div>

                <!-- URL Auto-fill -->
                <div class="mt-3 flex flex-col gap-1">
                  <label for="wz-url" class="text-[11.5px] text-gw-muted">Auto-fill from conference URL (optional)</label>
                  <div class="flex gap-2">
                    <input
                      id="wz-url"
                      v-model="confUrl"
                      type="url"
                      inputmode="url"
                      class="gw-outlined-input flex-1"
                      placeholder="e.g., https://www.hematology.org/meetings/annual-meeting"
                      @input="fetchState = fetchState === 'loading' ? 'loading' : 'idle'"
                      @keydown.enter.prevent="fetchConference"
                    >
                    <button
                      type="button"
                      class="gw-btn gw-btn--outlined"
                      :disabled="fetchState === 'loading' || !confUrl.trim()"
                      @click="fetchConference"
                    >
                      <GwIcon :name="fetchState === 'loading' ? 'spinner' : 'link'" :size="14" :spin="fetchState === 'loading'" />
                      {{ fetchState === 'loading' ? 'Fetching…' : 'Fetch Details' }}
                    </button>
                  </div>
                </div>

                <!-- Conference Name & Dates -->
                <div class="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-[2fr_1fr_1fr]">
                  <div class="flex flex-col gap-1">
                    <label for="wz-conf" class="text-[11.5px] text-gw-muted">Target conference</label>
                    <input
                      id="wz-conf"
                      :value="conference"
                      type="text"
                      class="gw-outlined-input"
                      placeholder="Pick above, paste a URL, or type any meeting name"
                      @input="onConferenceNameInput(($event.target as HTMLInputElement).value)"
                    >
                  </div>
                  <div class="flex flex-col gap-1">
                    <label for="wz-start" class="text-[11.5px] text-gw-muted">Start date</label>
                    <input id="wz-start" v-model="startDate" type="date" class="gw-outlined-input" @change="step3ManuallyEdited = true">
                  </div>
                  <div class="flex flex-col gap-1">
                    <label for="wz-end" class="text-[11.5px] text-gw-muted">End date</label>
                    <input id="wz-end" v-model="endDate" type="date" class="gw-outlined-input" @change="step3ManuallyEdited = true">
                  </div>
                </div>

                <div v-if="fetchState === 'done'" class="mt-2.5 flex items-start gap-2 rounded bg-gw-success-bg px-3 py-2 text-[12.5px] text-gw-success-ink">
                  <GwIcon name="checkCircle" :size="16" class="mt-0.5 shrink-0" />
                  <span><strong class="font-medium">Details &amp; background context extracted</strong> from {{ confHost }}. Review or edit below.</span>
                </div>
                <div v-if="fetchState === 'invalid' || fetchState === 'notfound'" role="alert" class="mt-2 text-xs font-medium text-gw-error">
                  {{ fetchState === 'invalid' ? 'Enter a full web address that starts with https://' : 'Couldn’t find event details on that page. Enter the conference name below and optionally generate background context with AI.' }}
                </div>

                <!-- Editable Conference Context Summary (renders for catalog, URL, concept, AND unlisted manual entries) -->
                <div v-if="conference.trim()" class="mt-3.5 rounded-md border border-gw-surface-4 bg-gw-surface-2 p-3.5">
                  <div class="flex flex-wrap items-center justify-between gap-2">
                    <div class="text-[11.5px] font-medium uppercase tracking-[0.05em] text-gw-ink-2">
                      Conference background context
                    </div>
                    <button
                      v-if="canSynthesizeManualContext"
                      type="button"
                      class="gw-btn gw-btn--outlined gw-btn--xs bg-white"
                      :disabled="synthesizingConf"
                      @click="synthesizeManualConferenceContext"
                    >
                      <GwIcon :name="synthesizingConf ? 'spinner' : 'sparkle'" :size="13" :spin="synthesizingConf" />
                      {{ synthesizingConf ? 'Generating context…' : 'Generate background context with AI' }}
                    </button>
                  </div>

                  <div class="mt-2.5 grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div class="flex flex-col gap-1">
                      <label for="wz-conf-loc" class="text-[11.5px] text-gw-muted">Location &amp; format</label>
                      <input
                        id="wz-conf-loc"
                        v-model="confLocationFormat"
                        type="text"
                        class="gw-outlined-input bg-white"
                        placeholder="e.g., Orlando, FL · In-person satellite symposium + virtual stream"
                        @input="step3ManuallyEdited = true"
                      >
                    </div>
                    <div class="flex flex-col gap-1">
                      <label for="wz-conf-aud" class="text-[11.5px] text-gw-muted">Expected audience / reach</label>
                      <input
                        id="wz-conf-aud"
                        v-model="confAudienceProfile"
                        type="text"
                        class="gw-outlined-input bg-white"
                        placeholder="e.g., Community oncologists, academic investigators, fellows, and APPs"
                        @input="step3ManuallyEdited = true"
                      >
                    </div>
                    <div class="flex flex-col gap-1 sm:col-span-2">
                      <label for="wz-conf-sci" class="text-[11.5px] text-gw-muted">Key scientific context / themes</label>
                      <textarea
                        id="wz-conf-sci"
                        v-model="confScientificContext"
                        rows="2"
                        class="gw-outlined-input min-h-[60px] bg-white py-2"
                        placeholder="Brief background note on congress themes, late-breaking focus areas, or clinical relevance to feed into AI prompts…"
                        @input="step3ManuallyEdited = true"
                      />
                    </div>
                  </div>
                </div>
              </fieldset>
            </template>

            <!-- Step 4: Section Review -->
            <template v-else>
              <h3 class="mb-1 text-lg font-medium leading-6">Section Review</h3>
              <p class="text-gw-muted">
                These sections come from <strong class="font-medium text-gw-ink">{{ selectedTemplate?.name }}</strong>. Required sections are locked. Switch off any optional section you don’t need.
              </p>

              <div
                v-if="library.grants.length === 0"
                class="mt-3 flex items-start gap-2.5 rounded bg-gw-warning-bg px-3.5 py-2.5 text-xs text-gw-warning-ink"
              >
                <GwIcon name="warn" :size="16" class="mt-0.5 text-gw-warning" />
                <span>Generating from Core Concept only — 0 historical library grants available for grounding.</span>
              </div>

              <div class="mb-2 mt-4 flex items-center justify-between text-xs">
                <span class="font-medium uppercase tracking-[0.06em] text-gw-faint">Template sections</span>
                <span class="text-gw-faint">{{ includedSections.length }} of {{ templateSections.length }} included</span>
              </div>

              <ol class="divide-y divide-gw-surface-4 rounded-md border border-gw-line">
                <li
                  v-for="(sec, idx) in templateSections"
                  :key="`${sec.title}-${idx}`"
                  class="flex items-center gap-3 px-3.5 py-2.5"
                  :class="isSectionIncluded(sec, idx) ? '' : 'opacity-55'"
                >
                  <span class="w-[22px] text-right text-xs text-gw-faint">{{ idx + 1 }}</span>
                  <span class="min-w-0 flex-1">
                    <span :class="isSectionIncluded(sec, idx) ? '' : 'line-through'">{{ sec.title }}</span>
                    <span
                      v-if="!sec.required && sec.link === 'cases' && optOff[idx] === undefined && selectedComps.cases"
                      class="block text-[11.5px] text-gw-primary"
                    >
                      Included because you selected Clinical Case Challenges
                    </span>
                    <span
                      v-if="!sec.required && sec.link === 'partners' && optOff[idx] === undefined && partners.length"
                      class="block text-[11.5px] text-gw-primary"
                    >
                      Included because you added partners
                    </span>
                  </span>
                  <span class="hidden w-[150px] items-center gap-1.5 text-xs text-gw-ink-3 sm:flex">
                    <span
                      class="gw-rule-ico gw-rule-ico--sm"
                      :class="sec.rule === 'component' ? 'gw-rule-ico--ai' : `gw-rule-ico--${sec.rule}`"
                    >
                      <GwIcon
                        :name="sec.rule === 'ai' ? 'sparkle' : sec.rule === 'latest' ? 'refresh' : sec.rule === 'component' ? 'puzzle' : 'pencil'"
                        :size="12"
                      />
                    </span>
                    {{ sec.rule === 'ai' ? 'AI draft' : sec.rule === 'latest' ? 'Boilerplate' : sec.rule === 'component' ? 'Generated table' : 'Blank' }}
                  </span>
                  <span class="flex w-[140px] justify-end">
                    <span v-if="sec.required" class="gw-chip">
                      <GwIcon name="lock" :size="11" /> Required
                    </span>
                    <button
                      v-else
                      type="button"
                      role="switch"
                      :aria-checked="isSectionIncluded(sec, idx)"
                      class="flex cursor-pointer items-center gap-2 border-0 bg-transparent text-xs text-gw-ink-2"
                      @click="toggleOptionalSection(idx)"
                    >
                      {{ isSectionIncluded(sec, idx) ? 'Included' : 'Excluded' }}
                      <span class="relative inline-block h-6 w-9 shrink-0">
                        <span
                          class="absolute inset-x-1 top-[5px] h-3.5 rounded-full transition-colors"
                          :class="isSectionIncluded(sec, idx) ? 'bg-gw-primary/50' : 'bg-black/35'"
                        />
                        <span
                          class="absolute top-0.5 h-5 w-5 rounded-full shadow transition-all"
                          :class="isSectionIncluded(sec, idx) ? 'left-4 bg-gw-primary' : 'left-0.5 bg-[#fafafa]'"
                        />
                      </span>
                    </button>
                  </span>
                </li>
              </ol>
            </template>
          </div>

          <!-- Wizard Footer -->
          <div class="flex items-center gap-4 border-t border-[var(--gw-line-2)] px-5 py-3.5">
            <button
              type="button"
              class="gw-btn gw-btn--text"
              :disabled="step === 1 || analyzingConcept"
              @click="step = (step - 1) as 1 | 2 | 3 | 4"
            >
              <GwIcon name="chevronLeft" :size="16" /> Back
            </button>
            <span class="min-w-0 flex-1 text-right text-[12.5px] text-gw-muted">{{ footerHint }}</span>
            <button
              v-if="step < 4"
              type="button"
              class="gw-btn gw-btn--primary"
              :disabled="analyzingConcept || !stepValid(step)"
              @click="handleNext"
            >
              {{ analyzingConcept ? 'Analyzing…' : 'Next' }}
              <GwIcon v-if="!analyzingConcept" name="chevronRight" :size="16" />
            </button>
            <button
              v-else
              type="button"
              class="gw-btn gw-btn--primary"
              :disabled="!stepValid(4)"
              @click="startGeneration"
            >
              <GwIcon name="sparkle" :size="16" /> Generate Draft
            </button>
          </div>
        </section>

        <!-- Progressive Sticky Summary Rail -->
        <aside class="gw-card p-[18px] lg:sticky lg:top-3">
          <h3 class="mb-3 text-sm font-medium uppercase tracking-[0.04em]">Your Draft</h3>
          <dl class="divide-y divide-gw-surface-4">
            <div class="py-2">
              <dt class="text-[11.5px] text-gw-faint">Draft name</dt>
              <dd class="mt-0.5 text-[13px]" :class="name.trim() ? 'text-gw-ink' : 'text-gw-faint'">
                {{ name.trim() || 'Not set yet' }}
              </dd>
            </div>
            <div class="py-2">
              <dt class="text-[11.5px] text-gw-faint">Therapeutic area · disease</dt>
              <dd class="mt-0.5 text-[13px]" :class="ta ? 'text-gw-ink' : 'text-gw-faint'">
                {{ ta ? `${ta}${disease ? ` · ${disease}` : ''}` : 'Not set yet' }}
              </dd>
            </div>
            <div class="py-2">
              <dt class="text-[11.5px] text-gw-faint">Template</dt>
              <dd class="mt-0.5 text-[13px]" :class="selectedTemplate ? 'text-gw-ink' : 'text-gw-faint'">
                {{ selectedTemplate?.name || 'Not set yet' }}
              </dd>
            </div>
            <div class="py-2">
              <dt class="text-[11.5px] text-gw-faint">Core concept</dt>
              <dd class="mt-0.5 text-[13px]" :class="conceptWords ? 'text-gw-ink' : 'text-gw-faint'">
                <template v-if="conceptWords">
                  {{ conceptWords }} words · {{ coveredPillarCount }}/4 pillars
                </template>
                <template v-else>Not set yet</template>
              </dd>
            </div>
            <div class="py-2">
              <dt class="text-[11.5px] text-gw-faint">Components</dt>
              <dd class="mt-0.5 text-[13px]" :class="activeComponents.length ? 'text-gw-ink' : 'text-gw-faint'">
                {{ activeComponents.length ? activeComponents.map(c => c.label).join(', ') : '—' }}
              </dd>
            </div>
            <div class="py-2">
              <dt class="text-[11.5px] text-gw-faint">Partners</dt>
              <dd class="mt-0.5 text-[13px]" :class="partners.length ? 'text-gw-ink' : 'text-gw-faint'">
                {{ partners.length ? partners.join(', ') : '—' }}
              </dd>
            </div>
            <div v-if="currentConferenceContext" class="py-2">
              <dt class="text-[11.5px] text-gw-faint">Conference</dt>
              <dd class="mt-0.5 text-[13px] text-gw-ink">
                <div class="font-medium">{{ currentConferenceContext.name }}</div>
                <div v-if="currentConferenceContext.startDate" class="text-[11.5px] text-gw-muted">
                  {{ currentConferenceContext.startDate }}<template v-if="currentConferenceContext.endDate"> – {{ currentConferenceContext.endDate }}</template>
                </div>
                <div v-if="currentConferenceContext.locationFormat" class="mt-0.5 line-clamp-2 text-[11.5px] text-gw-faint">
                  {{ currentConferenceContext.locationFormat }}
                </div>
              </dd>
            </div>
            <div class="py-2">
              <dt class="text-[11.5px] text-gw-faint">Sections</dt>
              <dd class="mt-0.5 text-[13px]" :class="selectedTemplate ? 'text-gw-ink' : 'text-gw-faint'">
                {{ selectedTemplate ? `${includedSections.length} of ${templateSections.length} included` : '—' }}
              </dd>
            </div>
          </dl>

          <div v-if="evalRules.length" class="mt-3.5">
            <div class="mb-1.5 text-[11px] font-medium uppercase tracking-[0.06em] text-gw-faint">Evaluation rules</div>
            <div class="flex flex-wrap gap-1">
              <span v-for="rule in evalRules" :key="rule" class="gw-chip gw-chip--success h-[22px] text-[11px] leading-[22px]">
                {{ rule }}
              </span>
            </div>
          </div>
        </aside>
      </div>
    </template>
  </div>
</template>
