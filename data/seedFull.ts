import type {
  EditorDraftDoc,
  GrantRecord,
  LibraryImage,
  PastGrantMatch,
  ScenarioSnapshot,
  SectionLibraryEntry,
  TemplateRecord,
  TemplateSection,
} from '~/types/grantWriter'
import { BASELINE_SECTION_TYPE_CATEGORIES } from '~/data/sampleUploads'

function makeSection(
  id: string,
  title: string,
  rule: TemplateSection['rule'],
  extra: Partial<TemplateSection> = {},
): TemplateSection {
  return {
    id,
    title,
    rule,
    prompt: '',
    note: '',
    required: true,
    lockEdit: false,
    level: 1,
    filters: null,
    grantId: null,
    ...extra,
  }
}

const EXEC_PROMPT =
  'Summarize the program in one page: the burden of viral hepatitis coinfection among people living with HIV, the practice gaps it addresses, the QI approach and partners, and the expected outcomes for {Supporters}.'

export const TEMPLATE_PRESETS: Record<'oncology-qi' | 'id-global-qi', TemplateSection[]> = {
  'oncology-qi': [
    makeSection('s1', 'Executive Summary', 'ai', { prompt: 'Summarize the needs assessment and state the learning objectives. Name the target audience and the {Program Format}, and keep it under 300 words.', filters: { ta: ['Oncology'] } }),
    makeSection('s2', 'Needs Assessment', 'ai', { prompt: 'Describe the current practice gaps in {Disease State} management using the most recent evidence. Note relevant guideline changes and the impact of each gap on patients.', filters: { ta: ['Oncology'] } }),
    makeSection('s3', 'Gap Analysis', 'ai', { level: 2, prompt: 'Translate the needs assessment into knowledge, competence and performance gaps. Present each gap with its likely cause.', matchDraftContext: true }),
    makeSection('s4', 'Learning Objectives', 'ai', { prompt: 'Write 3–5 measurable learning objectives that map one-to-one to the gaps. Start each with an action verb.' }),
    makeSection('s5', 'Target Audience', 'ai', { level: 2, prompt: 'Define the primary and secondary audiences for this {Program Format} and explain why they are positioned to close the gaps.' }),
    makeSection('s6', 'Educational Design', 'ai', { prompt: '' }),
    makeSection('s7', 'Quality Improvement Methodology', 'specific', { grantId: 'g2', filters: { component: ['Live Audit-Feedback Sessions'] } }),
    makeSection('s8', 'Outcomes Measurement Plan', 'latest'),
    makeSection('s9', 'Faculty & Planning Committee', 'blank', { note: 'List faculty with credentials and planned role.' }),
    makeSection('s10', 'Timeline & Milestones', 'blank', { required: false }),
    makeSection('s11', 'Accreditation', 'latest', { lockEdit: true }),
    makeSection('s12', 'Organizational Overview & Awards', 'latest', { required: false }),
  ],
  'id-global-qi': [
    makeSection('f_cover', 'Cover Page', 'blank', { note: 'Groups the cover page blocks. Its own heading isn’t printed.' }),
    makeSection('f_cov1', 'Proposal Header', 'ai', { level: 2, prompt: 'Write the cover header: the full grant title and the line “Full Educational Grant Proposal – {Submission Date}”. Base the title on the core concept.' }),
    makeSection('f_cov2', 'Partners Grid', 'latest', { level: 2, filters: { partner: ['MedPage Today', 'ISID', 'IDSA', 'AGA'] } }),
    makeSection('f_cov3', 'Corporate Awards', 'latest', { level: 2 }),
    makeSection('f_cov4', 'TA Conference Presentations', 'latest', { level: 2 }),
    makeSection('f_cov5', 'Point of Contact & Footer', 'latest', { level: 2 }),
    makeSection('f_exec', 'Executive Summary', 'ai', { prompt: EXEC_PROMPT, filters: { ta: ['Infectious Disease'], disease: ['HIV'] } }),
    makeSection('f_why', 'Why PRIME?', 'latest', { lockEdit: true }),
    makeSection('f_why1', 'PRIME’s Expertise in HIV and Viral Hepatitis', 'latest', { level: 2, lockEdit: true, filters: { ta: ['Infectious Disease'], disease: ['HIV'] } }),
    makeSection('f_why2', 'Select PRIME References and Publications', 'latest', { level: 2 }),
    makeSection('f_na', 'Needs Assessment', 'ai', { prompt: 'Open with a summary of the key gaps and educational needs for {Disease State}. Keep the overview short: the evidence for each gap is drafted in the subsections that follow.', filters: { ta: ['Infectious Disease'], disease: ['HIV'] } }),
    makeSection('f_na1', 'The Significant Burden of Viral Hepatitis Coinfection Among People Living With HIV', 'ai', { level: 2, prompt: 'Describe the global and regional burden of viral hepatitis coinfection among people living with HIV, including how coinfection affects disease progression, treatment decisions and engagement in care. Cite recent epidemiologic sources.', filters: { ta: ['Infectious Disease'], disease: ['HIV', 'Hepatitis C', 'Hepatitis B'] } }),
    makeSection('f_na2', 'Evolving Therapies and Provider Challenges in the Era of Modern ART', 'ai', { level: 2, prompt: 'Explain how modern ART and evolving hepatitis therapies change management for coinfected patients, and the challenges providers report in selecting, sequencing and monitoring treatment. Cite current guidelines.', filters: { ta: ['Infectious Disease'], disease: ['HIV'] } }),
    makeSection('f_na3', 'Overlapping Stigma in People Living With HIV and Viral Hepatitis', 'ai', { level: 2, prompt: 'Describe the specific intersectional stigma faced by {Disease State} patients. Highlight how fear of double disclosure impacts willingness to engage with health systems, especially for populations involving substance use. Focus on the need for non-stigmatizing, patient-centered care and cite the impact on Sustained Virologic Response (SVR).', filters: { ta: ['Infectious Disease'], disease: ['HIV'] } }),
    makeSection('f_na4', 'Recent PRIME Data in HIV and Viral Hepatitis', 'latest', { level: 2 }),
    makeSection('f_na5', 'References', 'blank', { level: 2, note: 'List the references cited in the Needs Assessment.' }),
    makeSection('f_ed', 'Educational Design and Methods', 'ai', { prompt: 'Introduce the educational design and explain how it responds to the gaps identified in the Needs Assessment.' }),
    makeSection('f_ed1', 'Learning Objectives', 'ai', { level: 2, prompt: 'Write 3–5 measurable learning objectives that map one-to-one to the gaps in the Needs Assessment. Start each with an action verb.' }),
    makeSection('f_ed2', 'Target Audience and Accreditations', 'ai', { level: 2, prompt: 'Define the primary and secondary audiences for this {Program Format} program and list the accreditations offered for each profession.' }),
    makeSection('f_pd', 'Project Design and Methods', 'ai', { prompt: 'Outline the Quality Improvement (QI) methodology based on the Executive Summary context. You must include and structure the following sequence: 1) Clinic Enrollment and Baseline Data Collection, 2) Live Audit-Feedback Sessions featuring the Culturally Aware Communication Guide, 3) the Multi-Accredited Online QI Navigator, 4) Coinfection Collaborative Summits, and 5) Abstract Submission. Emphasize culturally competent strategies and practical tools.', filters: { component: ['Live Audit-Feedback Sessions'] } }),
    makeSection('f_pd1', 'Recruitment and Enrollment of HIV Clinics', 'ai', { level: 2, prompt: 'Describe how participating HIV clinics are recruited and enrolled, the selection criteria, and the commitment expected from each site.' }),
    makeSection('f_pd2', 'Baseline Assessment: HCP Surveys', 'ai', { level: 2, prompt: 'Describe the baseline HCP survey and list the practice areas it measures.' }),
    makeSection('f_pd3', 'Four (4) 1.0-hour Live Audit-Feedback Sessions', 'ai', { level: 2, prompt: 'Describe the live audit-feedback sessions: their agenda, how baseline data are reviewed with each clinic, and how action plans are set and refined.' }),
    makeSection('f_pd4', 'Multi-Accredited Online QI Navigator', 'ai', { level: 2, prompt: 'Introduce the online QI Navigator and how clinicians use it between live sessions.' }),
    makeSection('f_pd41', 'Culturally Aware Communication Guide', 'ai', { level: 3, prompt: 'Describe the Culturally Aware Communication Guide, what it covers and how clinicians apply it in conversations with patients.' }),
    makeSection('f_pd42', 'Two (2) Mock Clinical Consultation Videos', 'ai', { level: 3, prompt: 'Describe the two mock consultation videos and the communication skills each one models.' }),
    makeSection('f_pd5', 'Two (2) 1.0-hour Live Coinfection Collaborative Summits', 'ai', { level: 2, prompt: 'Describe the collaborative summits: who attends, the agenda, and how clinics share results and lessons learned.' }),
    makeSection('f_pd6', 'Abstract Submission', 'ai', { level: 2, prompt: 'Describe the plan to submit program outcomes as an abstract, including target conferences and timing.' }),
    makeSection('f_ip', 'Implementation Plan', 'latest'),
    makeSection('f_ip1', 'Faculty Selection Criteria', 'latest', { level: 2 }),
    makeSection('f_ip2', 'Dissemination Strategies', 'ai', { level: 2, prompt: 'Outline how the program will be promoted to the target audience across PRIME and partner channels.' }),
    makeSection('f_ip21', 'PRIME Network', 'latest', { level: 3 }),
    makeSection('f_ip22', 'MedPage Today', 'latest', { level: 3 }),
    makeSection('f_ev', 'Evaluation Plan', 'latest'),
    makeSection('f_ev1', 'Outcomes Administration, Collection, and Analysis', 'latest', { level: 2 }),
    makeSection('f_ev2', 'Outcomes Communication Plan', 'latest', { level: 2 }),
    makeSection('f_ev3', 'References', 'blank', { level: 2, note: 'Compile the references cited across the proposal.' }),
  ],
}

