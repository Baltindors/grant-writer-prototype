import type { ConferenceContext } from '~/types/grantWriter'

export interface ConferenceCatalogEntry {
  id: string
  name: string
  shortName: string
  acronyms: string[]
  tas: string[]
  urlPattern: RegExp
  defaultUrl: string
  start: string
  end: string
  locationFormat: string
  audienceProfile: string
  scientificContext: string
}

export const CONFERENCE_CATALOG: ConferenceCatalogEntry[] = [
  {
    id: 'ash',
    name: '68th ASH Annual Meeting & Exposition',
    shortName: 'ASH 2026',
    acronyms: ['ash', 'american society of hematology', 'hematology annual meeting'],
    tas: ['Oncology'],
    urlPattern: /hematology\.org/i,
    defaultUrl: 'https://www.hematology.org/meetings/annual-meeting',
    start: '2026-12-12',
    end: '2026-12-15',
    locationFormat: 'Orlando, FL · In-person satellite symposium + live virtual broadcast',
    audienceProfile: '30,000+ hematologist-oncologists, academic investigators, community clinicians, fellows, and oncology APPs',
    scientificContext: 'Flagship hematology congress highlighting late-breaking AML, MDS, multiple myeloma, and lymphoma trial updates, MRD-guided therapy algorithms, and real-world community adoption barriers.',
  },
  {
    id: 'asco',
    name: '2026 ASCO Annual Meeting',
    shortName: 'ASCO 2026',
    acronyms: ['asco', 'american society of clinical oncology'],
    tas: ['Oncology'],
    urlPattern: /asco\.org/i,
    defaultUrl: 'https://conferences.asco.org/am/attend',
    start: '2026-05-29',
    end: '2026-06-02',
    locationFormat: 'Chicago, IL · In-person evening symposium + enduring on-demand webcast',
    audienceProfile: '40,000+ medical oncologists, surgical/radiation specialists, community oncology networks, and multidisciplinary care teams',
    scientificContext: 'Premier clinical oncology meeting focused on practice-changing phase 3 readouts, biomarker-driven precision oncology, toxicity management, and equitable community care delivery.',
  },
  {
    id: 'esmo',
    name: 'ESMO Congress 2026',
    shortName: 'ESMO 2026',
    acronyms: ['esmo', 'european society for medical oncology'],
    tas: ['Oncology'],
    urlPattern: /esmo\.org/i,
    defaultUrl: 'https://www.esmo.org/meeting-calendar/esmo-congress-2026',
    start: '2026-10-23',
    end: '2026-10-27',
    locationFormat: 'Madrid, Spain · Hybrid satellite symposium & global virtual stream',
    audienceProfile: '33,000+ international medical oncologists, translational researchers, oncology nurses, and pharmacists',
    scientificContext: 'Global oncology forum emphasizing novel targeted therapies, immunotherapy sequencing, biomarker testing workflows, and international guideline harmonization.',
  },
  {
    id: 'idweek',
    name: 'IDWeek 2026',
    shortName: 'IDWeek 2026',
    acronyms: ['idweek', 'id week', 'idsa'],
    tas: ['Infectious Disease'],
    urlPattern: /idweek\.org|idsociety\.org/i,
    defaultUrl: 'https://idweek.org',
    start: '2026-10-21',
    end: '2026-10-25',
    locationFormat: 'Washington, DC · In-person clinical symposium + enduring online hub',
    audienceProfile: '11,000+ infectious disease physicians, HIV/hepatitis specialists, clinical pharmacists, infection preventionists, and public health clinicians',
    scientificContext: 'Joint annual meeting of IDSA, SHEA, HIVMA, PIDS, and SIDP covering HIV prevention and treatment, viral hepatitis elimination, antimicrobial stewardship, and vaccine uptake.',
  },
  {
    id: 'croi',
    name: 'CROI 2026 — Conference on Retroviruses and Opportunistic Infections',
    shortName: 'CROI 2026',
    acronyms: ['croi', 'retroviruses and opportunistic infections'],
    tas: ['Infectious Disease'],
    urlPattern: /croiconference\.org/i,
    defaultUrl: 'https://www.croiconference.org',
    start: '2026-02-22',
    end: '2026-02-25',
    locationFormat: 'Denver, CO · Hybrid scientific symposium & on-demand clinical highlights',
    audienceProfile: '4,000+ HIV researchers, infectious disease specialists, clinical trialists, and community HIV care providers',
    scientificContext: 'High-impact HIV and viral hepatitis research meeting highlighting long-acting antiretrovirals, PrEP implementation, coinfection management, and health equity.',
  },
  {
    id: 'aha',
    name: 'AHA Scientific Sessions 2026',
    shortName: 'AHA 2026',
    acronyms: ['aha', 'american heart association', 'scientific sessions'],
    tas: ['Cardiology'],
    urlPattern: /heart\.org/i,
    defaultUrl: 'https://professional.heart.org/en/meetings/scientific-sessions',
    start: '2026-11-14',
    end: '2026-11-16',
    locationFormat: 'Chicago, IL · In-person satellite symposium + virtual cardiovascular broadcast',
    audienceProfile: '15,000+ cardiologists, heart failure specialists, primary care clinicians, NPs/PAs, and cardiovascular pharmacists',
    scientificContext: 'Flagship cardiovascular congress emphasizing GDMT optimization in heart failure, cardiometabolic risk reduction, late-breaking clinical trials, and team-based implementation.',
  },
  {
    id: 'acc',
    name: 'ACC.26 — American College of Cardiology Annual Scientific Session',
    shortName: 'ACC.26',
    acronyms: ['acc', 'american college of cardiology'],
    tas: ['Cardiology'],
    urlPattern: /acc\.org/i,
    defaultUrl: 'https://accscientificsession.acc.org',
    start: '2026-03-28',
    end: '2026-03-30',
    locationFormat: 'New Orleans, LA · Live symposium & digital enduring extension',
    audienceProfile: '16,000+ clinical cardiologists, interventionalists, cardiovascular team members, and primary care partners',
    scientificContext: 'Practice-focused cardiology meeting centered on guideline-directed medical therapy, quality improvement registries, and multidisciplinary patient care pathways.',
  },
  {
    id: 'aan',
    name: '2026 AAN Annual Meeting',
    shortName: 'AAN 2026',
    acronyms: ['aan', 'american academy of neurology'],
    tas: ['Neurology'],
    urlPattern: /aan\.com/i,
    defaultUrl: 'https://www.aan.com/events/annual-meeting',
    start: '2026-04-18',
    end: '2026-04-22',
    locationFormat: 'Chicago, IL · Live satellite symposium + enduring neurology webcast',
    audienceProfile: '14,000+ general and subspecialty neurologists, MS specialists, neuro-immunologists, and neurology APPs',
    scientificContext: 'Largest neurology congress focusing on early disease recognition, high-efficacy DMT selection in MS, biomarker diagnostics, and shared decision-making.',
  },
  {
    id: 'aad',
    name: '2026 AAD Annual Meeting',
    shortName: 'AAD 2026',
    acronyms: ['aad', 'american academy of dermatology'],
    tas: ['Immunology'],
    urlPattern: /aad\.org/i,
    defaultUrl: 'https://www.aad.org/member/meetings-education/am26',
    start: '2026-03-27',
    end: '2026-03-31',
    locationFormat: 'Denver, CO · In-person clinical symposium + on-demand digital series',
    audienceProfile: '18,000+ dermatologists, immunology specialists, NPs/PAs, and multidisciplinary clinic teams',
    scientificContext: 'Leading dermatology and immunology meeting addressing biologic sequencing in psoriasis and atopic dermatitis, comorbidity screening, and treat-to-target care.',
  },
]

