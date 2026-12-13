import type {
  ConfiguredSectionRule,
  GrantRecord,
  PastGrantMatch,
  SectionLibraryEntry,
  SectionPassageEstimate,
  SectionRetrievalResolution,
  SectionRule,
  TagDim,
  TemplateCounts,
  TemplateRecord,
  TemplateSection,
} from '~/types/grantWriter'
import { TEMPLATE_PRESETS } from '~/data/seedFull'

const ALL_DIMS: TagDim[] = ['ta', 'disease', 'component', 'supporter', 'partner']

export function createEmptyTagFilters(): Record<TagDim, string[]> {
  return {
    ta: [],
    disease: [],
    component: [],
    supporter: [],
    partner: [],
  }
}

export function normalizeTagFilters(
  filters?: Partial<Record<TagDim, string[]>> | null,
): Record<TagDim, string[]> {
  const empty = createEmptyTagFilters()
  if (!filters) return empty
  return {
    ta: [...(filters.ta || [])],
    disease: [...(filters.disease || [])],
    component: [...(filters.component || [])],
    supporter: [...(filters.supporter || [])],
    partner: [...(filters.partner || [])],
  }
}

export function hasActiveTagFilters(filters: Record<TagDim, string[]>): boolean {
  return ALL_DIMS.some(dim => (filters[dim] || []).length > 0)
}

function sanitizeSectionForSave(sec: TemplateSection): TemplateSection {
  const copy = structuredClone(sec)
  if (copy.rule === 'blank' || copy.rule === 'unset') {
    copy.filters = null
    copy.matchDraftContext = false
    copy.grantId = null
  }
  else if (copy.rule === 'latest' || copy.rule === 'specific') {
    copy.matchDraftContext = false
    if (copy.rule === 'latest') copy.grantId = null
    const norm = normalizeTagFilters(copy.filters)
    copy.filters = hasActiveTagFilters(norm) ? norm : null
  }
  else {
    // AI Draft
    copy.grantId = null
    const norm = normalizeTagFilters(copy.filters)
    if (copy.matchDraftContext) {
      norm.ta = []
      norm.disease = []
    }
    copy.filters = hasActiveTagFilters(norm) ? norm : null
  }
  return copy
}