export function createSampleEditorDoc(): EditorDraftDoc {
  const A = (title: string, sources: number, paras: string[], extra: Partial<EditorDraftDoc['sections'][number]> = {}) => ({
    key: extra.key || '',
    title,
    type: 'ai' as const,
    sources,
    paras,
    level: (extra.level || 1) as 1 | 2 | 3,
    ...extra,
  })
  const B = (title: string, tag: string, extra: Partial<EditorDraftDoc['sections'][number]> = {}) => ({
    key: extra.key || '',
    title,
    type: 'latest' as const,
    tag,
    paras: extra.paras || [`[Current text of the ${tag} boilerplate block is inserted here.]`],
    level: (extra.level || 1) as 1 | 2 | 3,
    ...extra,
  })
  const N = (title: string, placeholder: string, extra: Partial<EditorDraftDoc['sections'][number]> = {}) => ({
    key: extra.key || '',
    title,
    type: 'blank' as const,
    paras: [],
    placeholder,
    level: (extra.level || 1) as 1 | 2 | 3,
    ...extra,
  })
  const G = (title: string) => ({ key: '', title, type: 'group' as const, paras: [], level: 1 as const })
  const a2 = (title: string, extra: Partial<EditorDraftDoc['sections'][number]> = {}) =>
    A(title, 4, [`[AI-drafted text for “${title}” appears here, grounded in the core concept and matching library grants.]`], extra)

  const sections: EditorDraftDoc['sections'] = [
    G('Cover Page'),
    { key: '', title: 'Proposal Header', type: 'ai' as const, sources: 3, cover: 'header' as const, level: 2 as const, paras: [] },
    { key: '', title: 'Partners Grid', type: 'latest' as const, tag: 'Prime_Partner_Logos', cover: 'partners' as const, level: 2 as const, paras: [], items: ['AbsoluteCare', 'Health Access Free & Charitable Clinic', 'King’s College London', 'University of Bonn', 'MedPage Today', 'IDSA', 'AGA', 'ISID'] },
    B('Corporate Awards', 'Prime_Corporate_Awards', {
      level: 2,
      cover: 'awards',
      awards: [
        { years: '2025, 2023, 2022, 2017', name: 'ACEhp Alliance Industry Summit Best in Class Outcomes Poster Recognition' },
        { years: '2024, 2021, 2019', name: 'ACEhp William Campbell Felch Award for Research in CE' },
        { years: '2024', name: 'ACEhp Award for Outstanding Outcomes in CE Assessment' },
        { years: '2023, 2018', name: 'ACEhp Alliance Industry Summit Best in Class Outcomes Award' },
        { years: '2023', name: 'ACEhp Award for Outstanding Educational Collaboration' },
        { years: '2018', name: 'ACEhp Award for Outstanding CE Outcomes Assessment' },
        { years: '2017', name: 'ACEhp Award for Outstanding Innovation in Continuing Professional Development (CPD)' },
      ],
    }),
    B('TA Conference Presentations', 'Prime_TA_Conferences_Logos', { level: 2, cover: 'conf', items: ['IDWeek', 'ACTHIV', 'AIDS 2026', 'AASLD · The Liver Meeting'], variant: ' · Infectious Disease variant' }),
    B('Point of Contact & Footer', 'Prime_Contact_Footer', { level: 2, cover: 'footer' }),
    A(
      'Executive Summary',
      6,
      [
        'The clinical management of people living with HIV (PLWH) has been revolutionized by modern antiretroviral therapy (ART), yet viral hepatitis coinfection remains a primary driver of liver-related morbidity and mortality. Because HIV and viral hepatitis share transmission routes, coinfection is a pressing global challenge, and the synergy between these viruses accelerates disease progression.',
        'Despite significant progress in HIV treatment, gaps in clinical decision-making and persistent stigma continue to place people living with HIV, particularly those with viral hepatitis coinfection, at increased risk. A critical safety gap has emerged as clinicians transition patients to newer two-drug regimens, many of which are HBV-inactive.',
        'PRIME proposes an innovative quality improvement initiative to assess gaps in care utilizing real-world data, equipping clinical teams with resources to develop effective action plans, including tools to support culturally competent care for patients with HIV and viral hepatitis coinfection, while measuring tangible improvements.',
      ],
      {
        key: 'exec',
        after: [
          'Always the Right Audience: Using a well-established, highly successful program-location-and-recruitment methodology, PRIME will identify and recruit ID clinics in the US and Europe with high volumes of patients who have coinfection with HIV and viral hepatitis.',
        ],
      },
    ),
    { key: '', title: 'Program Components', type: 'component' as const, level: 2 as const, paras: [] },
    B('Why PRIME?', 'Prime_Why_PRIME', { locked: true }),
    B('PRIME’s Expertise in HIV and Viral Hepatitis', 'Prime_Expertise_InfectiousDisease', {
      level: 2,
      locked: true,
      paras: [
        'PRIME has extensive experience in designing, developing, implementing, and evaluating CE programs on HIV and viral hepatitis. In addition, we have presented the methods and findings of our research and education programs at major medical conferences, including recent posters at IDWeek, IAS, and The Liver Meeting.',
      ],
    }),
    B('Select PRIME References and Publications', 'Prime_Publications_Select', { level: 2 }),
    A('Needs Assessment', 5, ['[Summary of key gaps and educational needs for HIV and viral hepatitis coinfection. The evidence for each gap follows in the subsections below.]']),
    A('The Significant Burden of Viral Hepatitis Coinfection Among People Living With HIV', 6, ['Because HIV and viral hepatitis share transmission routes, coinfection is common, and it accelerates liver disease progression. Addressing hepatitis targets is no longer a standalone goal but a prerequisite for successful long-term HIV care. [Verify epidemiologic figures against cited sources.]'], { level: 2, key: 'burden' }),
    A('Evolving Therapies and Provider Challenges in the Era of Modern ART', 5, ['As clinicians transition patients to newer two-drug regimens, including long-acting injectables, many of which are HBV-inactive, screening for HBV before switching is inconsistent, creating a risk of HBV reactivation and serious liver injury. [Add citation.]'], { level: 2 }),
    A('Overlapping Stigma in People Living With HIV and Viral Hepatitis', 4, ['For co-infected patients, particularly people who inject drugs, overlapping stigma creates a fear of double disclosure that reduces willingness to engage with health systems. Non-stigmatizing, patient-centered care is essential to keeping patients in care and reaching Sustained Virologic Response (SVR). [Add citation.]'], { level: 2 }),
    B('Recent PRIME Data in HIV and Viral Hepatitis', 'Prime_Data_HIV_ViralHepatitis', { level: 2 }),
    N('References', 'List the references cited in the Needs Assessment.', { level: 2 }),
    A('Educational Design and Methods', 4, ['The initiative pairs real-world baseline data with live audit-feedback, peer collaboration and enduring online resources so that each clinic can set, implement and measure its own action plan.']),
    a2('Learning Objectives', { level: 2 }),
    A('Target Audience and Accreditations', 3, ['Primary target audience: Infectious diseases specialists and their teams who treat, care for, and/or support people living with HIV and viral hepatitis coinfection. Secondary target audience: Hepatologists, primary care providers, and their teams who treat, care for, and/or support people living with HIV and viral hepatitis coinfection.'], { level: 2 }),
    A('Project Design and Methods', 6, ['The QI initiative follows five stages: clinic enrollment and baseline data collection; live audit-feedback sessions featuring the Culturally Aware Communication Guide; the multi-accredited Online QI Navigator; Coinfection Collaborative Summits; and abstract submission.']),
    a2('Recruitment and Enrollment of HIV Clinics', { level: 2 }),
    a2('Baseline Assessment: HCP Surveys', { level: 2 }),
    a2('Four (4) 1.0-hour Live Audit-Feedback Sessions', { level: 2 }),
    a2('Multi-Accredited Online QI Navigator', { level: 2 }),
    a2('Culturally Aware Communication Guide', { level: 3 }),
    a2('Two (2) Mock Clinical Consultation Videos', { level: 3 }),
    a2('Two (2) 1.0-hour Live Coinfection Collaborative Summits', { level: 2 }),
    a2('Abstract Submission', { level: 2 }),
    B('Implementation Plan', 'Prime_Implementation_Plan'),
    B('Faculty Selection Criteria', 'Prime_Faculty_Selection', { level: 2 }),
    a2('Dissemination Strategies', { level: 2 }),
    B('PRIME Network', 'Prime_Network_Reach', { level: 3 }),
    B('MedPage Today', 'Prime_Partner_MedPageToday', { level: 3 }),
    B('Evaluation Plan', 'Prime_Evaluation_Plan'),
    B('Outcomes Administration, Collection, and Analysis', 'Prime_Outcomes_Methodology', { level: 2 }),
    B('Outcomes Communication Plan', 'Prime_Outcomes_Communication', { level: 2 }),
    N('References', 'Compile the references cited across the proposal.', { level: 2 }),
  ].map((s, k) => ({ ...s, key: s.key || `k${k}` }))

  return {
    id: 'd0',
    title: 'Care With Intention — Global HIV-Hepatitis QI',
    template: 'Infectious Disease – Global QI Base',
    templateId: 't7',
    scope: 'Infectious Disease · HIV & viral hepatitis coinfection',
    exportName: 'Care_With_Intention_HIV-Hepatitis_QI_Draft1.docx',
    sourceTags: 'Infectious Disease · HIV · Hepatitis B/C',
    pageBreakBefore: [
      'Executive Summary',
      'Why PRIME?',
      'Needs Assessment',
      'Educational Design and Methods',
      'Project Design and Methods',
      'Implementation Plan',
      'Evaluation Plan',
    ],
    sections,
    blocks: {
      exec: [
        {
          id: 'c1',
          type: 'callout',
          text: 'This Innovative Quality Improvement Initiative will equip teams from HIV clinics in the United States and Europe with evidence-based strategies, practical tools, and culturally-competent approaches to optimize care for people co-infected with HIV and viral hepatitis through: 1) Baseline assessments of practice patterns and barriers and facilitators to optimal care; 2) Focused audit-feedback sessions to review baseline survey data and develop action plans to close identified gaps; 3) Coinfection Collaborative Summits to discuss lessons learned; 4) Follow-up surveys to assess the impact of interventions; 5) Multi-accredited on-demand video; 6) Online QI Navigator; and 7) Abstract publication for further scalability and sustainability of the initiative.',
          rev: 0,
        },
      ],
      burden: [
        {
          id: 'q1',
          type: 'quote',
          text: '“Death from HCV is not emphasized enough…”',
          attr: '– Dr. Brianna Norton, Einstein College of Medicine',
          img: '',
          rev: 0,
        },
      ],
    },
    componentRows: [
      {
        id: 'baseline',
        type: 'Clinic Enrollment & Baseline Data',
        src: 'Exec Summary item 1',
        title: 'Clinic Enrollment and Baseline Data Collection',
        dates: 'March – June 2026',
        learners: '',
        bullets: [
          { t: '4 HIV clinics (2 in US, 2 in Europe) supporting high volumes of patients living with HIV and viral hepatitis coinfection' },
          { t: 'Baseline assessment will evaluate current practice patterns as well as barriers and facilitators to optimal care for patients with HIV and hepatitis coinfection' },
        ],
      },
      {
        id: 'auditfb',
        type: 'Audit-Feedback Sessions',
        src: 'Exec Summary item 2',
        title: 'Four (4) 1.0-hour Live Audit-Feedback Sessions',
        dates: 'May 27, 2026 – August 31, 2026',
        learners: '40',
        bullets: [
          { t: 'Led by 1 global HIV expert and 1 internal HCP per clinic' },
          { t: '2 sessions focused on HBV coinfection and 2 sessions focused on HCV coinfection' },
          { t: 'Guided review of survey data and evidence-based practices to support team-based identification of gaps and development of action plans' },
          {
            t: 'Each audit-feedback session will feature:',
            subs: [
              { h: 'Downloadable Culturally Aware Communication Guide', t: 'to support clinicians in addressing stigma, identifying barriers to care, and creating individualized care plans' },
              { h: 'Mock Clinical Consultation', t: 'with a provider and patient demonstrating the Guide in practice, endured in the Online QI Navigator as a standalone, nonaccredited activity' },
            ],
          },
        ],
      },
      {
        id: 'summits',
        type: 'Collaborative Summits',
        src: 'Exec Summary item 3',
        title: 'Two (2) 1.0-hour Live Coinfection Collaborative Summits',
        dates: 'September 15 – October 30, 2026',
        learners: '40',
        bullets: [
          { t: 'Participating clinic teams share lessons learned, successes, and remaining barriers from their action plans' },
          { t: 'Moderated by the global HIV expert faculty' },
        ],
      },
      {
        id: 'followup',
        type: 'Real-World Data & Analytics',
        src: 'Exec Summary item 4',
        title: 'Follow-up Surveys and Impact Assessment',
        dates: 'November – December 2026',
        learners: '',
        bullets: [
          { t: 'Repeat of baseline surveys with participating clinic teams' },
          { t: 'Measures changes in practice patterns, confidence, and identified barriers against baseline' },
        ],
      },
      {
        id: 'webcast',
        type: 'Multi-Accredited On-Demand Webcast',
        src: 'Exec Summary item 5',
        title: '1.0-hour Multi-Accredited On-Demand Video',
        dates: 'October 28, 2026 – October 27, 2027',
        learners: '2,500',
        bullets: [
          { t: 'Faculty discussion of key findings and best practices from the audit-feedback sessions and summits' },
          { t: 'Hosted on PRIME’s platform and promoted through partner channels' },
        ],
      },
      {
        id: 'qinav',
        type: 'Online QI Navigator',
        src: 'Exec Summary item 6',
        title: 'Multi-Accredited Online QI Navigator',
        dates: 'May 27, 2026 – October 27, 2027',
        learners: '1,500',
        bullets: [
          { t: 'Central hub housing the Communication Guide, Mock Clinical Consultation, and QI tools' },
          { t: 'Self-directed QI pathway for clinicians beyond the participating clinics' },
        ],
      },
      {
        id: 'abstract',
        type: 'Abstract & Poster Development',
        src: 'Exec Summary item 7',
        title: 'Abstract Submission to a Leading Society Meeting',
        dates: '2027',
        learners: '',
        bullets: [
          { t: 'Outcomes of the initiative submitted as an abstract to a leading HIV or hepatology meeting' },
        ],
      },
    ],
    audiencePrimary: 'Infectious disease specialists and their teams who treat, care for, and/or support people living with HIV and viral hepatitis coinfection',
    audienceSecondary: 'Hepatologists, primary care providers, and their teams who treat, care for, and/or support people living with HIV and viral hepatitis coinfection',
    budget: '$260,000',
  }
}

