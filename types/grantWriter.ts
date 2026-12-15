export type ScenarioId = 'empty' | 'full'

export type FundingStatus = 'Approved' | 'Rejected'

export interface TaxonomyTag {
  value: string
  isNew: boolean
  from: string
  similar?: string
}

export interface GrantSectionInheritedTags {
  ta: string
  disease: string
  formats: string[]
  supporters: string[]
  status: FundingStatus
}

export type SectionMatchKind = 'exact' | 'auto' | 'partial' | 'new'

export interface GrantSection {
  id: string
  level: 1 | 2 | 3
  heading: string
  excerpt: string
  type: string
  customTypeName?: string
  grouping?: string
  needsReview: boolean
  help: string
  resolved?: boolean
  matchKind?: SectionMatchKind
  inheritedTags?: GrantSectionInheritedTags
  archived?: boolean
  manuallyMapped?: boolean
}

export interface SectionMappingUpdate {
  mode: 'existing' | 'new'
  type: string
  customName?: string
  category?: string
  resolved: boolean
}

export interface GrantIngestState {
  at: number
  isReindex?: boolean
}

export interface GrantRecord {
  id: string
  title: string
  file: string
  ta: string
  disease: string
  supporters: string[]
  formats: string[]
  status: FundingStatus
  date: string
  isFresh?: boolean
  newValues?: number
  ingest?: GrantIngestState | null
  sections?: GrantSection[] | null
  archived?: boolean
  archivedAt?: string
  hasManualEdits?: boolean
  lastReindexedAt?: string
}

export interface GrantRemovalImpact {
  grantId: string
  grantTitle: string
  snippetCount: number
  sectionsToRetire: string[]
}

export interface SectionTypeCategory {
  name: string
  items: string[]
  itemLevels?: Record<string, 1 | 2 | 3>
  archivedItems?: string[]
}

export interface SectionTypeOption {
  value: string
  label: string
  level: 1 | 2 | 3
}

export interface TaxonomyState {
  therapeuticAreas: string[]
  diseaseStates: Record<string, string[]>
  programFormats: string[]
  supporters: string[]
  partners: string[]
  extraBannedTerms: string[]
  recentlyAdded: string[]
  sectionTypeCategories: SectionTypeCategory[]
}

export type ConfiguredSectionRule = 'ai' | 'latest' | 'specific' | 'blank'
export type SectionRule = 'unset' | ConfiguredSectionRule

export type TagDim = 'ta' | 'disease' | 'component' | 'supporter' | 'partner'

export interface TemplateSection {
  id: string
  title: string
  rule: SectionRule
  prompt: string
  note: string
  required: boolean
  lockEdit: boolean
  level: 1 | 2 | 3
  filters: Partial<Record<TagDim, string[]>> | null
  matchDraftContext?: boolean
  grantId: string | null
}

export interface TemplateCounts {
  sections: number
  ai: number
  bp: number
  blank: number
}

export interface TemplateRecord {
  id: string
  name: string
  description?: string
  updated: string
  by: string
  preset?: 'oncology-qi' | 'id-global-qi'
  fresh?: boolean
  counts?: TemplateCounts
  sections?: TemplateSection[]
}

export interface SectionLibraryEntry {
  title: string
  level: 1 | 2 | 3
  rule: ConfiguredSectionRule
  count: number
  grouping?: string
  archived?: boolean
}

export interface PastGrantMatch {
  id: string
  title: string
  month: string
  date: string
  sort: number
  status: FundingStatus
  ta: string[]
  disease: string[]
  component: string[]
  supporter: string[]
  partner: string[]
  sections?: string[]
  archived?: boolean
}

export interface SectionPassageEstimate {
  passages: number
  grants: number
  isUnfiltered: boolean
}

export interface SectionRetrievalResolution {
  passages: number
  grants: number
  tier: 'exact' | 'unfiltered' | 'ta-fallback' | 'structural-fallback' | 'none'
  fallbackNote?: string
}

export type DraftStatus = 'Generating' | 'Drafting' | 'Exported'

export interface DraftRecord {
  id: string
  name: string
  meta: string
  template: string
  templateId?: string
  date: string
  by: string
  status: DraftStatus
  progress: string
  editor?: boolean
  editedSince?: boolean
  fresh?: boolean
}

export type ComponentCategoryId = 'live' | 'digital' | 'poc' | 'data'

export interface ComponentCategory {
  id: ComponentCategoryId
  name: string
}

export interface ProgramComponent {
  id: string
  cat: ComponentCategoryId
  label: string
  desc: string
  rules: string[]
}

export type ConferenceContextSource = 'concept' | 'catalog' | 'url' | 'manual'

export interface ConferenceContext {
  name: string
  url: string
  startDate: string
  endDate: string
  locationFormat: string
  audienceProfile: string
  scientificContext: string
  source: ConferenceContextSource
  taHint?: string
}

export interface WizardSectionSpec {
  title: string
  rule: 'ai' | 'latest' | 'blank' | 'component'
  required: boolean
  link: string
}

export interface AwardItem {
  years: string
  name: string
}

export interface EditorSection {
  key: string
  title: string
  type: 'ai' | 'latest' | 'blank' | 'component' | 'group'
  level: 1 | 2 | 3
  paras: string[]
  sources?: number
  tag?: string
  variant?: string
  locked?: boolean
  placeholder?: string
  cover?: 'header' | 'partners' | 'awards' | 'conf' | 'footer'
  items?: string[]
  awards?: AwardItem[]
  after?: string[]
}

export interface LibraryImage {
  id: string
  kind: string
  src?: string
  file: string
  desc: string
  section: string
  alt: string
  tags: string
  pending?: boolean
}

export interface EditorBlock {
  id: string
  type: 'callout' | 'quote' | 'image'
  text?: string
  attr?: string
  img?: string
  item?: LibraryImage
  caption?: string
  alt?: string
  rev: number
}

export interface ComponentTableBullet {
  t: string
  subs?: Array<{ h: string; t: string }>
}

export interface ProgramComponentRow {
  id: string
  type: string
  src: string
  title: string
  dates: string
  learners: string
  bullets: ComponentTableBullet[]
}

export interface EditorDraftDoc {
  id: string
  title: string
  template: string
  templateId: string
  scope: string
  exportName: string
  sourceTags: string
  pageBreakBefore: string[]
  sections: EditorSection[]
  blocks: Record<string, EditorBlock[]>
  componentRows: ProgramComponentRow[]
  audiencePrimary: string
  audienceSecondary: string
  budget: string
}

export interface SampleUploadPreset {
  id: string
  label: string
  badge: string
  fileName: string
  fileSize: string
  title: string
  rawTa: string
  canonicalTa: string
  taMatchNote: string
  rawDisease: string
  canonicalDisease: string
  diseaseSimilar?: string
  diseaseMatchNote: string
  rawFormats: Array<{ raw: string; canonical: string }>
  rawSupporters: Array<{ raw: string; canonical: string }>
  status: FundingStatus
  sections: GrantSection[]
}

export interface ScenarioSnapshot {
  taxonomy: TaxonomyState
  grants: GrantRecord[]
  templates: TemplateRecord[]
  sectionLibrary: SectionLibraryEntry[]
  pastGrants: PastGrantMatch[]
  pastGrantText: Record<string, Record<string, string>>
  drafts: DraftRecord[]
  images: LibraryImage[]
  editorDocs: Record<string, EditorDraftDoc>
}