export function toConferenceContext(
  entry: ConferenceCatalogEntry,
  source: ConferenceContext['source'],
  urlOverride?: string,
): ConferenceContext {
  return {
    name: entry.name,
    url: urlOverride ?? entry.defaultUrl,
    startDate: entry.start,
    endDate: entry.end,
    locationFormat: entry.locationFormat,
    audienceProfile: entry.audienceProfile,
    scientificContext: entry.scientificContext,
    source,
    taHint: entry.tas[0],
  }
}

export function conferencesForTa(ta: string): ConferenceCatalogEntry[] {
  if (!ta) return CONFERENCE_CATALOG.slice(0, 6)
  const matching = CONFERENCE_CATALOG.filter(c => c.tas.includes(ta))
  return matching.length ? matching : CONFERENCE_CATALOG.slice(0, 4)
}

export function synthesizeConferenceContext(
  conferenceName: string,
  ta: string,
  disease: string,
): Pick<ConferenceContext, 'locationFormat' | 'audienceProfile' | 'scientificContext'> {
  const cleanName = conferenceName.trim() || 'Target Medical Conference'
  const area = ta || 'specialty clinical'
  const condition = disease || area
  return {
    locationFormat: 'In-person regional/specialty symposium with optional live-streamed or enduring digital extension',
    audienceProfile: `Practicing ${area.toLowerCase()} specialists, community clinicians, advanced practice providers (NPs/PAs), and clinical pharmacists managing ${condition}`,
    scientificContext: `${cleanName} convenes clinicians focused on translating emerging ${condition} clinical evidence and updated guidelines into practical, multidisciplinary workflows and equitable patient care.`,
  }
}

