import { describe, expect, it } from 'vitest'
import { BASELINE_SECTION_TYPE_CATEGORIES, SAMPLE_UPLOAD_PRESETS } from '~/data/sampleUploads'
import {
  EMPTY_DB_HELP,
  inferSectionCategory,
  matchSectionsAgainstDatabase,
  NO_MATCH_HELP,
  PARTIAL_MATCH_HELP,
} from '~/utils/sectionMatcher'

const baselineTypes = BASELINE_SECTION_TYPE_CATEGORIES.flatMap(c => c.items)
const baselineGroupLookup = (sectionType: string) => {
  const cat = BASELINE_SECTION_TYPE_CATEGORIES.find(c =>
    c.items.some(item => item.toLowerCase() === sectionType.toLowerCase()),
  )
  return cat ? cat.name : inferSectionCategory(sectionType)
}

describe('sectionMatcher', () => {
  it('flags 100% of sections as Needs review (NEW) when database has 0 known section types (Day 0 Upload #1)', () => {
    const preset = SAMPLE_UPLOAD_PRESETS[0]
    const matched = matchSectionsAgainstDatabase(preset.sections, [], inferSectionCategory)

    expect(matched).toHaveLength(preset.sections.length)
    expect(matched.every(s => s.needsReview)).toBe(true)
    expect(matched.every(s => s.type === '__new')).toBe(true)
    expect(matched.every(s => s.customTypeName === s.heading)).toBe(true)
    expect(matched.every(s => s.matchKind === 'new')).toBe(true)
    expect(matched[0].help).toBe(EMPTY_DB_HELP)
  })

  it('dynamically matches Upload #2 sections against saved and user-renamed types from Upload #1', () => {
    // Simulate Upload #1 saved types where user renamed a barriers heading to "Clinical Practice Barriers"
    const learnedFromUpload1 = [
      'Executive Summary',
      'Needs Assessment',
      'Learning Objectives',
      'Clinical Practice Barriers',
      'Outcomes Measurement Plan',
      'References',
    ]

    const hrMds = SAMPLE_UPLOAD_PRESETS[0]
    const matched = matchSectionsAgainstDatabase(hrMds.sections, learnedFromUpload1, inferSectionCategory)

    // Synonym & exact matches auto-match
    const execOverview = matched.find(s => s.heading === 'Executive Overview')
    expect(execOverview?.needsReview).toBe(false)
    expect(execOverview?.type).toBe('Executive Summary')

    const stmtNeed = matched.find(s => s.heading === 'Statement of Need')
    expect(stmtNeed?.needsReview).toBe(false)
    expect(stmtNeed?.type).toBe('Needs Assessment')

    const learningObj = matched.find(s => s.heading === 'Learning Objectives')
    expect(learningObj?.needsReview).toBe(false)
    expect(learningObj?.type).toBe('Learning Objectives')

    // Partial match against the user-renamed "Clinical Practice Barriers"
    const barriers = matched.find(s => s.heading === 'Barriers to Timely HMA Initiation')
    expect(barriers?.needsReview).toBe(true)
    expect(barriers?.matchKind).toBe('partial')
    expect(barriers?.type).toBe('Clinical Practice Barriers')
    expect(barriers?.help).toBe(PARTIAL_MATCH_HELP)

    // Completely unseen section becomes a new section candidate
    const cover = matched.find(s => s.heading === 'Proposal Cover')
    expect(cover?.needsReview).toBe(true)
    expect(cover?.matchKind).toBe('new')
    expect(cover?.type).toBe('__new')
    expect(cover?.customTypeName).toBe('Proposal Cover')
    expect(cover?.help).toBe(NO_MATCH_HELP)
  })

  it('auto-matches most sections in Full Library while flagging partial and novel sections for review', () => {
    const hrMds = SAMPLE_UPLOAD_PRESETS[0]
    const matched = matchSectionsAgainstDatabase(hrMds.sections, baselineTypes, baselineGroupLookup)

    const autoMatched = matched.filter(s => !s.needsReview)
    const needsReview = matched.filter(s => s.needsReview)

    expect(autoMatched.length).toBeGreaterThanOrEqual(11)
    expect(needsReview.length).toBeGreaterThanOrEqual(2)
    expect(needsReview.length).toBeLessThanOrEqual(5)

    // Novel section "Clinical Case Challenge Series" lands in Needs review as NEW
    const caseChallenge = matched.find(s => s.heading === 'Clinical Case Challenge Series')
    expect(caseChallenge?.needsReview).toBe(true)
    expect(caseChallenge?.type).toBe('__new')
  })
})
