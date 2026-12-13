/* Flow 2 data: template directory, template sections, automation rules, section library, past grants used by Use Latest / Use Specific. */
GW.data.templates = [
  { id: 't7', name: 'Infectious Disease – Global QI Base', ta: 'Infectious Disease', disease: 'HIV', format: 'Quality Improvement', updated: 'Oct 21, 2026', by: 'L. Sanchez', preset: 'id-global-qi', fresh: true },
  { id: 't1', name: 'Oncology – Quality Improvement Base', ta: 'Oncology', disease: '', format: 'Quality Improvement', updated: 'Oct 14, 2026', by: 'L. Sanchez', preset: 'oncology-qi' },
  { id: 't2', name: 'General – Educational Learning Pathway', ta: 'General (all TAs)', format: 'Educational Learning Pathway', updated: 'Oct 02, 2026', by: 'L. Sanchez', counts: { sections: 22, ai: 13, bp: 6, blank: 3 } },
  { id: 't3', name: 'Infectious Disease – Capacity Building', ta: 'Infectious Disease', format: 'Capacity Building', updated: 'Sep 19, 2026', by: '[Lead writer]', counts: { sections: 16, ai: 9, bp: 5, blank: 2 } },
  { id: 't4', name: 'Oncology – Educational Learning Pathway', ta: 'Oncology', format: 'Educational Learning Pathway', updated: 'Sep 05, 2026', by: '[Lead writer]', counts: { sections: 24, ai: 15, bp: 6, blank: 3 } },
  { id: 't5', name: 'Cardiology – Quality Improvement', ta: 'Cardiology', format: 'Quality Improvement', updated: 'Aug 21, 2026', by: '[Lead writer]', counts: { sections: 15, ai: 8, bp: 4, blank: 3 } },
  { id: 't6', name: 'General – Live Symposium', ta: 'General (all TAs)', format: 'Live Symposium', updated: 'Jul 30, 2026', by: 'L. Sanchez', counts: { sections: 12, ai: 6, bp: 4, blank: 2 } }
];

GW.data.rules = {
  ai: { label: 'AI Draft', short: 'AI draft', icon: 'sparkle', desc: 'Uses the vector database to generate a starting point' },
  latest: { label: 'Use Latest', short: 'Latest past grant', icon: 'refresh', desc: 'Copies this section from the most recent past grant that matches the tags' },
  specific: { label: 'Use Specific', short: 'Locked to a past grant', icon: 'lock', desc: 'Locks this section to the text from one past grant you choose; it will not auto-update' },
  blank: { label: 'Leave Blank', short: 'Blank', icon: 'pencil', desc: 'Inserts the header and leaves the body for manual writing' }
};

