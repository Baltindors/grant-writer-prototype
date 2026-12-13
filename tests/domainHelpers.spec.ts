import { describe, expect, it } from 'vitest'
import type { TemplateSection } from '~/types/grantWriter'
import { cleanFormat, formatGuardrailWarning } from '~/utils/taxonomyGuard'
import { blockEnd, issueOfSection, moveBlock, normalizeOutline, sectionLevel } from '~/utils/outlineTree'
import { countHtmlWords, isWizardStepValid, unionEvaluationRules } from '~/utils/wizardValidation'
import { parseLearnerNumber, sumLearners } from '~/utils/exportDocx'
import { MASTER_COMPONENTS } from '~/data/sampleUploads'

describe('taxonomyGuard', () => {
  it('strips TA prefix when a disease/TA word precedes a program format', () => {
    const res1 = cleanFormat('Oncology Educational Learning Pathway')
    expect(res1.value).toBe('Educational Learning Pathway')
    expect(res1.removed).toContain('Oncology')

    const res2 = cleanFormat('Immunology Quality Improvement')
    expect(res2.value).toBe('Quality Improvement')
    expect(res2.removed).toContain('Immunology')

    const res3 = cleanFormat('Educational Learning Pathway')
    expect(res3.value).toBe('Educational Learning Pathway')
    expect(res3.removed).toHaveLength(0)
  })

  it('produces a TA-agnostic guardrail warning when stripped', () => {
    const res = cleanFormat('Oncology Educational Learning Pathway')
    const warn = formatGuardrailWarning(res.removed)
    expect(warn).toContain('Program formats can’t include')
    expect(formatGuardrailWarning([])).toBe('')
  })
})

describe('outlineTree', () => {
  const sample = (): TemplateSection[] => [
    { id: 's1', title: 'Cover', level: 1, required: true, lockEdit: false, rule: 'latest', prompt: '', note: '', filters: null, grantId: null },
    { id: 's2', title: 'Needs Assessment', level: 1, required: true, lockEdit: false, rule: 'ai', prompt: 'Describe gap', note: '', filters: null, grantId: null },
    { id: 's3', title: 'Epidemiology', level: 2, required: true, lockEdit: false, rule: 'ai', prompt: 'Epidemiology details', note: '', filters: null, grantId: null },
    { id: 's4', title: 'Outcomes', level: 1, required: true, lockEdit: false, rule: 'ai', prompt: 'Outcomes plan', note: '', filters: null, grantId: null },
  ]

  it('computes blockEnd and moves parent with children as a single block', () => {
    const list = sample()
    expect(blockEnd(list, 1)).toBe(3)
    const moved = moveBlock(list, 1, 3)
    expect(moved.map(s => s.id)).toEqual(['s1', 's4', 's2', 's3'])
  })

  it('normalizes orphaned level-2 items at index 0 to level 1', () => {
    const list = sample()
    list[0].level = 2
    const normalized = normalizeOutline(list)
    expect(sectionLevel(normalized[0])).toBe(1)
  })

  it('flags unspecified rules, missing AI prompt, or Specific Grant selection', () => {
    const unsetRule: TemplateSection = { ...sample()[1], rule: 'unset' }
    expect(issueOfSection(unsetRule)).toBe('Rule not specified')

    const aiNoPrompt: TemplateSection = { ...sample()[1], prompt: '   ' }
    expect(issueOfSection(aiNoPrompt)).toBe('Needs prompt')

    const specMissing: TemplateSection = { ...sample()[1], rule: 'specific', grantId: null }
    expect(issueOfSection(specMissing)).toBe('Needs source grant')
  })
})

describe('wizardValidation & exportDocx learner math', () => {
  it('validates steps sequentially and counts HTML words accurately', () => {
    expect(countHtmlWords('<p>Hello <b>world</b> &amp; friends</p>')).toBe(3)
    expect(isWizardStepValid({ name: 'Draft', ta: 'Oncology', disease: 'AML', templateId: 't1', conceptWords: 0, selectedComponentCount: 0 }, 1)).toBe(true)
    expect(isWizardStepValid({ name: 'Draft', ta: 'Oncology', disease: 'AML', templateId: 't1', conceptWords: 0, selectedComponentCount: 0 }, 2)).toBe(false)
    expect(isWizardStepValid({ name: 'Draft', ta: 'Oncology', disease: 'AML', templateId: 't1', conceptWords: 120, selectedComponentCount: 2 }, 3)).toBe(true)
  })

  it('unions evaluation rules without duplicates across components', () => {
    const picks = MASTER_COMPONENTS.filter(c => ['symposium', 'webcast', 'auditfb'].includes(c.id))
    const rules = unionEvaluationRules(picks)
    expect(rules.length).toBeGreaterThan(0)
    expect(new Set(rules).size).toBe(rules.length)
  })

  it('parses formatted learner strings and sums rows accurately', () => {
    expect(parseLearnerNumber('1,500+')).toBe(1500)
    expect(parseLearnerNumber('450')).toBe(450)
    expect(sumLearners([
      { id: '1', type: 'Live', src: '', title: 'A', dates: '', learners: '350', bullets: [] },
      { id: '2', type: 'Digital', src: '', title: 'B', dates: '', learners: '1,250', bullets: [] },
    ], {})).toBe(1600)
  })
})