export interface ConceptPillarStatus {
  id: 'gap' | 'learners' | 'intervention' | 'outcome'
  label: string
  covered: boolean
  hint: string
  examples: string
  sectionsGrounded: string
}

export function stripHtmlToText(html: string): string {
  return (html || '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&[a-z#0-9]+;/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

export function evaluateConceptPillars(html: string): ConceptPillarStatus[] {
  const text = stripHtmlToText(html).toLowerCase()

  const gapCovered = /\b(gap|gaps|barrier|barriers|challenge|challenges|delay|delays|underutiliz|inconsistent|suboptimal|limited confidence|unmet need|disparit|stigma|low uptake|hesitan|turnaround|misdiagnos|lack of)\b/.test(text)
  const learnersCovered = /\b(audience|learner|learners|clinician|clinicians|physician|physicians|oncologist|hematologist|cardiologist|neurologist|dermatologist|provider|providers|hcp|hcps|nurse|nurses|pharmacist|pharmacists|app|apps|advanced practice|primary care|community|multidisciplinary|care team|fellow|clinic)\b/.test(text)
  const interventionCovered = /\b(pathway|symposium|webinar|webcast|workshop|audit|feedback|case|cases|curriculum|module|modules|coaching|navigator|summit|toolkit|guide|intervention|education|educational|program|initiative|activity|activities|training|qi|quality improvement|collaborative|live|on-demand|enduring|micro-learning|video|podcast)\b/.test(text)
  const outcomeCovered = /\b(outcome|outcomes|impact|improve|improvement|increase|reduce|reduction|measure|measured|measurement|metric|metrics|competence|performance|practice change|practice-level|decision-making|adherence|uptake|screening|referral|moore|survey|chart audit|benchmark|consistent|better care|survival|svr|remission)\b/.test(text)

  return [
    {
      id: 'gap',
      label: 'The clinical practice gap',
      covered: gapCovered,
      hint: 'State the specific clinical barrier, knowledge/competence gap, or real-world care delay.',
      examples: 'e.g., “limited confidence ordering MRD testing”, “delays in transplant referral”, “suboptimal GDMT titration”',
      sectionsGrounded: 'Needs Assessment & Gap Analysis',
    },
    {
      id: 'learners',
      label: 'Who the learners are',
      covered: learnersCovered,
      hint: 'Name the target clinician specialties, roles, or care settings you want to reach.',
      examples: 'e.g., “community hematologist-oncologists”, “primary care NPs/PAs”, “HIV clinic pharmacists”',
      sectionsGrounded: 'Target Audience & Recruitment',
    },
    {
      id: 'intervention',
      label: 'How the program closes the gap',
      covered: interventionCovered,
      hint: 'Describe the educational format, activities, or QI workflow that will address the gap.',
      examples: 'e.g., “live symposium + on-demand webcast”, “clinical case challenges”, “baseline & follow-up chart audits”',
      sectionsGrounded: 'Educational Design & Program Components',
    },
    {
      id: 'outcome',
      label: 'The intended outcome',
      covered: outcomeCovered,
      hint: 'Define the measurable competence, performance, or patient-care change you aim to achieve.',
      examples: 'e.g., “more consistent MRD-informed decision-making”, “improved practice-level GDMT adherence”',
      sectionsGrounded: 'Learning Objectives & Outcomes Plan',
    },
  ]
}

export interface CoreConceptAnalysisResult {
  componentIds: string[]
  reasons: Record<string, string>
  partners: string[]
  conference: ConferenceContext | null
  isFallback: boolean
}

export function analyzeCoreConcept(input: {
  conceptHtml: string
  ta: string
  disease: string
  templateId: string
  templateName?: string
  knownPartners: string[]
}): CoreConceptAnalysisResult {
  const text = stripHtmlToText(input.conceptHtml)
  const lc = text.toLowerCase()

  const componentIds: string[] = []
  const reasons: Record<string, string> = {}

  const addComp = (id: string, reason: string) => {
    if (!componentIds.includes(id)) {
      componentIds.push(id)
      reasons[id] = reason
    }
  }

  // 1. Detect conference mentions in Core Concept
  let detectedConference: ConferenceContext | null = null
  for (const entry of CONFERENCE_CATALOG) {
    const matchedAcronym = entry.acronyms.find((acr) => {
      const escaped = acr.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
      return new RegExp(`\\b${escaped}\\b`, 'i').test(lc)
    })
    if (matchedAcronym) {
      detectedConference = toConferenceContext(entry, 'concept')
      break
    }
  }

  // 2. Detect component cues from Core Concept text
  if (/\b(symposium|satellite|congress|annual meeting|foundational knowledge|live event)\b/.test(lc) || detectedConference) {
    addComp(
      'symposium',
      detectedConference
        ? `Core concept references ${detectedConference.name} / live congress education`
        : 'Core concept mentions a live symposium or foundational live event',
    )
  }
  if (/\b(webinar|national broadcast|virtual live)\b/.test(lc)) {
    addComp('webinar', 'Core concept references a live virtual webinar broadcast')
  }
  if (/\b(webcast|on-demand|enduring|recorded|pathway)\b/.test(lc)) {
    addComp('webcast', 'Core concept describes on-demand / enduring pathway access')
  }
  if (/\b(case challenge|case-based|clinical case|patient journey|patient case)\b/.test(lc)) {
    addComp('cases', 'Core concept highlights case-based clinical application')
  }
  if (/\b(baseline|chart audit|clinic enrollment|practice assessment|site recruitment)\b/.test(lc)) {
    addComp('baseline', 'Core concept calls for baseline data collection or chart audits')
  }
  if (/\b(audit-feedback|audit and feedback|feedback session|practice-level change|follow-up audit|qi|quality improvement)\b/.test(lc)) {
    addComp('auditfb', 'Core concept targets practice-level change via audit-feedback / QI')
  }
  if (/\b(summit|collaborative summit|regional session)\b/.test(lc)) {
    addComp('summits', 'Core concept references collaborative summits')
  }
  if (/\b(qi navigator|online navigator|digital hub)\b/.test(lc)) {
    addComp('qinav', 'Core concept includes an Online QI Navigator hub')
  }
  if (/\b(patient toolkit|patient guide|shared decision|patient education|patient-facing|tracker)\b/.test(lc)) {
    addComp('patientkit', 'Core concept emphasizes patient education toolkits or shared decision-making')
  }
  if (/\b(playbook|protocol template|point-of-care|pocket guide|communication guide|workflow guide)\b/.test(lc)) {
    addComp('pocres', 'Core concept references point-of-care provider guides or tools')
  }
  if (/\b(podcast|audio|micro-learning)\b/.test(lc)) {
    addComp('podcast', 'Core concept mentions podcasts or micro-learning media')
  }
  if (/\b(abstract|publication|conference poster)\b/.test(lc)) {
    addComp('abstract', 'Core concept plans outcomes abstract submission')
  }

  // Pair live symposium with enduring webcast when symposium is detected and no digital extension yet
  if (componentIds.includes('symposium') && !componentIds.includes('webcast')) {
    addComp('webcast', 'Pairs with a live symposium to extend enduring learner reach')
  }

  // 3. Graceful template-aligned fallback when concept is minimal / vague
  let isFallback = false
  if (componentIds.length === 0) {
    isFallback = true
    const tplLabel = (input.templateName || input.templateId || '').toLowerCase()
    if (/qi|quality improvement|t1|t5|t7/.test(tplLabel)) {
      addComp('baseline', `Baseline default for ${input.templateName || 'Quality Improvement'} template`)
      addComp('auditfb', `Core QI intervention aligned with ${input.templateName || 'Quality Improvement'} template`)
    }
    else if (/symposium|t6/.test(tplLabel)) {
      addComp('symposium', `Primary live format for ${input.templateName || 'Live Symposium'} template`)
      addComp('webcast', 'Standard enduring extension paired with live symposia')
    }
    else {
      addComp('webcast', `Baseline enduring format for ${input.templateName || 'selected'} template`)
      addComp('cases', 'Interactive case-based application recommended for clinical pathways')
    }
  }

  // 4. Detect partner mentions against known historical partners
  const partners: string[] = []
  for (const p of input.knownPartners) {
    const clean = p.replace(/^\[|\]$/g, '').trim()
    if (clean.length >= 3 && lc.includes(clean.toLowerCase())) {
      partners.push(p)
    }
  }

  return {
    componentIds,
    reasons,
    partners,
    conference: detectedConference,
    isFallback,
  }
}

export interface SampleWizardPreset {
  name: string
  ta: string
  disease: string
  preferredTemplateId: string
  conceptHtml: string
}

export function getSampleWizardData(preferredTa?: string): SampleWizardPreset {
  if (preferredTa === 'Infectious Disease') {
    return {
      name: 'HIV & Viral Hepatitis Coinfection QI — 2027 Cycle',
      ta: 'Infectious Disease',
      disease: 'HIV',
      preferredTemplateId: 't7',
      conceptHtml:
        '<p>People living with HIV and viral hepatitis coinfection continue to face fragmented screening, overlapping stigma, and delayed treatment initiation in community clinics. Many infectious disease clinicians and primary care providers report uncertainty sequencing modern ART alongside hepatitis therapies.</p><p>Aligned with IDWeek 2026, this quality improvement initiative combines a live symposium, baseline clinic enrollment and chart audits, live audit-feedback sessions, and an online QI navigator with a culturally aware communication guide to drive measurable practice-level improvements in screening and SVR outcomes.</p><ul><li>Primary audience: infectious disease specialists, community HIV clinic teams, NPs/PAs, and pharmacists</li><li>Partner channel: MedPage Today for national dissemination</li></ul>',
    }
  }

  if (preferredTa === 'Cardiology') {
    return {
      name: 'GDMT Optimization in Primary Care Heart Failure — 2027',
      ta: 'Cardiology',
      disease: 'Heart Failure',
      preferredTemplateId: 't5',
      conceptHtml:
        '<p>Despite updated AHA/ACC guidelines, fewer than 35% of eligible heart failure patients in community settings receive target doses of quadruple guideline-directed medical therapy (GDMT). Primary care clinicians and cardiology APPs cite clinical inertia and monitoring barriers when titrating therapy.</p><p>Anchored around AHA Scientific Sessions 2026, this program pairs a live symposium and on-demand webcast with interactive clinical case challenges and point-of-care provider guides to improve GDMT initiation and follow-up adherence across community practices.</p>',
    }
  }

  return {
    name: 'MRD-Guided AML Pathway — 2027 Cycle',
    ta: 'Oncology',
    disease: 'AML',
    preferredTemplateId: 't4',
    conceptHtml:
      '<p>Frontline treatment decisions in acute myeloid leukemia increasingly depend on measurable residual disease (MRD) results, yet many community hematologist-oncologists report limited confidence in ordering, interpreting, and acting on MRD testing.</p><p>Launching alongside ASH 2026, this educational learning pathway moves learners from foundational knowledge at a live symposium and enduring webcast to interactive clinical case challenges, then to practice-level change through baseline and follow-up chart audits with live audit-feedback sessions.</p><ul><li>Primary audience: community hematologist-oncologists and advanced practice providers</li><li>Core gap: translating MRD results into frontline treatment and transplant referral decisions</li><li>Intended outcome: more consistent MRD-informed decision-making across participating practices, disseminated with MedPage Today</li></ul>',
  }
}