/** Template section presets. level: 1=H1, 2=H2, 3=H3. */
(function () {
  const S = (id, title, rule, extra) => Object.assign({ id, title, rule, prompt: '', note: '', required: true, lockEdit: false, level: 1, filters: null, grantId: null }, extra || {});
  const H2 = { level: 2 }; const H3 = { level: 3 };
  const X = (a, b) => Object.assign({}, a, b);
  const EXEC = 'Summarize the program in one page: the burden of viral hepatitis coinfection among people living with HIV, the practice gaps it addresses, the QI approach and partners, and the expected outcomes for {Supporters}.';
  GW.data.templatePresets = {
    'oncology-qi': [
      S('s1', 'Executive Summary', 'ai', { prompt: 'Summarize the needs assessment and state the learning objectives. Name the target audience and the {Program Format}, and keep it under 300 words.' }),
      S('s2', 'Needs Assessment', 'ai', { prompt: 'Describe the current practice gaps in {Disease State} management using the most recent evidence. Note relevant guideline changes and the impact of each gap on patients.' }),
      S('s3', 'Gap Analysis', 'ai', X(H2, { prompt: 'Translate the needs assessment into knowledge, competence and performance gaps. Present each gap with its likely cause.' })),
      S('s4', 'Learning Objectives', 'ai', { prompt: 'Write 3–5 measurable learning objectives that map one-to-one to the gaps. Start each with an action verb.' }),
      S('s5', 'Target Audience', 'ai', X(H2, { prompt: 'Define the primary and secondary audiences for this {Program Format} and explain why they are positioned to close the gaps.' })),
      S('s6', 'Educational Design', 'ai', { prompt: '' }),
      S('s7', 'Quality Improvement Methodology', 'specific', { grantId: 'g2', filters: { component: ['Live Audit-Feedback Sessions'] } }),
      S('s8', 'Outcomes Measurement Plan', 'latest'),
      S('s9', 'Faculty & Planning Committee', 'blank', { note: 'List faculty with credentials and planned role.' }),
      S('s10', 'Timeline & Milestones', 'blank', { required: false }),
      S('s11', 'Accreditation', 'latest', { lockEdit: true }),
      S('s12', 'Organizational Overview & Awards', 'latest', { required: false })
    ],
    'id-global-qi': [
      S('f_cover', 'Cover Page', 'blank', { note: 'Groups the cover page blocks. Its own heading isn’t printed.' }),
      S('f_cov1', 'Proposal Header', 'ai', X(H2, { prompt: 'Write the cover header: the full grant title and the line “Full Educational Grant Proposal – {Submission Date}”. Base the title on the core concept.' })),
      S('f_cov2', 'Partners Grid', 'latest', X(H2, { filters: { partner: ['MedPage Today', 'ISID', 'IDSA', 'AGA'] } })),
      S('f_cov3', 'Corporate Awards', 'latest', H2),
      S('f_cov4', 'TA Conference Presentations', 'latest', H2),
      S('f_cov5', 'Point of Contact & Footer', 'latest', H2),
      S('f_exec', 'Executive Summary', 'ai', { prompt: EXEC }),
      S('f_why', 'Why PRIME?', 'latest', { lockEdit: true }),
      S('f_why1', 'PRIME’s Expertise in HIV and Viral Hepatitis', 'latest', X(H2, { lockEdit: true })),
      S('f_why2', 'Select PRIME References and Publications', 'latest', H2),
      S('f_na', 'Needs Assessment', 'ai', { prompt: 'Open with a summary of the key gaps and educational needs for {Disease State}. Keep the overview short: the evidence for each gap is drafted in the subsections that follow.' }),
      S('f_na1', 'The Significant Burden of Viral Hepatitis Coinfection Among People Living With HIV', 'ai', X(H2, { prompt: 'Describe the global and regional burden of viral hepatitis coinfection among people living with HIV, including how coinfection affects disease progression, treatment decisions and engagement in care. Cite recent epidemiologic sources.' })),
      S('f_na2', 'Evolving Therapies and Provider Challenges in the Era of Modern ART', 'ai', X(H2, { prompt: 'Explain how modern ART and evolving hepatitis therapies change management for coinfected patients, and the challenges providers report in selecting, sequencing and monitoring treatment. Cite current guidelines.' })),
      S('f_na3', 'Overlapping Stigma in People Living With HIV and Viral Hepatitis', 'ai', X(H2, { prompt: 'Describe the specific intersectional stigma faced by {Disease State} patients. Highlight how fear of double disclosure impacts willingness to engage with health systems, especially for populations involving substance use. Focus on the need for non-stigmatizing, patient-centered care and cite the impact on Sustained Virologic Response (SVR).' })),
      S('f_na4', 'Recent PRIME Data in HIV and Viral Hepatitis', 'latest', H2),
      S('f_na5', 'References', 'blank', X(H2, { note: 'List the references cited in the Needs Assessment.' })),
      S('f_ed', 'Educational Design and Methods', 'ai', { prompt: 'Introduce the educational design and explain how it responds to the gaps identified in the Needs Assessment.' }),
      S('f_ed1', 'Learning Objectives', 'ai', X(H2, { prompt: 'Write 3–5 measurable learning objectives that map one-to-one to the gaps in the Needs Assessment. Start each with an action verb.' })),
      S('f_ed2', 'Target Audience and Accreditations', 'ai', X(H2, { prompt: 'Define the primary and secondary audiences for this {Program Format} program and list the accreditations offered for each profession.' })),
      S('f_pd', 'Project Design and Methods', 'ai', { prompt: 'Outline the Quality Improvement (QI) methodology based on the Executive Summary context. You must include and structure the following sequence: 1) Clinic Enrollment and Baseline Data Collection, 2) Live Audit-Feedback Sessions featuring the Culturally Aware Communication Guide, 3) the Multi-Accredited Online QI Navigator, 4) Coinfection Collaborative Summits, and 5) Abstract Submission. Emphasize culturally competent strategies and practical tools.' }),
      S('f_pd1', 'Recruitment and Enrollment of HIV Clinics', 'ai', X(H2, { prompt: 'Describe how participating HIV clinics are recruited and enrolled, the selection criteria, and the commitment expected from each site.' })),
      S('f_pd2', 'Baseline Assessment: HCP Surveys', 'ai', X(H2, { prompt: 'Describe the baseline HCP survey and list the practice areas it measures.' })),
      S('f_pd3', 'Four (4) 1.0-hour Live Audit-Feedback Sessions', 'ai', X(H2, { prompt: 'Describe the live audit-feedback sessions: their agenda, how baseline data are reviewed with each clinic, and how action plans are set and refined.' })),
      S('f_pd4', 'Multi-Accredited Online QI Navigator', 'ai', X(H2, { prompt: 'Introduce the online QI Navigator and how clinicians use it between live sessions.' })),
      S('f_pd41', 'Culturally Aware Communication Guide', 'ai', X(H3, { prompt: 'Describe the Culturally Aware Communication Guide, what it covers and how clinicians apply it in conversations with patients.' })),
      S('f_pd42', 'Two (2) Mock Clinical Consultation Videos', 'ai', X(H3, { prompt: 'Describe the two mock consultation videos and the communication skills each one models.' })),
      S('f_pd5', 'Two (2) 1.0-hour Live Coinfection Collaborative Summits', 'ai', X(H2, { prompt: 'Describe the collaborative summits: who attends, the agenda, and how clinics share results and lessons learned.' })),
      S('f_pd6', 'Abstract Submission', 'ai', X(H2, { prompt: 'Describe the plan to submit program outcomes as an abstract, including target conferences and timing.' })),
      S('f_ip', 'Implementation Plan', 'latest'),
      S('f_ip1', 'Faculty Selection Criteria', 'latest', H2),
      S('f_ip2', 'Dissemination Strategies', 'ai', X(H2, { prompt: 'Outline how the program will be promoted to the target audience across PRIME and partner channels.' })),
      S('f_ip21', 'PRIME Network', 'latest', H3),
      S('f_ip22', 'MedPage Today', 'latest', H3),
      S('f_ev', 'Evaluation Plan', 'latest'),
      S('f_ev1', 'Outcomes Administration, Collection, and Analysis', 'latest', H2),
      S('f_ev2', 'Outcomes Communication Plan', 'latest', H2),
      S('f_ev3', 'References', 'blank', X(H2, { note: 'Compile the references cited across the proposal.' }))
    ]
  };
})();

