import type { GrantSection, SectionMatchKind } from '~/types/grantWriter'

export const SECTION_CATEGORY_NAMES: string[] = [
  'Cover / Title',
  'Executive Summary',
  'About PRIME',
  'Needs Assessment / Educational Gap',
  'Program Design & Educational Format',
  'Target Audience & Recruitment',
  'Outcomes & Evaluation Plan',
  'Accreditation & Compliance',
  'Faculty & Partners',
  'Budget / Commercial Support',
  'Other',
]

const STOP_WORDS = new Set([
  'the',
  'and',
  'for',
  'of',
  'to',
  'in',
  'a',
  'an',
  'with',
  'on',
  'by',
  'as',
  'at',
  'from',
  'or',
  'is',
  'are',
  'their',
  'our',
  'into',
  'about',
])

const SYNONYM_EQUIVALENCE_GROUPS: string[][] = [
  ['proposal cover', 'cover page', 'title page'],
  ['executive overview', 'executive summary'],
  ['about prime education', 'about prime', 'why prime'],
  ['statement of need', 'needs assessment'],
  ['practice gaps', 'gap analysis'],
  ['intended audience', 'target audience'],
  ['measuring impact', 'outcomes measurement plan', 'evaluation plan'],
  ['educational approach', 'educational design and methods', 'educational design'],
  ['faculty', 'faculty and planning committee'],
  ['budget justification', 'budget narrative'],
]

const PARTIAL_SYNONYM_PAIRS: Array<[string, string]> = [
  ['disclosure and commercial support policy', 'cme accreditation statement'],
  ['barriers to timely hma initiation', 'barriers to optimal care'],
  ['quality improvement methodology', 'project design and methods'],
]