export const useTemplatesStore = defineStore('templates', () => {
  const templates = ref<TemplateRecord[]>([])
  const sectionLibrary = ref<SectionLibraryEntry[]>([])
  const pastGrants = ref<PastGrantMatch[]>([])
  const pastGrantText = ref<Record<string, Record<string, string>>>({})

  function loadFromSnapshot(payload: {
    templates: TemplateRecord[]
    sectionLibrary: SectionLibraryEntry[]
    pastGrants: PastGrantMatch[]
    pastGrantText: Record<string, Record<string, string>>
  }) {
    templates.value = structuredClone(payload.templates)
    sectionLibrary.value = structuredClone(payload.sectionLibrary)
    pastGrants.value = structuredClone(payload.pastGrants)
    pastGrantText.value = structuredClone(payload.pastGrantText)
  }

  function toSnapshot() {
    return {
      templates: structuredClone(templates.value),
      sectionLibrary: structuredClone(sectionLibrary.value),
      pastGrants: structuredClone(pastGrants.value),
      pastGrantText: structuredClone(pastGrantText.value),
    }
  }

  function sectionsForTemplate(tpl: TemplateRecord): TemplateSection[] {
    if (tpl.sections && tpl.sections.length) return structuredClone(tpl.sections)
    if (tpl.preset && TEMPLATE_PRESETS[tpl.preset]) return structuredClone(TEMPLATE_PRESETS[tpl.preset])
    return structuredClone(TEMPLATE_PRESETS['oncology-qi'])
  }

  function templateCounts(tpl: TemplateRecord): TemplateCounts {
    const secs = tpl.sections || (tpl.preset ? TEMPLATE_PRESETS[tpl.preset] : null)
    if (!secs) return tpl.counts ?? { sections: 0, ai: 0, bp: 0, blank: 0 }
    const count = (r: SectionRule) => secs.filter(s => s.rule === r).length
    return {
      sections: secs.length,
      ai: count('ai'),
      bp: count('latest') + count('specific'),
      blank: count('blank'),
    }
  }

  function duplicateTemplate(id: string) {
    const notifications = useNotificationsStore()
    const idx = templates.value.findIndex(t => t.id === id)
    if (idx < 0) return
    const src = templates.value[idx]
    const copy: TemplateRecord = {
      ...structuredClone(src),
      id: `${src.id}-c${Date.now()}`,
      name: `${src.name} (Copy)`,
      updated: 'Today',
      by: 'L. Sanchez',
      fresh: true,
      sections: sectionsForTemplate(src),
    }
    templates.value.splice(idx + 1, 0, copy)
    notifications.push(`Duplicated as “${copy.name}”`)
  }

  function deleteTemplate(id: string) {
    const confirm = useConfirmStore()
    const notifications = useNotificationsStore()
    const target = templates.value.find(t => t.id === id)
    if (!target) return
    confirm.ask(
      'Delete template?',
      `“${target.name}” will be removed. Drafts already created from it keep their sections.`,
      'Delete',
      () => {
        templates.value = templates.value.filter(t => t.id !== id)
        notifications.push(`Deleted “${target.name}”`)
      },
    )
  }

  function saveTemplate(payload: {
    id: string | null
    isNew: boolean
    name: string
    description?: string
    sections: TemplateSection[]
  }): TemplateRecord {
    const cleanSections = payload.sections.map(sanitizeSectionForSave)
    const cleanDesc = (payload.description || '').trim()
    let existing = payload.id ? templates.value.find(t => t.id === payload.id) : undefined
    if (!existing) {
      existing = {
        id: `t-${Date.now()}`,
        name: payload.name,
        description: cleanDesc || undefined,
        updated: 'Today',
        by: 'L. Sanchez',
        fresh: true,
        sections: cleanSections,
      }
      templates.value.unshift(existing)
    }
    else {
      existing.name = payload.name
      existing.description = cleanDesc || undefined
      existing.updated = 'Today'
      existing.sections = cleanSections
    }
    return existing
  }

  function defaultRuleForHeading(title: string): ConfiguredSectionRule {
    if (/references|faculty|budget|cover/i.test(title)) return 'blank'
    if (/prime|accreditation|evaluation|outcomes/i.test(title)) return 'latest'
    return 'ai'
  }

  function ensureSectionLibraryEntry(
    title: string,
    level: 1 | 2 | 3,
    defaultRule?: ConfiguredSectionRule,
    grouping?: string,
  ) {
    const clean = title.trim()
    if (!clean || clean === '__new') return
    const existing = sectionLibrary.value.find(e => e.title.toLowerCase() === clean.toLowerCase())
    if (existing) {
      existing.count += 1
      if (grouping && !existing.grouping) {
        existing.grouping = grouping
      }
      return
    }
    sectionLibrary.value.push({
      title: clean,
      level,
      rule: defaultRule ?? defaultRuleForHeading(clean),
      count: 1,
      grouping,
    })
  }

  function decrementSectionLibraryEntry(title: string) {
    const clean = title.trim()
    if (!clean || clean === '__new') return
    const idx = sectionLibrary.value.findIndex(e => e.title.toLowerCase() === clean.toLowerCase())
    if (idx < 0) return
    sectionLibrary.value[idx].count -= 1
    if (sectionLibrary.value[idx].count <= 0) {
      sectionLibrary.value.splice(idx, 1)
    }
  }

  /** Called when a grant completes 4-stage ingestion (powers live Day-0 -> Day-1 transition). */
  function addFromIngestedGrant(grant: GrantRecord) {
    const nowSort = Number(new Date().toISOString().slice(0, 10).replace(/-/g, ''))
    const resolvedTitles: string[] = []
    const sectionMap: Record<string, string> = {}

    for (const sec of grant.sections || []) {
      const effectiveTitle = sec.type && sec.type !== '__new'
        ? sec.type
        : (sec.customTypeName || sec.heading)
      if (!resolvedTitles.some(t => t.toLowerCase() === effectiveTitle.toLowerCase())) {
        resolvedTitles.push(effectiveTitle)
      }
      ensureSectionLibraryEntry(effectiveTitle, sec.level, undefined, sec.grouping)
      sectionMap[sec.heading.toLowerCase()] = sec.excerpt
      sectionMap[effectiveTitle.toLowerCase()] = sec.excerpt
    }

    const existingGrant = pastGrants.value.find(g => g.id === grant.id)
    if (!existingGrant) {
      pastGrants.value.unshift({
        id: grant.id,
        title: grant.title,
        month: 'Today',
        date: 'Today',
        sort: nowSort + 1,
        status: grant.status,
        ta: [grant.ta],
        disease: [grant.disease],
        component: grant.formats.length ? [...grant.formats] : [],
        supporter: [...grant.supporters],
        partner: [],
        sections: resolvedTitles,
      })
    }
    else {
      existingGrant.sections = resolvedTitles
    }

    pastGrantText.value[grant.id] = sectionMap
  }

  /**
   * Synchronizes sectionLibrary, pastGrants.sections, and pastGrantText after a user confirms
   * or renames section types in SectionReviewDrawer so Template Builder reflects changes immediately.
   */
  function syncSectionLibraryForGrant(grant: GrantRecord, previousLabels: string[]) {
    const newLabels = (grant.sections || []).map(sec =>
      sec.type && sec.type !== '__new' ? sec.type : (sec.customTypeName || sec.heading),
    )

    for (let i = 0; i < Math.max(previousLabels.length, newLabels.length); i++) {
      const prev = previousLabels[i] || ''
      const next = newLabels[i] || ''
      if (prev.toLowerCase() !== next.toLowerCase()) {
        if (prev) decrementSectionLibraryEntry(prev)
        const sec = grant.sections?.[i]
        if (next && sec) {
          ensureSectionLibraryEntry(next, sec.level, undefined, sec.grouping)
        }
      }
    }

    const resolvedTitles: string[] = []
    const sectionMap: Record<string, string> = {}
    for (const sec of grant.sections || []) {
      const effectiveTitle = sec.type && sec.type !== '__new'
        ? sec.type
        : (sec.customTypeName || sec.heading)
      if (!resolvedTitles.some(t => t.toLowerCase() === effectiveTitle.toLowerCase())) {
        resolvedTitles.push(effectiveTitle)
      }
      sectionMap[sec.heading.toLowerCase()] = sec.excerpt
      sectionMap[effectiveTitle.toLowerCase()] = sec.excerpt
    }

    const pg = pastGrants.value.find(g => g.id === grant.id)
    if (pg) {
      pg.sections = resolvedTitles
    }
    pastGrantText.value[grant.id] = sectionMap
  }

  function grantHasSection(grant: PastGrantMatch, sectionTitle: string): boolean {
    const needle = sectionTitle.trim().toLowerCase()
    if (!needle) return true
    if (!grant.sections || grant.sections.length === 0) return true
    return grant.sections.some(s => s.toLowerCase() === needle)
  }

  function matchPastGrants(filters: Record<TagDim, string[]>): PastGrantMatch[] {
    return pastGrants.value
      .filter(g =>
        ALL_DIMS.every((k) => {
          const sel = filters[k] || []
          return !sel.length || sel.some(v => (g[k] || []).includes(v))
        }),
      )
      .sort((a, b) => b.sort - a.sort)
  }

  function matchPastGrantsForSection(
    sectionTitle: string,
    filters: Record<TagDim, string[]>,
  ): PastGrantMatch[] {
    const tagMatched = matchPastGrants(filters)
    if (!sectionTitle.trim()) return tagMatched
    const withSection = tagMatched.filter(g => grantHasSection(g, sectionTitle))
    return withSection
  }

  function estimatePassagesForSection(
    sectionTitle: string,
    filters: Record<TagDim, string[]>,
  ): SectionPassageEstimate {
    const unfiltered = !hasActiveTagFilters(filters)
    if (pastGrants.value.length === 0) {
      return { passages: 0, grants: 0, isUnfiltered: unfiltered }
    }

    const cleanTitle = sectionTitle.trim().toLowerCase()
    const entry = sectionLibrary.value.find(e => e.title.toLowerCase() === cleanTitle)
    const grantsWithSection = pastGrants.value.filter(g => grantHasSection(g, sectionTitle))
    const corpusCount = entry?.count ?? grantsWithSection.length

    if (unfiltered) {
      return {
        passages: corpusCount,
        grants: corpusCount,
        isUnfiltered: true,
      }
    }

    const matched = matchPastGrantsForSection(sectionTitle, filters)
    if (matched.length === 0) {
      return { passages: 0, grants: 0, isUnfiltered: false }
    }

    if (corpusCount <= pastGrants.value.length) {
      return {
        passages: matched.length,
        grants: matched.length,
        isUnfiltered: false,
      }
    }

    const denom = Math.max(1, grantsWithSection.length)
    const ratio = matched.length / denom
    const scaled = Math.max(matched.length, Math.min(corpusCount, Math.round(corpusCount * ratio)))
    return {
      passages: scaled,
      grants: scaled,
      isUnfiltered: false,
    }
  }

  function resolveSectionRetrieval(
    section: TemplateSection,
    draftContext: { ta: string; disease: string },
  ): SectionRetrievalResolution {
    if (pastGrants.value.length === 0) {
      return {
        passages: 0,
        grants: 0,
        tier: 'none',
        fallbackNote: '0 historical grants in library — grounded in Core Concept only.',
      }
    }

    const base = normalizeTagFilters(section.filters)

    if (section.matchDraftContext) {
      const pinnedOther: Record<TagDim, string[]> = {
        ta: [],
        disease: [],
        component: base.component,
        supporter: base.supporter,
        partner: base.partner,
      }

      // Tier 1: Exact Draft TA + Draft Disease (+ pinned component/supporter/partner)
      const tier1Filters: Record<TagDim, string[]> = {
        ...pinnedOther,
        ta: draftContext.ta ? [draftContext.ta] : [],
        disease: draftContext.disease ? [draftContext.disease] : [],
      }
      const est1 = estimatePassagesForSection(section.title, tier1Filters)
      if (est1.passages > 0) {
        return { passages: est1.passages, grants: est1.grants, tier: 'exact' }
      }

      // Tier 2: Widen to Draft TA only (e.g., brand-new rare disease state)
      if (draftContext.ta) {
        const tier2Filters: Record<TagDim, string[]> = {
          ...pinnedOther,
          ta: [draftContext.ta],
          disease: [],
        }
        const est2 = estimatePassagesForSection(section.title, tier2Filters)
        if (est2.passages > 0) {
          return {
            passages: est2.passages,
            grants: est2.grants,
            tier: 'ta-fallback',
            fallbackNote: `No exact ${draftContext.disease || 'disease'} samples yet — broadened to ${draftContext.ta} passages`,
          }
        }
      }

      // Tier 3: Fall back to all canonical structural samples for this section
      const est3 = estimatePassagesForSection(section.title, createEmptyTagFilters())
      return {
        passages: est3.passages,
        grants: est3.grants,
        tier: 'structural-fallback',
        fallbackNote: `No exact ${draftContext.ta}${draftContext.disease ? ` · ${draftContext.disease}` : ''} samples yet — broadened to all ${section.title} structural samples`,
      }
    }

    const est = estimatePassagesForSection(section.title, base)
    if (est.passages > 0) {
      return {
        passages: est.passages,
        grants: est.grants,
        tier: est.isUnfiltered ? 'unfiltered' : 'exact',
      }
    }

    const estFallback = estimatePassagesForSection(section.title, createEmptyTagFilters())
    return {
      passages: estFallback.passages,
      grants: estFallback.grants,
      tier: 'structural-fallback',
      fallbackNote: `Pinned filters matched 0 grants — broadened to all ${section.title} structural samples`,
    }
  }

  function derivedScopeForTemplate(tpl: TemplateRecord): {
    tas: string[]
    diseases: string[]
    hasMatchDraftContext: boolean
  } {
    const secs = tpl.sections || (tpl.preset ? TEMPLATE_PRESETS[tpl.preset] : [])
    const tas = new Set<string>()
    const diseases = new Set<string>()
    let hasMatchDraftContext = false
    for (const s of secs) {
      if (s.rule === 'ai' && s.matchDraftContext) {
        hasMatchDraftContext = true
      }
      if (s.rule !== 'blank' && s.filters) {
        for (const t of s.filters.ta || []) tas.add(t)
        for (const d of s.filters.disease || []) diseases.add(d)
      }
    }
    return {
      tas: Array.from(tas),
      diseases: Array.from(diseases),
      hasMatchDraftContext,
    }
  }

  return {
    templates,
    sectionLibrary,
    pastGrants,
    pastGrantText,
    loadFromSnapshot,
    toSnapshot,
    sectionsForTemplate,
    templateCounts,
    duplicateTemplate,
    deleteTemplate,
    saveTemplate,
    ensureSectionLibraryEntry,
    addFromIngestedGrant,
    syncSectionLibraryForGrant,
    matchPastGrants,
    matchPastGrantsForSection,
    estimatePassagesForSection,
    resolveSectionRetrieval,
    derivedScopeForTemplate,
  }
})
