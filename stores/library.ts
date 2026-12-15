import type {
  FundingStatus,
  GrantRecord,
  GrantRemovalImpact,
  GrantSection,
  SectionMappingUpdate,
} from '~/types/grantWriter'
import { SAMPLE_UPLOAD_PRESETS } from '~/data/sampleUploads'
import { buildHistoricalGrantDocxBlob, triggerBrowserDownload } from '~/utils/exportDocx'
import { matchSectionsAgainstDatabase } from '~/utils/sectionMatcher'

export type UploadPresetScenario = 'empty' | 'scanning' | 'review'

export const useLibraryStore = defineStore('library', () => {
  const grants = ref<GrantRecord[]>([])
  const uploadDialogOpen = ref(false)
  const uploadInitialScenario = ref<UploadPresetScenario>('empty')
  const uploadInitialPresetId = ref<string>('hr-mds')
  const reviewDrawerGrantId = ref<string | null>(null)
  /** Non-serialized in-memory registry of real .docx Files uploaded during the active session. */
  const uploadedFiles = new Map<string, File>()

  const activeGrants = computed<GrantRecord[]>(() =>
    grants.value.filter(g => !g.archived),
  )

  function loadFromSnapshot(list: GrantRecord[]) {
    grants.value = structuredClone(list)
    uploadedFiles.clear()
    uploadDialogOpen.value = false
    reviewDrawerGrantId.value = null
  }

  function toSnapshot(): GrantRecord[] {
    return structuredClone(grants.value)
  }

  function reviewCount(grant: GrantRecord): number {
    return (grant.sections || []).filter(s => s.needsReview && !s.resolved).length
  }

  function autoMatchedCount(grant: GrantRecord): number {
    const total = (grant.sections || []).length
    return Math.max(0, total - reviewCount(grant))
  }

  function buildIngestionNotificationCopy(grant: GrantRecord): string {
    const total = (grant.sections || []).length
    const needReview = reviewCount(grant)
    const autoMatched = total - needReview
    const newValNote = grant.newValues
      ? ` ${grant.newValues} new tag ${grant.newValues === 1 ? 'value was' : 'values were'} added to master lists.`
      : ''

    if (autoMatched === 0 && needReview > 0) {
      return `“${grant.title}” is live. Split into ${total} sections: 0 auto-matched · ${needReview} new sections need review & naming.${newValNote}`
    }
    if (needReview === 0) {
      return `“${grant.title}” is live. All ${total} sections auto-matched.${newValNote}`
    }
    return `“${grant.title}” is live. Split into ${total} sections: ${autoMatched} auto-matched · ${needReview} need review.${newValNote}`
  }

  function openUploadDialog(scenario: UploadPresetScenario = 'empty', presetId = 'hr-mds') {
    uploadInitialScenario.value = scenario
    uploadInitialPresetId.value = presetId
    uploadDialogOpen.value = true
  }

  function closeUploadDialog() {
    uploadDialogOpen.value = false
  }

  function buildDefaultSectionsForGrant(grant: GrantRecord): GrantSection[] {
    const fmt = grant.formats[0] || 'Educational Program'
    return [
      {
        id: `${grant.id}-s1`,
        level: 1,
        heading: 'Cover Page',
        excerpt: `${grant.title} — ${grant.ta} (${grant.disease}) educational grant proposal.`,
        type: '',
        needsReview: false,
        help: '',
      },
      {
        id: `${grant.id}-s2`,
        level: 1,
        heading: 'Executive Summary',
        excerpt: `Overview of the ${grant.disease} ${fmt.toLowerCase()} initiative, target audience, and expected clinical impact.`,
        type: '',
        needsReview: false,
        help: '',
      },
      {
        id: `${grant.id}-s3`,
        level: 1,
        heading: 'Why PRIME?',
        excerpt: `PRIME Education’s accredited track record and real-world outcomes in ${grant.ta}.`,
        type: '',
        needsReview: false,
        help: '',
      },
      {
        id: `${grant.id}-s4`,
        level: 1,
        heading: 'Needs Assessment',
        excerpt: `Current evidence and clinical practice gaps in ${grant.disease} management across community and academic settings.`,
        type: '',
        needsReview: false,
        help: '',
      },
      {
        id: `${grant.id}-s5`,
        level: 2,
        heading: 'Gap Analysis',
        excerpt: `Knowledge, competence, and performance barriers affecting optimal ${grant.disease} care.`,
        type: '',
        needsReview: false,
        help: '',
      },
      {
        id: `${grant.id}-s6`,
        level: 1,
        heading: 'Educational Design and Methods',
        excerpt: `Structured ${fmt} design translating identified ${grant.disease} gaps into actionable clinical learning.`,
        type: '',
        needsReview: false,
        help: '',
      },
      {
        id: `${grant.id}-s7`,
        level: 2,
        heading: 'Learning Objectives',
        excerpt: `Measurable learning objectives mapped to frontline ${grant.disease} decision-making and team-based care.`,
        type: '',
        needsReview: false,
        help: '',
      },
      {
        id: `${grant.id}-s8`,
        level: 2,
        heading: 'Target Audience',
        excerpt: `Primary and secondary interprofessional clinicians caring for patients with ${grant.disease}.`,
        type: '',
        needsReview: false,
        help: '',
      },
      {
        id: `${grant.id}-s9`,
        level: 1,
        heading: 'Outcomes Measurement Plan',
        excerpt: `Moore’s Levels 1–5 evaluation framework assessing knowledge gains, competence, and practice change.`,
        type: '',
        needsReview: false,
        help: '',
      },
      {
        id: `${grant.id}-s10`,
        level: 1,
        heading: 'CME Accreditation Statement',
        excerpt: `Joint Accreditation, ACCME, ANCC, and ACPE compliance and independence standards.`,
        type: '',
        needsReview: false,
        help: '',
      },
      {
        id: `${grant.id}-s11`,
        level: 1,
        heading: 'Faculty & Planning Committee',
        excerpt: `Multidisciplinary ${grant.ta} faculty and clinical advisors overseeing curriculum development.`,
        type: '',
        needsReview: false,
        help: '',
      },
      {
        id: `${grant.id}-s12`,
        level: 1,
        heading: 'References',
        excerpt: `Peer-reviewed clinical guidelines and primary literature cited throughout the proposal.`,
        type: '',
        needsReview: false,
        help: '',
      },
    ]
  }

  function openReviewDrawer(grantId: string) {
    const g = grants.value.find(x => x.id === grantId)
    if (!g || g.ingest) return
    if (!g.sections) {
      g.sections = hydrateIngestedSections(g, buildDefaultSectionsForGrant(g))
    }
    useNotificationsStore().dismiss()
    reviewDrawerGrantId.value = grantId
  }

  async function openReviewDrawerCrossTab(grantId: string) {
    const proto = usePrototypeStore()
    if (typeof useRoute === 'function' && typeof navigateTo === 'function') {
      const route = useRoute()
      if (!route.path.startsWith('/library')) {
        await navigateTo({
          path: '/library',
          query: { ...route.query, scenario: proto.scenario },
        })
      }
    }
    openReviewDrawer(grantId)
  }

  function closeReviewDrawer() {
    reviewDrawerGrantId.value = null
  }

  function hydrateIngestedSections(grant: GrantRecord, sectionsTemplate: GrantSection[]): GrantSection[] {
    const taxonomy = useTaxonomyStore()
    const matched = matchSectionsAgainstDatabase(
      sectionsTemplate,
      taxonomy.allSectionTypes,
      taxonomy.groupOfSectionType,
    )
    return matched.map(sec => ({
      ...sec,
      inheritedTags: {
        ta: grant.ta,
        disease: grant.disease,
        formats: [...grant.formats],
        supporters: [...grant.supporters],
        status: grant.status,
      },
    }))
  }

  function startIngestion(
    grantId: string,
    sectionsTemplate: GrantSection[],
    stepMs = 1500,
    options?: { isReindex?: boolean },
  ) {
    const proto = usePrototypeStore()
    const notifications = useNotificationsStore()
    const templates = useTemplatesStore()
    const target = grants.value.find(g => g.id === grantId)
    if (!target) return

    const isReindex = Boolean(options?.isReindex)
    target.ingest = { at: 0, isReindex }

    proto.registerInterval(`ingest-${grantId}`, stepMs, () => {
      const g = grants.value.find(x => x.id === grantId)
      if (!g || !g.ingest || g.archived) {
        proto.clearTimer(`ingest-${grantId}`)
        return
      }
      g.ingest.at += 1
      if (g.ingest.at >= 4) {
        proto.clearTimer(`ingest-${grantId}`)

        if (isReindex) {
          // Atomic Stage-4 swap: keep prior g.sections & sectionLibrary counts intact during
          // Stages 1–3 so tab switches or mid-interval resets never double-decrement or desync.
          const previousLabels = (g.sections || [])
            .filter(s => !s.archived)
            .map(sec => sec.type && sec.type !== '__new' ? sec.type : (sec.customTypeName || sec.heading))

          const hydrated = hydrateIngestedSections(g, sectionsTemplate)
          g.sections = hydrated
          g.hasManualEdits = false
          g.date = 'Re-indexed today'
          g.lastReindexedAt = new Date().toISOString()
          g.ingest = null

          if (previousLabels.length > 0) {
            templates.syncSectionLibraryForGrant(g, previousLabels)
          }
          else {
            templates.addFromIngestedGrant(g)
          }
        }
        else {
          const hydrated = hydrateIngestedSections(g, sectionsTemplate)
          g.sections = hydrated
          g.ingest = null
          templates.addFromIngestedGrant(g)
        }

        notifications.pushAsyncNotification({
          title: isReindex ? 'Grant re-indexed' : 'Grant ingested',
          message: buildIngestionNotificationCopy(g),
          kind: 'ok',
          ms: 9000,
          action: {
            label: 'Review sections',
            kind: 'review-grant',
            grantId: g.id,
          },
        })
      }
    })
  }

  /**
   * Re-indexes a historical grant against the current active taxonomy.
   * Production semantics: re-runs the ingestion/LLM parsing pipeline against the original stored
   * .docx artifact in object storage, revalidates every extracted snippet against the current
   * taxonomy, and executes transactional DB mutations reallocating snippet foreign keys across
   * section tables while recalculating aggregate section sample counts (n).
   */
  function startReindexNow(grantId: string, stepMs = 1500) {
    const g = grants.value.find(x => x.id === grantId)
    if (!g || g.archived || g.ingest) return

    if (reviewDrawerGrantId.value === grantId) {
      reviewDrawerGrantId.value = null
    }

    const rawSections: GrantSection[] = g.sections
      ? g.sections.map(sec => ({ ...sec, resolved: false, manuallyMapped: false }))
      : buildDefaultSectionsForGrant(g)

    // Keep g.sections intact until Stage 4 completes atomically.
    startIngestion(g.id, rawSections, stepMs, { isReindex: true })
  }

  function reindexGrant(grantId: string, stepMs = 1500, options?: { skipConfirm?: boolean }) {
    const notifications = useNotificationsStore()
    const confirm = useConfirmStore()
    const g = grants.value.find(x => x.id === grantId)
    if (!g || g.archived) return

    if (g.ingest) {
      notifications.push(`“${g.title}” is already being processed.`, { kind: 'info' })
      return
    }

    if (options?.skipConfirm) {
      startReindexNow(grantId, stepMs)
      return
    }

    const manualNote = g.hasManualEdits
      ? ' This grant has manual section remappings that will be overwritten.'
      : ' Any manual section remappings on this grant will be overwritten.'

    confirm.ask(
      'Re-index document?',
      `Re-indexing reprocesses “${g.title}” from scratch against the current section taxonomy and recalculates section sample counts.${manualNote}`,
      'Re-index document',
      () => startReindexNow(grantId, stepMs),
      'primary',
    )
  }

  async function downloadGrantDocx(grantId: string) {
    const notifications = useNotificationsStore()
    const g = grants.value.find(x => x.id === grantId)
    if (!g) return

    const safeFileName = g.file?.trim()
      ? (g.file.endsWith('.docx') ? g.file : `${g.file}.docx`)
      : `${g.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'historical-grant'}.docx`

    notifications.push(`Downloading ${safeFileName}…`, { kind: 'info' })

    const rawFile = uploadedFiles.get(grantId)
    if (rawFile) {
      triggerBrowserDownload(rawFile, safeFileName)
      return
    }

    const grantForExport: GrantRecord = g.sections
      ? g
      : { ...g, sections: buildDefaultSectionsForGrant(g) }
    const blob = await buildHistoricalGrantDocxBlob(grantForExport)
    triggerBrowserDownload(blob, safeFileName)
  }

  function ingestGrant(payload: {
    title: string
    file: string
    ta: string
    disease: string
    formats: string[]
    supporters: string[]
    status: FundingStatus
    newValues: number
    sections: GrantSection[]
    rawFile?: File
  }, stepMs = 1500): GrantRecord {
    const taxonomy = useTaxonomyStore()

    taxonomy.commitStagedValues({
      ta: payload.ta,
      disease: payload.disease,
      formats: payload.formats,
      supporters: payload.supporters,
    })

    for (const existing of grants.value) {
      existing.isFresh = false
    }

    const grant: GrantRecord = {
      id: `gr-${Date.now()}`,
      title: payload.title,
      file: payload.file,
      ta: payload.ta,
      disease: payload.disease,
      formats: [...payload.formats],
      supporters: [...payload.supporters],
      status: payload.status,
      date: 'Today',
      isFresh: true,
      newValues: payload.newValues,
      ingest: { at: 0 },
      sections: null,
      archived: false,
    }

    if (payload.rawFile) {
      uploadedFiles.set(grant.id, payload.rawFile)
    }

    grants.value.unshift(grant)
    uploadDialogOpen.value = false
    startIngestion(grant.id, payload.sections, stepMs)
    return grant
  }

  function saveSectionMappings(grantId: string, updates: Record<string, SectionMappingUpdate>) {
    const taxonomy = useTaxonomyStore()
    const templates = useTemplatesStore()
    const notifications = useNotificationsStore()

    const g = grants.value.find(x => x.id === grantId)
    if (!g || !g.sections) return

    const previousLabels = g.sections.map(sec =>
      sec.type && sec.type !== '__new' ? sec.type : (sec.customTypeName || sec.heading),
    )

    let newlyCreatedCount = 0
    const createdSet = new Set<string>()

    // Resolve each section's target name in TOC order so H2/H3s know their parent H1
    // and new H1s can anchor right after the nearest known H1 in the uploaded file.
    const resolvedNameById = new Map<string, string>()
    for (const sec of g.sections) {
      const upd = updates[sec.id]
      if (!upd) {
        resolvedNameById.set(sec.id, sec.type && sec.type !== '__new' ? sec.type : (sec.customTypeName || sec.heading))
      }
      else if (upd.mode === 'new') {
        resolvedNameById.set(sec.id, (upd.customName || sec.customTypeName || sec.heading).trim())
      }
      else {
        resolvedNameById.set(sec.id, upd.type)
      }
    }

    const h1Entries = g.sections
      .map((sec, index) => ({ sec, index, name: resolvedNameById.get(sec.id) || sec.heading }))
      .filter(entry => entry.sec.level === 1)

    for (let i = 0; i < g.sections.length; i++) {
      const sec = g.sections[i]
      const upd = updates[sec.id]
      if (!upd) continue

      if (upd.mode === 'new') {
        const cleanName = (upd.customName || sec.customTypeName || sec.heading).trim()
        if (!cleanName) continue

        if (upd.resolved) {
          const alreadyExisted = taxonomy.allSectionTypes.some(
            t => t.toLowerCase() === cleanName.toLowerCase(),
          )

          let parentH1Name: string | undefined
          let anchorH1Name: string | undefined

          if (sec.level > 1) {
            // Find nearest preceding H1 in this grant's Table of Contents
            for (let j = i - 1; j >= 0; j--) {
              if (g.sections[j].level === 1) {
                parentH1Name = resolvedNameById.get(g.sections[j].id)
                break
              }
            }
          }
          else {
            // For a new H1, evaluate the uploaded file's H1s to find a known H1 to insert right under:
            // prefer nearest preceding known H1, otherwise first following known H1 in the file.
            const h1Pos = h1Entries.findIndex(e => e.index === i)
            for (let k = h1Pos - 1; k >= 0; k--) {
              if (taxonomy.findCategoryIndexByNameOrItem(h1Entries[k].name) >= 0) {
                anchorH1Name = h1Entries[k].name
                break
              }
            }
            if (!anchorH1Name) {
              for (let k = h1Pos + 1; k < h1Entries.length; k++) {
                if (taxonomy.findCategoryIndexByNameOrItem(h1Entries[k].name) >= 0) {
                  anchorH1Name = h1Entries[k].name
                  break
                }
              }
            }
          }

          const committed = taxonomy.addHierarchicalSectionType({
            name: cleanName,
            level: sec.level,
            parentH1Name,
            anchorH1Name,
          })

          if (!alreadyExisted && committed && !createdSet.has(committed.toLowerCase())) {
            createdSet.add(committed.toLowerCase())
            newlyCreatedCount += 1
          }
          sec.type = committed
          sec.customTypeName = committed
          sec.grouping = taxonomy.groupOfSectionType(committed)
          sec.resolved = true
        }
        else {
          sec.type = '__new'
          sec.customTypeName = cleanName
          sec.resolved = false
        }
      }
      else {
        const changed = sec.type.toLowerCase() !== upd.type.toLowerCase()
        sec.type = upd.type
        sec.customTypeName = undefined
        sec.grouping = taxonomy.groupOfSectionType(upd.type)
        sec.resolved = upd.resolved
        if (changed) {
          sec.manuallyMapped = true
          g.hasManualEdits = true
        }
      }
    }

    if (newlyCreatedCount > 0) {
      g.hasManualEdits = true
    }

    const { retired, reactivated } = templates.syncSectionLibraryForGrant(g, previousLabels)

    const remaining = reviewCount(g)
    reviewDrawerGrantId.value = null
    const notes: string[] = []
    if (newlyCreatedCount) {
      notes.push(`${newlyCreatedCount} new section ${newlyCreatedCount === 1 ? 'type' : 'types'} added`)
    }
    if (reactivated.length) {
      notes.push(`${reactivated.length} archived ${reactivated.length === 1 ? 'section' : 'sections'} reactivated`)
    }
    if (retired.length) {
      notes.push(`${retired.length} empty ${retired.length === 1 ? 'section' : 'sections'} retired`)
    }
    const suffix = notes.length ? ` (${notes.join(' · ')}).` : '.'
    notifications.push(
      remaining
        ? `Mappings saved. ${remaining} ${remaining === 1 ? 'section still needs' : 'sections still need'} review${suffix}`
        : `Mappings saved. All ${g.sections.length} sections confirmed and indexed${suffix}`,
      { kind: remaining ? 'info' : 'ok' },
    )
  }

  /**
   * Computes the exact impact of removing/archiving a grant before confirming:
   * counts active snippets and identifies every taxonomy section whose remaining
   * active snippet count drops to 0 (handling multi-snippet same-grant contributions
   * and cascading empty parent retirement).
   */
  function computeGrantRemovalImpact(grantId: string): GrantRemovalImpact | null {
    const templates = useTemplatesStore()
    const taxonomy = useTaxonomyStore()
    const g = grants.value.find(x => x.id === grantId && !x.archived)
    if (!g) return null

    const activeSections = (g.sections || []).filter(s => !s.archived)
    const pg = templates.pastGrants.find(p => p.id === g.id && !p.archived)

    const contribByLc = new Map<string, { label: string; count: number }>()
    let snippetCount = 0

    if (activeSections.length > 0) {
      snippetCount = activeSections.length
      for (const sec of activeSections) {
        const label = (sec.type && sec.type !== '__new' ? sec.type : (sec.customTypeName || sec.heading)).trim()
        if (!label) continue
        const key = label.toLowerCase()
        const prev = contribByLc.get(key)
        if (prev) prev.count += 1
        else contribByLc.set(key, { label, count: 1 })
      }
    }
    else if (pg?.sections?.length) {
      snippetCount = pg.sections.length
      for (const label of pg.sections) {
        const key = label.trim().toLowerCase()
        if (!key) continue
        const prev = contribByLc.get(key)
        if (prev) prev.count += 1
        else contribByLc.set(key, { label: label.trim(), count: 1 })
      }
    }

    const sectionsToRetire: string[] = []
    const retiredLc = new Set<string>()

    for (const [key, { label, count }] of contribByLc.entries()) {
      const entry = templates.sectionLibrary.find(e => e.title.toLowerCase() === key && !e.archived)
      if (!entry) continue
      if (entry.count - count <= 0) {
        sectionsToRetire.push(entry.title)
        retiredLc.add(key)
      }
    }

    // Check cascading empty parents in taxonomy.sectionTypeCategories
    for (const cat of taxonomy.sectionTypeCategories) {
      const remainingActiveItems = cat.items.filter((item) => {
        const itemLc = item.toLowerCase()
        const alreadyArchived = (cat.archivedItems || []).some(a => a.toLowerCase() === itemLc)
        return !alreadyArchived && !retiredLc.has(itemLc)
      })
      if (remainingActiveItems.length === 1) {
        const sole = remainingActiveItems[0]
        const entry = templates.sectionLibrary.find(e => e.title.toLowerCase() === sole.toLowerCase())
        if (entry && entry.count <= 0 && !retiredLc.has(sole.toLowerCase())) {
          retiredLc.add(sole.toLowerCase())
          sectionsToRetire.push(sole)
        }
      }
    }

    return {
      grantId: g.id,
      grantTitle: g.title,
      snippetCount,
      sectionsToRetire,
    }
  }

  /**
   * Soft-deletes/archives a historical grant and all its snippets, removes it from active
   * retrieval/template pools, and retires any section whose remaining active sample count drops to 0.
   */
  function archiveGrant(grantId: string): GrantRemovalImpact | null {
    const notifications = useNotificationsStore()
    const templates = useTemplatesStore()
    const proto = usePrototypeStore()
    const g = grants.value.find(x => x.id === grantId && !x.archived)
    if (!g) return null

    const impact = computeGrantRemovalImpact(grantId)
    proto.clearTimer(`ingest-${grantId}`)
    if (reviewDrawerGrantId.value === grantId) {
      reviewDrawerGrantId.value = null
    }

    g.ingest = null
    g.archived = true
    g.archivedAt = new Date().toISOString()
    if (g.sections) {
      for (const sec of g.sections) {
        sec.archived = true
      }
    }

    const retired = templates.archiveGrantFromLibrary(g)
    uploadedFiles.delete(grantId)

    const snippetNote = impact?.snippetCount
      ? ` ${impact.snippetCount} sample ${impact.snippetCount === 1 ? 'snippet' : 'snippets'} archived.`
      : ''
    const retireNote = retired.length
      ? ` ${retired.length} unique ${retired.length === 1 ? 'section' : 'sections'} retired.`
      : ''
    notifications.push(`Removed “${g.title}” from the library.${snippetNote}${retireNote}`)
    return impact
  }

  function removeGrant(grantId: string) {
    const confirm = useConfirmStore()
    const g = grants.value.find(x => x.id === grantId && !x.archived)
    if (!g || g.ingest) return

    const impact = computeGrantRemovalImpact(grantId)
    const snippetCount = impact?.snippetCount ?? 0
    const retired = impact?.sectionsToRetire ?? []

    const snippetClause = snippetCount > 0
      ? `archive ${snippetCount} sample ${snippetCount === 1 ? 'snippet' : 'snippets'}`
      : 'archive this grant record'

    let retireClause = ''
    if (retired.length > 0) {
      const preview = retired.slice(0, 3).join(', ')
      const more = retired.length > 3 ? ` +${retired.length - 3} more` : ''
      retireClause = ` and retire ${retired.length} unique ${retired.length === 1 ? 'section' : 'sections'} (${preview}${more}) that have no other active library samples`
    }

    confirm.ask(
      'Remove from library?',
      `Removing “${g.title}” will ${snippetClause}${retireClause}. Archived snippets will no longer appear in templates or retrieval; drafts that already used its text keep it.`,
      'Remove from library',
      () => {
        archiveGrant(grantId)
      },
      'danger',
    )
  }

  function ensureSampleGrant(phase: 'ingesting' | 'ingested' | 'review') {
    const preset = SAMPLE_UPLOAD_PRESETS[0]
    const proto = usePrototypeStore()
    const templates = useTemplatesStore()
    const notifications = useNotificationsStore()

    let g = grants.value.find(x => x.id === 'gr-sample')
    if (!g) {
      for (const existing of grants.value) existing.isFresh = false
      g = {
        id: 'gr-sample',
        title: preset.title,
        file: preset.fileName,
        ta: preset.canonicalTa,
        disease: preset.canonicalDisease,
        supporters: ['Supporter A', 'Supporter J'],
        formats: ['Educational Learning Pathway', 'Clinical Case Challenge Series'],
        status: 'Approved',
        date: 'Today',
        isFresh: true,
        newValues: 3,
      }
      grants.value.unshift(g)
    }

    if (phase === 'ingesting') {
      g.sections = null
      startIngestion(g.id, preset.sections, 2200)
      return
    }

    proto.clearTimer(`ingest-${g.id}`)
    g.ingest = null
    if (!g.sections) {
      g.sections = hydrateIngestedSections(g, preset.sections)
      templates.addFromIngestedGrant(g)
    }

    if (phase === 'review') {
      openReviewDrawer(g.id)
    }
    else {
      notifications.pushAsyncNotification({
        title: 'Grant ingested',
        message: buildIngestionNotificationCopy(g),
        kind: 'ok',
        ms: 9000,
        action: {
          label: 'Review sections',
          kind: 'review-grant',
          grantId: g.id,
        },
      })
    }
  }

  return {
    grants,
    activeGrants,
    uploadDialogOpen,
    uploadInitialScenario,
    uploadInitialPresetId,
    reviewDrawerGrantId,
    loadFromSnapshot,
    toSnapshot,
    reviewCount,
    autoMatchedCount,
    buildIngestionNotificationCopy,
    openUploadDialog,
    closeUploadDialog,
    openReviewDrawer,
    openReviewDrawerCrossTab,
    closeReviewDrawer,
    ingestGrant,
    reindexGrant,
    downloadGrantDocx,
    computeGrantRemovalImpact,
    archiveGrant,
    saveSectionMappings,
    removeGrant,
    ensureSampleGrant,
  }
})
