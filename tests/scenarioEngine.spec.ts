import { beforeEach, describe, expect, it, vi } from 'vitest'
import { computed, ref } from 'vue'
import { createPinia, defineStore, setActivePinia } from 'pinia'
import type { SectionMappingUpdate, TemplateSection } from '~/types/grantWriter'
import { createEmptyScenarioSeed } from '~/data/seedEmpty'
import { MASTER_COMPONENTS, SAMPLE_UPLOAD_PRESETS } from '~/data/sampleUploads'

// Expose Nuxt auto-imports to Pinia stores during Vitest execution
Object.assign(globalThis, { defineStore, ref, computed })

const { useTaxonomyStore } = await import('~/stores/taxonomy')
const { usePrototypeStore } = await import('~/stores/prototype')
const { useNotificationsStore } = await import('~/stores/notifications')
const { useConfirmStore } = await import('~/stores/confirm')
const { useTemplatesStore, createEmptyTagFilters } = await import('~/stores/templates')
const { useDraftsStore } = await import('~/stores/drafts')
const { useLibraryStore } = await import('~/stores/library')

Object.assign(globalThis, {
  useTaxonomyStore,
  usePrototypeStore,
  useNotificationsStore,
  useConfirmStore,
  useTemplatesStore,
  useDraftsStore,
  useLibraryStore,
})