/** Section Library: headings extracted from ingested grants (grows on every ingestion). */
(function () {
  const ID = ['Infectious Disease'];
  const L = (title, level, rule, count, tas, dis) => ({ title, level, rule, count, tas: tas || 'all', dis: dis || null });
  GW.data.sectionLibrary = [
    L('Cover Page', 1, 'blank', 41), L('Executive Summary', 1, 'ai', 58), L('Why PRIME?', 1, 'latest', 52), L('Needs Assessment', 1, 'ai', 57),
    L('Educational Design and Methods', 1, 'ai', 37), L('Project Design and Methods', 1, 'ai', 22), L('Implementation Plan', 1, 'latest', 30),
    L('Evaluation Plan', 1, 'latest', 44), L('Outcomes Measurement Plan', 1, 'latest', 26), L('Faculty & Planning Committee', 1, 'blank', 21),
    L('Budget Narrative', 1, 'blank', 19), L('References', 1, 'blank', 50),
    L('Learning Objectives', 2, 'ai', 46), L('Target Audience and Accreditations', 2, 'ai', 33), L('Gap Analysis', 2, 'ai', 28),
    L('Recruitment and Enrollment of Sites', 2, 'ai', 18), L('Dissemination Strategies', 2, 'ai', 24), L('Faculty Selection Criteria', 2, 'latest', 20),
    L('Live Audit-Feedback Sessions', 2, 'ai', 11),
    L('PRIME’s Expertise in HIV and Viral Hepatitis', 2, 'latest', 9, ID, ['HIV', 'Hepatitis C', 'Hepatitis B']),
    L('The Significant Burden of Viral Hepatitis Coinfection Among People Living With HIV', 2, 'ai', 4, ID, ['HIV', 'Hepatitis C', 'Hepatitis B']),
    L('Evolving Therapies and Provider Challenges in the Era of Modern ART', 2, 'ai', 5, ID, ['HIV']),
    L('Overlapping Stigma in People Living With HIV and Viral Hepatitis', 2, 'ai', 3, ID, ['HIV', 'Hepatitis C', 'Hepatitis B']),
    L('Barriers to HIV PrEP Uptake', 2, 'ai', 6, ID, ['HIV']), L('Multi-Accredited Online QI Navigator', 2, 'ai', 5, ID),
    L('RSV Burden in Older Adults', 2, 'ai', 3, ID, ['RSV']),
    L('Biomarker Testing Landscape in Advanced NSCLC', 2, 'ai', 7, ['Oncology'], ['NSCLC']),
    L('MRD Testing in Frontline AML', 2, 'ai', 3, ['Oncology'], ['AML']),
    L('GDMT Gaps in Heart Failure Care', 2, 'ai', 4, ['Cardiology'], ['Heart Failure']),
    L('Culturally Aware Communication Guide', 3, 'ai', 2, ID), L('Mock Clinical Consultation Videos', 3, 'ai', 4),
    L('PRIME Network', 3, 'latest', 25), L('MedPage Today', 3, 'latest', 22), L('Partner Organization Roles', 3, 'ai', 12)
  ];
})();