export function createFullScenarioSeed(): ScenarioSnapshot {
  const L = (
    title: string,
    level: 1 | 2 | 3,
    rule: SectionLibraryEntry['rule'],
    count: number,
  ): SectionLibraryEntry => ({ title, level, rule, count })

  const grants: GrantRecord[] = [
    { id: 'gr1', title: 'Closing Gaps in Frontline AML Treatment Selection', file: 'AML_Frontline_QI_FINAL.docx', ta: 'Oncology', disease: 'AML', supporters: ['Supporter A', 'Supporter B'], formats: ['Quality Improvement'], status: 'Approved', date: 'Sep 30, 2026' },
    { id: 'gr2', title: 'Advancing HIV PrEP Uptake in Community Clinics', file: 'HIV_PrEP_CapacityBuilding.docx', ta: 'Infectious Disease', disease: 'HIV', supporters: ['Supporter C'], formats: ['Capacity Building', 'Live Symposium'], status: 'Approved', date: 'Sep 12, 2026' },
    { id: 'gr3', title: 'Hepatitis C Elimination: From Screening to Cure', file: 'HCV_Elimination_ELP.docx', ta: 'Infectious Disease', disease: 'Hepatitis C', supporters: ['Supporter D'], formats: ['Educational Learning Pathway'], status: 'Rejected', date: 'Aug 28, 2026' },
    { id: 'gr4', title: 'Optimizing Sequencing in Relapsed Multiple Myeloma', file: 'RRMM_Sequencing_ELP.docx', ta: 'Oncology', disease: 'Multiple Myeloma', supporters: ['Supporter A'], formats: ['Educational Learning Pathway', 'Webcast Series'], status: 'Approved', date: 'Aug 14, 2026' },
    { id: 'gr5', title: 'GDMT Optimization for Heart Failure in Primary Care', file: 'HF_GDMT_QI.docx', ta: 'Cardiology', disease: 'Heart Failure', supporters: ['Supporter E', 'Supporter F'], formats: ['Quality Improvement', 'Audit-Feedback'], status: 'Approved', date: 'Jul 22, 2026' },
    { id: 'gr6', title: 'Earlier Recognition of Relapsing Multiple Sclerosis', file: 'RMS_Recognition_ELP.docx', ta: 'Neurology', disease: 'Multiple Sclerosis', supporters: ['Supporter G'], formats: ['Educational Learning Pathway'], status: 'Rejected', date: 'Jul 03, 2026' },
    { id: 'gr7', title: 'Biomarker Testing in Advanced NSCLC', file: 'NSCLC_Biomarker_CB.docx', ta: 'Oncology', disease: 'NSCLC', supporters: ['Supporter B', 'Supporter H', 'Supporter C'], formats: ['Capacity Building'], status: 'Approved', date: 'Jun 18, 2026' },
    { id: 'gr8', title: 'RSV Prevention in Older Adults', file: 'RSV_OlderAdults_QI.docx', ta: 'Infectious Disease', disease: 'RSV', supporters: ['Supporter D'], formats: ['Quality Improvement'], status: 'Approved', date: 'Jun 02, 2026' },
  ]

  const templates: TemplateRecord[] = [
    { id: 't7', name: 'Infectious Disease – Global QI Base', description: 'Full 38-section global quality improvement structure with HIV/viral hepatitis retrieval filters and multi-site audit-feedback sections.', updated: 'Oct 21, 2026', by: 'L. Sanchez', preset: 'id-global-qi', fresh: true, sections: structuredClone(TEMPLATE_PRESETS['id-global-qi']) },
    { id: 't1', name: 'Oncology – Quality Improvement Base', description: 'Standard QI proposal outline pairing Oncology-filtered clinical sections with locked boilerplate accreditation and outcomes plans.', updated: 'Oct 14, 2026', by: 'L. Sanchez', preset: 'oncology-qi', sections: structuredClone(TEMPLATE_PRESETS['oncology-qi']) },
    { id: 't2', name: 'General – Educational Learning Pathway', description: 'Disease-agnostic multi-activity learning pathway template suitable for any therapeutic area.', updated: 'Oct 02, 2026', by: 'L. Sanchez', counts: { sections: 22, ai: 13, bp: 6, blank: 3 } },
    { id: 't3', name: 'Infectious Disease – Capacity Building', description: 'Clinic capacity-building structure for community health systems and multidisciplinary ID teams.', updated: 'Sep 19, 2026', by: '[Lead writer]', counts: { sections: 16, ai: 9, bp: 5, blank: 2 } },
    { id: 't4', name: 'Oncology – Educational Learning Pathway', description: 'Modular oncology ELP proposal with case challenges, webcast series, and outcomes reporting.', updated: 'Sep 05, 2026', by: '[Lead writer]', counts: { sections: 24, ai: 15, bp: 6, blank: 3 } },
    { id: 't5', name: 'Cardiology – Quality Improvement', description: 'Primary care and cardiology QI structure focused on guideline-directed therapy and chart audits.', updated: 'Aug 21, 2026', by: '[Lead writer]', counts: { sections: 15, ai: 8, bp: 4, blank: 3 } },
    { id: 't6', name: 'General – Live Symposium', description: 'Streamlined 12-section live symposium template for national and regional society meetings.', updated: 'Jul 30, 2026', by: 'L. Sanchez', counts: { sections: 12, ai: 6, bp: 4, blank: 2 } },
  ]

  const sectionLibrary: SectionLibraryEntry[] = [
    L('Cover Page', 1, 'blank', 41),
    L('Executive Summary', 1, 'ai', 58),
    L('Why PRIME?', 1, 'latest', 52),
    L('Needs Assessment', 1, 'ai', 57),
    L('Educational Design and Methods', 1, 'ai', 37),
    L('Project Design and Methods', 1, 'ai', 22),
    L('Implementation Plan', 1, 'latest', 30),
    L('Evaluation Plan', 1, 'latest', 44),
    L('Outcomes Measurement Plan', 1, 'latest', 26),
    L('Faculty & Planning Committee', 1, 'blank', 21),
    L('Budget Narrative', 1, 'blank', 19),
    L('References', 1, 'blank', 50),
    L('Learning Objectives', 2, 'ai', 46),
    L('Target Audience and Accreditations', 2, 'ai', 33),
    L('Gap Analysis', 2, 'ai', 28),
    L('Recruitment and Enrollment of Sites', 2, 'ai', 18),
    L('Dissemination Strategies', 2, 'ai', 24),
    L('Faculty Selection Criteria', 2, 'latest', 20),
    L('Live Audit-Feedback Sessions', 2, 'ai', 11),
    L('PRIME’s Expertise in HIV and Viral Hepatitis', 2, 'latest', 9),
    L('The Significant Burden of Viral Hepatitis Coinfection Among People Living With HIV', 2, 'ai', 4),
    L('Evolving Therapies and Provider Challenges in the Era of Modern ART', 2, 'ai', 5),
    L('Overlapping Stigma in People Living With HIV and Viral Hepatitis', 2, 'ai', 3),
    L('Barriers to HIV PrEP Uptake', 2, 'ai', 6),
    L('Multi-Accredited Online QI Navigator', 2, 'ai', 5),
    L('RSV Burden in Older Adults', 2, 'ai', 3),
    L('Biomarker Testing Landscape in Advanced NSCLC', 2, 'ai', 7),
    L('MRD Testing in Frontline AML', 2, 'ai', 3),
    L('GDMT Gaps in Heart Failure Care', 2, 'ai', 4),
    L('Culturally Aware Communication Guide', 3, 'ai', 2),
    L('Mock Clinical Consultation Videos', 3, 'ai', 4),
    L('PRIME Network', 3, 'latest', 25),
    L('MedPage Today', 3, 'latest', 22),
    L('Partner Organization Roles', 3, 'ai', 12),
  ]

  const COMMON_SECTIONS = [
    'Cover Page',
    'Executive Summary',
    'Why PRIME?',
    'Needs Assessment',
    'Gap Analysis',
    'Learning Objectives',
    'Target Audience',
    'Target Audience and Accreditations',
    'Educational Design',
    'Educational Design and Methods',
    'Implementation Plan',
    'Evaluation Plan',
    'Outcomes Measurement Plan',
    'Accreditation',
    'Organizational Overview & Awards',
    'Faculty & Planning Committee',
    'Faculty Selection Criteria',
    'Dissemination Strategies',
    'PRIME Network',
    'MedPage Today',
    'References',
    'Corporate Awards',
    'TA Conference Presentations',
    'Point of Contact & Footer',
    'Partners Grid',
  ]

  const pastGrants: PastGrantMatch[] = [
    { id: 'g0', title: 'Improving MRD-Guided Decisions in Frontline AML', month: 'Oct 2026', date: 'Oct 21, 2026', sort: 20261021, status: 'Approved', ta: ['Oncology'], disease: ['AML'], component: ['Quality Improvement', 'Live Audit-Feedback Sessions', 'Baseline Chart Audits'], supporter: ['Supporter A', 'Supporter B'], partner: ['MedPage Today'], sections: [...COMMON_SECTIONS, 'Quality Improvement Methodology', 'Project Design and Methods', 'MRD Testing in Frontline AML', 'Live Audit-Feedback Sessions'] },
    { id: 'g2', title: 'Closing Gaps in Frontline AML Treatment Selection', month: 'Sep 2026', date: 'Sep 30, 2026', sort: 20260930, status: 'Approved', ta: ['Oncology'], disease: ['AML'], component: ['Quality Improvement', 'Live Audit-Feedback Sessions', 'Baseline Chart Audits'], supporter: ['Supporter A', 'Supporter B'], partner: ['MedPage Today'], sections: [...COMMON_SECTIONS, 'Quality Improvement Methodology', 'Project Design and Methods', 'MRD Testing in Frontline AML', 'Live Audit-Feedback Sessions'] },
    { id: 'g3', title: 'Advancing HIV PrEP Uptake in Community Clinics', month: 'Sep 2026', date: 'Sep 12, 2026', sort: 20260912, status: 'Approved', ta: ['Infectious Disease'], disease: ['HIV'], component: ['Capacity Building', 'Live Symposium', 'Collaborative Summit', 'Live Webinar'], supporter: ['Supporter C'], partner: ['PatientPoint'], sections: [...COMMON_SECTIONS, 'Barriers to HIV PrEP Uptake', 'PRIME’s Expertise in HIV and Viral Hepatitis', 'Evolving Therapies and Provider Challenges in the Era of Modern ART'] },
    { id: 'g4', title: 'Hepatitis C Elimination: From Screening to Cure', month: 'Aug 2026', date: 'Aug 28, 2026', sort: 20260828, status: 'Rejected', ta: ['Infectious Disease'], disease: ['Hepatitis C'], component: ['Educational Learning Pathway', 'Live Webinar', 'On-Demand Video'], supporter: ['Supporter D'], partner: ['MedPage Today', 'AGA'], sections: [...COMMON_SECTIONS, 'PRIME’s Expertise in HIV and Viral Hepatitis', 'The Significant Burden of Viral Hepatitis Coinfection Among People Living With HIV', 'Overlapping Stigma in People Living With HIV and Viral Hepatitis'] },
    { id: 'g5', title: 'Optimizing Sequencing in Relapsed Multiple Myeloma', month: 'Aug 2026', date: 'Aug 14, 2026', sort: 20260814, status: 'Approved', ta: ['Oncology'], disease: ['Multiple Myeloma'], component: ['Educational Learning Pathway', 'Webcast Series', 'National Symposium', 'On-Demand Video'], supporter: ['Supporter A'], partner: ['MedPage Today'], sections: [...COMMON_SECTIONS] },
    { id: 'g6', title: 'GDMT Optimization for Heart Failure in Primary Care', month: 'Jul 2026', date: 'Jul 22, 2026', sort: 20260722, status: 'Approved', ta: ['Cardiology'], disease: ['Heart Failure'], component: ['Quality Improvement', 'Audit-Feedback', 'Live Audit-Feedback Sessions', 'Baseline Chart Audits'], supporter: ['Supporter E', 'Supporter F'], partner: ['[Medical society A]'], sections: [...COMMON_SECTIONS, 'Quality Improvement Methodology', 'Project Design and Methods', 'GDMT Gaps in Heart Failure Care', 'Live Audit-Feedback Sessions'] },
    { id: 'g7', title: 'Biomarker Testing in Advanced NSCLC', month: 'Jun 2026', date: 'Jun 18, 2026', sort: 20260618, status: 'Approved', ta: ['Oncology'], disease: ['NSCLC'], component: ['Capacity Building', 'Clinical Case Challenges', 'Live Webinar'], supporter: ['Supporter B', 'Supporter C'], partner: ['MedPage Today'], sections: [...COMMON_SECTIONS, 'Biomarker Testing Landscape in Advanced NSCLC'] },
    { id: 'g8', title: 'RSV Prevention in Older Adults', month: 'Jun 2026', date: 'Jun 02, 2026', sort: 20260602, status: 'Approved', ta: ['Infectious Disease'], disease: ['RSV'], component: ['Quality Improvement', 'Live Audit-Feedback Sessions'], supporter: ['Supporter D'], partner: ['PatientPoint'], sections: [...COMMON_SECTIONS, 'RSV Burden in Older Adults', 'Live Audit-Feedback Sessions'] },
    { id: 'g9', title: 'Care With Intention – Global HIV-Hepatitis Coinfection QI', month: 'Jan 2026', date: 'Jan 20, 2026', sort: 20260120, status: 'Approved', ta: ['Infectious Disease'], disease: ['HIV', 'Hepatitis B', 'Hepatitis C'], component: ['Quality Improvement', 'Live Audit-Feedback Sessions', 'Online QI Navigator', 'Collaborative Summit', 'On-Demand Video'], supporter: ['Supporter C'], partner: ['MedPage Today', 'ISID', 'IDSA', 'AGA'], sections: [...COMMON_SECTIONS, 'Project Design and Methods', 'PRIME’s Expertise in HIV and Viral Hepatitis', 'The Significant Burden of Viral Hepatitis Coinfection Among People Living With HIV', 'Evolving Therapies and Provider Challenges in the Era of Modern ART', 'Overlapping Stigma in People Living With HIV and Viral Hepatitis', 'Multi-Accredited Online QI Navigator', 'Culturally Aware Communication Guide', 'Mock Clinical Consultation Videos', 'Live Audit-Feedback Sessions'] },
  ]

  const pastGrantText: Record<string, Record<string, string>> = {
    g9: {
      'executive summary': 'The clinical management of people living with HIV (PLWH) has been revolutionized by modern antiretroviral therapy (ART), yet viral hepatitis coinfection remains a primary driver of liver-related morbidity and mortality. Because HIV and viral hepatitis share transmission routes, coinfection is a pressing global challenge…',
      'why prime?': 'PRIME Education is a multi-awarded, accredited provider of continuing education whose programs are built on outcomes data and real-world practice gaps…',
    },
    g0: {
      'executive summary': 'Frontline treatment decisions in acute myeloid leukemia increasingly depend on measurable residual disease (MRD) results, yet many community hematologist-oncologists report limited confidence in ordering, interpreting and acting on MRD testing…',
    },
    g2: {
      'quality improvement methodology': 'PRIME’s quality improvement methodology follows a Plan-Do-Study-Act framework that pairs baseline practice data with audit-feedback sessions, targeted education and follow-up measurement, so each participating team sets, tests and sustains its own action plan…',
    },
  }

  const images: LibraryImage[] = [
    { id: 'i1', kind: 'timeline', file: 'QI_Timeline_4Phase.png', desc: 'Timeline graphic for clinical trials', section: 'Implementation Plan', alt: 'A 4-phase clinical trial timeline.', tags: 'timeline schedule phases milestones dates gantt roadmap' },
    { id: 'i2', kind: 'bar', file: 'Outcomes_PrePost_Bar.png', desc: 'Bar chart comparing pre- and post-activity knowledge scores', section: 'Evaluation Plan', alt: 'Bar chart of learner knowledge scores before and after education.', tags: 'chart graph results outcomes improvement data' },
    { id: 'i3', kind: 'map', file: 'Global_Sites_Map.png', desc: 'World map marking participating clinic sites in the US and Europe', section: 'Project Design and Methods', alt: 'World map with clinic locations in the United States and Europe.', tags: 'map world global sites locations geography international' },
    { id: 'i4', kind: 'cycle', file: 'AuditFeedback_Cycle.png', desc: 'Circular audit-feedback quality improvement cycle', section: 'Project Design and Methods', alt: 'Four-step cycle: audit, feedback, action plan and reassessment.', tags: 'cycle process diagram qi quality improvement pdsa loop' },
    { id: 'i5', kind: 'donut', file: 'Learner_Profession_Mix.png', desc: 'Donut chart of learners by profession', section: 'Target Audience and Accreditations', alt: 'Donut chart showing the share of learners by profession.', tags: 'chart pie audience learners professions breakdown' },
    { id: 'i6', kind: 'screen', file: 'QI_Navigator_Screenshot.png', desc: 'Screenshot of the Online QI Navigator home screen', section: 'Project Design and Methods', alt: 'Online QI Navigator home screen with module tiles.', tags: 'screenshot platform website portal online navigator ui' },
    { id: 'i7', kind: 'panel', file: 'Faculty_Panel_Photo.jpg', desc: 'Photo of a faculty panel discussion at a live meeting', section: 'Educational Design and Methods', alt: 'Three faculty members seated at a conference panel table.', tags: 'photo people faculty experts summit live event' },
    { id: 'i8', kind: 'logos', file: 'Partner_Logos_Row.png', desc: 'Grid of partner organization logos', section: 'Cover Page & Partners', alt: 'Partner organization logos.', tags: 'logos partners brands cover organizations' },
  ]

  return {
    taxonomy: {
      therapeuticAreas: ['Oncology', 'Infectious Disease', 'Cardiology', 'Neurology', 'Immunology', 'Endocrinology'],
      diseaseStates: {
        Oncology: ['AML', 'Myelodysplastic Syndromes (MDS)', 'CLL', 'Multiple Myeloma', 'NSCLC', 'Breast Cancer', 'Prostate Cancer'],
        'Infectious Disease': ['HIV', 'Hepatitis C', 'Hepatitis B', 'RSV', 'COVID-19'],
        Cardiology: ['Heart Failure', 'Atrial Fibrillation', 'Hyperlipidemia'],
        Neurology: ['Multiple Sclerosis', 'Migraine', 'Alzheimer’s Disease'],
        Immunology: ['Psoriasis', 'Rheumatoid Arthritis', 'Atopic Dermatitis'],
        Endocrinology: ['Type 2 Diabetes', 'Obesity', 'Thyroid Eye Disease'],
      },
      programFormats: ['Quality Improvement', 'Educational Learning Pathway', 'Capacity Building', 'Live Symposium', 'Enduring Online Activity', 'Audit-Feedback', 'Webcast Series'],
      supporters: ['Supporter A', 'Supporter B', 'Supporter C', 'Supporter D', 'Supporter E', 'Supporter F', 'Supporter G', 'Supporter H'],
      partners: ['MedPage Today', 'PatientPoint', 'ISID', 'IDSA', 'AGA', '[Medical society A]', '[Medical society B]', '[Patient advocacy group]', '[Academic center]'],
      extraBannedTerms: ['Hematologic Oncology', 'Hematology', 'MDS', 'HBV', 'HCV'],
      recentlyAdded: ['RSV', 'Thyroid Eye Disease', 'Enduring Online Activity'],
      sectionTypeCategories: structuredClone(BASELINE_SECTION_TYPE_CATEGORIES),
    },
    grants,
    templates,
    sectionLibrary,
    pastGrants,
    pastGrantText,
    drafts: [
      { id: 'd0', name: 'Care With Intention — Global HIV-Hepatitis QI', meta: 'Infectious Disease · HIV · 38 sections', template: 'Infectious Disease – Global QI Base', templateId: 't7', date: 'Today, 9:15 AM', by: 'L. Sanchez', status: 'Drafting', progress: '18 of 38 sections edited', editor: true },
      { id: 'd1', name: 'Earlier Recognition of Relapsing MS — 2027', meta: 'Neurology · Multiple Sclerosis · 22 sections', template: 'General – Educational Learning Pathway', templateId: 't2', date: 'Today, 10:42 AM', by: 'L. Sanchez', status: 'Generating', progress: 'Drafting section 9 of 22' },
      { id: 'd2', name: 'MRD-Guided AML Pathway — 2027 Cycle', meta: 'Oncology · AML · 22 sections', template: 'Oncology – Educational Learning Pathway', templateId: 't4', date: 'Oct 21, 2026', by: 'L. Sanchez', status: 'Drafting', progress: '14 of 22 sections edited' },
      { id: 'd3', name: 'HIV PrEP Capacity Expansion', meta: 'Infectious Disease · HIV · 16 sections', template: 'Infectious Disease – Capacity Building', templateId: 't3', date: 'Oct 19, 2026', by: '[Writer]', status: 'Exported', progress: 'Exported Oct 19, 2026' },
      { id: 'd4', name: 'Heart Failure GDMT QI Renewal', meta: 'Cardiology · Heart Failure · 15 sections', template: 'Cardiology – Quality Improvement', templateId: 't5', date: 'Oct 16, 2026', by: '[Writer]', status: 'Drafting', progress: '6 of 15 sections edited' },
      { id: 'd5', name: 'NSCLC Biomarker Testing Pathway', meta: 'Oncology · NSCLC · 24 sections', template: 'Oncology – Educational Learning Pathway', templateId: 't4', date: 'Oct 12, 2026', by: 'L. Sanchez', status: 'Exported', progress: 'Exported Oct 10, 2026', editedSince: true },
      { id: 'd6', name: 'RSV Prevention in Older Adults', meta: 'Infectious Disease · RSV · 20 sections', template: 'General – Educational Learning Pathway', templateId: 't2', date: 'Sep 26, 2026', by: 'L. Sanchez', status: 'Exported', progress: 'Exported Sep 29, 2026' },
    ],
    images,
    editorDocs: {
      d0: createSampleEditorDoc(),
    },
  }
}