describe('Day-0 Seed, Dynamic Section Learning, Bell Notifications & In-Memory State', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
  })

  it('starts Day 0 with 0 section types while keeping 23 master program components', () => {
    const empty = createEmptyScenarioSeed()
    expect(empty.grants).toHaveLength(0)
    expect(empty.templates).toHaveLength(0)
    expect(empty.drafts).toHaveLength(0)
    expect(empty.taxonomy.therapeuticAreas).toHaveLength(0)
    expect(empty.taxonomy.sectionTypeCategories).toHaveLength(0)
    expect(MASTER_COMPONENTS.length).toBe(23)
  })

  it('flags 100% of Day-0 Upload #1 sections as Needs review, propagates custom renames, and matches Upload #2 dynamically', () => {
    vi.useFakeTimers()
    const proto = usePrototypeStore()
    const taxonomy = useTaxonomyStore()
    const library = useLibraryStore()
    const templates = useTemplatesStore()
    const notifications = useNotificationsStore()

    proto.initScenario('empty')
    expect(taxonomy.allSectionTypes).toHaveLength(0)

    // Upload #1 (HR-MDS) on Day 0
    const preset1 = SAMPLE_UPLOAD_PRESETS[0]
    const grant1 = library.ingestGrant({
      title: preset1.title,
      file: preset1.fileName,
      ta: preset1.canonicalTa,
      disease: preset1.canonicalDisease,
      formats: preset1.rawFormats.map(f => f.canonical),
      supporters: preset1.rawSupporters.map(s => s.canonical),
      status: preset1.status,
      newValues: 4,
      sections: preset1.sections,
    }, 100)

    // Advance 4 ingestion stages
    vi.advanceTimersByTime(500)

    expect(grant1.ingest).toBeNull()
    expect(grant1.sections).toHaveLength(preset1.sections.length)
    expect(library.reviewCount(grant1)).toBe(preset1.sections.length)
    expect(library.autoMatchedCount(grant1)).toBe(0)

    // Bell notification records 0 auto-matched + N new sections need review & naming
    expect(notifications.feed).toHaveLength(1)
    expect(notifications.unreadCount).toBe(1)
    expect(notifications.feed[0].message).toContain('0 auto-matched')
    expect(notifications.feed[0].message).toContain(`${preset1.sections.length} new sections need review & naming`)

    // User renames "Barriers to Timely HMA Initiation" -> "Clinical Practice Barriers" and saves all mappings
    const updates: Record<string, SectionMappingUpdate> = {}
    for (const sec of grant1.sections!) {
      const renamed = sec.heading === 'Barriers to Timely HMA Initiation'
        ? 'Clinical Practice Barriers'
        : sec.heading
      updates[sec.id] = {
        mode: 'new',
        type: '__new',
        customName: renamed,
        category: sec.grouping,
        resolved: true,
      }
    }
    library.saveSectionMappings(grant1.id, updates)

    expect(library.reviewCount(grant1)).toBe(0)
    expect(taxonomy.allSectionTypes).toContain('Clinical Practice Barriers')
    expect(templates.sectionLibrary.some(e => e.title === 'Clinical Practice Barriers')).toBe(true)

    // Verify H1/H2/H3 Table-of-Contents hierarchy: H2 "Clinical Practice Barriers" is grouped under its parent H1 "Statement of Need"
    const stmtNeedGroup = taxonomy.sectionTypeCategories.find(c => c.name === 'Statement of Need')
    expect(stmtNeedGroup?.items).toContain('Clinical Practice Barriers')

    // Upload #2 (AML QI) now dynamically matches against Upload #1's saved section types
    const preset2 = SAMPLE_UPLOAD_PRESETS[1]
    const grant2 = library.ingestGrant({
      title: preset2.title,
      file: preset2.fileName,
      ta: preset2.canonicalTa,
      disease: preset2.canonicalDisease,
      formats: preset2.rawFormats.map(f => f.canonical),
      supporters: preset2.rawSupporters.map(s => s.canonical),
      status: preset2.status,
      newValues: 1,
      sections: preset2.sections,
    }, 100)

    vi.advanceTimersByTime(500)

    expect(library.autoMatchedCount(grant2)).toBeGreaterThan(0)
    expect(library.reviewCount(grant2)).toBeGreaterThan(0)
    expect(notifications.feed).toHaveLength(2)
    expect(notifications.unreadCount).toBe(2)

    // Save Grant #2's new H1 ("Quality Improvement Methodology") and new H3 ("MRD Turnaround & Transplant Referral Delays")
    const updates2: Record<string, SectionMappingUpdate> = {}
    for (const sec of grant2.sections!) {
      updates2[sec.id] = sec.type === '__new'
        ? { mode: 'new', type: '__new', customName: sec.heading, resolved: true }
        : { mode: 'existing', type: sec.type, resolved: true }
    }
    library.saveSectionMappings(grant2.id, updates2)

    // New H3 under known H1 ("Statement of Need") is placed under that H1
    const updatedStmtNeed = taxonomy.sectionTypeCategories.find(c => c.name === 'Statement of Need')
    expect(updatedStmtNeed?.items).toContain('MRD Turnaround & Transplant Referral Delays')

    // New H1 ("Quality Improvement Methodology") is inserted right after its preceding known H1 ("Learning Objectives")
    const loIdx = taxonomy.sectionTypeCategories.findIndex(c => c.name === 'Learning Objectives')
    const qiIdx = taxonomy.sectionTypeCategories.findIndex(c => c.name === 'Quality Improvement Methodology')
    expect(loIdx).toBeGreaterThanOrEqual(0)
    expect(qiIdx).toBe(loIdx + 1)

    // Bell markRead / markAllRead / clearFeed
    notifications.markRead(notifications.feed[0].id)
    expect(notifications.unreadCount).toBe(1)
    notifications.markAllRead()
    expect(notifications.unreadCount).toBe(0)

    // Reset restores clean in-memory Day-0 baseline (grants, section types, and bell feed cleared)
    proto.resetCurrentScenario()
    expect(library.grants).toHaveLength(0)
    expect(taxonomy.allSectionTypes).toHaveLength(0)
    expect(notifications.feed).toHaveLength(0)
    expect(notifications.unreadCount).toBe(0)

    vi.useRealTimers()
  })

  it('cancels all registered async timers on scenario switch/reset', () => {
    vi.useFakeTimers()
    const proto = usePrototypeStore()
    const spy = vi.fn()

    proto.registerTimeout('test-timeout', 500, spy)
    proto.registerInterval('test-interval', 100, spy)
    proto.cancelAllTimers()

    vi.advanceTimersByTime(2000)
    expect(spy).not.toHaveBeenCalled()
    vi.useRealTimers()
  })
})

