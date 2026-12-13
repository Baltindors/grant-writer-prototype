import type { ScenarioSnapshot } from '~/types/grantWriter'

/**
 * Day 0 (First Deployed — Empty State) seed factory.
 * Zero historical grants, zero learned taxonomies, and zero known section types.
 * Every section extracted from the first uploaded grant requires confirmation/naming
 * in the Review Sections drawer (while the 23 master Program Components remain seeded for Wizard Step 3).
 */
export function createEmptyScenarioSeed(): ScenarioSnapshot {
  return {
    taxonomy: {
      therapeuticAreas: [],
      diseaseStates: {},
      programFormats: [],
      supporters: [],
      partners: [],
      extraBannedTerms: ['Hematologic Oncology', 'Hematology', 'MDS', 'HBV', 'HCV'],
      recentlyAdded: [],
      sectionTypeCategories: [],
    },
    grants: [],
    templates: [],
    sectionLibrary: [],
    pastGrants: [],
    pastGrantText: {},
    drafts: [],
    images: [],
    editorDocs: {},
  }
}