/** Tag dimensions used by AI Draft / Use Latest / Use Specific filters. */
GW.data.tagDims = [
  { k: 'ta', label: 'Therapeutic area', any: 'area', opts: ['Oncology', 'Infectious Disease', 'Cardiology', 'Neurology', 'Immunology', 'Endocrinology'] },
  { k: 'disease', label: 'Disease state', any: 'disease state', opts: null },
  { k: 'component', label: 'Component', any: 'component', opts: ['Live Audit-Feedback Sessions', 'Online QI Navigator', 'Collaborative Summit', 'On-Demand Video', 'Live Webinar', 'National Symposium', 'Clinical Case Challenges', 'Baseline Chart Audits'] },
  { k: 'supporter', label: 'Supporter', any: 'supporter', opts: ['Supporter A', 'Supporter B', 'Supporter C', 'Supporter D', 'Supporter E', 'Supporter F'] },
  { k: 'partner', label: 'Partner', any: 'partner', opts: ['MedPage Today', 'PatientPoint', 'ISID', 'IDSA', 'AGA', '[Medical society A]'] }
];

/** Past grants with tags (what Use Latest / Use Specific search). Newest first by `sort`. */
GW.data.pastGrants = [
  { id: 'g0', title: 'Improving MRD-Guided Decisions in Frontline AML', month: 'Oct 2026', date: 'Oct 21, 2026', sort: 20261021, status: 'Approved', ta: ['Oncology'], disease: ['AML'], component: ['Live Audit-Feedback Sessions', 'Baseline Chart Audits'], supporter: ['Supporter A', 'Supporter B'], partner: ['MedPage Today'] },
  { id: 'g2', title: 'Closing Gaps in Frontline AML Treatment Selection', month: 'Sep 2026', date: 'Sep 30, 2026', sort: 20260930, status: 'Approved', ta: ['Oncology'], disease: ['AML'], component: ['Live Audit-Feedback Sessions', 'Baseline Chart Audits'], supporter: ['Supporter A', 'Supporter B'], partner: ['MedPage Today'] },
  { id: 'g3', title: 'Advancing HIV PrEP Uptake in Community Clinics', month: 'Sep 2026', date: 'Sep 12, 2026', sort: 20260912, status: 'Approved', ta: ['Infectious Disease'], disease: ['HIV'], component: ['Collaborative Summit', 'Live Webinar'], supporter: ['Supporter C'], partner: ['PatientPoint'] },
  { id: 'g4', title: 'Hepatitis C Elimination: From Screening to Cure', month: 'Aug 2026', date: 'Aug 28, 2026', sort: 20260828, status: 'Rejected', ta: ['Infectious Disease'], disease: ['Hepatitis C'], component: ['Live Webinar', 'On-Demand Video'], supporter: ['Supporter D'], partner: ['MedPage Today', 'AGA'] },
  { id: 'g5', title: 'Optimizing Sequencing in Relapsed Multiple Myeloma', month: 'Aug 2026', date: 'Aug 14, 2026', sort: 20260814, status: 'Approved', ta: ['Oncology'], disease: ['Multiple Myeloma'], component: ['National Symposium', 'On-Demand Video'], supporter: ['Supporter A'], partner: ['MedPage Today'] },
  { id: 'g6', title: 'GDMT Optimization for Heart Failure in Primary Care', month: 'Jul 2026', date: 'Jul 22, 2026', sort: 20260722, status: 'Approved', ta: ['Cardiology'], disease: ['Heart Failure'], component: ['Live Audit-Feedback Sessions', 'Baseline Chart Audits'], supporter: ['Supporter E', 'Supporter F'], partner: ['[Medical society A]'] },
  { id: 'g7', title: 'Biomarker Testing in Advanced NSCLC', month: 'Jun 2026', date: 'Jun 18, 2026', sort: 20260618, status: 'Approved', ta: ['Oncology'], disease: ['NSCLC'], component: ['Clinical Case Challenges', 'Live Webinar'], supporter: ['Supporter B', 'Supporter C'], partner: ['MedPage Today'] },
  { id: 'g8', title: 'RSV Prevention in Older Adults', month: 'Jun 2026', date: 'Jun 02, 2026', sort: 20260602, status: 'Approved', ta: ['Infectious Disease'], disease: ['RSV'], component: ['Live Audit-Feedback Sessions'], supporter: ['Supporter D'], partner: ['PatientPoint'] },
  { id: 'g9', title: 'Care With Intention – Global HIV-Hepatitis Coinfection QI', month: 'Jan 2026', date: 'Jan 20, 2026', sort: 20260120, status: 'Approved', ta: ['Infectious Disease'], disease: ['HIV', 'Hepatitis B', 'Hepatitis C'], component: ['Live Audit-Feedback Sessions', 'Online QI Navigator', 'Collaborative Summit', 'On-Demand Video'], supporter: ['Supporter C'], partner: ['MedPage Today', 'ISID', 'IDSA', 'AGA'] }
];
/** Known section text for previews: pastGrantText[grantId][lowercased section title]. Everything else shows a placeholder. */
GW.data.pastGrantText = {
  g9: { 'executive summary': 'The clinical management of people living with HIV (PLWH) has been revolutionized by modern antiretroviral therapy (ART), yet viral hepatitis coinfection remains a primary driver of liver-related morbidity and mortality. Because HIV and viral hepatitis share transmission routes, coinfection is a pressing global challenge…', 'why prime?': 'PRIME Education is a multi-awarded, accredited provider of continuing education whose programs are built on outcomes data and real-world practice gaps…' },
  g0: { 'executive summary': 'Frontline treatment decisions in acute myeloid leukemia increasingly depend on measurable residual disease (MRD) results, yet many community hematologist-oncologists report limited confidence in ordering, interpreting and acting on MRD testing…' },
  g2: { 'quality improvement methodology': 'PRIME’s quality improvement methodology follows a Plan-Do-Study-Act framework that pairs baseline practice data with audit-feedback sessions, targeted education and follow-up measurement, so each participating team sets, tests and sustains its own action plan…' }
};
GW.data.taConferenceVariants = {
  'Infectious Disease': ['IDWeek', 'ACTHIV', 'AIDS 2026', 'AASLD · The Liver Meeting'],
  'Oncology': ['ASCO Annual Meeting', 'ASH Annual Meeting', 'ESMO Congress', 'SABCS'],
  'Cardiology': ['ACC Scientific Session', 'AHA Scientific Sessions', 'ESC Congress'],
  'General (all TAs)': ['IDWeek', 'ASCO Annual Meeting', 'ASH Annual Meeting', 'AHA Scientific Sessions']
};