describe('Template Builder Canonical Section Library, Per-Section Retrieval & Fallback', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
  })

  it('deduplicates canonical sections globally without TA/disease pre-filtering', () => {
    const proto = usePrototypeStore()
    const templates = useTemplatesStore()
    proto.initScenario('full')

    const initialCount = templates.sectionLibrary.length
    const execBefore = templates.sectionLibrary.find(e => e.title === 'Executive Summary')
    expect(execBefore).toBeDefined()
    const beforeSamples = execBefore!.count

    // Adding another Executive Summary increments corpus count rather than duplicating the canonical entry
    templates.ensureSectionLibraryEntry('executive summary', 1)
    expect(templates.sectionLibrary).toHaveLength(initialCount)
    expect(templates.sectionLibrary.find(e => e.title === 'Executive Summary')?.count).toBe(beforeSamples + 1)
  })

  it('computes section-aware passage counts for unfiltered, filtered, and conflicting 0-match combinations', () => {
    const proto = usePrototypeStore()
    const templates = useTemplatesStore()
    proto.initScenario('full')

    const unfiltered = templates.estimatePassagesForSection('Executive Summary', createEmptyTagFilters())
    expect(unfiltered.isUnfiltered).toBe(true)
    expect(unfiltered.passages).toBe(58)

    const filteredOncology = templates.estimatePassagesForSection('Executive Summary', {
      ...createEmptyTagFilters(),
      ta: ['Oncology'],
    })
    expect(filteredOncology.isUnfiltered).toBe(false)
    expect(filteredOncology.passages).toBeGreaterThan(0)
    expect(filteredOncology.passages).toBeLessThan(unfiltered.passages)

    const conflicting = templates.estimatePassagesForSection('Executive Summary', {
      ...createEmptyTagFilters(),
      ta: ['Cardiology'],
      disease: ['HIV'],
    })
    expect(conflicting.passages).toBe(0)
    expect(conflicting.grants).toBe(0)
  })

  it('applies 3-tier fallback in resolveSectionRetrieval when matchDraftContext hits a rare/new disease', () => {
    const proto = usePrototypeStore()
    const templates = useTemplatesStore()
    proto.initScenario('full')

    const dynamicSection: TemplateSection = {
      id: 'dyn1',
      title: 'Executive Summary',
      rule: 'ai',
      prompt: 'Draft executive summary for {Disease State}',
      note: '',
      required: true,
      lockEdit: false,
      level: 1,
      filters: null,
      matchDraftContext: true,
      grantId: null,
    }

    // Tier 1: Exact match (Oncology + AML exists)
    const exact = templates.resolveSectionRetrieval(dynamicSection, { ta: 'Oncology', disease: 'AML' })
    expect(exact.tier).toBe('exact')
    expect(exact.passages).toBeGreaterThan(0)
    expect(exact.fallbackNote).toBeUndefined()

    // Tier 2: Rare disease within existing TA -> widens to TA
    const taFallback = templates.resolveSectionRetrieval(dynamicSection, { ta: 'Oncology', disease: 'Ultra-Rare Sarcoma' })
    expect(taFallback.tier).toBe('ta-fallback')
    expect(taFallback.passages).toBeGreaterThan(0)
    expect(taFallback.fallbackNote).toContain('broadened to Oncology')

    // Tier 3: Brand-new TA + rare disease -> widens to all structural samples
    const structuralFallback = templates.resolveSectionRetrieval(dynamicSection, { ta: 'Dermatology', disease: 'Rare Pemphigus' })
    expect(structuralFallback.tier).toBe('structural-fallback')
    expect(structuralFallback.passages).toBe(58)
    expect(structuralFallback.fallbackNote).toContain('structural samples')
  })

  it('saves templates with name + optional description, isolates duplicate section filters, and strips hidden AI filters from non-AI rules', () => {
    const proto = usePrototypeStore()
    const templates = useTemplatesStore()
    proto.initScenario('full')

    const saved = templates.saveTemplate({
      id: null,
      isNew: true,
      name: 'Hybrid Multi-Area QI',
      description: 'Reusable structure with independent per-section filters.',
      sections: [
        {
          id: 'dup1',
          title: 'Executive Summary',
          rule: 'ai',
          prompt: 'HIV summary',
          note: '',
          required: true,
          lockEdit: false,
          level: 1,
          filters: { ta: ['Infectious Disease'], disease: ['HIV'] },
          matchDraftContext: false,
          grantId: null,
        },
        {
          id: 'dup2',
          title: 'Executive Summary',
          rule: 'ai',
          prompt: 'Cardiology summary',
          note: '',
          required: true,
          lockEdit: false,
          level: 1,
          filters: { ta: ['Cardiology'] },
          matchDraftContext: false,
          grantId: null,
        },
        {
          id: 'blk1',
          title: 'References',
          rule: 'blank',
          prompt: '',
          note: 'Add citations',
          required: false,
          lockEdit: false,
          level: 1,
          filters: { ta: ['Oncology'] },
          matchDraftContext: true,
          grantId: null,
        },
      ],
    })

    expect(saved.name).toBe('Hybrid Multi-Area QI')
    expect(saved.description).toBe('Reusable structure with independent per-section filters.')
    expect(saved.sections?.[0].filters?.disease).toEqual(['HIV'])
    expect(saved.sections?.[1].filters?.ta).toEqual(['Cardiology'])
    expect(saved.sections?.[1].filters?.disease).toEqual([])
    // Non-AI blank section has filters and matchDraftContext stripped
    expect(saved.sections?.[2].filters).toBeNull()
    expect(saved.sections?.[2].matchDraftContext).toBe(false)
  })
})
