import type { SectionTypeCategory, SectionTypeOption, TaxonomyState } from '~/types/grantWriter'

function lc(v: string): string {
  return (v || '').trim().toLowerCase()
}

export const useTaxonomyStore = defineStore('taxonomy', () => {
  const therapeuticAreas = ref<string[]>([])
  const diseaseStates = ref<Record<string, string[]>>({})
  const programFormats = ref<string[]>([])
  const supporters = ref<string[]>([])
  const partners = ref<string[]>([])
  const extraBannedTerms = ref<string[]>(['Hematologic Oncology', 'Hematology', 'MDS', 'HBV', 'HCV'])
  const recentlyAdded = ref<string[]>([])
  const sectionTypeCategories = ref<SectionTypeCategory[]>([])

  const allDiseases = computed<string[]>(() => {
    const set = new Set<string>()
    for (const list of Object.values(diseaseStates.value)) {
      for (const d of list) set.add(d)
    }
    return Array.from(set)
  })

  function isItemArchived(cat: SectionTypeCategory, item: string): boolean {
    if (!cat.archivedItems?.length) return false
    const needle = lc(item)
    return cat.archivedItems.some(a => lc(a) === needle)
  }

  const allSectionTypes = computed<string[]>(() => {
    const list: string[] = []
    for (const cat of sectionTypeCategories.value) {
      for (const item of cat.items) {
        if (isItemArchived(cat, item)) continue
        if (!list.some(existing => lc(existing) === lc(item))) {
          list.push(item)
        }
      }
    }
    return list
  })

  const sectionTypeOptions = computed<SectionTypeOption[]>(() => {
    const list: SectionTypeOption[] = []
    const seen = new Set<string>()
    for (const cat of sectionTypeCategories.value) {
      cat.items.forEach((item, idx) => {
        if (isItemArchived(cat, item)) return
        const key = lc(item)
        if (!key || seen.has(key)) return
        seen.add(key)
        const level: 1 | 2 | 3 = cat.itemLevels?.[item]
          ?? (idx === 0 || lc(item) === lc(cat.name) ? 1 : 2)
        const indent = level === 1 ? '' : level === 2 ? '\u00A0\u00A0\u00A0' : '\u00A0\u00A0\u00A0\u00A0\u00A0\u00A0'
        list.push({
          value: item,
          label: `${indent}H${level} · ${item}`,
          level,
        })
      })
    }
    return list
  })

  function loadFromSnapshot(data: TaxonomyState) {
    therapeuticAreas.value = [...data.therapeuticAreas]
    diseaseStates.value = structuredClone(data.diseaseStates)
    programFormats.value = [...data.programFormats]
    supporters.value = [...data.supporters]
    partners.value = [...data.partners]
    extraBannedTerms.value = [...data.extraBannedTerms]
    recentlyAdded.value = [...data.recentlyAdded]
    sectionTypeCategories.value = structuredClone(data.sectionTypeCategories)
  }

  function toSnapshot(): TaxonomyState {
    return {
      therapeuticAreas: [...therapeuticAreas.value],
      diseaseStates: structuredClone(diseaseStates.value),
      programFormats: [...programFormats.value],
      supporters: [...supporters.value],
      partners: [...partners.value],
      extraBannedTerms: [...extraBannedTerms.value],
      recentlyAdded: [...recentlyAdded.value],
      sectionTypeCategories: structuredClone(sectionTypeCategories.value),
    }
  }

  function groupOfSectionType(sectionType: string): string {
    const cat = sectionTypeCategories.value.find(c =>
      lc(c.name) === lc(sectionType) || c.items.some(item => lc(item) === lc(sectionType)),
    )
    return cat ? cat.name : sectionType
  }

  function findCategoryIndexByNameOrItem(name: string): number {
    const needle = lc(name)
    if (!needle) return -1
    return sectionTypeCategories.value.findIndex(
      c => lc(c.name) === needle || c.items.some(item => lc(item) === needle),
    )
  }

  /**
   * Soft-retires a section type by adding it to `cat.archivedItems` while preserving
   * the parent category and `itemLevels` metadata for snapshot safety and clean reactivation.
   */
  function retireSectionType(name: string): boolean {
    const needle = lc(name)
    if (!needle) return false
    let retired = false
    for (const cat of sectionTypeCategories.value) {
      const match = cat.items.find(item => lc(item) === needle)
      if (!match) continue
      if (!isItemArchived(cat, match)) {
        cat.archivedItems = [...(cat.archivedItems || []), match]
        retired = true
      }
    }
    return retired
  }

  /**
   * Reactivates a previously retired section type in place, preserving its original
   * category and updating `itemLevels` if a level is provided.
   */
  function reactivateSectionType(name: string, level?: 1 | 2 | 3): string | null {
    const needle = lc(name)
    if (!needle) return null
    for (const cat of sectionTypeCategories.value) {
      const match = cat.items.find(item => lc(item) === needle)
      if (!match) continue
      if (cat.archivedItems?.length) {
        cat.archivedItems = cat.archivedItems.filter(a => lc(a) !== needle)
      }
      if (level) {
        cat.itemLevels = { ...(cat.itemLevels || {}), [match]: level }
      }
      return match
    }
    return null
  }

  /**
   * Adds a new section type into the hierarchical Table-of-Contents structure:
   * - If the name matches an existing (active or archived) section type, reactivates it in place.
   * - H1 (level 1): creates a new top-level H1 group, inserted right after `anchorH1Name`
   *   if a known H1 exists in the uploaded file, or appended in TOC order otherwise.
   * - H2/H3 (level > 1): adds the section under its parent H1 group.
   */
  function addHierarchicalSectionType(payload: {
    name: string
    level: 1 | 2 | 3
    parentH1Name?: string
    anchorH1Name?: string
  }): string {
    const clean = payload.name.trim()
    if (!clean) return ''

    // Return existing canonical name if already present (reactivating if archived)
    for (const cat of sectionTypeCategories.value) {
      const match = cat.items.find(item => lc(item) === lc(clean))
      if (match) {
        if (isItemArchived(cat, match)) {
          cat.archivedItems = (cat.archivedItems || []).filter(a => lc(a) !== lc(clean))
          cat.itemLevels = { ...(cat.itemLevels || {}), [match]: payload.level }
        }
        return match
      }
    }

    if (payload.level === 1) {
      const newGroup: SectionTypeCategory = {
        name: clean,
        items: [clean],
        itemLevels: { [clean]: 1 },
      }
      const anchorIdx = payload.anchorH1Name ? findCategoryIndexByNameOrItem(payload.anchorH1Name) : -1
      if (anchorIdx >= 0) {
        sectionTypeCategories.value.splice(anchorIdx + 1, 0, newGroup)
      }
      else {
        sectionTypeCategories.value.push(newGroup)
      }
      return clean
    }

    // H2 / H3: place under its parent H1
    if (payload.parentH1Name) {
      const parentClean = payload.parentH1Name.trim()
      const parentIdx = findCategoryIndexByNameOrItem(parentClean)
      if (parentIdx >= 0) {
        const target = sectionTypeCategories.value[parentIdx]
        target.items.push(clean)
        target.itemLevels = { ...(target.itemLevels || {}), [clean]: payload.level }
        return clean
      }
      sectionTypeCategories.value.push({
        name: parentClean,
        items: [parentClean, clean],
        itemLevels: { [parentClean]: 1, [clean]: payload.level },
      })
      return clean
    }

    // Fallback when no parent H1 exists
    if (sectionTypeCategories.value.length > 0) {
      const target = sectionTypeCategories.value[sectionTypeCategories.value.length - 1]
      target.items.push(clean)
      target.itemLevels = { ...(target.itemLevels || {}), [clean]: payload.level }
    }
    else {
      sectionTypeCategories.value.push({
        name: clean,
        items: [clean],
        itemLevels: { [clean]: payload.level },
      })
    }
    return clean
  }

  function addSectionType(heading: string): string {
    return addHierarchicalSectionType({ name: heading, level: 1 })
  }

  function commitStagedValues(payload: {
    ta: string
    disease: string
    formats: string[]
    supporters: string[]
  }): number {
    let added = 0
    const markRecent = (val: string) => {
      if (!recentlyAdded.value.some(x => lc(x) === lc(val))) {
        recentlyAdded.value.unshift(val)
      }
    }

    if (payload.ta && !therapeuticAreas.value.some(x => lc(x) === lc(payload.ta))) {
      therapeuticAreas.value.push(payload.ta)
      markRecent(payload.ta)
      added += 1
    }

    if (payload.ta && payload.disease) {
      const list = diseaseStates.value[payload.ta] ?? []
      if (!list.some(x => lc(x) === lc(payload.disease))) {
        diseaseStates.value[payload.ta] = [...list, payload.disease]
        markRecent(payload.disease)
        added += 1
      }
    }

    for (const fmt of payload.formats) {
      if (fmt && !programFormats.value.some(x => lc(x) === lc(fmt))) {
        programFormats.value.push(fmt)
        markRecent(fmt)
        added += 1
      }
    }

    for (const sup of payload.supporters) {
      if (sup && !supporters.value.some(x => lc(x) === lc(sup))) {
        supporters.value.push(sup)
        added += 1
      }
    }

    return added
  }

  return {
    therapeuticAreas,
    diseaseStates,
    programFormats,
    supporters,
    partners,
    extraBannedTerms,
    recentlyAdded,
    sectionTypeCategories,
    allDiseases,
    allSectionTypes,
    sectionTypeOptions,
    loadFromSnapshot,
    toSnapshot,
    groupOfSectionType,
    findCategoryIndexByNameOrItem,
    retireSectionType,
    reactivateSectionType,
    addHierarchicalSectionType,
    addSectionType,
    commitStagedValues,
  }
})
