import type { TaxonomyState } from '~/types/grantWriter'

export interface CleanFormatResult {
  value: string
  removed: string[]
}

const DEFAULT_EXTRA_BANNED = [
  'Oncology',
  'Infectious Disease',
  'Cardiology',
  'Neurology',
  'Immunology',
  'Endocrinology',
  'Hematologic Oncology',
  'Hematology',
  'AML',
  'MDS',
  'HIV',
  'HBV',
  'HCV',
  'NSCLC',
  'RSV',
  'Psoriasis',
  'Multiple Myeloma',
  'Heart Failure',
  'Multiple Sclerosis',
]

/**
 * TA-agnostic guardrail for program formats (mirrors backend validation).
 * Strips any therapeutic area, disease state, or extra banned term from raw input.
 */
export function cleanFormat(
  raw: string,
  taxonomy?: Pick<TaxonomyState, 'therapeuticAreas' | 'diseaseStates' | 'extraBannedTerms'>,
): CleanFormatResult {
  const allDiseases = taxonomy
    ? Object.values(taxonomy.diseaseStates).flat()
    : []
  const bannedSet = new Set<string>([
    ...DEFAULT_EXTRA_BANNED,
    ...(taxonomy?.therapeuticAreas ?? []),
    ...allDiseases,
    ...(taxonomy?.extraBannedTerms ?? []),
  ])
  const banned = Array.from(bannedSet).sort((a, b) => b.length - a.length)

  let s = (raw || '').trim()
  const removed: string[] = []
  for (const term of banned) {
    if (!term) continue
    const escaped = term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    const re = new RegExp(`(^|\\s|-)${escaped}(?=\\s|-|$)`, 'i')
    if (re.test(s)) {
      removed.push(term)
      s = s.replace(re, ' ')
    }
  }
  s = s.replace(/\s+/g, ' ').replace(/^[-\s]+|[-\s]+$/g, '').trim()
  return { value: s, removed }
}

export function formatGuardrailWarning(removed: string[]): string {
  if (!removed.length) return ''
  return `Removed “${removed.join('”, “')}”. Program formats can’t include a therapeutic area or disease state.`
}
