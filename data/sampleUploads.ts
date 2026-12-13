import type {
  ComponentCategory,
  ProgramComponent,
  SampleUploadPreset,
  SectionTypeCategory,
  WizardSectionSpec,
} from '~/types/grantWriter'
import { CONFERENCE_CATALOG } from '~/utils/wizardAiPass'

export const BASELINE_SECTION_TYPE_CATEGORIES: SectionTypeCategory[] = [
  { name: 'Cover / Title', items: ['Cover Page'] },
  { name: 'Executive Summary', items: ['Executive Summary'] },
  { name: 'About PRIME', items: ['Why PRIME?', 'PRIME’s Therapeutic Expertise'] },
  { name: 'Needs Assessment / Educational Gap', items: ['Needs Assessment', 'Gap Analysis', 'Barriers to Optimal Care'] },
  { name: 'Program Design & Educational Format', items: ['Learning Objectives', 'Educational Design and Methods', 'Project Design and Methods'] },
  { name: 'Target Audience & Recruitment', items: ['Target Audience', 'Recruitment and Enrollment of Sites'] },
  { name: 'Outcomes & Evaluation Plan', items: ['Evaluation Plan', 'Outcomes Measurement Plan'] },
  { name: 'Accreditation & Compliance', items: ['CME Accreditation Statement'] },
  { name: 'Faculty & Partners', items: ['Faculty & Planning Committee', 'Partner Organization Roles'] },
  { name: 'Budget / Commercial Support', items: ['Budget Narrative'] },
  { name: 'Other', items: ['References'] },
]

export const COMPONENT_CATEGORIES: ComponentCategory[] = [
  { id: 'live', name: 'Live & Interactive Educational Events' },
  { id: 'digital', name: 'On-Demand & Micro-Learning Digital Media' },
  { id: 'poc', name: 'Point-of-Care Clinical Guides & Patient Resources' },
  { id: 'data', name: 'Data, Research, & Analytics' },
]

const PRE = 'Pre/post knowledge assessment'

