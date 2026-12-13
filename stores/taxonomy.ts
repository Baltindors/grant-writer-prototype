import type { SectionTypeCategory, TaxonomyState } from '~/types/grantWriter'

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

  const allSectionTypes = computed<string[]>(() => {
    const list: string[] = []
    for (const cat of sectionTypeCategories.value) {
      for (const item of cat.items) {
        if (!list.some(existing => lc(existing) === lc(item))) {
          list.push(item)
        }
      }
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
   * Adds a new section type into the hierarchical Table-of-Contents structure:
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

    // Return existing canonical name if already present
    for (const cat of sectionTypeCategories.value) {
      const match = cat.items.find(item => lc(item) === lc(clean))
      if (match) return match
    }

    if (payload.level === 1) {
      const newGroup: SectionTypeCategory = { name: clean, items: [clean] }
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
      const parentIdx = findCategoryIndexByNameOrItem(payload.parentH1Name)
      if (parentIdx >= 0) {
        sectionTypeCategories.value[parentIdx].items.push(clean)
        return clean
      }
      sectionTypeCategories.value.push({
        name: payload.parentH1Name.trim(),
        items: [payload.parentH1Name.trim(), clean],
      })
      return clean
    }

    // Fallback when no parent H1 exists
    if (sectionTypeCategories.value.length > 0) {
      sectionTypeCategories.value[sectionTypeCategories.value.length - 1].items.push(clean)
    }
    else {
      sectionTypeCategories.value.push({ name: clean, items: [clean] })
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
    loadFromSnapshot,
    toSnapshot,
    groupOfSectionType,
    findCategoryIndexByNameOrItem,
    addHierarchicalSectionType,
    addSectionType,
    commitStagedValues,
  }
})