function normalizePhrase(value: string): string {
  return (value || '')
    .toLowerCase()
    .replace(/[’'`]/g, '')
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

function stemToken(token: string): string {
  if (token.length > 4 && token.endsWith('ies')) return `${token.slice(0, -3)}y`
  if (token.length > 4 && token.endsWith('es') && /(ches|shes|sses|xes|zes)$/.test(token)) {
    return token.slice(0, -2)
  }
  if (token.length > 3 && token.endsWith('s') && !token.endsWith('ss')) {
    return token.slice(0, -1)
  }
  return token
}

function tokenize(value: string): string[] {
  const norm = normalizePhrase(value)
  if (!norm) return []
  return norm
    .split(' ')
    .filter(w => w.length > 1 && !STOP_WORDS.has(w))
    .map(stemToken)
}

function matchesSynonymGroup(a: string, b: string): boolean {
  const na = normalizePhrase(a)
  const nb = normalizePhrase(b)
  for (const group of SYNONYM_EQUIVALENCE_GROUPS) {
    const aHit = group.some(p => na === p || na.startsWith(`${p} `) || na.includes(p))
    const bHit = group.some(p => nb === p || nb.startsWith(`${p} `) || nb.includes(p))
    if (aHit && bHit) return true
  }
  return false
}

function matchesPartialSynonymPair(a: string, b: string): boolean {
  const na = normalizePhrase(a)
  const nb = normalizePhrase(b)
  for (const [left, right] of PARTIAL_SYNONYM_PAIRS) {
    if ((na === left && nb === right) || (na === right && nb === left)) {
      return true
    }
  }
  return false
}

/**
 * Computes similarity score in [0, 1] between an incoming grant section heading
 * and an existing section type name stored in the database.
 */
export function scoreHeadingSimilarity(heading: string, candidate: string): number {
  const nh = normalizePhrase(heading)
  const nc = normalizePhrase(candidate)
  if (!nh || !nc) return 0
  if (nh === nc) return 1

  if (matchesPartialSynonymPair(nh, nc)) return 0.42
  if (matchesSynonymGroup(nh, nc)) return 0.88

  const hTokens = tokenize(nh)
  const cTokens = tokenize(nc)
  if (!hTokens.length || !cTokens.length) return 0

  const hSet = new Set(hTokens)
  const cSet = new Set(cTokens)
  let intersection = 0
  for (const t of hSet) {
    if (cSet.has(t)) intersection += 1
  }
  if (intersection === 0) return 0

  const union = new Set([...hSet, ...cSet]).size
  const jaccard = intersection / union
  const containment = intersection / Math.min(hSet.size, cSet.size)
  let score = 0.5 * jaccard + 0.5 * containment

  // Prevent single generic word overlap on longer headings from false-positive auto-matching
  if (intersection === 1 && Math.max(hSet.size, cSet.size) >= 3) {
    score = Math.min(score, 0.45)
  }

  return Number(score.toFixed(3))
}

/**
 * Smart-defaults a section type category from its heading/name so newly created
 * section types land in a sensible grouping automatically.
 */
export function inferSectionCategory(name: string): string {
  const n = normalizePhrase(name)
  if (/cover|title page/.test(n)) return 'Cover / Title'
  if (/executive|summary|overview/.test(n)) return 'Executive Summary'
  if (/prime/.test(n)) return 'About PRIME'
  if (/need|gap|barrier|challenge|delay|turnaround/.test(n)) return 'Needs Assessment / Educational Gap'
  if (/objective|design|method|approach|pathway|curriculum|case|methodology|toolkit/.test(n)) return 'Program Design & Educational Format'
  if (/audience|recruit|enroll|learner/.test(n)) return 'Target Audience & Recruitment'
  if (/outcome|evaluat|impact|measur/.test(n)) return 'Outcomes & Evaluation Plan'
  if (/accredit|cme|compliance|disclosure|commercial support/.test(n)) return 'Accreditation & Compliance'
  if (/faculty|committee|partner/.test(n)) return 'Faculty & Partners'
  if (/budget|cost|funding/.test(n)) return 'Budget / Commercial Support'
  return 'Other'
}

export const EMPTY_DB_HELP =
  'No section types in the database yet. Confirm this suggested name or rename it to save as a new section type.'
export const PARTIAL_MATCH_HELP =
  'Partial match. Confirm it or choose a closer section type.'
export const NO_MATCH_HELP =
  'No close match. Name it as a new section type or allocate to an existing one.'

/**
 * Dynamically matches extracted grant sections against the live database section types.
 * - Day 0 Upload #1 (0 known types): 0 auto-matched, 100% Needs review (new suggested names).
 * - Day 0 Upload #2+ & Full Library: scores each heading against known section types:
 *     >= 0.55 => Auto-matched
 *     0.25..0.54 => Needs review (Partial match)
 *     < 0.25 => Needs review (No close match -> new section type)
 */
export function matchSectionsAgainstDatabase(
  rawSections: GrantSection[],
  knownSectionTypes: string[],
  categoryLookup: (sectionType: string) => string,
): GrantSection[] {
  const known = knownSectionTypes.filter(Boolean)

  if (known.length === 0) {
    return rawSections.map(sec => ({
      ...sec,
      type: '__new',
      customTypeName: sec.heading,
      grouping: inferSectionCategory(sec.heading),
      needsReview: true,
      resolved: false,
      matchKind: 'new' as SectionMatchKind,
      help: EMPTY_DB_HELP,
    }))
  }

  return rawSections.map((sec) => {
    let bestCandidate = ''
    let bestScore = 0

    for (const candidate of known) {
      const s = scoreHeadingSimilarity(sec.heading, candidate)
      if (s > bestScore) {
        bestScore = s
        bestCandidate = candidate
      }
    }

    if (bestScore >= 0.55 && bestCandidate) {
      return {
        ...sec,
        type: bestCandidate,
        customTypeName: undefined,
        grouping: categoryLookup(bestCandidate),
        needsReview: false,
        resolved: false,
        matchKind: (bestScore >= 0.99 ? 'exact' : 'auto') as SectionMatchKind,
        help: '',
      }
    }

    if (bestScore >= 0.25 && bestCandidate) {
      return {
        ...sec,
        type: bestCandidate,
        customTypeName: undefined,
        grouping: categoryLookup(bestCandidate),
        needsReview: true,
        resolved: false,
        matchKind: 'partial' as SectionMatchKind,
        help: PARTIAL_MATCH_HELP,
      }
    }

    return {
      ...sec,
      type: '__new',
      customTypeName: sec.heading,
      grouping: inferSectionCategory(sec.heading),
      needsReview: true,
      resolved: false,
      matchKind: 'new' as SectionMatchKind,
      help: NO_MATCH_HELP,
    }
  })
}