export const MASTER_COMPONENTS: ProgramComponent[] = [
  { id: 'webinar', cat: 'live', label: 'Multi-Accredited Live National Webinar', desc: 'Expert-led live virtual broadcast with case discussions, live polling and interactive Q&A on evidence-based practice.', rules: [PRE, 'Program evaluation survey'] },
  { id: 'symposium', cat: 'live', label: 'Live Symposium / ConnectED Platform', desc: 'Multi-faceted live (often livestreamed) event with patient video vignettes, clinical encounter labs, case-based scenarios and audience engagement tools.', rules: [PRE, 'Commitment-to-change survey'] },
  { id: 'auditfb', cat: 'live', label: 'Audit-Feedback Sessions', desc: 'Expert-led sessions that review site-specific baseline data, highlight best practices and guide clinic-level action plans.', rules: ['Action-plan tracking', 'Follow-up practice survey'] },
  { id: 'qiexchange', cat: 'live', label: 'Quality Improvement (QI) Exchange Sessions', desc: 'Peer-to-peer forums where clinics review benchmark reports, discuss implementation progress, problem-solve barriers and refine action plans.', rules: ['Benchmark report review', 'Follow-up practice survey'] },
  { id: 'ppcollab', cat: 'live', label: 'Patient-Provider Collaborative Learning Sessions', desc: 'Locally hosted, expert-facilitated sessions to improve communication, patient empowerment and shared decision-making.', rules: ['Patient & provider surveys'] },
  { id: 'summits', cat: 'live', label: 'Treatment Optimization / Collaborative Summits', desc: 'Regional live sessions using small-group, micro case-based activities to share clinical pearls and apply the latest guidelines.', rules: ['Commitment-to-change survey', 'Follow-up survey'] },
  { id: 'officehours', cat: 'live', label: 'Emerging Evidence Deep Dive Office Hours', desc: 'Open, conversational virtual forum held post-webinar to explore nuanced clinical questions and complex cases.', rules: ['Question-theme analysis'] },
  { id: 'webcast', cat: 'digital', label: 'Multi-Accredited On-Demand Webcast', desc: 'Post-produced recording of a live webinar or symposium with on-demand polling and downloadable slides, typically available for 12 months.', rules: [PRE, 'Follow-up survey'] },
  { id: 'podcast', cat: 'digital', label: 'On-Demand Video Podcast Series', desc: 'Micro-learning video and audio podcasts on specific clinical aspects or extending live-event content.', rules: ['Engagement analytics', 'Post-test'] },
  { id: 'cases', cat: 'digital', label: 'Interactive Clinical Case Challenges', desc: 'Guided patient treatment journeys with history, lab data, interactive questions, immediate expert feedback and rationales.', rules: ['Case-based performance assessment'] },
  { id: 'biodigital', cat: 'digital', label: 'BioDigital Animation', desc: 'Interactive 3D medical animation of disease pathophysiology, signaling pathways and affected organs, with expert voiceover.', rules: ['Engagement analytics'] },
  { id: 'theratalk', cat: 'digital', label: 'TheraTalk On-Demand Video', desc: 'Expert-led video discussion with 3D animation and patient testimonials on novel therapies and unmet needs.', rules: [PRE] },
  { id: 'micdrop', cat: 'digital', label: 'Clinical Mic Drop', desc: 'Concise faculty interview on the design, outcomes and clinical implications of pivotal trials.', rules: ['Engagement analytics'] },
  { id: 'booster', cat: 'digital', label: 'Booster Quiz', desc: 'Short, focused interactive quiz that reinforces critical evidence and new trial data.', rules: ['Knowledge retention score'] },
  { id: 'playbooks', cat: 'poc', label: 'Clinical Playbooks & Protocol Templates', desc: 'Customizable, region-specific guides with protocol templates for treatment initiation, monitoring, staffing and care management.', rules: ['Adoption survey'] },
  { id: 'pocres', cat: 'poc', label: 'Point-of-Care Provider Resources', desc: 'Quick-reference materials for practice: flip books, workflow guides, clinical trials pocket guides, communication guides.', rules: ['Utility survey'] },
  { id: 'faq', cat: 'poc', label: 'Downloadable FAQ Resource', desc: 'Compiled answers to common real-world clinical questions gathered during program registration.', rules: ['Download analytics'] },
  { id: 'patientkit', cat: 'poc', label: 'Patient Education Toolkits & Trackers', desc: 'Patient-facing resources for shared decision-making, symptom and adverse-event tracking, and practical disease-management tips.', rules: ['Patient-reported outcomes survey'] },
  { id: 'qinav', cat: 'poc', label: 'Online QI Navigator', desc: 'Digital hub with best-practice tutorials, mock clinical consultations, enduring presentations and guides for running QI locally.', rules: ['Utilization analytics', PRE] },
  { id: 'aihub', cat: 'poc', label: 'AI-Curated Content Hub', desc: 'Platform that curates the latest insights from peer-reviewed publications and clinical conferences using machine learning and user analytics.', rules: ['Engagement analytics'] },
  { id: 'baseline', cat: 'data', label: 'Clinic Enrollment and Baseline Data Collection', desc: 'Recruit clinics, identify champions and run baseline surveys mapping practice patterns, provider confidence and workflow barriers.', rules: ['Baseline practice survey'] },
  { id: 'rwdata', cat: 'data', label: 'Real-World Performance Data Assessment', desc: 'Claims-based outcomes analysis comparing pre- and post-intervention treatment patterns against matched controls.', rules: ['Claims-based pre/post vs. matched control'] },
  { id: 'abstract', cat: 'data', label: 'Abstract Submission', desc: 'Submit program outcomes, survey data or performance metrics to leading peer-reviewed medical conferences.', rules: ['Outcomes publication'] },
]

export const AI_COMPONENT_PICKS: Record<string, string> = {
  symposium: 'Core concept: “foundational knowledge” delivered at a live event',
  webcast: 'Pairs with the live symposium in most past Educational Learning Pathway grants',
  cases: 'Core concept: “case-based application”',
  baseline: 'Core concept: “baseline … chart audits” at participating practices',
  auditfb: 'Core concept: “practice-level change” measured with follow-up audits',
}

export const SAMPLE_CONCEPT_HTML =
  '<p>Frontline treatment decisions in acute myeloid leukemia increasingly depend on measurable residual disease (MRD) results, yet many community hematologist-oncologists report limited confidence in ordering, interpreting and acting on MRD testing.</p><p>This educational learning pathway will help clinicians integrate MRD assessment into frontline and post-remission decisions. It moves learners from foundational knowledge to case-based application, then to practice-level change through baseline and follow-up chart audits.</p><ul><li>Primary audience: community hematologist-oncologists and advanced practice providers</li><li>Core gap: translating MRD results into treatment and transplant referral decisions</li><li>Intended outcome: more consistent MRD-informed decision-making across participating practices</li></ul>'

export const SCAN_STEPS: Array<[string, string]> = [
  ['Reading the title page and executive summary', 'found the title'],
  ['Matching therapeutic area', 'checked against master list'],
  ['Matching disease state', 'checked within TA'],
  ['Matching program formats, without TA or disease terms', 'TA-agnostic guardrail applied'],
  ['Matching supporters', 'checked against master list'],
]

export const INGEST_STAGES = [
  'Splitting by heading hierarchy',
  'Classifying sections into groupings',
  'Matching sections to the library',
  'Indexing chunks with inherited tags',
]

export const TA_CONFERENCE_VARIANTS: Record<string, string[]> = {
  'Infectious Disease': ['IDWeek', 'ACTHIV', 'AIDS 2026', 'AASLD · The Liver Meeting'],
  Oncology: ['ASCO Annual Meeting', 'ASH Annual Meeting', 'ESMO Congress', 'SABCS'],
  Cardiology: ['ACC Scientific Session', 'AHA Scientific Sessions', 'ESC Congress'],
  Immunology: ['AAD Annual Meeting', 'ACR Convergence', 'EADV Congress'],
  'General (all TAs)': ['IDWeek', 'ASCO Annual Meeting', 'ASH Annual Meeting', 'AHA Scientific Sessions'],
}

export function wizardSectionsForTemplate(templateId: string): WizardSectionSpec[] {
  const S = (title: string, rule: WizardSectionSpec['rule'], required = true, link = ''): WizardSectionSpec => ({
    title,
    rule,
    required,
    link,
  })
  const ELP: WizardSectionSpec[] = [
    S('Executive Summary', 'ai'),
    S('Needs Assessment', 'ai'),
    S('Gap Analysis', 'ai'),
    S('Learning Objectives', 'ai'),
    S('Target Audience', 'ai'),
    S('Learning Pathway Overview', 'ai'),
    S('Educational Design & Format', 'ai'),
    S('Program Components', 'component'),
    S('Clinical Case Challenges', 'ai', false, 'cases'),
    S('Patient Perspective Integration', 'ai', false),
    S('Faculty & Planning Committee', 'blank'),
    S('Recruitment & Promotion Plan', 'ai'),
    S('Partner Roles', 'ai', false, 'partners'),
    S('Outcomes Measurement Plan', 'latest'),
    S('Evaluation Methodology', 'latest'),
    S('Data Analysis & Reporting', 'ai'),
    S('Timeline & Milestones', 'blank'),
    S('Accreditation', 'latest'),
    S('Organizational Overview & Awards', 'latest', false),
    S('Data Privacy & Security', 'latest'),
    S('Faculty Disclosure Policy', 'latest'),
    S('Sustainability & Dissemination', 'ai', false),
    S('References', 'ai'),
    S('Budget Narrative', 'blank'),
  ]
  const QI: WizardSectionSpec[] = [
    S('Executive Summary', 'ai'),
    S('Program Components', 'component'),
    S('Needs Assessment', 'ai'),
    S('Gap Analysis', 'ai'),
    S('Learning Objectives', 'ai'),
    S('Target Audience', 'ai'),
    S('Educational Design', 'ai'),
    S('Quality Improvement Methodology', 'latest'),
    S('Outcomes Measurement Plan', 'latest'),
    S('Faculty & Planning Committee', 'blank'),
    S('Timeline & Milestones', 'blank', false),
    S('Accreditation', 'latest'),
    S('Organizational Overview & Awards', 'latest', false),
  ]
  if (templateId === 't4') return ELP
  if (templateId === 't2') return ELP.filter(s => s.title !== 'Patient Perspective Integration' && s.title !== 'Partner Roles')
  return QI
}

export interface ConferenceLookupResult {
  conference: string
  start: string
  end: string
  locationFormat: string
  audienceProfile: string
  scientificContext: string
  taHint?: string
}

export function lookupConference(url: string): ConferenceLookupResult | { error: 'invalid' | 'notfound' } {
  if (!/^https?:\/\/[^\s.]+\.[^\s]+/i.test(url)) return { error: 'invalid' }
  const match = CONFERENCE_CATALOG.find(entry => entry.urlPattern.test(url))
  if (match) {
    return {
      conference: match.name,
      start: match.start,
      end: match.end,
      locationFormat: match.locationFormat,
      audienceProfile: match.audienceProfile,
      scientificContext: match.scientificContext,
      taHint: match.tas[0],
    }
  }
  return { error: 'notfound' }
}

const PARTIAL = 'Partial match. Confirm it or choose a closer section type.'
const NOMATCH = 'No close match. Choose a section type or add it as a new one.'

const sec = (id: string, level: 1 | 2 | 3, heading: string, excerpt: string, type: string, help = '') => ({
  id,
  level,
  heading,
  excerpt,
  type,
  needsReview: Boolean(help),
  help,
})

/** 3 selectable sample .docx presets for single and multi-upload Day-0 / Full Library testing. */
export const SAMPLE_UPLOAD_PRESETS: SampleUploadPreset[] = [
  {
    id: 'hr-mds',
    label: 'HR-MDS Case Challenge (Oncology)',
    badge: 'Fuzzy match + NEW tags',
    fileName: 'HR-MDS_CaseChallenge_ELP_FINAL.docx',
    fileSize: '2.3 MB',
    title: 'Advancing Risk-Adapted Care in Higher-Risk Myelodysplastic Syndromes',
    rawTa: 'Hematologic Oncology',
    canonicalTa: 'Oncology',
    taMatchNote: 'Auto-matched: the document says “Hematologic Oncology.”',
    rawDisease: 'higher-risk myelodysplastic syndromes',
    canonicalDisease: 'Higher-Risk MDS',
    diseaseSimilar: 'Myelodysplastic Syndromes (MDS)',
    diseaseMatchNote: 'Not in the Oncology list yet. Found as “higher-risk myelodysplastic syndromes.”',
    rawFormats: [
      { raw: 'Oncology Educational Learning Pathway', canonical: 'Educational Learning Pathway' },
      { raw: 'Oncology Clinical Case Challenge Series', canonical: 'Clinical Case Challenge Series' },
    ],
    rawSupporters: [
      { raw: 'Supporter A Pharmaceuticals, Inc.', canonical: 'Supporter A' },
      { raw: 'Supporter J', canonical: 'Supporter J' },
    ],
    status: 'Approved',
    sections: [
      sec('s1', 1, 'Proposal Cover', 'Advancing Risk-Adapted Care in Higher-Risk Myelodysplastic Syndromes · Submitted by PRIME Education, LLC · Requested amount…', 'Cover Page'),
      sec('s2', 1, 'Executive Overview', 'Patients with higher-risk MDS face rapid progression to AML, yet risk stratification with IPSS-M remains inconsistent in community practice…', 'Executive Summary'),
      sec('s3', 1, 'About PRIME Education', 'PRIME Education has delivered more than 1,000 accredited activities and is recognized for outcomes-driven, evidence-based education…', 'Why PRIME?'),
      sec('s4', 1, 'Statement of Need', 'Recent surveys indicate that fewer than half of community hematologists routinely apply molecular risk models when selecting therapy…', 'Needs Assessment'),
      sec('s5', 2, 'Practice Gaps in Higher-Risk MDS Risk Stratification', 'Gap 1: Inconsistent use of IPSS-M. Gap 2: Delays in referral for transplant evaluation. Gap 3: Limited use of shared decision-making…', 'Gap Analysis'),
      sec('s5b', 3, 'IPSS-M Molecular Testing Barriers', 'Community hematology practices cite 14-day NGS turnaround times and uncertainty around integrating TP53 multi-hit status into transplant referral decisions…', 'Barriers to Optimal Care'),
      sec('s6', 2, 'Barriers to Timely HMA Initiation', 'Clinicians report uncertainty about when to start hypomethylating agents and how long to continue therapy before assessing response…', 'Barriers to Optimal Care', PARTIAL),
      sec('s7', 1, 'Learning Objectives', 'Upon completion, participants should be able to: apply IPSS-M to classify patients; select appropriate frontline therapy…', 'Learning Objectives'),
      sec('s8', 1, 'Educational Approach', 'This Educational Learning Pathway combines on-demand modules with a series of interactive clinical case challenges…', 'Educational Design and Methods'),
      sec('s9', 2, 'Clinical Case Challenge Series', 'Four case challenges will present patients at different risk levels; learners choose management steps and receive expert feedback…', 'Educational Design and Methods', NOMATCH),
      sec('s10', 1, 'Intended Audience', 'Hematologist-oncologists, advanced practice providers, and pharmacists caring for patients with MDS in community and academic settings…', 'Target Audience'),
      sec('s11', 1, 'Measuring Impact', 'Outcomes will be measured at Moore’s Levels 1–5 using pre/post-tests, case-based assessments, and 60-day follow-up surveys…', 'Outcomes Measurement Plan'),
      sec('s12', 1, 'Disclosure and Commercial Support Policy', 'In accordance with the ACCME Standards for Integrity and Independence, all faculty disclosures will be collected and mitigated…', 'CME Accreditation Statement', PARTIAL),
      sec('s13', 1, 'Faculty', 'Course Director: [Name], MD, Professor of Medicine, Division of Hematology. Faculty will be selected based on expertise in MDS…', 'Faculty & Planning Committee'),
      sec('s14', 1, 'Budget Justification', 'The requested budget of $185,000 covers content development, faculty honoraria, platform hosting, and outcomes analysis…', 'Budget Narrative'),
      sec('s15', 1, 'References', '1. Bernard E, et al. Molecular International Prognostic Scoring System for MDS. NEJM Evid. 2022…', 'References'),
    ],
  },
  {
    id: 'aml-qi',
    label: 'Frontline AML QI (Oncology)',
    badge: 'Great Day-0 Grant #1',
    fileName: 'AML_Frontline_QI_FINAL.docx',
    fileSize: '1.9 MB',
    title: 'Closing Gaps in Frontline AML Treatment Selection',
    rawTa: 'Oncology',
    canonicalTa: 'Oncology',
    taMatchNote: 'Auto-matched to existing Oncology therapeutic area.',
    rawDisease: 'AML',
    canonicalDisease: 'AML',
    diseaseMatchNote: 'Detected from executive summary.',
    rawFormats: [
      { raw: 'Oncology Quality Improvement', canonical: 'Quality Improvement' },
    ],
    rawSupporters: [
      { raw: 'Supporter A', canonical: 'Supporter A' },
      { raw: 'Supporter B', canonical: 'Supporter B' },
    ],
    status: 'Approved',
    sections: [
      sec('a1', 1, 'Executive Summary', 'Frontline treatment decisions in acute myeloid leukemia increasingly depend on molecular profiling and MRD assessment…', 'Executive Summary'),
      sec('a2', 1, 'Needs Assessment', 'Community hematologists report delays in turnaround and inconsistent integration of mutation panels prior to induction therapy…', 'Needs Assessment'),
      sec('a3', 2, 'Gap Analysis', 'Key practice gaps include delayed molecular testing, underutilization of risk-adapted regimens, and inconsistent transplant referral…', 'Gap Analysis'),
      sec('a3b', 3, 'MRD Turnaround & Transplant Referral Delays', 'Baseline clinic audits show fewer than 40% of community practices receive MRD flow cytometry results before post-remission consolidation decisions…', 'Barriers to Optimal Care'),
      sec('a4', 1, 'Learning Objectives', 'Apply cytogenetic and molecular risk models to guide frontline AML therapy selection…', 'Learning Objectives'),
      sec('a5', 1, 'Quality Improvement Methodology', 'PRIME’s Plan-Do-Study-Act QI methodology pairs baseline chart audits with live audit-feedback coaching…', 'Project Design and Methods', PARTIAL),
      sec('a6', 1, 'Outcomes Measurement Plan', 'Practice-level changes will be evaluated through baseline and 90-day post-intervention chart audits…', 'Outcomes Measurement Plan'),
      sec('a7', 1, 'CME Accreditation Statement', 'Jointly accredited for physicians, nurses, and pharmacists in accordance with ACCME standards…', 'CME Accreditation Statement'),
      sec('a8', 1, 'References', '1. Döhner H, et al. Diagnosis and management of AML in adults: 2022 ELN recommendations…', 'References'),
    ],
  },
  {
    id: 'psoriasis-imm',
    label: 'Psoriasis ELP (Immunology)',
    badge: 'Adds 2nd Therapeutic Area',
    fileName: 'Psoriasis_Biologics_ELP_FINAL.docx',
    fileSize: '1.7 MB',
    title: 'Optimizing Early Biologic Selection in Moderate-to-Severe Psoriasis',
    rawTa: 'Immunology',
    canonicalTa: 'Immunology',
    taMatchNote: 'Auto-matched to existing Immunology therapeutic area.',
    rawDisease: 'Psoriasis',
    canonicalDisease: 'Psoriasis',
    diseaseMatchNote: 'Detected from title page and needs assessment.',
    rawFormats: [
      { raw: 'Immunology Educational Learning Pathway', canonical: 'Educational Learning Pathway' },
    ],
    rawSupporters: [
      { raw: 'Supporter K', canonical: 'Supporter K' },
    ],
    status: 'Approved',
    sections: [
      sec('p1', 1, 'Executive Summary', 'Patients with moderate-to-severe plaque psoriasis often experience prolonged delays before initiating targeted IL-17 or IL-23 biologics…', 'Executive Summary'),
      sec('p2', 1, 'Needs Assessment', 'Real-world dermatology claims show suboptimal treat-to-target adherence and under-recognition of psoriatic arthritis comorbidities…', 'Needs Assessment'),
      sec('p3', 1, 'Learning Objectives', 'Differentiate IL-17 and IL-23 inhibitors based on efficacy, durability, and comorbidity profile…', 'Learning Objectives'),
      sec('p4', 1, 'Educational Design and Methods', 'An enduring online pathway combined with interactive dermatology case challenges and patient-provider communication tools…', 'Educational Design and Methods'),
      sec('p5', 2, 'Patient Shared Decision-Making Toolkit', 'Printable discussion guide helping dermatologists align biologic selection with patient goals…', 'Target Audience', NOMATCH),
      sec('p6', 1, 'Evaluation Plan', 'Moore’s Levels 1–4 outcomes tracked across pre/post assessments and 60-day practice surveys…', 'Evaluation Plan'),
      sec('p7', 1, 'References', '1. Armstrong AW, et al. Advances in Psoriasis Therapy. JAMA Dermatology…', 'References'),
    ],
  },
]
